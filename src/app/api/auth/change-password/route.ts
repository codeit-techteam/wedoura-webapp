import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost } from "@/lib/backend";
import {
  VENDOR_SESSION_COOKIE,
  readVendorSessionCookie,
  vendorSessionCookieOptions,
} from "@/lib/vendor-session";

type ChangePasswordValue = {
  sessionCookie: string;
  expiresInSeconds: number;
};

/** POST /api/auth/change-password — BFF. Replaces the session cookie with the fresh one. */
export async function POST(request: Request) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode cannot change passwords." } },
      { status: 400 },
    );
  }
  const session = await readVendorSessionCookie();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { code: "unauthorized", message: "Sign in required" } },
      { status: 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const { status, body: result } = await backendPost<ChangePasswordValue>(
    "auth/change-password",
    { currentPassword: body.currentPassword, newPassword: body.newPassword },
    { session, timeoutMs: 20_000 },
  );
  if (!result.ok) {
    return NextResponse.json(result, { status });
  }

  const response = NextResponse.json({ ok: true, value: { changed: true } });
  response.cookies.set(
    VENDOR_SESSION_COOKIE,
    result.value.sessionCookie,
    vendorSessionCookieOptions(false, result.value.expiresInSeconds),
  );
  return response;
}
