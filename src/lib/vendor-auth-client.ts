import type { VendorMe } from "@/lib/vendor-me";

export type VendorAuthResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; code?: string; fields?: Record<string, string> };

async function readEnvelope<T>(res: Response): Promise<VendorAuthResult<T>> {
  let data: {
    ok?: boolean;
    value?: T;
    error?: { code?: string; message?: string; fields?: Record<string, string> } | string;
  } = {};
  try {
    data = (await res.json()) as typeof data;
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  if (data.ok === true) return { ok: true, value: data.value as T };
  if (data.error && typeof data.error === "object") {
    return {
      ok: false,
      error: data.error.message ?? "Something went wrong. Please try again.",
      code: data.error.code,
      fields: data.error.fields,
    };
  }
  if (typeof data.error === "string") return { ok: false, error: data.error };
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function vendorSignInRemote(
  email: string,
  password: string,
  keepSignedIn: boolean,
): Promise<VendorAuthResult<{ account: VendorMe }>> {
  const res = await fetch("/api/auth/vendor/sign-in", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, password, keepSignedIn }),
  });
  return readEnvelope(res);
}

/** `credential` is the Google Identity Services ID token; the email must already have a vendor account. */
export async function vendorGoogleRemote(
  credential: string,
  keepSignedIn: boolean,
): Promise<VendorAuthResult<{ account: VendorMe }>> {
  const res = await fetch("/api/auth/vendor/google", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ credential, keepSignedIn }),
  });
  return readEnvelope(res);
}

export async function vendorSignOutRemote(): Promise<void> {
  await fetch("/api/auth/sign-out", { method: "POST" });
}

export async function vendorMeRemote(): Promise<VendorAuthResult<VendorMe>> {
  const res = await fetch("/api/auth/me", { headers: { Accept: "application/json" } });
  return readEnvelope(res);
}

export async function vendorForgotPasswordRemote(
  email: string,
): Promise<VendorAuthResult<{ sent: true }>> {
  const res = await fetch("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email }),
  });
  return readEnvelope(res);
}

export async function submitVendorApplicationRemote(
  body: Record<string, unknown>,
): Promise<VendorAuthResult<{ account: VendorMe; reference: string }>> {
  const res = await fetch("/api/vendor-applications", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return readEnvelope(res);
}

/** `consentAt` is required for an invited vendor's first document. */
export async function reuploadIdentityRemote(body: {
  type?: string;
  frontUploadToken: string;
  backUploadToken?: string;
  consentAt?: string;
}): Promise<VendorAuthResult<{ status: string }>> {
  const res = await fetch("/api/me/identity-document", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return readEnvelope(res);
}

export async function changePasswordRemote(body: {
  currentPassword: string;
  newPassword: string;
}): Promise<VendorAuthResult<{ changed: true }>> {
  const res = await fetch("/api/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return readEnvelope(res);
}

export function meToAccount(me: VendorMe) {
  return {
    id: me.id,
    email: me.email,
    password: "",
    contactName: me.displayName || me.email,
    whatsapp: "",
    status: me.status as "applied" | "approved" | "rejected" | "suspended",
    rejectionNote: me.rejectionNote,
    suspensionNote: me.suspensionNote,
    listingId: undefined as string | undefined,
    createdAt: "",
  };
}
