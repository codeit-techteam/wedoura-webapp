import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { VendorMe } from "@/lib/vendor-me";

export type { VendorMe };

/** Website-only session cookie. The browser never reads this value. */
export const VENDOR_SESSION_COOKIE = "wedoura_session";

/**
 * Remembers "Keep me signed in" (a browser never sends a cookie's lifetime
 * back), so a fresh session after a password change keeps the same length.
 */
const KEEP_SIGNED_IN_COOKIE = "wedoura_keep";

export async function readVendorSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  const value = store.get(VENDOR_SESSION_COOKIE)?.value?.trim();
  return value || undefined;
}

export async function readKeepSignedIn(): Promise<boolean> {
  const store = await cookies();
  return store.get(KEEP_SIGNED_IN_COOKIE)?.value === "1";
}

export function vendorSessionCookieOptions(keepSignedIn: boolean, expiresInSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(keepSignedIn ? { maxAge: Math.max(1, expiresInSeconds) } : {}),
  };
}

export function setSessionCookies(
  response: NextResponse,
  sessionCookie: string,
  keepSignedIn: boolean,
  expiresInSeconds: number,
) {
  const options = vendorSessionCookieOptions(keepSignedIn, expiresInSeconds);
  response.cookies.set(VENDOR_SESSION_COOKIE, sessionCookie, options);
  if (keepSignedIn) response.cookies.set(KEEP_SIGNED_IN_COOKIE, "1", options);
  else response.cookies.set(KEEP_SIGNED_IN_COOKIE, "", { ...options, maxAge: 0 });
}

export function clearSessionCookies(response: NextResponse) {
  const options = { ...vendorSessionCookieOptions(false, 0), maxAge: 0 };
  response.cookies.set(VENDOR_SESSION_COOKIE, "", options);
  response.cookies.set(KEEP_SIGNED_IN_COOKIE, "", options);
}
