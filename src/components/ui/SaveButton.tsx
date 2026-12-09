"use client";

import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { toggleSaved, useSaved, type SavedKind } from "@/lib/saved";

type Props = {
  slug: string;
  name: string;
  kind?: SavedKind;
  /** white sits on photographs; ink on plain backgrounds. */
  tone?: "white" | "ink";
  className?: string;
  /** Show the word next to the icon (profile action bar). */
  withLabel?: boolean;
};

/** The one moodboard pin. Backed by the shared moodboard store. */
export function SaveButton({ slug, name, kind = "vendor", tone = "white", className, withLabel = false }: Props) {
  const saved = useSaved();
  const isSaved = saved.includes(kind === "story" ? `story:${slug}` : slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(slug, kind);
      }}
      aria-label={isSaved ? `Remove ${name} from moodboard` : `Save ${name} to moodboard`}
      aria-pressed={isSaved}
      className={cn(
        "tap inline-flex items-center justify-center gap-2 transition-chrome",
        tone === "white" ? "text-white" : "text-ink",
        isSaved ? "opacity-100" : "opacity-80 hover:opacity-100",
        className,
      )}
    >
      <Icon name="bookmark" size={22} className={isSaved ? "fill-current" : ""} />
      {withLabel && <span className="label">{isSaved ? "On moodboard" : "Save"}</span>}
    </button>
  );
}
