/**
 * Read-only access to the Wedoura Sanity dataset (the Journal, decision D-35).
 * Server-side only: queries go to the public CDN API,
 * so the dataset must be public and no token is needed. Every fetch carries the
 * SANITY_TAG cache tag, which /api/revalidate/sanity clears on publish.
 */

const API_VERSION = "2025-02-19";

export const SANITY_TAG = "sanity";

type SanityConfig = { projectId: string; dataset: string };

function sanityConfig(): SanityConfig | null {
  const projectId = process.env.SANITY_PROJECT_ID?.trim();
  if (!projectId) return null;
  return { projectId, dataset: process.env.SANITY_DATASET?.trim() || "production" };
}

/** True when SANITY_PROJECT_ID is set; Journal articles then come from Sanity. */
export function isSanityConfigured(): boolean {
  return sanityConfig() !== null;
}

export async function sanityQuery<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  const config = sanityConfig();
  if (!config) throw new Error("SANITY_PROJECT_ID is not set");
  const url = new URL(
    `https://${config.projectId}.apicdn.sanity.io/v${API_VERSION}/data/query/${config.dataset}`,
  );
  url.searchParams.set("query", query);
  url.searchParams.set("perspective", "published");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(`$${key}`, JSON.stringify(value));
  }
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { tags: [SANITY_TAG], revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Sanity query failed with HTTP ${res.status}`);
  const body = (await res.json()) as { result: T };
  return body.result;
}
