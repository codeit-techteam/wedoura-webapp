import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendSessionRequest, visitorIpFromRequest } from "@/lib/backend";
import { readVendorSessionCookie } from "@/lib/vendor-session";

/** /api/soulmates/* → /v1/soulmates/* with the member's session (SOUL-01 to SOUL-15). */
const SAFE_PATH = /^[a-z0-9/_-]+$/i;

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function handle(request: Request, parts: string[], method: Method) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local store." } },
      { status: 400 },
    );
  }
  const path = parts.join("/");
  if (!path || path.includes("..") || !SAFE_PATH.test(path)) {
    return NextResponse.json(
      { ok: false, error: { code: "bad_request", message: "Invalid path." } },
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

  let payload: unknown = undefined;
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    try {
      payload = await request.json();
    } catch {
      payload = {};
    }
  }

  const { status, body } = await backendSessionRequest(`soulmates/${path}`, {
    method,
    session,
    payload,
    forwardedFor: visitorIpFromRequest(request),
    timeoutMs: path === "me/photos" ? 60_000 : 20_000,
  });
  return NextResponse.json(body, { status });
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  return handle(request, (await context.params).path, "GET");
}

export async function POST(request: Request, context: Context) {
  return handle(request, (await context.params).path, "POST");
}

export async function PUT(request: Request, context: Context) {
  return handle(request, (await context.params).path, "PUT");
}

export async function PATCH(request: Request, context: Context) {
  return handle(request, (await context.params).path, "PATCH");
}

export async function DELETE(request: Request, context: Context) {
  return handle(request, (await context.params).path, "DELETE");
}
