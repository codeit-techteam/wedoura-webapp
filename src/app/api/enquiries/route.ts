import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendPost, visitorIpFromRequest } from "@/lib/backend";
import { getVendor } from "@/lib/api";
import { readVendorSessionCookie } from "@/lib/vendor-session";

/** POST /api/enquiries — BFF for Nest POST /v1/enquiries (or local sample mode). */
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

  // Sample-data mode: the browser stores the enquiry after this succeeds
  // (localStorage is not available in a route handler).
  const honeypot =
    String(body.honeypot ?? body.company ?? body.website_url ?? body._hp ?? "").trim();
  if (honeypot) {
    return NextResponse.json({ ok: true, value: { id: "accepted", status: "new" } });
  }

  const vendorSlug = String(body.vendorSlug ?? "").trim();
  const vendor = vendorSlug ? await getVendor(vendorSlug) : undefined;
  if (!vendor) {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "That vendor is not available." } },
      { status: 400 },
    );
  }
  const name = String(body.name ?? "").trim();
  const whatsapp = String(body.whatsapp ?? "").trim();
  if (name.length < 2 || whatsapp.replace(/\D/g, "").length < 10) {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Please check the highlighted fields." } },
      { status: 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    value: {
      id: `sample-${Date.now().toString(36)}`,
      status: "new",
      sample: true,
    },
  });
}
