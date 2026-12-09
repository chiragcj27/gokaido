import { z } from "zod";
import { isOwnPublicUrl } from "../services/s3.js";

// Every field optional — admin can set/clear the video independently of the
// poster/background (e.g. swap the video, keep the same poster).
const ownUrl = z.string().url().refine(isOwnPublicUrl, "Must be an uploaded asset URL");

export const updateHomepageSettingsSchema = z.object({
  heroVideoUrl: z.union([ownUrl, z.literal("")]).optional(),
  heroVideoPosterUrl: z.union([ownUrl, z.literal("")]).optional(),
  heroMobileVideoUrl: z.union([ownUrl, z.literal("")]).optional(),
  heroBackgroundImageUrl: z.union([ownUrl, z.literal("")]).optional(),
  heroMobileBackgroundImageUrl: z.union([ownUrl, z.literal("")]).optional(),
  // One image per product tile in the hero's white card. Capped at 3 — the
  // headline only has room for that many before the card crowds the words.
  heroShowcaseImages: z.array(ownUrl).max(3).optional(),
  trendingSearches: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        answer: z.string().trim().min(1).max(2000),
      })
    )
    .max(30)
    .optional(),
  // External links, not uploaded assets — any absolute URL (https:, mailto:, wa.me…).
  playStoreUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
  appStoreUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
  beyondTheMedalUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
  // Stored digits-only with country code, the form wa.me links need. Admin can type it any way
  // ("+91 98202 22848", "098202-22848"); a bare 10-digit number is taken as Indian.
  whatsappNumber: z
    .string()
    .transform((v) => {
      const digits = v.replace(/\D/g, "").replace(/^0+/, "");
      return digits.length === 10 ? `91${digits}` : digits;
    })
    .refine((v) => v === "" || /^\d{11,15}$/.test(v), "WhatsApp number must include the country code, e.g. +91 98765 43210")
    .optional(),
  whatsappMessage: z.string().trim().max(500).optional(),
});
