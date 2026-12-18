import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";
import { VENDOR_SESSION_COOKIE, vendorSessionCookieOptions } from "@/lib/vendor-session";

type SignInValue = {
  sessionCookie: string;
  expiresAt: string;
  expiresInSeconds: number;
  account: unknown;
};

/** POST /api/auth/vendor/sign-in — BFF. Sets the httpOnly session cookie. */
export async function POST(request: Request) {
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
  const { status, body: result } = await backendPost<SignInValue>(
    "auth/vendor/sign-in",
    {
      email: body.email,
      password: body.password,
      keepSignedIn,
    },
    { forwardedFor: visitorIpFromRequest(request), timeoutMs: 20_000 },
  );

  if (!result.ok) {
    return NextResponse.json(result, { status });
  }

  const response = NextResponse.json({
    ok: true,
    value: { account: result.value.account },
  });
  response.cookies.set(
    VENDOR_SESSION_COOKIE,
    result.value.sessionCookie,
    vendorSessionCookieOptions(keepSignedIn, result.value.expiresInSeconds),
  );
  return response;
}
