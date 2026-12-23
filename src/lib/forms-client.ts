/**
 * Browser helpers that post public forms to Next route handlers.
 * Handlers forward to Nest when API_URL is set, or use local mocks otherwise.
 */

import type { InquiryBooking, InquirySource } from "@/data/types";
import { turnstileToken } from "@/lib/turnstile";

export type FormApiResult<T = unknown> =
  | { ok: true; value: T }
  | { ok: false; error: string; fields?: Record<string, string> };

async function postForm<T>(path: string, body: Record<string, unknown>): Promise<FormApiResult<T>> {
  try {
    const token = await turnstileToken();
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(token ? { ...body, turnstileToken: token } : body),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      value?: T;
      error?: { message?: string; fields?: Record<string, string> } | string;
    };
    if (data && data.ok === true) {
      const value = data.value as T & { sample?: boolean };
      if (value && typeof value === "object" && value.sample) {
        if (path === "/api/enquiries") {
          const { createInquiry } = await import("@/lib/vendor-api");
          const stored = await createInquiry({
            vendorSlug: String(body.vendorSlug ?? ""),
            name: String(body.name ?? ""),
            whatsapp: String(body.whatsapp ?? ""),
            city: String(body.city ?? ""),
            message: String(body.message ?? ""),
            source: String(body.source ?? "vendor_profile") as InquirySource,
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
          if (!stored.ok) return { ok: false, error: stored.error };
        }
        if (path === "/api/planning-requests") {
          const { createPlanningRequest } = await import("@/lib/journey-api");
          createPlanningRequest({
            name: String(body.name ?? ""),
            whatsapp: body.whatsapp ? String(body.whatsapp) : undefined,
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
        }
      }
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
