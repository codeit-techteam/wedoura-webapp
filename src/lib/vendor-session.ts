import { cookies } from "next/headers";
import type { VendorMe } from "@/lib/vendor-me";

export type { VendorMe };

/** Website-only session cookie. The browser never reads this value. */
export const VENDOR_SESSION_COOKIE = "wedoura_session";

export async function readVendorSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  const value = store.get(VENDOR_SESSION_COOKIE)?.value?.trim();
  return value || undefined;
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
