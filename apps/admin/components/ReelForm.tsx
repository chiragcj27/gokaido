"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "../lib/api";
import type { Reel } from "../lib/types";
import ProductPicker, { type PickedProduct } from "./ProductPicker";
import ImageUpload from "./ImageUpload";
import VideoUpload from "./VideoUpload";

interface Props {
  reel: Reel | null;
  onDone: () => void;
  onCancel: () => void;
}

export default function ReelForm({ reel, onDone, onCancel }: Props) {
  const isEdit = reel !== null;
  const [title, setTitle] = useState(reel?.title ?? "");
  const [videoUrl, setVideoUrl] = useState(reel?.videoUrl ?? "");
  const [posterUrl, setPosterUrl] = useState(reel?.posterUrl ?? "");
  const [instagramUrl, setInstagramUrl] = useState(reel?.instagramUrl ?? "");
  const [product, setProduct] = useState<PickedProduct | null>(null);
  // The reel stores only the product id; fetch its name/image for the picker's card.
  const [productLoading, setProductLoading] = useState(Boolean(reel?.product));
  const [sortOrder, setSortOrder] = useState(reel ? String(reel.sortOrder) : "0");
  const [isActive, setIsActive] = useState(reel?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!reel?.product) return;
    const id = reel.product;
    api
      .get<{ products: PickedProduct[] }>(`/api/products/admin/lookup?id=${encodeURIComponent(id)}`)
      // A product deleted since keeps its id on the reel; show the id rather than dropping the link silently.
      .then((res) => setProduct(res.products[0] ?? { _id: id, name: "Deleted product", slug: id, image: null, isActive: false }))
      .catch(() => setError("Couldn't load this reel's product"))
      .finally(() => setProductLoading(false));
  }, [reel?.product]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!videoUrl && !instagramUrl) {
      setError("Add an Instagram link, an uploaded video, or both");
      return;
    }
    setError(null);
    setSaving(true);

    // "" is sent explicitly for cleared optionals so the API unsets them.
    const payload = {
      title,
      videoUrl,
      posterUrl,
      instagramUrl,
      product: product?._id ?? "",
      sortOrder: Number(sortOrder) || 0,
      isActive,
    };

    try {
      if (isEdit) await api.patch(`/api/reels/${reel._id}`, payload);
      else await api.post("/api/reels", payload);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save reel");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit}>
      <div className="page-header">
        <h1>{isEdit ? `Edit ${reel.title}` : "New reel"}</h1>
        <button type="button" className="link-button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="full-width">
        {productLoading ? (
          <p className="form-hint">Loading featured product…</p>
        ) : (
          <ProductPicker
            label="Featured product (optional)"
            value={product}
            onChange={setProduct}
            clearable
            placeholder="Search by product name, slug or SKU — leave empty for video only"
          />
        )}
        <p className="form-hint">
          Shown as the small card on the reel (image, name, price). Uses the product&apos;s card image — an inactive
          product is left off until it&apos;s live again.
        </p>
      </div>

      <div className="form-grid">
        <label>
          Title (admin only)
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          <p className="form-hint">A label to recognise this reel in the list — not shown on the website.</p>
        </label>
        <label>
          Instagram reel link
          <input
            type="url"
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            placeholder="https://www.instagram.com/reel/…"
          />
          <p className="form-hint">
            Link to the specific reel (…/reel/XXXX/). Clicking the card opens it on Instagram. If you don&apos;t upload
            a video below, the site shows Instagram&apos;s own embed of this reel instead (public reels only).
          </p>
        </label>
        <label>
          Display order
          <input type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          <p className="form-hint">Lower numbers appear first in the carousel.</p>
        </label>
        <label>
          <span>
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Show on website
          </span>
        </label>
      </div>

      <label>
        Reel video (optional)
        <VideoUpload purpose="reel" value={videoUrl} onChange={setVideoUrl} />
        <p className="form-hint">
          Recommended for the polished look: it autoplays full-bleed like the design. Vertical (9:16) mp4/webm — use
          the original export (or download from Instagram) and compress to a few MB. Without it, the Instagram embed
          is used, which shows Instagram&apos;s header and doesn&apos;t autoplay.
        </p>
      </label>

      <label>
        Poster image (optional)
        <ImageUpload purpose="reel" value={posterUrl} onChange={setPosterUrl} />
        <p className="form-hint">Still frame shown before the video loads and on the side cards. Only used with an uploaded video.</p>
      </label>

      <button type="submit" disabled={saving}>
        {saving ? "Saving…" : isEdit ? "Save changes" : "Create reel"}
      </button>
    </form>
  );
}
