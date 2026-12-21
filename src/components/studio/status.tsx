"use client";

import type { ListingStatus } from "@/data/types";
import { cn } from "@/lib/cn";

export const STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  changes_requested: "Changes requested",
  published: "Published",
  unpublished: "Unpublished",
};

/** Plain-words explanation shown on the overview. */
export const STATUS_EXPLANATION: Record<ListingStatus, string> = {
  draft: "Only you can see this profile. Publish it from Profile → Business whenever you like.",
  in_review: "Your profile is not live yet. Publish it from Profile → Business; no review is needed.",
  changes_requested: "Wedoura left a note on your profile (below). Make the edits you agree with, then publish it from Profile → Business.",
  published: "Your profile is live. Every change you make, including new photos and films, appears straight away.",
  unpublished: "Your profile is off the public site. Publish it again from Profile → Business, or write to us if this is unexpected.",
};

export function StatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  return (
    <span
      className={cn(
        "label inline-flex items-center gap-2 border px-3 py-1.5",
        status === "published" ? "border-ink text-ink" : "border-line text-mute",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          status === "published" ? "bg-ink" : status === "changes_requested" ? "bg-gold" : "bg-line",
        )}
      />
      {STATUS_LABEL[status]}
    </span>
  );
}
