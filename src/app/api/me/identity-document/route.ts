import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost } from "@/lib/backend";
import { readVendorSessionCookie } from "@/lib/vendor-session";

/** POST /api/me/identity-document — re-upload after a rejection, or an invited vendor's first document. */
export async function POST(request: Request) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local document store." } },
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const { status, body: result } = await backendPost(
    "me/identity-document",
    body,
    { session, timeoutMs: 30_000 },
  );
  return NextResponse.json(result, { status });
}
