import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendGet, backendPost, visitorIpFromRequest } from "@/lib/backend";
import { VENDOR_SESSION_COOKIE, vendorSessionCookieOptions } from "@/lib/vendor-session";

type CoupleSessionValue = {
  sessionCookie: string;
  expiresInSeconds: number;
  account: unknown;
};

/** Shared BFF for POST /v1/auth/couple/{sign-in,sign-up,google}: sets the httpOnly session cookie. */
export async function coupleSessionRoute(
  request: Request,
  action: "sign-in" | "sign-up" | "google",
) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local demo login." } },
      { status: 400 },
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

  const keepSignedIn = body.keepSignedIn === true;
  const payload =
    action === "google"
      ? { credential: body.credential, keepSignedIn }
      : { email: body.email, password: body.password, keepSignedIn };
  const { status, body: result } = await backendPost<CoupleSessionValue>(
    `auth/couple/${action}`,
    payload,
    { forwardedFor: visitorIpFromRequest(request), timeoutMs: 20_000 },
  );
  if (!result.ok) {
    return NextResponse.json(result, { status });
  }

  const response = NextResponse.json({ ok: true, value: { account: result.value.account } });
  response.cookies.set(
    VENDOR_SESSION_COOKIE,
    result.value.sessionCookie,
    vendorSessionCookieOptions(keepSignedIn, result.value.expiresInSeconds),
  );
  return response;
}

/** Public Google OAuth client ID for the couple login, or null to hide the Google button. */
export async function coupleGoogleClientId(): Promise<string | null> {
  if (!isRemoteApi()) return null;
  try {
    const value = await backendGet<{ clientId: string | null }>("auth/couple/google-config");
    return value.clientId || null;
  } catch {
    return null;
  }
}
