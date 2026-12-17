/**
 * Server-only Nest /v1 base URL (e.g. http://127.0.0.1:5000/v1).
 * Empty / unset → website keeps using local sample data.
 * Never expose to the browser (no NEXT_PUBLIC_).
 */
export function getApiUrl(): string | undefined {
  const raw = process.env.API_URL?.trim();
  if (!raw) return undefined;
  return raw.replace(/\/+$/, "");
}

/** True when public vendor/home/forms reads should hit Nest. */
export function isRemoteApi(): boolean {
  return Boolean(getApiUrl());
}

/**
 * Shared secret sent as X-Wedoura-Server on server-side API calls only.
 * Must match the API's WEBSITE_SERVER_KEY. Never send from the browser.
 */
export function getWebsiteServerKey(): string | undefined {
  const key = process.env.WEBSITE_SERVER_KEY?.trim();
  return key || undefined;
}
