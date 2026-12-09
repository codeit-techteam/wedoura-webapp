"use client";

import { useSyncExternalStore } from "react";

/**
 * Per-device likes for real weddings. The public total is
 * `baseLikeCount + (liked locally ? 1 : 0)` until a backend exists.
 */
const KEY = "wedoura:wedding-likes";
const EVENT = "wedoura:wedding-likes-change";
const EMPTY: ReadonlySet<string> = new Set();

let cacheRaw: string | null = null;
let cache: ReadonlySet<string> = EMPTY;

function parse(raw: string | null): ReadonlySet<string> {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value)
      ? new Set(value.filter((v): v is string => typeof v === "string"))
      : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): ReadonlySet<string> {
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

function getServerSnapshot(): ReadonlySet<string> {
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

function write(next: ReadonlySet<string>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    /* private mode or quota */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useLikedWeddings(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useWeddingLiked(slug: string): boolean {
  return useLikedWeddings().has(slug);
}

/** Display total: sample base + this device’s like (once). */
export function useWeddingLikeCount(slug: string, baseCount: number): number {
  const liked = useWeddingLiked(slug);
  return Math.max(0, baseCount + (liked ? 1 : 0));
}

export function toggleWeddingLike(slug: string) {
  const current = getSnapshot();
  const next = new Set(current);
  if (next.has(slug)) next.delete(slug);
  else next.add(slug);
  write(next);
}
