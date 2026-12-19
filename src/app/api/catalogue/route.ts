import { NextResponse } from "next/server";
import { listAllCategories, listAllCities } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Server-side BFF endpoint exposing live categories and cities to Client Components
 * (e.g. Vendor Studio Business Details) so they always read from API_URL when configured.
 */
export async function GET() {
  const [categories, cities] = await Promise.all([
    listAllCategories(),
    listAllCities(),
  ]);
  return NextResponse.json({ categories, cities });
}
