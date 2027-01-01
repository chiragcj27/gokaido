"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";

const ZOOM = 2.5;
const SWIPE_PX = 50;

interface Props {
  images: string[];
  alt: string;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-screen, uncropped view of the product photos. Click or tap magnifies at that point: a mouse
 * then pans by moving, a finger by dragging (plain scrolling). Esc closes, arrows or a swipe step.
 */
export default function ImageZoom({ images, alt, index, onIndexChange, onClose }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  /** Where to zoom in, as fractions of the frame; null = not zoomed. */
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const zoomed = origin !== null;
  const count = images.length;
  const src = images[index];

  const step = (direction: 1 | -1) => {
    setOrigin(null);
    onIndexChange((index + direction + count) % count);
  };

  // Scrolling to the same fraction on both axes keeps the clicked point under the pointer.
  const panTo = (x: number, y: number) => {
    const frame = frameRef.current;
    if (!frame) return;
    frame.scrollLeft = x * (frame.scrollWidth - frame.clientWidth);
    frame.scrollTop = y * (frame.scrollHeight - frame.clientHeight);
  };

  useLayoutEffect(() => {
    if (origin) panTo(origin.x, origin.y);
  }, [origin]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && count > 1) step(-1);
      if (event.key === "ArrowRight" && count > 1) step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const fractions = (clientX: number, clientY: number) => {
    const box = frameRef.current!.getBoundingClientRect();
    return { x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height };
  };

  const handleClick = (event: MouseEvent) => {
    if (zoomed) setOrigin(null);
    // detail 0 = activated from the keyboard, which has no position.
    else setOrigin(event.detail === 0 ? { x: 0.5, y: 0.5 } : fractions(event.clientX, event.clientY));
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!zoomed || event.pointerType !== "mouse") return;
    const { x, y } = fractions(event.clientX, event.clientY);
    panTo(x, y);
  };

  const roundButton =
    "absolute z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-paper hover:bg-black/80";

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${alt} photos`} className="fixed inset-0 z-100 bg-ink">
      <div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current =
            !zoomed && event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start || count < 2) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? -1 : 1);
        }}
        className="h-full w-full overflow-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={handleClick}
          aria-label={zoomed ? "Zoom out" : "Zoom in"}
          style={{ width: `${(zoomed ? ZOOM : 1) * 100}%`, height: `${(zoomed ? ZOOM : 1) * 100}%` }}
          className={`relative block border-0 bg-transparent p-0 ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        >
          <Image
            key={src}
            src={src}
            alt={`${alt}, photo ${index + 1}`}
            fill
            // A sharper file is fetched only once zoomed in.
            sizes={zoomed ? "250vw" : "100vw"}
            className="object-contain"
            unoptimized={src.endsWith(".svg")}
          />
        </button>
      </div>

      <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={`${roundButton} top-4 right-4`}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {count > 1 && (
        <>
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              onClick={() => step(direction)}
              aria-label={direction === -1 ? "Previous photo" : "Next photo"}
              className={`${roundButton} top-1/2 -translate-y-1/2 ${direction === -1 ? "left-4" : "right-4"}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path
                  d={direction === -1 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ))}
          <span className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 font-sans text-xs text-paper">
            {index + 1} / {count}
          </span>
        </>
      )}
    </div>,
    document.body,
  );
}
