"use client";

import { useMemo, useSyncExternalStore } from "react";
import { isRemoteCoupleSignedIn } from "@/lib/couple-auth";

/**
 * The moodboard (formerly “Saved”), kept on the device in localStorage and,
 * for a signed-in couple on the live site, saved to the account too (COUP-09).
 * Slugs only; /moodboards resolves them through the api. Key kept as
 * `wedoura:saved` so existing device data is not lost. Shared across tabs
 * via the storage event.
 */
const KEY = "wedoura:saved";
const EVENT = "wedoura:saved-change";
const EMPTY: readonly string[] = [];

let cacheRaw: string | null = null;
let cache: readonly string[] = EMPTY;

function parse(raw: string | null): readonly string[] {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v) => typeof v === "string") : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): readonly string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = parse(raw);
  }
  return cache;
}

function getServerSnapshot(): readonly string[] {
  return EMPTY;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function write(next: readonly string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode or quota: the moodboard is a convenience, not critical */
  }
  window.dispatchEvent(new Event(EVENT));
}

export type SavedKind = "vendor" | "story";

/** Stories are stored with a "story:" prefix; bare entries are vendors. */
function keyFor(slug: string, kind: SavedKind): string {
  return kind === "story" ? `story:${slug}` : slug;
}

export function useSaved(): readonly string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Memoised on the snapshot: callers put these lists in effect dependencies. */
export function useSavedVendors(): readonly string[] {
  const saved = useSaved();
  return useMemo(() => saved.filter((s) => !s.startsWith("story:")), [saved]);
}

export function useSavedStories(): readonly string[] {
  const saved = useSaved();
  return useMemo(
    () => saved.filter((s) => s.startsWith("story:")).map((s) => s.slice("story:".length)),
    [saved],
  );
}

export function useSavedCount(): number {
  return useSaved().length;
}

export function toggleSaved(slug: string, kind: SavedKind = "vendor") {
  const key = keyFor(slug, kind);
  const current = getSnapshot();
  const saved = !current.includes(key);
  write(saved ? [...current, key] : current.filter((s) => s !== key));
  if (isRemoteCoupleSignedIn()) {
    void fetch("/api/me/couple/shortlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, saved }),
    }).catch(() => {});
  }
}

/** Empties the device list (on sign-out of a live couple account). */
export function clearSaved() {
  write(EMPTY);
}

/**
 * D-07: on sign-in the device shortlist joins the account's (POST
 * /v1/me/couple/shortlist/merge) and the device then shows the merged list.
 */
export async function mergeSavedIntoAccount(): Promise<void> {
  try {
    const res = await fetch("/api/me/couple/shortlist/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: [...getSnapshot()] }),
    });
    const data = (await res.json()) as { ok: boolean; value?: { shortlist: string[] } };
    if (data.ok && data.value) write(data.value.shortlist);
  } catch {
    /* the device list stays as it was */
  }
}
