import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";

/** POST /api/auth/forgot-password — always succeeds when the API is connected. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  if (!isRemoteApi()) {
    return NextResponse.json({ ok: true, value: { sent: true } });
  }

  const { status, body: result } = await backendPost<{ sent: true }>(
    "auth/forgot-password",
    { email: body.email },
    { forwardedFor: visitorIpFromRequest(request), timeoutMs: 20_000 },
  );
  if (!result.ok) {
    return NextResponse.json(result, { status });
  }
  return NextResponse.json({ ok: true, value: { sent: true } });
}
