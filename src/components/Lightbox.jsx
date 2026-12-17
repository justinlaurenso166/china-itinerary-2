import { useCallback, useEffect, useState } from "react";
import Icon from "./Icon";

/**
 * Lightbox pratinjau foto.
 * items: [{ src, caption }]; navigasi panah / klik gambar / Esc untuk tutup.
 */
export default function Lightbox({
  items = [],
  startIndex = 0,
  title,
  onClose,
}) {
  const [index, setIndex] = useState(startIndex);
  const n = items.length;

  const prev = useCallback(() => setIndex((i) => (i - 1 + n) % n), [n]);
  const next = useCallback(() => setIndex((i) => (i + 1) % n), [n]);

  useEffect(() => {
    if (!n) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [n, onClose, prev, next]);

  if (!n) return null;
  const item = items[index];

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau foto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="lightbox-close"
        onClick={onClose}
        aria-label="Tutup pratinjau"
      >
        <Icon name="x" size={18} />
      </button>

      {n > 1 && (
        <button
          type="button"
          className="lightbox-nav prev"
          onClick={prev}
          aria-label="Foto sebelumnya"
        >
          ‹
        </button>
      )}

      <figure className="lightbox-figure">
        <img
          src={item.src}
          alt={item.caption || title || "Foto"}
          onClick={n > 1 ? next : undefined}
        />
        <figcaption>
          <span>{item.caption || title || "Foto"}</span>
          {n > 1 && (
            <span className="lightbox-count">
              {index + 1} / {n}
            </span>
          )}
        </figcaption>
      </figure>

      {n > 1 && (
        <button
          type="button"
          className="lightbox-nav next"
          onClick={next}
          aria-label="Foto berikutnya"
        >
          ›
        </button>
      )}
    </div>
  );
}
