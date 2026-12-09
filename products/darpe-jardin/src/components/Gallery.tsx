import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { gallery, type Photo } from "../data/content";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

export function Gallery() {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <section className="section section--tinted" id="trabajos" aria-labelledby="trabajos-title">
      <div className="container">
        <SectionHeading
          id="trabajos-title"
          eyebrow="Trabajos realizados"
          title="Nuestro trabajo habla por nosotros"
          lead="Jardines, palmeras y piscinas que cuidamos en la zona. Pulsa en cualquier foto para verla en grande."
        />
        <div className="gallery">
          {gallery.map((photo, i) => (
            <Reveal className="gallery__item" key={photo.src} delay={(i % 4) * 60}>
              <button type="button" onClick={() => setIndex(i)} aria-label={`Ampliar foto: ${photo.caption}`}>
                <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
                <span className="gallery__caption">
                  {photo.caption}
                  <Expand size={16} aria-hidden="true" />
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      {index !== null && <Lightbox photos={gallery} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />}
    </section>
  );
}

interface LightboxProps {
  photos: Photo[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

function Lightbox({ photos, index, onIndex, onClose }: LightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const photo = photos[index];
  const total = photos.length;

  const prev = useCallback(() => onIndex((index - 1 + total) % total), [index, total, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % total), [index, total, onIndex]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next]);

  if (!photo) return null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={photo.caption} onClick={onClose}>
      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Cerrar">
        <X size={26} />
      </button>
      <button
        type="button"
        className="lightbox__nav lightbox__nav--prev"
        onClick={(e) => {
          e.stopPropagation();
          prev();
        }}
        aria-label="Foto anterior"
      >
        <ChevronLeft size={30} />
      </button>
      <figure className="lightbox__figure" onClick={(e) => e.stopPropagation()}>
        <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
        <figcaption>
          {photo.caption}
          <span>
            {index + 1} / {total}
          </span>
        </figcaption>
      </figure>
      <button
        type="button"
        className="lightbox__nav lightbox__nav--next"
        onClick={(e) => {
          e.stopPropagation();
          next();
        }}
        aria-label="Foto siguiente"
      >
        <ChevronRight size={30} />
      </button>
    </div>
  );
}
