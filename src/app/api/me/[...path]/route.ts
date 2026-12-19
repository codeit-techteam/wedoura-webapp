import { NextResponse } from "next/server";
import { isRemoteApi } from "@/lib/api-config";
import { backendSessionRequest } from "@/lib/backend";
import { readVendorSessionCookie } from "@/lib/vendor-session";

const SAFE_PATH = /^[a-z0-9/_-]+$/i;

function pathOf(parts: string[]): string | null {
  const joined = parts.join("/");
  if (!joined || joined.includes("..") || !SAFE_PATH.test(joined)) return null;
  return joined;
}

function queryOf(request: Request): Record<string, string> {
  const url = new URL(request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });
  return query;
}

async function handle(
  request: Request,
  parts: string[],
  method: "GET" | "POST" | "PATCH" | "DELETE",
) {
  if (!isRemoteApi()) {
    return NextResponse.json(
      { ok: false, error: { code: "sample_mode", message: "Sample mode uses the local store." } },
      { status: 400 },
    );
  }

  const path = pathOf(parts);
  if (!path) {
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
  if (method === "POST" || method === "PATCH") {
    try {
      payload = await request.json();
    } catch {
      payload = {};
    }
  }

  const { status, body } = await backendSessionRequest(`me/${path}`, {
    method,
    session,
    payload,
    query: method === "GET" ? queryOf(request) : undefined,
    timeoutMs: path.includes("photos/complete") ? 60_000 : 20_000,
  });
  return NextResponse.json(body, { status });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return handle(request, path, "GET");
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return handle(request, path, "POST");
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return handle(request, path, "PATCH");
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return handle(request, path, "DELETE");
}
