"use client";

/* eslint-disable @next/next/no-img-element -- product thumbnails are arbitrary S3 URLs */

// Type-to-search product picker for forms that pick one product (a dropdown of every product
// doesn't scale). Searches name, slug and SKU via the admin-only GET /api/products/admin/lookup;
// shows recently updated products on focus. Keyboard: ↑/↓ to move, Enter to pick, Esc to close.

import { useEffect, useId, useRef, useState } from "react";
import { api } from "../lib/api";

export interface PickedProduct {
  _id: string;
  name: string;
  slug: string;
  sport?: string;
  category?: string;
  image: string | null;
  isActive: boolean;
}

interface Props {
  label: string;
  value: PickedProduct | null;
  onChange: (product: PickedProduct | null) => void;
  disabled?: boolean;
  /** Optional field: show "Remove" to clear the pick. */
  clearable?: boolean;
  /** Placeholder for the search box (e.g. what an empty value means). */
  placeholder?: string;
}

export default function ProductPicker({ label, value, onChange, disabled, clearable, placeholder }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedProduct[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Debounced lookup; a stale response (slower than a newer one) is dropped.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get<{ products: PickedProduct[] }>(`/api/products/admin/lookup?q=${encodeURIComponent(query.trim())}`)
        .then((res) => {
          if (cancelled) return;
          setResults(res.products);
          setActive(0);
          setError(null);
        })
        .catch(() => !cancelled && setError("Couldn't search products."))
        .finally(() => !cancelled && setLoading(false));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const pick = (product: PickedProduct) => {
    onChange(product);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      // Never submit the surrounding form from the search box.
      event.preventDefault();
      if (open && results[active]) pick(results[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const meta = (p: PickedProduct) => [p.sport, p.category].filter(Boolean).join(" · ");

  if (value && !open) {
    return (
      <div className="product-picker">
        <span className="field-label">{label}</span>
        <div className="product-picker-selected">
          {value.image ? <img src={value.image} alt="" className="thumb" /> : <span className="thumb product-picker-noimg" />}
          <span className="product-picker-text">
            <strong>{value.name}</strong>
            <span>
              {meta(value) || value.slug}
              {!value.isActive && <span className="pill pill-warning product-picker-pill">inactive</span>}
            </span>
          </span>
          {!disabled && (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setOpen(true);
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
            >
              Change
            </button>
          )}
          {!disabled && clearable && (
            <button type="button" className="link-button" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
    );
  }

  const listId = `${id}-list`;
  return (
    <div className="product-picker" ref={boxRef}>
      <label htmlFor={`${id}-input`} className="field-label">
        {label}
      </label>
      <input
        id={`${id}-input`}
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
        placeholder={placeholder ?? "Search by product name, slug or SKU…"}
        value={query}
        disabled={disabled}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul id={listId} role="listbox" className="product-picker-list">
          {!query.trim() && results.length > 0 && <li className="product-picker-hint">Recently updated</li>}
          {results.map((p, i) => (
            <li
              key={p._id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`product-picker-option${i === active ? " is-active" : ""}`}
              onMouseEnter={() => setActive(i)}
              // mousedown, not click: fires before the input loses focus.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(p);
              }}
            >
              {p.image ? <img src={p.image} alt="" className="thumb" /> : <span className="thumb product-picker-noimg" />}
              <span className="product-picker-text">
                <strong>{p.name}</strong>
                <span>
                  {meta(p) || p.slug}
                  {!p.isActive && <span className="pill pill-warning product-picker-pill">inactive</span>}
                </span>
              </span>
            </li>
          ))}
          {!loading && !error && results.length === 0 && (
            <li className="product-picker-hint">No products match “{query.trim()}”.</li>
          )}
          {loading && results.length === 0 && <li className="product-picker-hint">Searching…</li>}
          {error && <li className="product-picker-hint form-error">{error}</li>}
        </ul>
      )}
      {value && (
        <button type="button" className="link-button product-picker-cancel" onClick={() => setOpen(false)}>
          Keep {value.name}
        </button>
      )}
    </div>
  );
}
