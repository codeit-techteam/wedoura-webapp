import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";

/** POST /api/uploads/identity — signed PUT links for the private ID bucket. */
export async function POST(request: Request) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode stores files in the browser." } },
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

  const { status, body: result } = await backendPost(
    "uploads/identity",
    { files: body.files },
    { forwardedFor: visitorIpFromRequest(request), timeoutMs: 20_000 },
  );
  return NextResponse.json(result, { status });
}
