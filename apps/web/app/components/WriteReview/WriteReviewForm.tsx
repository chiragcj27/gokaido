"use client";

// "How was the item?" — the customer's review form (route /products/{slug}/review). The API only
// takes reviews of delivered orders, so the page first asks which order (if any) this customer can
// review the product from, and only shows the form when there is one.

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiRequestError, useAuth } from "../../lib/auth/authStore";

const MAX_FILES = 6;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

type Eligibility =
  | { state: "checking" }
  | { state: "eligible"; orderId: string }
  | { state: "ineligible"; reason: "not_purchased" | "not_delivered" | "already_reviewed" }
  | { state: "error"; message: string };

interface Upload {
  id: string;
  kind: "image" | "video";
  preview: string;
  status: "uploading" | "done" | "error";
  url?: string;
}

const INELIGIBLE_COPY: Record<"not_purchased" | "not_delivered" | "already_reviewed", string> = {
  not_purchased: "Only customers who bought this product can review it.",
  not_delivered: "You can review this product once your order has been delivered.",
  already_reviewed: "You've already reviewed this product. Thank you!",
};

const labelClass = "font-heading text-sm font-semibold text-paper";
const inputClass =
  "w-full rounded-md border-0 bg-paper px-3 font-sans text-sm text-ink placeholder:text-[#8b8b8b] focus:outline-2 focus:outline-offset-2 focus:outline-gold";

function Star({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="h-8 w-8 lg:h-9 lg:w-9" aria-hidden="true">
      <path
        d="M10 1.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L10 14.7l-5.2 2.8 1-5.8L1.5 7.6l5.9-.8z"
        fill={filled ? "#f7f2e3" : "none"}
        stroke="#f7f2e3"
        strokeOpacity={filled ? 1 : 0.5}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 8h3l2-2h6l2 2h3v11H4z" fill="#6b6b6b" />
      <circle cx="12" cy="13.5" r="3.4" fill="#f4f6f5" />
      <circle cx="12" cy="13.5" r="2" fill="#6b6b6b" />
      <path d="M19 2v5M16.5 4.5h5" stroke="#6b6b6b" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export interface WriteReviewFormProps {
  product: { id: string; slug: string; name: string; image?: string };
  /** From "Leave a Rating" on an order: review from that order specifically. */
  orderId?: string;
}

export default function WriteReviewForm({ product, orderId }: WriteReviewFormProps) {
  const { status, user, authFetch } = useAuth();
  const [eligibility, setEligibility] = useState<Eligibility>({ state: "checking" });
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const productHref = `/products/${product.slug}`;
  const reviewPath = `${productHref}/review${orderId ? `?order=${orderId}` : ""}`;

  useEffect(() => {
    if (user?.name) setName((current) => current || user.name!);
  }, [user?.name]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const query = new URLSearchParams({ product: product.id, ...(orderId && { order: orderId }) });
    authFetch<{ eligible: boolean; orderId: string | null; reason: "not_purchased" | "not_delivered" | "already_reviewed" | null }>(
      `/reviews/eligibility?${query}`,
    )
      .then((res) =>
        setEligibility(
          res.eligible && res.orderId
            ? { state: "eligible", orderId: res.orderId }
            : { state: "ineligible", reason: res.reason ?? "not_purchased" },
        ),
      )
      .catch((err) =>
        setEligibility({
          state: "error",
          message: err instanceof ApiRequestError ? err.message : "Couldn't check your orders. Please try again.",
        }),
      );
  }, [status, authFetch, product.id, orderId]);

  // Revoke object-URL previews when the page goes away.
  const uploadsRef = useRef(uploads);
  uploadsRef.current = uploads;
  useEffect(() => () => uploadsRef.current.forEach((u) => URL.revokeObjectURL(u.preview)), []);

  const uploadFile = async (file: File, id: string) => {
    try {
      const { uploadUrl, publicUrl } = await authFetch<{ uploadUrl: string; publicUrl: string }>("/uploads/presign", {
        method: "POST",
        body: JSON.stringify({ purpose: "review", fileName: file.name, contentType: file.type }),
      });
      const put = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) throw new Error(`Upload failed (${put.status})`);
      setUploads((list) => list.map((u) => (u.id === id ? { ...u, status: "done", url: publicUrl } : u)));
    } catch {
      setUploads((list) => list.map((u) => (u.id === id ? { ...u, status: "error" } : u)));
    }
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const room = MAX_FILES - uploads.length;
    const accepted: { file: File; upload: Upload }[] = [];
    for (const file of Array.from(files)) {
      const isImage = IMAGE_TYPES.includes(file.type);
      const isVideo = VIDEO_TYPES.includes(file.type);
      if (!isImage && !isVideo) {
        setError("Photos must be JPG, PNG or WebP, and videos MP4 or WebM.");
        continue;
      }
      if (file.size > (isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) {
        setError(isImage ? "Photos can be up to 10 MB each." : "Videos can be up to 50 MB each.");
        continue;
      }
      if (accepted.length >= room) {
        setError(`You can add up to ${MAX_FILES} photos or videos.`);
        break;
      }
      accepted.push({
        file,
        upload: {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          kind: isImage ? "image" : "video",
          preview: URL.createObjectURL(file),
          status: "uploading",
        },
      });
    }
    if (accepted.length === 0) return;
    setUploads((list) => [...list, ...accepted.map((a) => a.upload)]);
    accepted.forEach(({ file, upload }) => void uploadFile(file, upload.id));
  };

  const removeUpload = (id: string) => {
    setUploads((list) => {
      const gone = list.find((u) => u.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return list.filter((u) => u.id !== id);
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (eligibility.state !== "eligible") return;
    if (!rating) return setError("Tap a star to rate the item.");
    if (!title.trim()) return setError("Give your review a title.");
    if (!name.trim()) return setError("Tell us the name to show with your review.");
    if (uploads.some((u) => u.status === "uploading")) return setError("Wait for your photos to finish uploading.");
    if (uploads.some((u) => u.status === "error")) return setError("Some photos didn't upload. Remove them and try again.");

    setBusy(true);
    setError(null);
    try {
      await authFetch("/reviews", {
        method: "POST",
        body: JSON.stringify({
          product: product.id,
          order: eligibility.orderId,
          rating,
          title: title.trim(),
          body: body.trim() || undefined,
          displayName: name.trim(),
          mediaUrls: uploads.map((u) => u.url!),
        }),
      });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Couldn't submit your review. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <div className="flex items-center gap-4">
      {product.image && (
        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded bg-[#1a1a1a]">
          <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />
        </span>
      )}
      <div className="flex flex-col">
        <h1 className="m-0 font-heading text-lg font-semibold text-paper lg:text-xl">How was the item?</h1>
        <span className="font-heading text-sm font-medium text-paper/85">{product.name}</span>
      </div>
    </div>
  );

  const shell = (children: React.ReactNode) => (
    <section className="mx-auto flex w-full max-w-[1180px] flex-col gap-6">
      {header}
      {children}
    </section>
  );

  const notice = (text: string, action?: React.ReactNode) =>
    shell(
      <div className="flex flex-col items-start gap-5 rounded-md border border-white/15 bg-[#111] p-6">
        <p className="m-0 font-sans text-base text-paper/85">{text}</p>
        {action ?? (
          <Link href={productHref} className="font-heading text-sm font-semibold text-paper underline underline-offset-4">
            Back to the product
          </Link>
        )}
      </div>,
    );

  if (status === "loading") return shell(<p className="m-0 font-sans text-sm text-paper/50">Loading…</p>);
  if (status === "guest") {
    return notice(
      "Log in with the mobile number you ordered with to review this product.",
      <Link
        href={`/account?next=${encodeURIComponent(reviewPath)}`}
        className="flex h-11 items-center rounded-full bg-[#c8102e] px-8 font-heading text-sm font-bold text-paper uppercase hover:opacity-90"
      >
        Log in
      </Link>,
    );
  }
  if (done) return notice("Thanks for your review! It will appear on the product page once our team has checked it.");
  if (eligibility.state === "checking") return shell(<p className="m-0 font-sans text-sm text-paper/50">Loading…</p>);
  if (eligibility.state === "error") return notice(eligibility.message);
  if (eligibility.state === "ineligible") return notice(INELIGIBLE_COPY[eligibility.reason]);

  const shown = hover || rating;

  return shell(
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div role="radiogroup" aria-label="Rating" className="-mt-1 flex gap-0.5" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            className="cursor-pointer border-0 bg-transparent p-0"
          >
            <Star filled={n <= shown} />
          </button>
        ))}
      </div>

      <label className="-mt-3 flex flex-col gap-2">
        <span className={labelClass}>Write a review</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={3000}
          rows={4}
          placeholder="What should other customers know?"
          className={`${inputClass} min-h-28 resize-y py-2.5`}
        />
      </label>

      <div className="mt-6 flex flex-col gap-2">
        <span className={labelClass} id="review-media-label">
          Share a video or photo
        </span>
        <input
          ref={fileInput}
          type="file"
          accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")}
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {uploads.length < MAX_FILES && (
          <button
            type="button"
            aria-labelledby="review-media-label"
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            className="flex h-28 w-full cursor-pointer items-center justify-center rounded-sm border-0 bg-[#f4f6f5] transition-colors hover:bg-[#e8ebe9]"
          >
            <CameraIcon />
          </button>
        )}
        {uploads.length > 0 && (
          <ul className="m-0 mt-1 flex list-none flex-wrap gap-2.5 p-0">
            {uploads.map((u) => (
              <li key={u.id} className="relative h-20 w-20 overflow-hidden rounded-sm bg-[#1a1a1a]">
                {u.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local object-URL preview
                  <img src={u.preview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <video src={u.preview} muted playsInline className="h-full w-full object-cover" />
                )}
                {u.status !== "done" && (
                  <span
                    className={`absolute inset-0 flex items-center justify-center p-1 text-center font-sans text-[11px] font-medium ${u.status === "error" ? "bg-[#c8102e]/80 text-paper" : "bg-black/55 text-paper"}`}
                  >
                    {u.status === "error" ? "Upload failed" : "Uploading…"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeUpload(u.id)}
                  aria-label="Remove"
                  className="absolute top-1 right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-0 bg-black/70 text-paper"
                >
                  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
        <span className="font-sans text-xs text-paper/50">
          Up to {MAX_FILES} files · photos (JPG, PNG, WebP) up to 10 MB, videos (MP4, WebM) up to 50 MB
        </span>
      </div>

      <label className="flex flex-col gap-2">
        <span className={labelClass}>
          Title your review <span className="font-normal text-paper/70">(required)</span>
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          placeholder="What's most important to know?"
          className={`${inputClass} h-9`}
        />
      </label>

      <label className="mt-4 flex flex-col gap-2">
        <span className={labelClass}>
          What&apos;s your public name? <span className="font-normal text-paper/70">(required)</span>
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoComplete="name"
          className={`${inputClass} h-9`}
        />
      </label>

      {error && (
        <p role="alert" className="m-0 font-sans text-sm text-[#ff6b6b]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-4 flex h-13 w-full cursor-pointer items-center justify-center self-end rounded-full border-0 bg-[#c8102e] font-heading text-lg font-bold tracking-[0.02em] text-paper uppercase transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 sm:w-48"
      >
        {busy ? "Submitting…" : "Submit"}
      </button>
    </form>,
  );
}
