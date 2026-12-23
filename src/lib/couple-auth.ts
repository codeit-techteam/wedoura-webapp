"use client";

import { useSyncExternalStore } from "react";
import { clearSaved } from "@/lib/saved";

/**
 * Couple / member session. Sample mode is a localStorage mock (demos:
 * couple@gmail.com and soulmates@gmail.com / 123456). On the live site the
 * httpOnly session cookie is the sign-in; this store only keeps a display copy
 * of the account (`remote: true`, never the password), refreshed from
 * GET /v1/me/couple.
 */
export const COUPLE_DEMO_EMAIL = "couple@gmail.com";
export const COUPLE_DEMO_PASSWORD = "123456";
export const SOULMATES_DEMO_EMAIL = "soulmates@gmail.com";
export const SOULMATES_DEMO_PASSWORD = "123456";

const KEY = "wedoura:couple-session";
const EVENT = "wedoura:couple-change";

export type CoupleNotification = {
  id: string;
  text: string;
  read: boolean;
  at: string;
};

export type CoupleAccount = {
  email: string;
  password: string;
  names: string;
  weddingMonth: string;
  city: string;
  onboarded: boolean;
  notifications: CoupleNotification[];
  /** Live-site account backed by the API session. */
  remote?: boolean;
  /** False when the login is Google only. Missing on older copies means true. */
  hasPassword?: boolean;
};

/** GET /v1/me/couple */
export type CoupleMe = {
  id: string;
  email: string;
  names: string;
  weddingMonth: string;
  city: string;
  onboarded: boolean;
  shortlist: string[];
  enquiryCount: number;
  hasPassword?: boolean;
};

/** GET /v1/me/couple/enquiries */
export type CoupleEnquiry = {
  id: string;
  vendorName: string;
  vendorSlug?: string;
  createdAt: string;
  weddingMonth?: string;
  city: string;
  message: string;
  status: "new" | "replied" | "booked" | "closed";
};

const EMPTY: CoupleAccount | null = null;

let cacheRaw: string | null = null;
let cache: CoupleAccount | null = EMPTY;

function demoCouple(): CoupleAccount {
  const day = 24 * 60 * 60 * 1000;
  return {
    email: COUPLE_DEMO_EMAIL,
    password: COUPLE_DEMO_PASSWORD,
    names: "Ananya & Kabir",
    weddingMonth: "2026-12",
    city: "Mumbai",
    onboarded: true,
    notifications: [
      {
        id: "n1",
        text: "Aperture & Marigold replied to your December enquiry.",
        read: false,
        at: new Date(Date.now() - 1 * day).toISOString(),
      },
      {
        id: "n2",
        text: "Welcome to Wedoura. Your shortlist and enquiries live here.",
        read: true,
        at: new Date(Date.now() - 3 * day).toISOString(),
      },
    ],
  };
}

function demoSoulmatesAccount(): CoupleAccount {
  return {
    email: SOULMATES_DEMO_EMAIL,
    password: SOULMATES_DEMO_PASSWORD,
    names: "Meera Nair",
    weddingMonth: "",
    city: "Bengaluru",
    onboarded: true,
    notifications: [
      {
        id: "n-sm-1",
        text: "You have a new introduction waiting in Soulmates.",
        read: false,
        at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function parse(raw: string | null): CoupleAccount | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as CoupleAccount;
    if (!value || typeof value.email !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

function getSnapshot(): CoupleAccount | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = parse(raw);
  }
  return cache;
}

function getServerSnapshot(): CoupleAccount | null {
  return EMPTY;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function write(next: CoupleAccount | null) {
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  cacheRaw = next ? JSON.stringify(next) : null;
  cache = next;
  window.dispatchEvent(new Event(EVENT));
}

export function useCoupleAccount(): CoupleAccount | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useCoupleHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function getCoupleEmail(): string | null {
  if (typeof window === "undefined") return null;
  return getSnapshot()?.email ?? null;
}

export type CoupleAuthResult =
  | { ok: true; value: CoupleAccount }
  | { ok: false; error: string; code?: string };

/** True when a live-site couple is signed in (the API keeps their shortlist). */
export function isRemoteCoupleSignedIn(): boolean {
  if (typeof window === "undefined") return false;
  return getSnapshot()?.remote === true;
}

type Envelope<T> =
  | { ok: true; value: T }
  | { ok: false; error?: { code?: string; message?: string; fields?: Record<string, string> } | string };

/** JSON call to a website route (`/api/...`) that unwraps the API envelope; field errors are joined. */
export async function remoteJson<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<{ ok: true; value: T } | { ok: false; error: string; code?: string; status: number }> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    const data = (await res.json()) as Envelope<T>;
    if (data.ok) return { ok: true, value: data.value };
    const err = data.error;
    if (typeof err === "string") return { ok: false, error: err, status: res.status };
    const fields = err?.fields ? Object.values(err.fields).join(" ") : "";
    return {
      ok: false,
      error: fields || err?.message || "Something went wrong. Please try again.",
      code: err?.code,
      status: res.status,
    };
  } catch {
    return { ok: false, error: "Could not reach the server. Please try again.", status: 0 };
  }
}

function fromMe(me: CoupleMe): CoupleAccount {
  return {
    email: me.email,
    password: "",
    names: me.names,
    weddingMonth: me.weddingMonth,
    city: me.city,
    onboarded: me.onboarded,
    notifications: [],
    remote: true,
    hasPassword: me.hasPassword !== false,
  };
}

async function remoteSession(
  action: "sign-in" | "sign-up",
  email: string,
  password: string,
  keepSignedIn: boolean,
): Promise<CoupleAuthResult & { shortlist?: string[] }> {
  const res = await remoteJson<{ account: CoupleMe }>(`/api/auth/couple/${action}`, {
    method: "POST",
    body: { email: email.trim(), password, keepSignedIn },
  });
  if (!res.ok) return { ok: false, error: res.error, code: res.code };
  const account = fromMe(res.value.account);
  write(account);
  return { ok: true, value: account, shortlist: res.value.account.shortlist };
}

/** POST /v1/auth/couple/sign-in (COUP-02). Errors carry `no_account`, `wrong_password`, `vendor_account`… */
export function coupleSignInRemote(email: string, password: string, keepSignedIn: boolean) {
  return remoteSession("sign-in", email, password, keepSignedIn);
}

/** POST /v1/auth/couple/sign-up (COUP-01): email and password (8+), names come at onboarding. */
export function coupleSignUpRemote(email: string, password: string, keepSignedIn: boolean) {
  return remoteSession("sign-up", email, password, keepSignedIn);
}

/** POST /v1/auth/couple/google (COUP-03): `credential` is the Google Identity Services ID token. */
export async function coupleGoogleRemote(
  credential: string,
  keepSignedIn: boolean,
): Promise<CoupleAuthResult & { shortlist?: string[] }> {
  const res = await remoteJson<{ account: CoupleMe }>("/api/auth/couple/google", {
    method: "POST",
    body: { credential, keepSignedIn },
  });
  if (!res.ok) return { ok: false, error: res.error, code: res.code };
  const account = fromMe(res.value.account);
  write(account);
  return { ok: true, value: account, shortlist: res.value.account.shortlist };
}

/** GET /v1/me/couple — refreshes the display copy; signs out locally when the session is gone. */
export async function refreshCoupleAccount(): Promise<CoupleMe | null> {
  if (!isRemoteCoupleSignedIn()) return null;
  const res = await remoteJson<CoupleMe>("/api/me/couple");
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) write(null);
    return null;
  }
  write(fromMe(res.value));
  return res.value;
}

/** GET /v1/me/couple/enquiries (COUP-10). */
export async function listMyCoupleEnquiries(): Promise<CoupleEnquiry[]> {
  const res = await remoteJson<CoupleEnquiry[]>("/api/me/couple/enquiries");
  return res.ok ? res.value : [];
}

/** POST /v1/me/couple/delete (COUP-12): the couple types DELETE to confirm. */
export async function deleteCoupleAccountRemote(confirm: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await remoteJson<{ deleted: true }>("/api/me/couple/delete", {
    method: "POST",
    body: { confirm },
  });
  if (!res.ok) return { ok: false, error: res.error };
  try {
    await fetch("/api/auth/sign-out", { method: "POST" });
  } catch {
    /* the account is gone either way */
  }
  write(null);
  return { ok: true };
}

/** Email/password login. Demo credentials always work and seed the sample couple. */
export async function coupleLogin(emailRaw: string, password: string): Promise<CoupleAuthResult> {
  const email = emailRaw.trim().toLowerCase();
  if (email === COUPLE_DEMO_EMAIL && password === COUPLE_DEMO_PASSWORD) {
    const existing = getSnapshot();
    if (existing?.email === COUPLE_DEMO_EMAIL) {
      write(existing);
      return { ok: true, value: existing };
    }
    const account = demoCouple();
    write(account);
    return { ok: true, value: account };
  }

  if (email === SOULMATES_DEMO_EMAIL && password === SOULMATES_DEMO_PASSWORD) {
    const { ensureSoulmatesDemoSeed } = await import("@/lib/soulmates-api");
    await ensureSoulmatesDemoSeed();
    const existing = getSnapshot();
    if (existing?.email === SOULMATES_DEMO_EMAIL) {
      write(existing);
      return { ok: true, value: existing };
    }
    const account = demoSoulmatesAccount();
    write(account);
    return { ok: true, value: account };
  }

  // Any other email+password creates a new (not yet onboarded) session for the demo.
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "An email address, please." };
  if (password.length < 8) return { ok: false, error: "Use a password of at least 8 characters." };

  const account: CoupleAccount = {
    email,
    password,
    names: "",
    weddingMonth: "",
    city: "",
    onboarded: false,
    notifications: [],
  };
  write(account);
  return { ok: true, value: account };
}

/** Mock Google: signs in as the demo couple. */
export async function coupleLoginWithGoogle(): Promise<CoupleAuthResult> {
  return coupleLogin(COUPLE_DEMO_EMAIL, COUPLE_DEMO_PASSWORD);
}

export async function coupleLogout(): Promise<void> {
  if (isRemoteCoupleSignedIn()) {
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
    } catch {
      /* local sign-out still happens */
    }
    // The shortlist lives on the account; leaving it on the device would merge it into the next sign-in.
    clearSaved();
  }
  write(null);
}

export async function completeCoupleOnboarding(input: {
  names: string;
  weddingMonth: string;
  city: string;
}): Promise<CoupleAuthResult> {
  const current = getSnapshot();
  if (!current) return { ok: false, error: "Please log in first." };
  if (current.remote) {
    const res = await remoteJson<CoupleMe>("/api/me/couple/onboarding", {
      method: "POST",
      body: { ...input, termsAccepted: true },
    });
    if (!res.ok) return { ok: false, error: res.error, code: res.code };
    const account = fromMe(res.value);
    write(account);
    return { ok: true, value: account };
  }
  const next: CoupleAccount = {
    ...current,
    names: input.names.trim(),
    weddingMonth: input.weddingMonth,
    city: input.city,
    onboarded: true,
    notifications:
      current.notifications.length > 0
        ? current.notifications
        : [
            {
              id: "n-welcome",
              text: "Welcome to Wedoura. Your shortlist and enquiries live here.",
              read: false,
              at: new Date().toISOString(),
            },
          ],
  };
  write(next);
  return { ok: true, value: next };
}

export async function updateCoupleDetails(input: {
  names: string;
  weddingMonth: string;
  city: string;
}): Promise<CoupleAuthResult> {
  const current = getSnapshot();
  if (!current) return { ok: false, error: "Please log in first." };
  if (current.remote) {
    const res = await remoteJson<CoupleMe>("/api/me/couple", { method: "PATCH", body: input });
    if (!res.ok) return { ok: false, error: res.error, code: res.code };
    const account = fromMe(res.value);
    write(account);
    return { ok: true, value: account };
  }
  const next: CoupleAccount = {
    ...current,
    names: input.names.trim(),
    weddingMonth: input.weddingMonth,
    city: input.city,
  };
  write(next);
  return { ok: true, value: next };
}

export function markCoupleNotificationsRead(): void {
  const current = getSnapshot();
  if (!current) return;
  write({
    ...current,
    notifications: current.notifications.map((n) => ({ ...n, read: true })),
  });
}
