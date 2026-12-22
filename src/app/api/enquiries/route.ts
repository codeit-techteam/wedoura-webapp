import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";
import type { InquiryBooking, InquirySource } from "@/data/types";
import { createInquiry } from "@/lib/vendor-api";
import { readVendorSessionCookie } from "@/lib/vendor-session";

/** POST /api/enquiries — BFF for Nest POST /v1/enquiries (or local mock). */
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
    // A signed-in couple's session links the enquiry to their account (COUP-10).
    const { status, body: result } = await backendPost("enquiries", body, {
      forwardedFor: visitorIpFromRequest(request),
      session: await readVendorSessionCookie(),
    });
    return NextResponse.json(result, { status });
  }

  // Sample-data mode: honeypot still short-circuits.
  const honeypot =
    String(body.honeypot ?? body.company ?? body.website_url ?? body._hp ?? "").trim();
  if (honeypot) {
    return NextResponse.json({ ok: true, value: { id: "accepted", status: "new" } });
  }

  const result = await createInquiry({
    vendorSlug: String(body.vendorSlug ?? ""),
    name: String(body.name ?? ""),
    whatsapp: String(body.whatsapp ?? ""),
    city: String(body.city ?? ""),
    message: String(body.message ?? ""),
    source: (String(body.source ?? "vendor_profile") as InquirySource),
    partner: body.partner ? String(body.partner) : undefined,
    email: body.email ? String(body.email) : undefined,
    date: body.date ? String(body.date) : undefined,
    weddingMonth: body.weddingMonth ? String(body.weddingMonth) : undefined,
    guests: typeof body.guests === "number" ? body.guests : body.guests ? Number(body.guests) : undefined,
    budget: body.budget ? String(body.budget) : undefined,
    collection: body.collection ? String(body.collection) : undefined,
    booking:
      body.booking && typeof body.booking === "object" && !Array.isArray(body.booking)
        ? (body.booking as InquiryBooking)
        : undefined,
    coupleEmail: body.coupleEmail ? String(body.coupleEmail) : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: result.error } },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, value: { id: result.value.id, status: result.value.status } });
}
