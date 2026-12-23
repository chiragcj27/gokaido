import { z } from "zod";
import { dateRangeQuerySchema } from "./dateRange.schema.js";

// Filters shared by the admin customer list and its Excel export. The date
// range filters on signup date.
export const adminCustomerFilterSchema = dateRangeQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
});

export const adminCustomerListQuerySchema = adminCustomerFilterSchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const customerRewardTransactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Manual points change. Positive adds a batch (expires like a purchase),
// negative deducts soonest-expiring first. `reason` is shown to the customer.
export const rewardAdjustmentSchema = z.object({
  points: z
    .number()
    .int("Points must be a whole number")
    .refine((n) => n !== 0, "Points can't be zero")
    .refine((n) => Math.abs(n) <= 100_000, "At most 100,000 points at a time"),
  reason: z.string().trim().min(3, "Add a reason (at least 3 characters)").max(200),
});
