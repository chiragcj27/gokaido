import { z } from "zod";
import { isOwnPublicUrl } from "../services/s3.js";

const assetUrlSchema = z.string().url().refine(isOwnPublicUrl, "Must be an uploaded asset URL");

export const sportSchema = z.enum(["karate", "taekwondo", "kickboxing", "boxing", "mma"]);
export const productTypeSchema = z.enum(["uniform", "equipment"]);
export const sortSchema = z.enum([
  "newest",
  "price_asc",
  "price_desc",
  "rating",
  "bestselling",
  "relevance",
]);

// `z.coerce.boolean()` treats any non-empty string (including "false") as
// true, so query-string flags are parsed explicitly.
const queryBoolean = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

export const productListQuerySchema = z.object({
  sport: sportSchema.optional(),
  category: z.string().trim().optional(),
  subcategory: z.string().trim().optional(),
  productType: productTypeSchema.optional(),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  search: z.string().trim().min(1).optional(),
  // false = take `search` literally: skip the LLM that infers filters like
  // "under 1500" from it (the storefront's "search without these filters").
  interpret: queryBoolean.optional(),
  // Comma-separated product slugs (the storefront's "recently viewed").
  slugs: z
    .string()
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20))
    .optional(),
  sort: sortSchema.default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  region: z.string().trim().optional(),
  featured: queryBoolean.optional(),
  newArrival: queryBoolean.optional(),
  bestseller: queryBoolean.optional(),
  // Only honored for admin/superadmin callers — see listProducts. Public
  // listings always see active-only regardless of this value.
  status: z.enum(["active", "inactive", "all"]).optional(),
});

export const productSuggestQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
});

export const productDetailQuerySchema = z.object({
  region: z.string().trim().optional(),
});

// No `.default()` on optional fields here: this schema backs both create (full
// document, where Mongoose's own schema defaults apply to omitted keys) and
// update (`.partial()` in updateProductSchema below), where a default would
// otherwise clobber an existing value the request simply didn't mention.
const variantInputSchema = z
  .object({
    sku: z.string().trim().min(1),
    color: z.string().trim().min(1),
    size: z.string().trim().min(1),
    stock: z.coerce.number().int().min(0).optional(),
    basePrice: z.coerce.number().min(0),
    mrp: z.coerce.number().min(0).optional(),
    regionPrices: z.record(z.string(), z.coerce.number().min(0)).optional(),
    images: z.array(assetUrlSchema).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.mrp === undefined || v.mrp >= v.basePrice, {
    message: "MRP can't be lower than the selling price",
    path: ["mrp"],
  });

export const protectionStatSchema = z.object({
  heading: z.string().trim().min(1, "Protection stat heading is required"),
  subheading: z.string().trim().optional().default(""),
  percent: z.coerce.number().min(0).max(100).optional(),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase, alphanumeric, hyphen-separated"),
  sport: sportSchema,
  category: z.string().trim().min(1),
  subcategory: z.string().trim().optional(),
  productType: productTypeSchema,

  description: z.string().trim().optional(),
  images: z.array(assetUrlSchema).optional(),
  cardImage: assetUrlSchema.optional(),
  competitorImage: assetUrlSchema.optional(),
  videos: z.array(assetUrlSchema).optional(),
  tags: z.array(z.string()).optional(),

  variants: z.array(variantInputSchema).min(1, "At least one variant is required"),
  certifications: z.array(z.string()).optional(),

  fabric: z.string().trim().optional(),
  fabricCare: z.string().trim().optional(),
  qualityFeatures: z.string().trim().optional(),
  benefit: z.string().trim().optional(),

  ageGroup: z.string().trim().optional(),
  skillLevel: z.string().trim().optional(),
  soldAs: z.string().trim().optional(),
  protectionDescription: z.string().trim().optional(),
  protectionStats: z.array(protectionStatSchema).max(3, "At most 3 protection stats").optional(),
  materialAndPadding: z.string().trim().optional(),
  hygieneAndMaintenance: z.string().trim().optional(),
  replacementInterval: z.string().trim().optional(),
  safetyOutcome: z.string().trim().optional(),
  legalDisclaimer: z.string().trim().optional(),

  metaTitle: z.string().trim().optional(),
  metaDescription: z.string().trim().optional(),

  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isBestseller: z.boolean().optional(),

  // Reward gift: redeemable for points (1 point = ₹1 of the variant's price).
  gift: z
    .object({
      enabled: z.boolean(),
      minTier: z.enum(["prime", "elite", "gold"]).default("prime"),
    })
    .optional(),
});

export const updateProductSchema = createProductSchema.partial();
