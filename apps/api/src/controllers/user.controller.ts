import type { Request, Response } from "express";
import { User, Product, Referral, RewardTransaction, mongoose } from "@gokaido/database";
import { updateProfileSchema, rewardTransactionsQuerySchema } from "../schemas/user.schema.js";
import { expireDuePoints, getRewardsSummary } from "../services/rewards.js";
import { REFERRAL_BONUS_POINTS, REFERRAL_MIN_ORDER_VALUE } from "../utils/rewardPoints.js";

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid profile data" });
    return;
  }

  const { notifications, marketing, ...rest } = parsed.data;

  // Flattened into dot-notation $set so an omitted notification channel keeps
  // its existing value instead of the whole subdocument being replaced.
  const update: Record<string, unknown> = { ...rest };
  if (notifications?.whatsapp !== undefined) update["notifications.whatsapp"] = notifications.whatsapp;
  if (notifications?.sms !== undefined) update["notifications.sms"] = notifications.sms;
  if (notifications?.email !== undefined) update["notifications.email"] = notifications.email;
  if (marketing) {
    update["marketing.whatsapp"] = marketing.whatsapp;
    update["marketing.updatedAt"] = new Date();
    update["marketing.source"] = "settings";
  }

  if (Object.keys(update).length === 0) {
    res.status(400).json({ error: "No updatable fields provided" });
    return;
  }

  const user = await User.findByIdAndUpdate(
    req.user!.id,
    { $set: update },
    { new: true }
  ).select("-otp -otpExpiresAt");

  res.json({ user });
}

export async function getWishlist(req: Request, res: Response): Promise<void> {
  const user = (await User.findById(req.user!.id)
    .select("wishlist")
    .populate({
      path: "wishlist",
      select: "name slug images cardImage category subcategory variants isActive avgRating reviewCount",
    })
    .lean()) as { wishlist?: unknown[] } | null;

  res.json({ wishlist: user?.wishlist ?? [] });
}

/** Just the ids, for the hearts on product cards: every storefront visit by a logged-in customer asks for this. */
export async function getWishlistIds(req: Request, res: Response): Promise<void> {
  const user = (await User.findById(req.user!.id).select("wishlist").lean()) as { wishlist?: unknown[] } | null;
  res.json({ productIds: (user?.wishlist ?? []).map(String) });
}

export async function addToWishlist(req: Request, res: Response): Promise<void> {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  if (!(await Product.exists({ _id: productId, isActive: true }))) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  await User.findByIdAndUpdate(req.user!.id, { $addToSet: { wishlist: productId } });
  res.status(201).json({ success: true });
}

export async function removeFromWishlist(req: Request, res: Response): Promise<void> {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  await User.findByIdAndUpdate(req.user!.id, { $pull: { wishlist: productId } });
  res.json({ success: true });
}

export async function getRewardTransactions(req: Request, res: Response): Promise<void> {
  const parsed = rewardTransactionsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const { page, limit } = parsed.data;
  const userId = req.user!.id;
  await expireDuePoints({ userId });

  const [user, transactions, total] = await Promise.all([
    User.findById(userId).select("rewardPoints").lean() as Promise<{ rewardPoints: number } | null>,
    RewardTransaction.find({ user: userId })
      .select("-allocations")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    RewardTransaction.countDocuments({ user: userId }),
  ]);

  res.json({
    balance: user?.rewardPoints ?? 0,
    transactions,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

/** "Rahul Sharma" → "Rahul S." */
function maskName(name?: string): string | undefined {
  const parts = name?.trim().split(/\s+/).filter(Boolean);
  if (!parts?.length) return undefined;
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

// Balance, pending/expiring points, membership tier and the rule card.
export async function getRewards(req: Request, res: Response): Promise<void> {
  res.json(await getRewardsSummary(req.user!.id));
}

export async function getReferralDashboard(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;

  const [user, referrals] = await Promise.all([
    User.findById(userId).select("referralCode").lean() as Promise<{ referralCode?: string } | null>,
    Referral.find({ referrer: userId })
      .sort({ createdAt: -1 })
      .populate({ path: "referee", select: "name" })
      .lean(),
  ]);

  type PopulatedReferral = (typeof referrals)[number] & { referee?: { name?: string } };

  res.json({
    referralCode: user?.referralCode,
    totalReferrals: referrals.length,
    bonusPoints: REFERRAL_BONUS_POINTS,
    minOrderValue: REFERRAL_MIN_ORDER_VALUE,
    totalPointsEarned: referrals.reduce((sum, r) => sum + r.referrerPointsAwarded, 0),
    // Qualified = the friend paid, bonus is a pending batch until their order ships.
    pendingPoints: referrals.filter((r) => r.status === "qualified").length * REFERRAL_BONUS_POINTS,
    referrals: (referrals as PopulatedReferral[]).map((r) => ({
      // First name + last initial only: the referrer doesn't need the friend's full name.
      refereeName: maskName(r.referee?.name),
      status: r.status,
      pointsAwarded: r.referrerPointsAwarded,
      createdAt: r.createdAt,
    })),
  });
}
