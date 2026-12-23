import { NextResponse } from "next/server";
import { listWeddings } from "@/lib/api";

/** Same as the couple shortlist limit on the API. */
const MAX_SLUGS = 300;

/** GET /api/weddings/by-slugs?slugs=a,b,c — the saved page's shortlisted
 *  stories (see docs/api-contract.md, GET /v1/real-weddings?slugs=). */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("slugs") ?? "";
  const slugs = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SLUGS);
  if (slugs.length === 0) return NextResponse.json({ weddings: [] });
  try {
    const page = await listWeddings({ slugs, limit: MAX_SLUGS });
    return NextResponse.json({ weddings: page.items });
  } catch {
    return NextResponse.json({ weddings: [] }, { status: 502 });
  }
}
