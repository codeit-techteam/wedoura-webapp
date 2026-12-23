import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";

/** POST /api/planning-requests — BFF for Nest POST /v1/planning-requests. */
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

  if (isRemoteApi()) {
    const { status, body: result } = await backendPost("planning-requests", body, {
      forwardedFor: visitorIpFromRequest(request),
    });
    return NextResponse.json(result, { status });
  }

  const honeypot =
    String(body.honeypot ?? body.company ?? body.website_url ?? body._hp ?? "").trim();
  if (honeypot) {
    return NextResponse.json({ ok: true, value: { id: "accepted" } });
  }

  const name = String(body.name ?? "").trim();
  if (name.length < 2) {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Please add your name." } },
      { status: 400 },
    );
  }

  // Sample mode: localStorage lives in the browser, so the form stores the
  // request after this succeeds.
  return NextResponse.json({
    ok: true,
    value: { id: `sample-${Date.now().toString(36)}`, sample: true },
  });
}
