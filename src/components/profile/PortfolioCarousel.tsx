"use client";

import { useId, useRef, useState } from "react";
import { Badge360 } from "@/components/media/Badge360";
import { Photo } from "@/components/media/Photo";
import { PhotoViewer } from "@/components/motion/PhotoViewer";
import type { Photo as PhotoData } from "@/data/types";

type Props = {
  photos: PhotoData[];
};

/**
 * Horizontal portfolio rail from the vendor-profile reference. Opens the
 * shared PhotoViewer (which renders equirectangular photos as interactive
 * 360° spheres).
 */
export function PortfolioCarousel({ photos }: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const prefix = useId();

  function scrollBy(dir: -1 | 1) {
    const el = railRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".vp-car-ph");
    const step = card ? card.offsetWidth + 24 : el.clientWidth * 0.7;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }

  if (photos.length === 0) return null;

  return (
    <>
      <div className="vp-car" ref={railRef} tabIndex={0} aria-label="Portfolio highlights">
        {photos.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            className="vp-car-ph"
            onClick={() => setIndex(i)}
            aria-label={
              photo.projection === "equirectangular" ? `Open 360° view: ${photo.alt}` : `Open ${photo.alt}`
            }
          >
            {photo.projection === "equirectangular" && <Badge360 />}
            <Photo photo={photo} mode="cover" sizes="(min-width: 56.25rem) 22vw, 46vw" className="absolute inset-0" />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="vp-ctrl">
          <button type="button" onClick={() => scrollBy(-1)}>
            ← Previous
          </button>
          <button type="button" onClick={() => scrollBy(1)}>
            Next →
          </button>
        </div>
      )}
      <PhotoViewer photos={photos} index={index} onChange={setIndex} onClose={() => setIndex(null)} layoutPrefix={prefix} />
    </>
  );
}
