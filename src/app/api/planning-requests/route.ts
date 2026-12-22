import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";
import { createPlanningRequest } from "@/lib/journey-api";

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

  const created = createPlanningRequest({
    name: String(body.name ?? ""),
    whatsapp: String(body.whatsapp ?? ""),
    weddingDate: body.weddingDate ? String(body.weddingDate) : undefined,
    city: body.city ? String(body.city) : undefined,
    budget: body.budget ? String(body.budget) : undefined,
    weddingMonth: body.travelMonth ? String(body.travelMonth) : undefined,
    mood: body.mood ? String(body.mood) : undefined,
    moments: Array.isArray(body.moments)
      ? body.moments.filter((m): m is string => typeof m === "string")
      : undefined,
    note: body.note ? String(body.note) : undefined,
  });

  return NextResponse.json({ ok: true, value: { id: created.id } });
}
