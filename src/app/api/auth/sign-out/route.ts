import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost } from "@/lib/backend";
import { VENDOR_SESSION_COOKIE, readVendorSessionCookie } from "@/lib/vendor-session";

/** POST /api/auth/sign-out — revokes the API session and deletes the cookie. */
export async function POST() {
  const session = await readVendorSessionCookie();
  if (isRemoteApi() && session) {
    await backendPost("auth/sign-out", {}, { session, timeoutMs: 15_000 });
  }

  const response = NextResponse.json({ ok: true, value: { signedOut: true } });
  response.cookies.set(VENDOR_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
