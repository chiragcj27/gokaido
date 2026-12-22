"use client";

import { useState } from "react";
import { uploadImage, ApiError } from "../lib/api";

interface Props {
  purpose: string;
  values: string[];
  onChange: (urls: string[]) => void;
  compact?: boolean;
  /** Show a ← button to move a photo earlier — for forms where order matters (first = cover). */
  reorderable?: boolean;
  /** Also accept MP4/WebM videos (only for purposes whose API rule allows them, e.g. `review`). */
  allowVideo?: boolean;
}

const isVideoUrl = (url: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(url);

export default function MultiImageUpload({ purpose, values, onChange, compact, reorderable, allowVideo }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setError(null);
    setUploading(true);
    try {
      const uploaded = await Promise.all(files.map((file) => uploadImage(file, purpose)));
      onChange([...values, ...uploaded.map((u) => u.publicUrl)]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  }

  function removeAt(index: number) {
    onChange(values.filter((_, i) => i !== index));
  }

  function moveEarlier(index: number) {
    const next = [...values];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onChange(next);
  }

  return (
    <div className={`image-upload ${compact ? "image-upload-compact" : ""}`}>
      {values.map((url, i) => (
        <div key={url} className="image-upload-item">
          {isVideoUrl(url) ? (
            <video src={`${url}#t=0.1`} muted preload="metadata" className={compact ? "thumb" : "image-upload-preview"} />
          ) : (
            <img src={url} alt="" className={compact ? "thumb" : "image-upload-preview"} />
          )}
          {reorderable && i > 0 && (
            <button type="button" className="link-button image-upload-move" title="Move earlier" onClick={() => moveEarlier(i)}>
              ←
            </button>
          )}
          <button type="button" className="link-button" onClick={() => removeAt(i)}>
            ×
          </button>
        </div>
      ))}
      <input
        type="file"
        accept={`image/png,image/jpeg,image/webp${allowVideo ? ",video/mp4,video/webm" : ""}`}
        multiple
        onChange={handleFiles}
        disabled={uploading}
      />
      {uploading && <span>Uploading…</span>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
