"use client";

import { useEffect, useState } from "react";
import { getDocumentObjectUrl, isIdbDocumentUrl } from "@/lib/document-store";

/** Displayable URLs for member photos, in order. Sample-mode `idb:` keys become object URLs. */
export function useMemberPhotoUrls(photos: { url: string; order: number }[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    const revoked: string[] = [];
    let cancelled = false;
    (async () => {
      const next: string[] = [];
      for (const photo of [...photos].sort((a, b) => a.order - b.order)) {
        if (!isIdbDocumentUrl(photo.url)) {
          if (photo.url) next.push(photo.url);
          continue;
        }
        const obj = await getDocumentObjectUrl(photo.url);
        if (obj) {
          next.push(obj);
          revoked.push(obj);
        }
      }
      if (!cancelled) setUrls(next);
    })();
    return () => {
      cancelled = true;
      revoked.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [photos]);

  return urls;
}
