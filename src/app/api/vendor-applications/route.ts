import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";
import { VENDOR_SESSION_COOKIE, vendorSessionCookieOptions } from "@/lib/vendor-session";

type ApplicationValue = {
  sessionCookie: string;
  expiresAt: string;
  expiresInSeconds: number;
  account: unknown;
  reference: string;
};

/** POST /api/vendor-applications — submits the application and signs the vendor in. */
export async function POST(request: Request) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local application store." } },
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

  const { status, body: result } = await backendPost<ApplicationValue>(
    "vendor-applications",
    body,
    { forwardedFor: visitorIpFromRequest(request), timeoutMs: 30_000 },
  );

  if (!result.ok) {
    return NextResponse.json(result, { status });
  }

  const response = NextResponse.json({
    ok: true,
    value: {
      account: result.value.account,
      reference: result.value.reference,
    },
  });
  response.cookies.set(
    VENDOR_SESSION_COOKIE,
    result.value.sessionCookie,
    vendorSessionCookieOptions(true, result.value.expiresInSeconds),
  );
  return response;
}
