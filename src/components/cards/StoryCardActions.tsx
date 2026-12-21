"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { SaveButton } from "@/components/ui/SaveButton";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format-count";
import { absoluteUrl } from "@/lib/site-config";
import { toggleWeddingLike, useWeddingLikeCount, useWeddingLiked } from "@/lib/wedding-likes";

type Props = {
  slug: string;
  title: string;
  likeCount: number;
  className?: string;
};

/**
 * Moodboard bookmark, public like count, and share (WhatsApp + system share /
 * copy) for real-wedding cards.
 */
export function StoryCardActions({ slug, title, likeCount: baseCount, className }: Props) {
  const liked = useWeddingLiked(slug);
  const count = useWeddingLikeCount(slug, baseCount);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const url = absoluteUrl(`/real-weddings/${slug}`);

  useEffect(() => {
    if (!shareOpen) return;
    function onDoc(e: MouseEvent) {
      if (root.current && !root.current.contains(e.target as Node)) setShareOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setShareOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [shareOpen]);

  async function shareNative() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
        setShareOpen(false);
        return;
      } catch {
        /* cancelled */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  }

  function shareWhatsApp() {
    const href = `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`;
    window.open(href, "_blank", "noopener,noreferrer");
    setShareOpen(false);
  }

  return (
    <div
      ref={root}
      className={cn("absolute top-2 right-2 z-10 flex flex-col items-end gap-1.5", className)}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <SaveButton slug={slug} name={title} kind="story" className="rounded-full bg-ink/35 p-2 backdrop-blur-sm" />

      <button
        type="button"
        onClick={() => toggleWeddingLike(slug)}
        aria-pressed={liked}
        aria-label={liked ? `Unlike ${title}` : `Like ${title}`}
        className={cn(
          "tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink/35 px-2.5 py-1.5 text-white backdrop-blur-sm transition-chrome",
          liked ? "opacity-100" : "opacity-90 hover:opacity-100",
        )}
      >
        <Icon name="heart" size={18} className={liked ? "fill-current" : ""} />
        {count > 0 ? (
          <span className="font-sans text-[11px] font-medium tracking-wide tabular-nums">{formatCount(count)}</span>
        ) : null}
      </button>

      <div className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={shareOpen}
          aria-controls={menuId}
          aria-label={`Share ${title}`}
          onClick={() => setShareOpen((v) => !v)}
          className="tap inline-flex size-11 items-center justify-center rounded-full bg-ink/35 text-white backdrop-blur-sm opacity-90 transition-chrome hover:opacity-100"
        >
          <Icon name="share" size={18} />
        </button>
        {shareOpen ? (
          <div
            id={menuId}
            role="menu"
            className="absolute top-full right-0 z-20 mt-1.5 min-w-[10.5rem] border border-line bg-white py-1 text-ink shadow-none"
          >
            <button
              type="button"
              role="menuitem"
              className="tap flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left font-sans text-[13px] hover:bg-sand"
              onClick={shareWhatsApp}
            >
              <Icon name="whatsapp" size={18} />
              WhatsApp
            </button>
            <button
              type="button"
              role="menuitem"
              className="tap flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left font-sans text-[13px] hover:bg-sand"
              onClick={shareNative}
            >
              <Icon name="share" size={18} />
              {copied ? "Link copied" : "Share or copy"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
