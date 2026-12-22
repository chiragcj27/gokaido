"use client";

import { useState } from "react";
import { api, ApiError } from "../lib/api";
import type { Review, ReviewStatus } from "../lib/types";
import MultiImageUpload from "./MultiImageUpload";
import ProductPicker, { type PickedProduct } from "./ProductPicker";

interface Props {
  /** Edit this review; omitted = create a new one. */
  review?: Review;
  onDone: () => void;
  onCancel: () => void;
}

const STATUS_LABELS: Record<ReviewStatus, string> = {
  approved: "Published",
  pending: "Pending (hidden)",
  rejected: "Rejected (hidden)",
};

export default function ReviewForm({ review, onDone, onCancel }: Props) {
  const editing = Boolean(review);
  // A customer's own review has an account behind it: its shown name is the public name they chose.
  const isCustomerReview = Boolean(review?.user);
  const accountName =
    review && typeof review.user === "object" && review.user ? (review.user.name ?? review.user.mobile) : "";

  // Editing keeps the review's product (it can't move to another one); the populated name/slug is
  // enough for the picker's read-only card.
  const [product, setProduct] = useState<PickedProduct | null>(() => {
    if (!review) return null;
    const p = review.product;
    return typeof p === "string"
      ? { _id: p, name: p, slug: "", image: null, isActive: true }
      : { _id: p._id, name: p.name, slug: p.slug, image: null, isActive: true };
  });
  const [name, setName] = useState(review ? (isCustomerReview ? (review.displayName ?? "") : (review.guestName ?? "")) : "");
  const [rating, setRating] = useState(String(review?.rating ?? 5));
  const [title, setTitle] = useState(review?.title ?? "");
  const [body, setBody] = useState(review?.body ?? "");
  const [mediaUrls, setMediaUrls] = useState<string[]>(review?.mediaUrls ?? []);
  const [isVerifiedPurchase, setIsVerifiedPurchase] = useState(review?.isVerifiedPurchase ?? false);
  const [status, setStatus] = useState<ReviewStatus>(review?.status ?? "approved");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!product) {
      setError("Search for and pick the product this review is for.");
      return;
    }
    if (!isCustomerReview && !name.trim()) {
      setError("Reviewer name is required.");
      return;
    }
    if (mediaUrls.length > 6) {
      setError("A review can have at most 6 photos/videos.");
      return;
    }

    const fields = {
      rating: Number(rating),
      title: title.trim(),
      body: body.trim(),
      mediaUrls,
      isVerifiedPurchase,
      status,
    };

    setSaving(true);
    try {
      if (review) {
        await api.patch(`/api/admin/reviews/${review._id}`, {
          ...fields,
          ...(isCustomerReview ? { displayName: name.trim() } : { guestName: name.trim() }),
        });
      } else {
        await api.post("/api/admin/reviews", {
          ...fields,
          product: product._id,
          guestName: name.trim(),
          title: fields.title || undefined,
          body: fields.body || undefined,
        });
      }
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save review");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit}>
      <div className="page-header">
        <h1>{editing ? "Edit review" : "New review"}</h1>
        <button type="button" className="link-button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <p className="form-hint">
        {editing && isCustomerReview
          ? `Written by a customer (${accountName}) on the website. Edits change what shoppers see — keep their words unless something has to go.`
          : "Publish a review collected outside the website (phone, WhatsApp, in person). Customers write their own from the product page once their order is delivered; those arrive here as Pending."}
      </p>

      {error && <p className="form-error">{error}</p>}

      <ProductPicker label="Product" value={product} onChange={setProduct} disabled={editing} />

      <div className="form-grid">
        <label>
          {isCustomerReview ? "Public name (blank = account name)" : "Reviewer name"}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isCustomerReview ? accountName : undefined}
            required={!isCustomerReview}
          />
        </label>
        <label>
          Rating
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} star{n === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus)}>
            {(Object.keys(STATUS_LABELS) as ReviewStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>
      </div>

      <label className="full-width">
        Review text
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={3000} />
      </label>

      <label className="full-width">
        Photos &amp; videos (up to 6 — shown in the product page&apos;s photo strip)
        <MultiImageUpload purpose="review" values={mediaUrls} onChange={setMediaUrls} allowVideo />
      </label>

      <div className="checkbox-row">
        <label>
          <input
            type="checkbox"
            checked={isVerifiedPurchase}
            onChange={(e) => setIsVerifiedPurchase(e.target.checked)}
          />
          Show &ldquo;Verified Buyer&rdquo;
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : editing ? "Save changes" : status === "approved" ? "Publish review" : "Create review"}
        </button>
      </div>
    </form>
  );
}
