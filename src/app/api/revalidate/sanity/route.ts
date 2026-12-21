import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { SANITY_TAG } from "@/lib/sanity";

function secretMatches(given: string | null): boolean {
  const expected = process.env.SANITY_REVALIDATE_SECRET?.trim();
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /api/revalidate/sanity — called by a Sanity webhook on publish,
 * unpublish or delete (SHR-14). Send `Authorization: Bearer <SANITY_REVALIDATE_SECRET>`.
 * Every Sanity read carries one tag, so the Journal pages and the sitemap
 * refresh on their next visit.
 */
export async function POST(request: Request) {
  const auth = request.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : null;
  if (!secretMatches(token)) {
    return NextResponse.json(
      { ok: false, error: { code: "unauthorized", message: "Wrong or missing secret." } },
      { status: 401 },
    );
  }
  revalidateTag(SANITY_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, value: { revalidated: true } });
}
