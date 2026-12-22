import { getApiUrl, getWebsiteServerKey } from "@/lib/api-config";

export type ApiErrorBody = {
  ok: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
};

export type ApiSuccess<T> = { ok: true; value: T };

export class BackendHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "BackendHttpError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/** Abort slow API calls so a Vercel build does not hang forever. */
const FETCH_TIMEOUT_MS = 8_000;

function joinUrl(base: string, path: string): URL {
  const normalised = path.startsWith("/") ? path.slice(1) : path;
  return new URL(normalised, `${base}/`);
}

function apiHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extra,
  };
  const key = getWebsiteServerKey();
  if (key) headers["X-Wedoura-Server"] = key;
  return headers;
}

async function fetchWithTimeout(
  url: URL,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** GET a /v1 resource. Throws BackendHttpError on non-ok envelopes. */
export async function backendGet<T>(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): Promise<T> {
  const base = getApiUrl();
  if (!base) throw new Error("API_URL is not set");

  const url = joinUrl(base, path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(url, {
      method: "GET",
      headers: apiHeaders(),
      cache: "no-store",
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    throw new BackendHttpError(
      504,
      aborted ? "timeout" : "network_error",
      aborted ? "The API timed out." : "The API could not be reached.",
    );
  }

  let body: ApiSuccess<T> | ApiErrorBody | undefined;
  try {
    body = (await res.json()) as ApiSuccess<T> | ApiErrorBody;
  } catch {
    throw new BackendHttpError(res.status, "bad_response", "The API returned an invalid response.");
  }

  if (!body || typeof body !== "object" || !("ok" in body)) {
    throw new BackendHttpError(res.status, "bad_response", "The API returned an invalid response.");
  }

  if (!body.ok) {
    throw new BackendHttpError(
      res.status,
      body.error.code,
      body.error.message,
      body.error.fields,
    );
  }

  return body.value;
}

/**
 * GET that returns `fallback` on timeout/network/5xx so a Vercel build can
 * finish when the API is slow or briefly down. Still throws on 4xx envelopes
 * that indicate a real client/contract error when a body was returned.
 */
export async function backendGetSoft<T>(
  path: string,
  fallback: T,
  query?: Record<string, string | number | boolean | undefined | null>,
): Promise<T> {
  try {
    return await backendGet<T>(path, query);
  } catch (err) {
    if (err instanceof BackendHttpError) {
      if (
        err.status >= 500 ||
        err.status === 429 ||
        err.code === "timeout" ||
        err.code === "network_error"
      ) {
        console.warn(`[api] soft-fail GET ${path}: ${err.code} ${err.message}`);
        return fallback;
      }
    } else {
      console.warn(`[api] soft-fail GET ${path}:`, err);
      return fallback;
    }
    throw err;
  }
}

/** POST to /v1 (forms). No Next data cache. Forwards visitor IP when given. */
export async function backendPost<T>(
  path: string,
  payload: unknown,
  options?: { forwardedFor?: string | null; session?: string | null; timeoutMs?: number },
): Promise<{ status: number; body: ApiSuccess<T> | ApiErrorBody }> {
  return backendJson<T>(path, {
    method: "POST",
    payload,
    forwardedFor: options?.forwardedFor,
    session: options?.session,
    timeoutMs: options?.timeoutMs,
  });
}

/** GET /v1 with an optional vendor session. Never cached. */
export async function backendSessionGet<T>(
  path: string,
  session: string,
): Promise<{ status: number; body: ApiSuccess<T> | ApiErrorBody }> {
  return backendJson<T>(path, { method: "GET", session, timeoutMs: 15_000 });
}

/** Authenticated /v1 request with a vendor session cookie. Never cached. */
export async function backendSessionRequest<T>(
  path: string,
  options: {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    session: string;
    payload?: unknown;
    query?: Record<string, string | number | boolean | undefined | null>;
    forwardedFor?: string | null;
    timeoutMs?: number;
  },
): Promise<{ status: number; body: ApiSuccess<T> | ApiErrorBody }> {
  return backendJson<T>(path, {
    method: options.method,
    session: options.session,
    payload: options.payload,
    query: options.query,
    forwardedFor: options.forwardedFor,
    timeoutMs: options.timeoutMs ?? 20_000,
  });
}

async function backendJson<T>(
  path: string,
  options: {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    payload?: unknown;
    query?: Record<string, string | number | boolean | undefined | null>;
    forwardedFor?: string | null;
    session?: string | null;
    timeoutMs?: number;
  },
): Promise<{ status: number; body: ApiSuccess<T> | ApiErrorBody }> {
  const base = getApiUrl();
  if (!base) throw new Error("API_URL is not set");

  const url = joinUrl(base, path);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  const hasBody =
    options.method === "POST" || options.method === "PUT" || options.method === "PATCH";
  const headers = apiHeaders(
    hasBody ? { "Content-Type": "application/json" } : undefined,
  );
  const fwd = options.forwardedFor?.trim();
  if (fwd) headers["X-Forwarded-For"] = fwd;
  const session = options.session?.trim();
  if (session) headers.Authorization = `Session ${session}`;

  let res: Response;
  try {
    res = await fetchWithTimeout(
      url,
      {
        method: options.method,
        headers,
        body: hasBody ? JSON.stringify(options.payload ?? {}) : undefined,
        cache: "no-store",
      },
      options.timeoutMs ?? FETCH_TIMEOUT_MS,
    );
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return {
      status: 504,
      body: {
        ok: false,
        error: {
          code: aborted ? "timeout" : "network_error",
          message: aborted ? "The API timed out." : "The API could not be reached.",
        },
      },
    };
  }

  let body: ApiSuccess<T> | ApiErrorBody;
  try {
    body = (await res.json()) as ApiSuccess<T> | ApiErrorBody;
  } catch {
    body = {
      ok: false,
      error: { code: "bad_response", message: "The API returned an invalid response." },
    };
  }

  return { status: res.status, body };
}

/** First IP from X-Forwarded-For (or x-real-ip). */
export function visitorIpFromRequest(request: Request): string | undefined {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip")?.trim();
  return real || undefined;
}
