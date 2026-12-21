"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/media/Photo";
import type { CategoryWithCount } from "@/lib/api";
import { patchedHref, type ParamRecord } from "@/lib/url";

type Props = {
  pathname: string;
  params: ParamRecord;
  categories: CategoryWithCount[];
  activeCategory?: string;
};

/**
 * Horizontally scrolling 4:5 tiles for every category on the vendors directory.
 */
export function VendorsCategoryRail({
  pathname,
  params,
  categories,
  activeCategory,
}: Props) {
  const totalListed = categories.reduce((n, c) => n + c.count, 0);
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const sync = () =>
      setEdges({
        start: rail.scrollLeft <= 4,
        end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4,
      });
    sync();
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      rail.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [categories.length]);

  const scrollByPage = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (rail)
      rail.scrollBy({ left: dir * rail.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="ctiles-wrap">
      {!edges.start ? (
        <button
          type="button"
          className="ctnav prev"
          aria-label="Previous categories"
          onClick={() => scrollByPage(-1)}
        >
          ←
        </button>
      ) : null}
      {!edges.end ? (
        <button
          type="button"
          className="ctnav next"
          aria-label="More categories"
          onClick={() => scrollByPage(1)}
        >
          →
        </button>
      ) : null}
      <div
        className="ctiles"
        role="group"
        aria-label="Browse by category"
        ref={railRef}
      >
        <Link
          href={patchedHref(pathname, params, { category: null, show: null })}
          scroll={false}
          className="ct"
          aria-pressed={!activeCategory}
        >
          <span className="im relative block">
            <Image
              src="/ref/vendors-final/image-01.webp"
              alt=""
              fill
              sizes="160px"
              className="object-cover"
            />
          </span>
          <b>All vendors</b>
          <small>{totalListed} listed</small>
        </Link>

        {categories.map((cat) => {
          const href = patchedHref(pathname, params, {
            category: cat.slug,
            show: null,
          });
          const pressed = activeCategory === cat.slug;
          const label = cat.shortName || cat.name;
          return (
            <Link
              key={cat.slug}
              href={href}
              scroll={false}
              className="ct"
              aria-pressed={pressed}
            >
              <span className="im relative block">
                {cat.cover ? (
                  <Photo
                    photo={cat.cover}
                    mode="cover"
                    sizes="160px"
                    className="!absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <span className="ph" aria-hidden="true">
                    {label.slice(0, 1)}
                  </span>
                )}
              </span>
              <b>{label}</b>
              <small>
                {cat.count > 0 ? `${cat.count} listed` : "None listed yet"}
              </small>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
