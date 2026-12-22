"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../../../lib/api";
import type { Review, ReviewStatus } from "../../../lib/types";
import ReviewForm from "../../../components/ReviewForm";

const FILTERS: (ReviewStatus | "all")[] = ["pending", "approved", "rejected", "all"];

function reviewerLabel(review: Review): string {
  if (review.guestName) return review.guestName;
  const account = typeof review.user === "object" && review.user ? (review.user.name ?? review.user.mobile) : null;
  // A storefront review shows under the public name the customer typed; keep the account visible for moderation.
  if (review.displayName) return account && account !== review.displayName ? `${review.displayName} (${account})` : review.displayName;
  return account ?? "—";
}

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(url);

function productLabel(product: Review["product"]): string {
  return typeof product === "string" ? product : product.name;
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<ReviewStatus | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Review | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ reviews: Review[] }>(`/api/admin/reviews?status=${filter}&limit=100`);
      setReviews(res.reviews);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleApprove(review: Review) {
    await api.patch(`/api/admin/reviews/${review._id}/approve`);
    load();
  }

  async function handleDelete(review: Review) {
    if (!window.confirm("Delete this review permanently? It disappears from the product page.")) return;
    try {
      await api.delete(`/api/admin/reviews/${review._id}`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete review");
    }
  }

  async function handleReject(review: Review) {
    const reason = window.prompt("Reason for rejecting this review (optional):") ?? undefined;
    await api.patch(`/api/admin/reviews/${review._id}/reject`, { reason });
    load();
  }

  if (editing) {
    return (
      <ReviewForm
        review={editing}
        onDone={() => {
          setEditing(null);
          load();
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  if (creating) {
    return (
      <ReviewForm
        onDone={() => {
          setCreating(false);
          load();
        }}
        onCancel={() => setCreating(false)}
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Reviews</h1>
        <button type="button" onClick={() => setCreating(true)}>
          Publish a review
        </button>
      </div>

      <div className="form-grid">
        <label>
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value as ReviewStatus | "all")}>
            {FILTERS.map((f) => (
              <option key={f} value={f}>
                {f === "approved" ? "published" : f}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Reviewer</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Verified</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r._id}>
                  <td>{productLabel(r.product)}</td>
                  <td>{reviewerLabel(r)}</td>
                  <td className="mono">{r.rating} / 5</td>
                  <td>
                    {r.title && <strong>{r.title}</strong>}
                    {r.body && <div>{r.body}</div>}
                    {r.mediaUrls?.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                        {r.mediaUrls.map((url) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer" title="Open full size">
                            {isVideo(url) ? (
                              <video src={`${url}#t=0.1`} muted preload="metadata" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 4 }} />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={url} alt="" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 4 }} />
                            )}
                          </a>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>{r.isVerifiedPurchase ? "Yes" : "No"}</td>
                  <td>
                    <span
                      className={`pill ${
                        r.status === "approved"
                          ? "pill-active"
                          : r.status === "rejected"
                            ? "pill-danger"
                            : "pill-warning"
                      }`}
                    >
                      {r.status === "approved" ? "published" : r.status}
                    </span>
                  </td>
                  <td className="row-actions">
                    {r.status !== "approved" && (
                      <button type="button" onClick={() => handleApprove(r)}>
                        Publish
                      </button>
                    )}
                    {r.status !== "rejected" && (
                      <button type="button" onClick={() => handleReject(r)}>
                        Reject
                      </button>
                    )}
                    <button type="button" onClick={() => setEditing(r)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(r)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    No reviews here yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
