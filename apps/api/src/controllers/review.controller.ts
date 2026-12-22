import type { Request, Response } from "express";
import { Review, Order, Product, mongoose } from "@gokaido/database";
import {
  createReviewSchema,
  reviewEligibilityQuerySchema,
  reviewListQuerySchema,
  objectIdSchema,
} from "../schemas/review.schema.js";

const MEDIA_REVIEWS_LIMIT = 12;

function buildSort(sort: string): Record<string, 1 | -1> {
  switch (sort) {
    case "helpful":
      return { helpfulVotes: -1 };
    case "rating_high":
      return { rating: -1 };
    case "rating_low":
      return { rating: 1 };
    case "newest":
    default:
      return { createdAt: -1 };
  }
}

export async function listProductReviews(req: Request, res: Response): Promise<void> {
  const parsed = reviewListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid query" });
    return;
  }

  const { product, page, limit, sort } = parsed.data;
  const filter = { product, status: "approved" as const };

  // One grouped pass over the product's approved reviews yields the whole rating histogram
  // (served by the { product, status } index); average/total/recommend% are derived from it.
  const [reviews, total, histogram, mediaReviews] = await Promise.all([
    Review.find(filter)
      .select("-helpfulVotedBy")
      .populate("user", "name")
      .sort(buildSort(sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
    Review.aggregate<{ _id: number; count: number }>([
      { $match: { product: new mongoose.Types.ObjectId(product), status: "approved" } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
    // The newest reviews with photos/videos, whatever page is being read: the storefront's photo
    // strip spans every review, not just the ones loaded below it.
    page === 1
      ? Review.find({ ...filter, "mediaUrls.0": { $exists: true } })
          .select("-helpfulVotedBy")
          .populate("user", "name")
          .sort({ createdAt: -1 })
          .limit(MEDIA_REVIEWS_LIMIT)
          .lean()
      : Promise.resolve(undefined),
  ]);

  const countByStars = new Map(histogram.map((row) => [row._id, row.count]));
  const breakdown = ([5, 4, 3, 2, 1] as const).map((stars) => ({ stars, count: countByStars.get(stars) ?? 0 }));
  const ratedTotal = breakdown.reduce((sum, row) => sum + row.count, 0);
  const ratingSum = breakdown.reduce((sum, row) => sum + row.stars * row.count, 0);
  const positive = breakdown.filter((row) => row.stars >= 4).reduce((sum, row) => sum + row.count, 0);

  res.json({
    reviews,
    ...(mediaReviews && { mediaReviews }),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary: {
      average: ratedTotal ? Math.round((ratingSum / ratedTotal) * 10) / 10 : 0,
      totalCount: ratedTotal,
      // No explicit "would recommend" question is collected, so 4-5★ share stands in for it.
      recommendPercent: ratedTotal ? Math.round((positive / ratedTotal) * 100) : 0,
      breakdown,
    },
  });
}

export async function createReview(req: Request, res: Response): Promise<void> {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid review data" });
    return;
  }

  const { product, order: orderId, rating, title, body, mediaUrls, displayName } = parsed.data;

  const order = await Order.findById(orderId);
  if (!order || String(order.user) !== req.user!.id) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (order.status !== "delivered") {
    res.status(400).json({ error: "You can only review a product after it has been delivered." });
    return;
  }

  const purchasedThisProduct = order.items.some(
    (item: { product?: unknown }) => String(item.product) === product
  );
  if (!purchasedThisProduct) {
    res.status(400).json({ error: "This product is not part of that order." });
    return;
  }

  if (await Review.exists({ order: orderId, product })) {
    res.status(409).json({ error: "You have already reviewed this product for this order." });
    return;
  }

  const review = await Review.create({
    product,
    user: req.user!.id,
    order: orderId,
    rating,
    title,
    body,
    mediaUrls,
    displayName,
    isVerifiedPurchase: true,
  });
  res.status(201).json({ review });
}

type ReviewIneligibleReason = "not_purchased" | "not_delivered" | "already_reviewed";

/**
 * Can the signed-in customer review this product, and from which order? The storefront's
 * write-a-review page asks before showing the form, so nobody writes a review only to have it
 * refused. With `order` it checks that order; without, it picks the newest delivered order of
 * the product that has no review yet.
 */
export async function getReviewEligibility(req: Request, res: Response): Promise<void> {
  const parsed = reviewEligibilityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid query" });
    return;
  }
  const { product, order } = parsed.data;

  const orders = await Order.find({
    user: req.user!.id,
    "items.product": product,
    status: { $ne: "cancelled" },
    ...(order && { _id: order }),
  })
    .select("_id status")
    .sort({ createdAt: -1 })
    .lean<{ _id: mongoose.Types.ObjectId; status: string }[]>();

  const delivered = orders.filter((o) => o.status === "delivered");
  const reviewed = new Set(
    (
      await Review.find({ product, order: { $in: delivered.map((o) => o._id) } })
        .select("order")
        .lean<{ order: mongoose.Types.ObjectId }[]>()
    ).map((r) => String(r.order))
  );
  const open = delivered.find((o) => !reviewed.has(String(o._id)));

  let reason: ReviewIneligibleReason | null = null;
  if (!open) reason = orders.length === 0 ? "not_purchased" : delivered.length === 0 ? "not_delivered" : "already_reviewed";

  res.json({ eligible: Boolean(open), orderId: open ? String(open._id) : null, reason });
}

/** The distinct products of one of the caller's orders, with whether each has been reviewed — drives "Leave a Rating". */
export async function listOrderReviewables(req: Request, res: Response): Promise<void> {
  if (!objectIdSchema.safeParse(req.params.orderId).success) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }
  const order = await Order.findOne({ _id: req.params.orderId, user: req.user!.id })
    .select("items status")
    .lean<{ _id: mongoose.Types.ObjectId; status: string; items: { product?: mongoose.Types.ObjectId; productName: string; variantImage?: string }[] }>();
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const firstLine = new Map<string, { productName: string; variantImage?: string }>();
  for (const item of order.items) {
    if (item.product && !firstLine.has(String(item.product))) firstLine.set(String(item.product), item);
  }
  const ids = [...firstLine.keys()];
  const [products, reviews] = await Promise.all([
    Product.find({ _id: { $in: ids } }).select("slug").lean<{ _id: mongoose.Types.ObjectId; slug: string }[]>(),
    Review.find({ order: order._id, product: { $in: ids } }).select("product").lean<{ product: mongoose.Types.ObjectId }[]>(),
  ]);
  const slugById = new Map(products.map((p) => [String(p._id), p.slug]));
  const reviewed = new Set(reviews.map((r) => String(r.product)));

  res.json({
    deliverable: order.status === "delivered",
    items: ids.map((id) => ({
      productId: id,
      // Null when the product has since been deleted: it can't be reviewed any more.
      slug: slugById.get(id) ?? null,
      name: firstLine.get(id)!.productName,
      image: firstLine.get(id)!.variantImage ?? null,
      reviewed: reviewed.has(id),
    })),
  });
}

export async function toggleHelpful(req: Request, res: Response): Promise<void> {
  if (!objectIdSchema.safeParse(req.params.id).success) {
    res.status(400).json({ error: "Invalid review id" });
    return;
  }

  const review = await Review.findById(req.params.id);
  if (!review || review.status !== "approved") {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  const userId = req.user!.id;
  const alreadyVoted = review.helpfulVotedBy.some((id: unknown) => String(id) === userId);

  const updated = await Review.findByIdAndUpdate(
    req.params.id,
    alreadyVoted
      ? { $pull: { helpfulVotedBy: userId }, $inc: { helpfulVotes: -1 } }
      : { $addToSet: { helpfulVotedBy: userId }, $inc: { helpfulVotes: 1 } },
    { new: true }
  );

  res.json({ review: updated, voted: !alreadyVoted });
}
