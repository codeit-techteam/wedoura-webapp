import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";

/** POST /api/newsletter — BFF for Nest POST /v1/newsletter. */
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
    const { status, body: result } = await backendPost("newsletter", body, {
      forwardedFor: visitorIpFromRequest(request),
    });
    return NextResponse.json(result, { status });
  }

  const honeypot =
    String(body.honeypot ?? body.company ?? body.website_url ?? body._hp ?? "").trim();
  if (honeypot) {
    return NextResponse.json({ ok: true, value: { subscribed: true } });
  }

  const email = String(body.email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "validation_error",
          message: "Please check the highlighted fields.",
          fields: { email: "Enter a valid email address." },
        },
      },
      { status: 400 },
    );
  }

  // Sample-data mode: accept without persisting (same as the old UI-only form).
  return NextResponse.json({ ok: true, value: { subscribed: true } });
}
