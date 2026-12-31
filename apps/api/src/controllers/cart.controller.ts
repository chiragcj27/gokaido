import type { Request, Response } from "express";
import { Cart, Product, mongoose, type ICartItem } from "@gokaido/database";
import { addItemSchema, updateItemSchema, mergeCartSchema, quoteCouponSchema, syncCartSchema } from "../schemas/cart.schema.js";
import { applyCouponSchema } from "../schemas/coupon.schema.js";
import { getEffectivePrice } from "../utils/pricing.js";
import { validateCoupon } from "../utils/coupon.js";
import type { LeanVariant } from "./product.controller.js";

const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type LeanProduct = {
  _id: mongoose.Types.ObjectId;
  name: string;
  images: string[];
  variants: LeanVariant[];
};

type LeanCart = {
  items: ICartItem[];
  appliedCoupon?: string;
  couponDiscount: number;
};

type OwnerFilter = { user: string } | { guestId: string };

function resolveOwnerFilter(req: Request): OwnerFilter | null {
  if (req.user) return { user: req.user.id };
  const guestId = req.header("x-guest-id")?.trim();
  if (guestId) return { guestId };
  return null;
}

function serializeCart(cart: LeanCart | null) {
  const items = cart?.items ?? [];
  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const couponDiscount = cart?.couponDiscount ?? 0;
  return {
    items,
    appliedCoupon: cart?.appliedCoupon,
    couponDiscount,
    subtotal,
    total: Math.max(subtotal - couponDiscount, 0),
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  };
}

// Item quantities/prices drive coupon eligibility and discount amount, so any
// change to the cart's contents invalidates a previously applied coupon —
// the customer re-applies it and gets a freshly validated discount. It also
// restarts the clock for the abandoned-bag reminder.
function contentsChanged(cart: { appliedCoupon?: string; couponDiscount: number; itemsChangedAt?: Date }): void {
  cart.itemsChangedAt = new Date();
  if (cart.appliedCoupon) {
    cart.appliedCoupon = undefined;
    cart.couponDiscount = 0;
  }
}

export async function getCart(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const cart = (await Cart.findOne(filter).lean()) as LeanCart | null;
  res.json({ cart: serializeCart(cart) });
}

export async function addItem(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const parsed = addItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }
  const { productId, variantSku, quantity, region } = parsed.data;

  const product = (await Product.findOne({ _id: productId, isActive: true }).lean()) as LeanProduct | null;
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const variant = product.variants.find((v) => v.sku === variantSku && v.isActive);
  if (!variant) {
    res.status(404).json({ error: "Variant not found" });
    return;
  }

  let cart = await Cart.findOne(filter);
  if (!cart) cart = new Cart({ ...filter, items: [] });

  const existing = cart.items.find(
    (i: ICartItem) => String(i.product) === productId && i.variantSku === variantSku
  );
  const desiredQty = (existing?.quantity ?? 0) + quantity;
  if (desiredQty > variant.stock) {
    res.status(400).json({ error: `Only ${variant.stock} in stock`, available: variant.stock });
    return;
  }

  const unitPrice = getEffectivePrice(variant, region);
  if (existing) {
    existing.quantity = desiredQty;
    existing.unitPrice = unitPrice;
  } else {
    cart.items.push({
      product: product._id,
      productName: product.name,
      variantSku: variant.sku,
      variantColor: variant.color,
      variantSize: variant.size,
      variantImage: variant.images[0] ?? product.images[0] ?? "",
      quantity,
      unitPrice,
    });
  }

  contentsChanged(cart);
  cart.expiresAt = new Date(Date.now() + CART_TTL_MS);
  await cart.save();

  res.json({ cart: serializeCart(cart.toObject()) });
}

export async function updateItemQuantity(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const parsed = updateItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Quantity must be between 0 and 20" });
    return;
  }

  const { productId, variantSku } = req.params as { productId: string; variantSku: string };
  const cart = await Cart.findOne(filter);
  if (!cart) {
    res.status(404).json({ error: "Cart not found" });
    return;
  }

  const index = cart.items.findIndex(
    (i: ICartItem) => String(i.product) === productId && i.variantSku === variantSku
  );
  if (index === -1) {
    res.status(404).json({ error: "Item not found in cart" });
    return;
  }

  const { quantity } = parsed.data;
  if (quantity === 0) {
    cart.items.splice(index, 1);
  } else {
    const product = (await Product.findOne({ _id: productId, isActive: true }).lean()) as LeanProduct | null;
    const variant = product?.variants.find((v) => v.sku === variantSku && v.isActive);
    if (!variant) {
      res.status(404).json({ error: "Variant no longer available" });
      return;
    }
    if (quantity > variant.stock) {
      res.status(400).json({ error: `Only ${variant.stock} in stock`, available: variant.stock });
      return;
    }
    cart.items[index]!.quantity = quantity;
  }

  contentsChanged(cart);
  cart.expiresAt = new Date(Date.now() + CART_TTL_MS);
  await cart.save();

  res.json({ cart: serializeCart(cart.toObject()) });
}

export async function removeItem(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const { productId, variantSku } = req.params as { productId: string; variantSku: string };
  const cart = await Cart.findOne(filter);
  if (!cart) {
    res.status(404).json({ error: "Cart not found" });
    return;
  }

  const index = cart.items.findIndex(
    (i: ICartItem) => String(i.product) === productId && i.variantSku === variantSku
  );
  if (index === -1) {
    res.status(404).json({ error: "Item not found in cart" });
    return;
  }

  cart.items.splice(index, 1);
  contentsChanged(cart);
  await cart.save();

  res.json({ cart: serializeCart(cart.toObject()) });
}

export async function clearCart(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const cart = (await Cart.findOneAndUpdate(
    filter,
    { $set: { items: [], couponDiscount: 0 }, $unset: { appliedCoupon: "" } },
    { new: true }
  ).lean()) as LeanCart | null;

  res.json({ cart: serializeCart(cart) });
}

export async function mergeGuestCart(req: Request, res: Response): Promise<void> {
  const parsed = mergeCartSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "guestId is required" });
    return;
  }
  const { guestId } = parsed.data;
  const userId = req.user!.id;

  const guestCart = await Cart.findOne({ guestId });
  if (!guestCart || guestCart.items.length === 0) {
    if (guestCart) await guestCart.deleteOne();
    const userCart = (await Cart.findOne({ user: userId }).lean()) as LeanCart | null;
    res.json({ cart: serializeCart(userCart) });
    return;
  }

  let userCart = await Cart.findOne({ user: userId });
  if (!userCart) userCart = new Cart({ user: userId, items: [] });

  const productIds = [...new Set(guestCart.items.map((i: ICartItem) => String(i.product)))];
  const products = (await Product.find({ _id: { $in: productIds } }).lean()) as unknown as LeanProduct[];
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  for (const guestItem of guestCart.items as ICartItem[]) {
    const product = productMap.get(String(guestItem.product));
    const variant = product?.variants.find((v) => v.sku === guestItem.variantSku && v.isActive);
    if (!variant) continue;

    const existing = userCart.items.find(
      (i: ICartItem) => String(i.product) === String(guestItem.product) && i.variantSku === guestItem.variantSku
    );
    const mergedQty = Math.min((existing?.quantity ?? 0) + guestItem.quantity, variant.stock);

    if (mergedQty <= 0) {
      if (existing) userCart.items.splice(userCart.items.indexOf(existing), 1);
      continue;
    }

    if (existing) {
      existing.quantity = mergedQty;
    } else {
      userCart.items.push({
        product: guestItem.product,
        productName: product!.name,
        variantSku: variant.sku,
        variantColor: variant.color,
        variantSize: variant.size,
        variantImage: guestItem.variantImage,
        quantity: mergedQty,
        unitPrice: variant.basePrice,
      });
    }
  }

  contentsChanged(userCart);
  userCart.expiresAt = new Date(Date.now() + CART_TTL_MS);
  await userCart.save();
  await guestCart.deleteOne();

  res.json({ cart: serializeCart(userCart.toObject()) });
}

export async function applyCoupon(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const parsed = applyCouponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Coupon code is required" });
    return;
  }

  const cart = await Cart.findOne(filter);
  if (!cart || cart.items.length === 0) {
    res.status(400).json({ error: "Your cart is empty" });
    return;
  }

  const result = await validateCoupon(
    parsed.data.code,
    req.user?.id,
    (cart.items as ICartItem[]).map((i) => ({
      product: String(i.product),
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    }))
  );

  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  cart.appliedCoupon = result.code;
  cart.couponDiscount = result.discount;
  await cart.save();

  res.json({ cart: serializeCart(cart.toObject()) });
}

export async function removeCoupon(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const cart = (await Cart.findOneAndUpdate(
    filter,
    { $set: { couponDiscount: 0 }, $unset: { appliedCoupon: "" } },
    { new: true }
  ).lean()) as LeanCart | null;

  res.json({ cart: serializeCart(cart) });
}

// The storefront's bag as cart lines at today's prices. Lines whose product or
// variant is gone are left out.
async function resolveLines(
  bag: { productId: string; variantSku: string; quantity: number }[]
): Promise<ICartItem[]> {
  const products = (await Product.find({
    _id: { $in: bag.map((i) => i.productId) },
    isActive: true,
  }).lean()) as unknown as LeanProduct[];
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const lines = new Map<string, ICartItem>();
  for (const { productId, variantSku, quantity } of bag) {
    const product = productMap.get(productId);
    const variant = product?.variants.find((v) => v.sku === variantSku && v.isActive);
    if (!product || !variant) continue;
    lines.set(variantSku, {
      product: product._id,
      productName: product.name,
      variantSku,
      variantColor: variant.color,
      variantSize: variant.size,
      variantImage: variant.images[0] ?? product.images[0] ?? "",
      quantity,
      unitPrice: getEffectivePrice(variant),
    });
  }
  return [...lines.values()];
}

// What a coupon is worth on the storefront's bag (which lives in localStorage),
// for the cart and checkout totals. Saves nothing: the code is applied to the
// server cart when the order is placed, and validated again there.
export async function quoteCoupon(req: Request, res: Response): Promise<void> {
  const parsed = quoteCouponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  const lines = await resolveLines(parsed.data.items);
  const result = await validateCoupon(
    parsed.data.code,
    req.user?.id,
    lines.map((i) => ({ product: String(i.product), quantity: i.quantity, unitPrice: i.unitPrice }))
  );
  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  res.json(result);
}

// Mirrors the storefront's bag (which lives in localStorage) for a logged-in
// customer, so it can be reminded about and reopened on another device.
// Stock isn't checked here; that happens when an order is placed. Lines whose
// product or variant is gone are left out. An unchanged bag is a no-op, so
// just reloading the site doesn't restart the reminder clock.
export async function syncCart(req: Request, res: Response): Promise<void> {
  const parsed = syncCartSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  const items = await resolveLines(parsed.data.items);

  const user = req.user!.id;
  const cart = (await Cart.findOne({ user })) ?? new Cart({ user, items: [] });
  const signature = (list: ICartItem[]) => list.map((i) => `${i.variantSku}:${i.quantity}`).sort().join("|");
  if (signature(cart.items) !== signature(items)) {
    cart.items = items;
    contentsChanged(cart);
  }
  cart.expiresAt = new Date(Date.now() + CART_TTL_MS);
  await cart.save();

  res.json({ itemCount: items.length });
}

// The saved bag in the shape the storefront keeps its own lines in.
export async function getSavedCart(req: Request, res: Response): Promise<void> {
  const cart = (await Cart.findOne({ user: req.user!.id }).lean()) as LeanCart | null;
  const products = (await Product.find({
    _id: { $in: (cart?.items ?? []).map((i) => i.product) },
    isActive: true,
  }).lean()) as unknown as (LeanProduct & { slug: string; category: string; subcategory?: string })[];
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  res.json({
    items: (cart?.items ?? []).flatMap((item) => {
      const product = productMap.get(String(item.product));
      const variant = product?.variants.find((v) => v.sku === item.variantSku && v.isActive);
      if (!product || !variant) return [];
      return {
        id: item.variantSku,
        productId: String(product._id),
        productSlug: product.slug,
        name: product.name,
        category: (product.subcategory ?? product.category).replace(/-/g, " "),
        imageSrc: variant.images[0] ?? product.images[0] ?? "",
        size: variant.size,
        color: variant.color,
        quantity: item.quantity,
        price: getEffectivePrice(variant),
      };
    }),
  });
}
