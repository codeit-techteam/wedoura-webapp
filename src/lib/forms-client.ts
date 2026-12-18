/**
 * Browser helpers that post public forms to Next route handlers.
 * Handlers forward to Nest when API_URL is set, or use local mocks otherwise.
 */

export type FormApiResult<T = unknown> =
  | { ok: true; value: T }
  | { ok: false; error: string; fields?: Record<string, string> };

async function postForm<T>(path: string, body: Record<string, unknown>): Promise<FormApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      value?: T;
      error?: { message?: string; fields?: Record<string, string> } | string;
    };
    if (data && data.ok === true) {
      return { ok: true, value: data.value as T };
    }
    if (data && typeof data.error === "object" && data.error) {
      return {
        ok: false,
        error: data.error.message ?? "Something went wrong. Please try again.",
        fields: data.error.fields,
      };
    }
    if (typeof data?.error === "string") {
      return { ok: false, error: data.error };
    }
    return { ok: false, error: "Something went wrong. Please try again." };
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export function submitEnquiry(body: Record<string, unknown>) {
  return postForm<{ id: string; status: string }>("/api/enquiries", body);
}

export function submitPlanningRequest(body: Record<string, unknown>) {
  return postForm<{ id: string }>("/api/planning-requests", body);
}

export function submitNewsletter(body: Record<string, unknown>) {
  return postForm<{ subscribed: boolean }>("/api/newsletter", body);
}
