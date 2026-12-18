import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendSessionGet } from "@/lib/backend";
import type { VendorMe } from "@/lib/vendor-me";
import { readVendorSessionCookie } from "@/lib/vendor-session";

/** GET /api/auth/me — reads the website cookie and calls GET /v1/me. */
export async function GET() {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local session." } },
      { status: 400 },
    );
  }

  const session = await readVendorSessionCookie();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { code: "unauthorized", message: "Sign in required." } },
      { status: 401 },
    );
  }

  const { status, body } = await backendSessionGet<VendorMe>("me", session);
  return NextResponse.json(body, { status });
}
