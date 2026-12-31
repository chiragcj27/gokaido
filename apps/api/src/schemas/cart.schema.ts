import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product id");

export const addItemSchema = z.object({
  productId: objectIdSchema,
  variantSku: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
  region: z.string().trim().optional(),
});

export const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(20),
});

// The storefront's whole bag. Quantities above the per-line cap are clamped:
// this is a copy for later, not an order.
export const syncCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectIdSchema,
        variantSku: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).transform((n) => Math.min(n, 20)),
      })
    )
    .max(50),
});

// Prices a coupon against the storefront's bag without touching the server cart.
export const quoteCouponSchema = syncCartSchema.extend({
  code: z.string().trim().min(1, "Coupon code is required").max(50, "Invalid coupon code"),
});

export const mergeCartSchema = z.object({
  guestId: z.string().trim().min(1),
});
