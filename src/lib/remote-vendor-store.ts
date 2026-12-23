"use client";

import { useSyncExternalStore } from "react";
import type {
  Inquiry,
  Photo,
  VendorAccount,
  VendorListing,
  WeddingSubmission,
} from "@/data/types";
import { normalizeInquiry } from "@/lib/inquiry";
import type { VendorMe } from "@/lib/vendor-me";

type RemoteWeddingRow = {
  id: string;
  coupleNames: string;
  weddingMonth: string;
  venue: string;
  city: string;
  note?: string;
  couplePermission: boolean;
  photos?: Photo[];
  status: "submitted" | "published" | "edits_requested" | "rejected";
  adminNote?: string;
  storySlug?: string;
  submittedAt: string;
};

export type RemoteOverview = {
  listingStatus: VendorListing["status"];
  reviewNote?: string;
  checklist: {
    items: { key: string; label: string; done: boolean; href: string }[];
    done: number;
    total: number;
    percent: number;
    complete: boolean;
  };
  newLast7Days: number;
  awaitingReply: number;
  bookedThisYear: number;
  latestEnquiries: Inquiry[];
};

type RemoteState = {
  active: boolean;
  account: VendorAccount | null;
  /** The identity document summary from /auth/me (type and status, never the files). */
  document: VendorMe["document"];
  listing: (VendorListing & { version?: number }) | null;
  inquiries: Inquiry[];
  overview: RemoteOverview | null;
};

const EMPTY_STATE: RemoteState = {
  active: false,
  account: null,
  document: null,
  listing: null,
  inquiries: [],
  overview: null,
};

let state: RemoteState = EMPTY_STATE;
const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}

function setState(next: RemoteState) {
  state = next;
  emit();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useRemoteVendorStore(): RemoteState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY_STATE);
}

export function isRemoteVendorStudioActive(): boolean {
  return state.active;
}

export function getRemoteVendorState(): RemoteState {
  return state;
}

export function clearRemoteVendorStore(): void {
  setState(EMPTY_STATE);
}

type Envelope<T> =
  | { ok: true; value: T }
  | { ok: false; error?: { code?: string; message?: string; fields?: Record<string, string> } | string };

async function apiJson<T>(
  path: string,
  init?: RequestInit,
): Promise<
  | { ok: true; value: T }
  | { ok: false; error: string; status?: number; code?: string; fields?: Record<string, string> }
> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const data = (await res.json()) as Envelope<T>;
    if (data && data.ok === true) return { ok: true, value: data.value };
    if (data && !data.ok && data.error) {
      if (typeof data.error === "string") {
        return { ok: false, error: data.error, status: res.status };
      }
      const fields = data.error.fields ? Object.values(data.error.fields).join(" ") : "";
      if (res.status === 409 || data.error.code === "version_conflict") {
        return {
          ok: false,
          error:
            data.error.message ||
            "A newer version of your listing exists. Reload the latest version before saving.",
          status: res.status,
          code: "version_conflict",
        };
      }
      return {
        ok: false,
        error: fields || data.error.message || "Request failed.",
        status: res.status,
        code: data.error.code,
        fields: data.error.fields,
      };
    }
    return { ok: false, error: "Request failed.", status: res.status };
  } catch {
    return { ok: false, error: "Could not reach the server. Please try again." };
  }
}

function mapSubmissionToListingRow(row: RemoteWeddingRow): WeddingSubmission {
  const status: WeddingSubmission["status"] =
    row.status === "published"
      ? "featured"
      : row.status === "rejected"
        ? "declined"
        : row.status === "edits_requested"
          ? "edits_requested"
          : "pending";
  return {
    id: row.id,
    coupleNames: row.coupleNames,
    weddingMonth: row.weddingMonth,
    venue: row.venue,
    city: row.city,
    note: row.note,
    adminNote: row.adminNote,
    photos: row.photos ?? [],
    permission: true,
    status,
    ...(status === "featured" && row.storySlug ? { storySlug: row.storySlug } : {}),
    submittedAt: row.submittedAt,
  };
}

export async function hydrateRemoteVendorStudio(
  account: VendorAccount,
  document: VendorMe["document"] = state.document,
): Promise<void> {
  const [listingRes, enqRes, wedRes, overviewRes] = await Promise.all([
    apiJson<VendorListing & { version?: number }>("/api/me/listing"),
    apiJson<{ items: Inquiry[] }>("/api/me/enquiries"),
    apiJson<RemoteWeddingRow[]>("/api/me/wedding-submissions"),
    apiJson<RemoteOverview>("/api/me/overview"),
  ]);

  const submissions = wedRes.ok ? wedRes.value.map(mapSubmissionToListingRow) : [];
  const listing = listingRes.ok
    ? { ...listingRes.value, weddingSubmissions: submissions }
    : null;
  const inquiries = enqRes.ok
    ? enqRes.value.items
        .map((i) => normalizeInquiry(i as never))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const overview = overviewRes.ok
    ? {
        ...overviewRes.value,
        latestEnquiries: (overviewRes.value.latestEnquiries ?? []).map((i) =>
          normalizeInquiry(i as never),
        ),
      }
    : null;

  setState({
    active: true,
    account,
    document: document ?? null,
    listing,
    inquiries,
    overview,
  });
}

export async function reloadRemoteVendorStudio(): Promise<void> {
  if (!state.account) return;
  await hydrateRemoteVendorStudio(state.account);
}

/** Screens clear an optional field by setting it to undefined, which JSON drops.
 *  The API clears top-level fields on null and contact fields on "". */
const CLEARABLE_LISTING_FIELDS = [
  "team",
  "yearsActive",
  "travels",
  "startingPriceINR",
  "founder",
  "interview",
  "cover",
  "aboutPhoto",
  "avatar",
  "venue",
  "travel",
  "availability",
] as const;

export function listingPatchPayload(patch: Partial<VendorListing>): Record<string, unknown> {
  const { weddingSubmissions: _ws, ...rest } = patch;
  void _ws;
  const out: Record<string, unknown> = { ...rest };
  for (const key of CLEARABLE_LISTING_FIELDS) {
    if (key in rest && rest[key] === undefined) out[key] = null;
  }
  if (rest.contact) {
    out.contact = Object.fromEntries(Object.entries(rest.contact).map(([k, v]) => [k, v ?? ""]));
  }
  return out;
}

export async function patchRemoteListing(
  patch: Partial<VendorListing>,
): Promise<
  | { ok: true; value: VendorListing }
  | { ok: false; error: string; fields?: Record<string, string> }
> {
  const payload = {
    ...listingPatchPayload(patch),
    ...(typeof state.listing?.version === "number" ? { version: state.listing.version } : {}),
  };
  const res = await apiJson<VendorListing & { version?: number }>("/api/me/listing", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!res.ok) return { ok: false, error: res.error, fields: res.fields };
  const merged = {
    ...res.value,
    weddingSubmissions: state.listing?.weddingSubmissions ?? [],
  };
  setState({ ...state, listing: merged });
  return { ok: true, value: merged };
}

export async function publishRemoteListing(): Promise<
  { ok: true; value: VendorListing } | { ok: false; error: string }
> {
  const res = await apiJson<VendorListing & { version?: number }>("/api/me/listing/publish", {
    method: "POST",
    body: JSON.stringify({}),
  });
  if (!res.ok) return res;
  const merged = {
    ...res.value,
    weddingSubmissions: state.listing?.weddingSubmissions ?? [],
  };
  setState({ ...state, listing: merged });
  return { ok: true, value: merged };
}

export async function updateRemoteInquiry(
  inquiryId: string,
  patch: Partial<Pick<Inquiry, "status" | "closeReason" | "notes">>,
): Promise<{ ok: true; value: Inquiry } | { ok: false; error: string }> {
  const res = await apiJson<Inquiry>(`/api/me/enquiries/${encodeURIComponent(inquiryId)}`, {
    method: "PATCH",
    // An emptied note is sent as "" so the API deletes it.
    body: JSON.stringify("notes" in patch ? { ...patch, notes: patch.notes ?? "" } : patch),
  });
  if (!res.ok) return res;
  const normalized = normalizeInquiry(res.value as never);
  const nextInquiries = state.inquiries.map((i) => (i.id === inquiryId ? normalized : i));
  setState({
    ...state,
    inquiries: nextInquiries,
  });
  // Refresh overview counters from the API in the background so Overview always matches the server.
  void apiJson<RemoteOverview>("/api/me/overview").then((ov) => {
    if (ov.ok) {
      setState({
        ...state,
        overview: {
          ...ov.value,
          latestEnquiries: (ov.value.latestEnquiries ?? []).map((i) =>
            normalizeInquiry(i as never),
          ),
        },
      });
    }
  });
  return { ok: true, value: normalized };
}

function putFileWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (pct: number) => void,
): Promise<{ ok: true } | { ok: false; status: number }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(85, Math.round((ev.loaded / ev.total) * 85)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(90);
        resolve({ ok: true });
      } else {
        resolve({ ok: false, status: xhr.status });
      }
    };
    xhr.onerror = () => resolve({ ok: false, status: 0 });
    xhr.send(file);
  });
}

export async function uploadRemoteListingPhoto(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ ok: true; photo: Photo } | { ok: false; error: string }> {
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  const contentType = allowed.has(file.type) ? file.type : "image/jpeg";
  onProgress?.(5);

  const signRes = await apiJson<{
    uploadUrl: string;
    stagingPath: string;
    headers: Record<string, string>;
  }>("/api/me/listing/photos/upload-url", {
    method: "POST",
    body: JSON.stringify({ contentType }),
  });
  if (!signRes.ok) return { ok: false, error: `${file.name}: ${signRes.error}` };

  const put = await putFileWithProgress(
    signRes.value.uploadUrl,
    file,
    signRes.value.headers,
    onProgress,
  );
  if (!put.ok) {
    return {
      ok: false,
      error:
        put.status > 0
          ? `${file.name}: Upload to storage failed (${put.status}).`
          : `${file.name}: Could not upload to storage.`,
    };
  }

  onProgress?.(95);
  const doneRes = await apiJson<{
    photo: Photo;
    listing: VendorListing & { version?: number };
  }>("/api/me/listing/photos/complete", {
    method: "POST",
    body: JSON.stringify({
      stagingPath: signRes.value.stagingPath,
      alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }),
  });
  if (!doneRes.ok) return { ok: false, error: `${file.name}: ${doneRes.error}` };

  const merged = {
    ...doneRes.value.listing,
    weddingSubmissions: state.listing?.weddingSubmissions ?? [],
  };
  setState({ ...state, listing: merged });
  onProgress?.(100);
  return { ok: true, photo: doneRes.value.photo };
}

/** Signed upload of one real-wedding photo; the photo is attached when the submission is sent. */
export async function uploadRemoteSubmissionPhoto(
  file: File,
  submissionKey: string,
  onProgress?: (pct: number) => void,
): Promise<{ ok: true; photo: Photo } | { ok: false; error: string }> {
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  const contentType = allowed.has(file.type) ? file.type : "image/jpeg";
  onProgress?.(5);
  const signRes = await apiJson<{ uploadUrl: string; stagingPath: string; headers: Record<string, string> }>(
    "/api/me/wedding-submissions/photos/upload-url",
    { method: "POST", body: JSON.stringify({ contentType, submissionKey }) },
  );
  if (!signRes.ok) return { ok: false, error: `${file.name}: ${signRes.error}` };

  const put = await putFileWithProgress(signRes.value.uploadUrl, file, signRes.value.headers, onProgress);
  if (!put.ok) {
    return {
      ok: false,
      error:
        put.status > 0
          ? `${file.name}: Upload to storage failed (${put.status}).`
          : `${file.name}: Could not upload to storage.`,
    };
  }

  onProgress?.(95);
  const doneRes = await apiJson<{ photo: Photo }>("/api/me/wedding-submissions/photos/complete", {
    method: "POST",
    body: JSON.stringify({
      stagingPath: signRes.value.stagingPath,
      // Left blank on purpose: a file name is not a description, and the
      // story cannot be published until every photo has real alt text.
      alt: "",
    }),
  });
  if (!doneRes.ok) return { ok: false, error: `${file.name}: ${doneRes.error}` };
  onProgress?.(100);
  return { ok: true, photo: doneRes.value.photo };
}

/** PATCH /v1/me/wedding-submissions/{id}: only after "Edits requested"; back to review. */
export async function updateRemoteWeddingSubmission(
  id: string,
  input: {
    coupleNames: string;
    weddingMonth: string;
    venue: string;
    city: string;
    note?: string;
    couplePermission: boolean;
    photos?: Photo[];
  },
): Promise<{ ok: true; value: WeddingSubmission } | { ok: false; error: string }> {
  const res = await apiJson<RemoteWeddingRow>(`/api/me/wedding-submissions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  if (!res.ok) return res;
  const mapped = mapSubmissionToListingRow(res.value);
  if (state.listing) {
    setState({
      ...state,
      listing: {
        ...state.listing,
        weddingSubmissions: (state.listing.weddingSubmissions ?? []).map((w) => (w.id === id ? mapped : w)),
      },
    });
  }
  return { ok: true, value: mapped };
}

export async function createRemoteWeddingSubmission(input: {
  coupleNames: string;
  weddingMonth: string;
  venue: string;
  city: string;
  note?: string;
  couplePermission: boolean;
  photos?: Photo[];
  submissionKey?: string;
}): Promise<{ ok: true; value: WeddingSubmission } | { ok: false; error: string }> {
  const res = await apiJson<RemoteWeddingRow>("/api/me/wedding-submissions", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) return res;
  const mapped = mapSubmissionToListingRow(res.value);
  if (state.listing) {
    setState({
      ...state,
      listing: {
        ...state.listing,
        weddingSubmissions: [mapped, ...(state.listing.weddingSubmissions ?? [])],
      },
    });
  }
  return { ok: true, value: mapped };
}
