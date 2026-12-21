/** Validate and resolve YouTube / Vimeo links for film posters.
 *  Keep in step with parseVideoLink in the API (vendor-listing.validation.ts). */

export type VideoLinkInfo = {
  provider: "youtube" | "vimeo";
  id: string;
  /** Best-effort poster URL (YouTube only without a network call). */
  thumbnailUrl?: string;
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "m.youtube.com", "youtube-nocookie.com"]);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function parseVideoLink(raw: string): VideoLinkInfo | null {
  const url = raw.trim();
  if (!/^https?:\/\/.+/i.test(url)) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const parts = u.pathname.split("/").filter(Boolean);

    let ytId: string | null = null;
    if (host === "youtu.be") ytId = parts[0] ?? null;
    else if (YOUTUBE_HOSTS.has(host)) {
      ytId =
        u.pathname === "/watch"
          ? u.searchParams.get("v")
          : ["embed", "shorts", "live", "v"].includes(parts[0] ?? "")
            ? (parts[1] ?? null)
            : null;
    }
    if (ytId && YOUTUBE_ID.test(ytId)) {
      return { provider: "youtube", id: ytId, thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` };
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = parts.find((p) => /^\d{6,12}$/.test(p));
      if (id) return { provider: "vimeo", id };
    }
  } catch {
    return null;
  }
  return null;
}

export function isValidVideoLink(raw: string): boolean {
  return parseVideoLink(raw) != null;
}
