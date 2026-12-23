"use client";

/**
 * Vendor-side functions: the authenticated half of the contract
 * (docs/api-contract.md). Every function is async and returns plain data,
 * so swapping the mock store for fetch calls changes only this file.
 * Admin (demo*) functions stand in for the separate admin app at /demo.
 */
import {
  DEMO_DOCUMENT_ID,
  DEMO_EMAIL,
  DEMO_LISTING_ID,
  DEMO_PASSWORD,
  demoAccount,
  demoDocument,
  demoInquiries,
  demoListing,
} from "@/lib/demo-credentials";
import { createSampleDocumentBlob, putDocumentBlob } from "@/lib/document-store";
import { idTypeNeedsBack } from "@/lib/identity-document";
import { emptyListing, readDb, resetDb, useHydrated, useMockDb, writeDb, type MockDb } from "@/lib/mock-store";
import type {
  CategorySlug,
  Inquiry,
  InquiryBooking,
  InquiryCloseReason,
  InquirySource,
  InquiryStatus,
  Photo,
  VendorAccount,
  VendorApplication,
  VendorDocument,
  VendorDocumentFile,
  VendorIdType,
  VendorListing,
  WeddingSubmission,
} from "@/data/types";
import { normalizeInquiry } from "@/lib/inquiry";
import {
  clearRemoteVendorStore,
  createRemoteWeddingSubmission,
  updateRemoteWeddingSubmission,
  getRemoteVendorState,
  isRemoteVendorStudioActive,
  patchRemoteListing,
  reloadRemoteVendorStudio,
  publishRemoteListing,
  updateRemoteInquiry,
  uploadRemoteListingPhoto,
  uploadRemoteSubmissionPhoto,
  useRemoteVendorStore,
  type RemoteOverview,
} from "@/lib/remote-vendor-store";
import { processPhotoFile } from "@/lib/upload";

/* ------------------------------------------------------------- helpers */

const id = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));

function slugify(name: string, taken: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "vendor";
  let slug = base;
  let n = 2;
  while (taken.has(slug)) slug = `${base}-${n++}`;
  return slug;
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fields?: Record<string, string> };

/* ------------------------------------------------- reactive client hooks
 * Frontend conveniences over the GET endpoints, so screens re-render when
 * the store changes without touching it directly. Each pairs with the
 * matching async function (getMyAccount, getMyListing, listMyInquiries). */

export function useSessionHydrated(): boolean {
  return useHydrated();
}

export function useMyAccount(): VendorAccount | null {
  const remote = useRemoteVendorStore();
  const db = useMockDb();
  if (remote.active) return remote.account;
  return db.accounts.find((a) => a.id === db.sessionAccountId) ?? null;
}

export function useMyListing(): VendorListing | null {
  const remote = useRemoteVendorStore();
  const db = useMockDb();
  if (remote.active) return remote.listing;
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  if (!account?.listingId) return null;
  return db.listings.find((l) => l.id === account.listingId) ?? null;
}

export function useMyInquiries(): Inquiry[] {
  const remote = useRemoteVendorStore();
  const db = useMockDb();
  if (remote.active) return remote.inquiries;
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  const inquiries = account?.listingId ? db.inquiries.filter((i) => i.listingId === account.listingId) : [];
  return inquiries
    .map((i) => normalizeInquiry(i as never))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Store-published listings with actual content: what the public overlay
 *  renders for demo-created vendors (the seeded sample rows are empty). */
export function useDemoPublishedListings(): VendorListing[] {
  const db = useMockDb();
  return db.listings.filter(
    (l) => l.status === "published" && (l.cardPhotos.length > 0 || l.portfolio.length > 0),
  );
}

/* ------------------------------------------------------- applications */

export type ApplicationDocumentInput = {
  type: VendorIdType;
  front: File;
  back?: File | null;
  consent: true;
  consentAt: string;
};

export interface ApplicationInput {
  businessName: string;
  category: CategorySlug;
  baseCity: string;
  contactName: string;
  whatsapp: string;
  email: string;
  password: string;
  workLink: string;
  consent: true;
  foundingPartner?: boolean;
  /** Identity document (multipart fields + files on the real API). */
  document: ApplicationDocumentInput;
}

async function storeDocumentFiles(
  type: VendorIdType,
  front: File,
  back: File | null | undefined,
): Promise<Result<VendorDocumentFile[]>> {
  if (idTypeNeedsBack(type) && !back) {
    return { ok: false, error: "Upload both sides of this ID." };
  }
  try {
    const files: VendorDocumentFile[] = [
      {
        name: front.name,
        mimeType: front.type || "application/octet-stream",
        size: front.size,
        url: await putDocumentBlob(front),
        side: "front",
      },
    ];
    if (back) {
      files.push({
        name: back.name,
        mimeType: back.type || "application/octet-stream",
        size: back.size,
        url: await putDocumentBlob(back),
        side: "back",
      });
    }
    return { ok: true, value: files };
  } catch {
    return { ok: false, error: "Could not store the identity document in this browser." };
  }
}

/** POST /vendor/applications — multipart on the real API (fields + document
 *  files + consent). Creates account (`applied`) + application + document. */
export async function submitApplication(input: ApplicationInput): Promise<Result<{ accountId: string }>> {
  const db = readDb();
  const email = input.email.trim().toLowerCase();
  if (email === DEMO_EMAIL || db.accounts.some((a) => a.email.toLowerCase() === email)) {
    return { ok: false, error: "An account with this email already exists. Log in instead." };
  }
  if (!input.document.consent || !input.document.consentAt) {
    return { ok: false, error: "Please agree so we can use the document to verify your identity." };
  }
  const stored = await storeDocumentFiles(input.document.type, input.document.front, input.document.back);
  if (!stored.ok) return stored;

  const accountId = id();
  const documentId = id();
  const now = new Date().toISOString();
  const document: VendorDocument = {
    id: documentId,
    vendorId: accountId,
    type: input.document.type,
    files: stored.value,
    status: "submitted",
    consentAt: input.document.consentAt,
    submittedAt: now,
  };
  const account: VendorAccount = {
    id: accountId,
    email,
    password: input.password,
    contactName: input.contactName.trim(),
    whatsapp: input.whatsapp.trim(),
    status: "applied",
    documentId,
    createdAt: now,
  };
  const application: VendorApplication = {
    id: id(),
    accountId,
    businessName: input.businessName.trim(),
    category: input.category,
    baseCity: input.baseCity,
    contactName: input.contactName.trim(),
    whatsapp: input.whatsapp.trim(),
    email,
    workLink: input.workLink.trim(),
    consent: true,
    foundingPartner: input.foundingPartner || undefined,
    documentId,
    submittedAt: now,
  };
  writeDb({
    ...db,
    accounts: [...db.accounts, account],
    applications: [...db.applications, application],
    documents: [...db.documents, document],
  });
  return { ok: true, value: { accountId } };
}

/** GET /vendor/me/documents — identity document for the signed-in vendor. */
export async function getMyDocuments(): Promise<VendorDocument | null> {
  const db = readDb();
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  if (!account?.documentId) return null;
  return db.documents.find((d) => d.id === account.documentId) ?? null;
}

export function useMyDocument(): VendorDocument | null {
  const db = useMockDb();
  const remote = useRemoteVendorStore();
  if (remote.active) {
    const doc = remote.document;
    if (!doc) return null;
    return {
      id: "",
      vendorId: remote.account?.id ?? "",
      type: doc.type as VendorIdType,
      files: [],
      status: doc.status as VendorDocument["status"],
      rejectReason: doc.rejectReason,
      consentAt: "",
      submittedAt: "",
    };
  }
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  if (!account?.documentId) return null;
  return db.documents.find((d) => d.id === account.documentId) ?? null;
}

export type ReuploadDocumentInput = {
  type: VendorIdType;
  front: File;
  back?: File | null;
  consent: true;
  consentAt: string;
};

/** POST /vendor/me/documents — re-upload after rejection (status → submitted). */
export async function submitMyDocument(input: ReuploadDocumentInput): Promise<Result<VendorDocument>> {
  const db = readDb();
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  if (!account) return { ok: false, error: "Sign in to upload a document." };
  if (!input.consent || !input.consentAt) {
    return { ok: false, error: "Please agree so we can use the document to verify your identity." };
  }
  const existing = account.documentId
    ? db.documents.find((d) => d.id === account.documentId)
    : undefined;
  if (existing && existing.status === "approved") {
    return { ok: false, error: "Your identity is already verified." };
  }
  const stored = await storeDocumentFiles(input.type, input.front, input.back);
  if (!stored.ok) return stored;

  const now = new Date().toISOString();
  const documentId = existing?.id ?? id();
  const document: VendorDocument = {
    id: documentId,
    vendorId: account.id,
    type: input.type,
    files: stored.value,
    status: "submitted",
    consentAt: input.consentAt,
    submittedAt: now,
  };
  const documents = existing
    ? db.documents.map((d) => (d.id === documentId ? document : d))
    : [...db.documents, document];
  writeDb({
    ...db,
    documents,
    accounts: db.accounts.map((a) => (a.id === account.id ? { ...a, documentId } : a)),
  });
  return { ok: true, value: document };
}

/** Ensure the demo vendor has an approved SAMPLE document in IndexedDB. */
async function ensureDemoDocument(db: MockDb, accountId: string): Promise<MockDb> {
  const existing = db.documents.find((d) => d.id === DEMO_DOCUMENT_ID);
  if (existing?.status === "approved" && existing.files.length > 0) {
    if (!db.accounts.some((a) => a.id === accountId && a.documentId === DEMO_DOCUMENT_ID)) {
      return {
        ...db,
        accounts: db.accounts.map((a) => (a.id === accountId ? { ...a, documentId: DEMO_DOCUMENT_ID } : a)),
      };
    }
    return db;
  }
  try {
    const blob = await createSampleDocumentBlob("SAMPLE");
    const url = await putDocumentBlob(blob, `demo-sample-${DEMO_DOCUMENT_ID}`);
    const document = demoDocument(url);
    const documents = existing
      ? db.documents.map((d) => (d.id === DEMO_DOCUMENT_ID ? document : d))
      : [...db.documents, document];
    return {
      ...db,
      documents,
      accounts: db.accounts.map((a) => (a.id === accountId ? { ...a, documentId: DEMO_DOCUMENT_ID } : a)),
    };
  } catch {
    return db;
  }
}

/* ---------------------------------------------------------------- auth */

/** POST /auth/login — starts the session. The demo credentials
 *  (vendor@gmail.com / 123456) always work and seed the demo vendor. */
export async function login(emailRaw: string, password: string): Promise<Result<VendorAccount>> {
  let db = readDb();
  const email = emailRaw.trim().toLowerCase();

  if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
    let account = db.accounts.find((a) => a.id === demoAccount().id);
    if (!account) {
      account = demoAccount();
      db = {
        ...db,
        accounts: [...db.accounts, account],
        inquiries: [...db.inquiries, ...demoInquiries().filter((i) => !db.inquiries.some((e) => e.id === i.id))],
      };
    }
    // The demo vendor owns the Aperture & Marigold sample row (lst-01). The
    // seed mirrors it slim (no content), so on login we upgrade it in place
    // to the full listing — keeping any status the admin set since, and any
    // edits the vendor already made (a row with content is left alone).
    const existing = db.listings.find((l) => l.id === DEMO_LISTING_ID);
    if (!existing || (existing.portfolio.length === 0 && existing.about.length === 0)) {
      const full: VendorListing = { ...demoListing(), ...(existing ? { status: existing.status } : {}) };
      db = {
        ...db,
        listings: existing
          ? db.listings.map((l) => (l.id === DEMO_LISTING_ID ? full : l))
          : [...db.listings, full],
      };
    } else if (existing.accountId !== account.id) {
      const accountId = account.id;
      db = {
        ...db,
        listings: db.listings.map((l) => (l.id === DEMO_LISTING_ID ? { ...l, accountId } : l)),
      };
    }
    const demoAccountId = account.id;
    db = await ensureDemoDocument(db, demoAccountId);
    const refreshed = db.accounts.find((a) => a.id === demoAccountId) ?? account;
    writeDb({ ...db, sessionAccountId: refreshed.id });
    return { ok: true, value: refreshed };
  }

  const account = db.accounts.find((a) => a.email.toLowerCase() === email);
  if (!account) return { ok: false, error: "No account with that email. Apply on List Your Business first." };
  if (account.password !== password) return { ok: false, error: "That password does not match." };
  writeDb({ ...db, sessionAccountId: account.id });
  return { ok: true, value: account };
}

/** POST /auth/logout */
export async function logout(): Promise<void> {
  clearRemoteVendorStore();
  try {
    await fetch("/api/auth/sign-out", { method: "POST" });
  } catch {
    /* sample mode still clears the local session */
  }
  writeDb({ ...readDb(), sessionAccountId: null });
}

/** GET /me */
export async function getMyAccount(): Promise<VendorAccount | null> {
  if (isRemoteVendorStudioActive()) return getRemoteVendorState().account;
  const db = readDb();
  return db.accounts.find((a) => a.id === db.sessionAccountId) ?? null;
}

/* ------------------------------------------------------------- listing */

function myListing(db: MockDb): VendorListing | null {
  const account = db.accounts.find((a) => a.id === db.sessionAccountId);
  if (!account?.listingId) return null;
  return db.listings.find((l) => l.id === account.listingId) ?? null;
}

/** GET /me/listing */
export async function getMyListing(): Promise<VendorListing | null> {
  if (isRemoteVendorStudioActive()) return getRemoteVendorState().listing;
  return myListing(readDb());
}

/** PATCH /me/listing. Approved vendors edit freely: text, photos, films and the
 *  interview all go live at once, and anything left pending from the old
 *  review flow is released. */
export async function updateMyListing(patch: Partial<VendorListing>): Promise<Result<VendorListing>> {
  if (isRemoteVendorStudioActive()) return patchRemoteListing(patch);
  const db = readDb();
  const listing = myListing(db);
  if (!listing) return { ok: false, error: "No listing on this account yet." };
  // Status and admin flags move only through their own endpoints.
  const {
    status: _s,
    featured: _f,
    featuredOrder: _o,
    verified: _v,
    id: _i,
    accountId: _a,
    reviewNote: _r,
    pendingMediaIds: _p,
    pendingInterview: _pi,
    interview: interviewPatch,
    ...safe
  } = patch;
  void _s; void _f; void _o; void _v; void _i; void _a; void _r; void _p; void _pi;
  const next: VendorListing = {
    ...listing,
    ...safe,
    interview:
      interviewPatch !== undefined ? interviewPatch || undefined : (listing.pendingInterview ?? listing.interview),
    pendingInterview: undefined,
    pendingMediaIds: [],
  };
  const saved = writeDb({ ...db, listings: db.listings.map((l) => (l.id === listing.id ? next : l)) });
  if (!saved) return { ok: false, error: "Could not save in this browser (storage is full or blocked)." };
  return { ok: true, value: next };
}

/** POST /me/listing/publish — an approved vendor puts the listing live without
 *  review (the server also requires a complete checklist). */
export async function publishMyListing(): Promise<Result<VendorListing>> {
  if (isRemoteVendorStudioActive()) return publishRemoteListing();
  const db = readDb();
  const listing = myListing(db);
  if (!listing) return { ok: false, error: "No listing on this account yet." };
  if (listing.status === "published") return { ok: true, value: listing };
  const next: VendorListing = {
    ...listing,
    status: "published",
    verified: true,
    publishedAt: listing.publishedAt ?? new Date().toISOString().slice(0, 10),
    reviewNote: undefined,
    pendingMediaIds: [],
    interview: listing.pendingInterview ?? listing.interview,
    pendingInterview: undefined,
  };
  writeDb({ ...db, listings: db.listings.map((l) => (l.id === listing.id ? next : l)) });
  return { ok: true, value: next };
}

/** Upload a listing photo (signed GCS upload + server sharp processing when remote, local canvas in sample mode). */
export async function uploadListingPhoto(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ ok: true; photo: Photo } | { ok: false; error: string }> {
  if (isRemoteVendorStudioActive()) return uploadRemoteListingPhoto(file, onProgress);
  onProgress?.(40);
  const res = await processPhotoFile(file);
  onProgress?.(100);
  return res;
}

/** Reload the vendor's listing, enquiries and overview from the server (used after a 409 version conflict). */
export async function reloadMyListing(): Promise<void> {
  if (isRemoteVendorStudioActive()) await reloadRemoteVendorStudio();
}

/** True when the studio is backed by the live Nest API. */
export function isRemoteStudio(): boolean {
  return isRemoteVendorStudioActive();
}

/** Live server-computed overview counters (null in sample mode; OverviewPage falls back to computing from inquiries). */
export function useMyOverview(): RemoteOverview | null {
  const remote = useRemoteVendorStore();
  return remote.active ? remote.overview : null;
}

/** POST /me/wedding-submissions/photos/* — upload one photo for a real-wedding submission. */
export async function uploadSubmissionPhoto(
  file: File,
  submissionKey: string,
  onProgress?: (pct: number) => void,
): Promise<{ ok: true; photo: Photo } | { ok: false; error: string }> {
  if (isRemoteVendorStudioActive()) return uploadRemoteSubmissionPhoto(file, submissionKey, onProgress);
  onProgress?.(40);
  const res = await processPhotoFile(file);
  onProgress?.(100);
  return res;
}

/** POST /me/wedding-submissions — submit a real wedding for editorial review. */
export async function submitWeddingSubmission(input: {
  coupleNames: string;
  weddingMonth: string;
  venue: string;
  city: string;
  note?: string;
  couplePermission: boolean;
  photos?: Photo[];
  submissionKey?: string;
}): Promise<Result<WeddingSubmission>> {
  if (isRemoteVendorStudioActive()) return createRemoteWeddingSubmission(input);
  const row: WeddingSubmission = {
    id: `ws-${Date.now().toString(36)}`,
    coupleNames: input.coupleNames.trim(),
    weddingMonth: input.weddingMonth,
    venue: input.venue.trim(),
    city: input.city.trim(),
    note: input.note?.trim() || undefined,
    photos: input.photos ?? [],
    permission: true,
    status: "pending",
    submittedAt: new Date().toISOString(),
  };
  const db = readDb();
  const listing = myListing(db);
  if (!listing) return { ok: false, error: "No listing on this account yet." };
  const weddingSubmissions = [...(listing.weddingSubmissions ?? []), row];
  const next = { ...listing, weddingSubmissions };
  writeDb({ ...db, listings: db.listings.map((l) => (l.id === listing.id ? next : l)) });
  return { ok: true, value: row };
}

/** PATCH /me/wedding-submissions/{id} — after "Edits requested", send the corrected wedding back for review. */
export async function updateWeddingSubmission(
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
): Promise<Result<WeddingSubmission>> {
  if (isRemoteVendorStudioActive()) return updateRemoteWeddingSubmission(id, input);
  const db = readDb();
  const listing = myListing(db);
  const current = listing?.weddingSubmissions?.find((w) => w.id === id);
  if (!listing || !current) return { ok: false, error: "Submission not found." };
  if (current.status !== "edits_requested") {
    return { ok: false, error: "A submission can be changed only after edits are requested." };
  }
  const row: WeddingSubmission = {
    ...current,
    coupleNames: input.coupleNames.trim(),
    weddingMonth: input.weddingMonth,
    venue: input.venue.trim(),
    city: input.city.trim(),
    note: input.note?.trim() || undefined,
    photos: input.photos ?? [],
    adminNote: undefined,
    status: "pending",
  };
  const weddingSubmissions = (listing.weddingSubmissions ?? []).map((w) => (w.id === id ? row : w));
  const next = { ...listing, weddingSubmissions };
  writeDb({ ...db, listings: db.listings.map((l) => (l.id === listing.id ? next : l)) });
  return { ok: true, value: row };
}

/** GET /me/inquiries */
export async function listMyInquiries(): Promise<Inquiry[]> {
  if (isRemoteVendorStudioActive()) return getRemoteVendorState().inquiries;
  const db = readDb();
  const listing = myListing(db);
  return listing
    ? db.inquiries
        .filter((i) => i.listingId === listing.id)
        .map((i) => normalizeInquiry(i as never))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
}

export type CreateInquiryInput = {
  vendorSlug: string;
  name: string;
  whatsapp: string;
  city: string;
  message: string;
  source: InquirySource;
  partner?: string;
  email?: string;
  date?: string;
  weddingMonth?: string;
  guests?: number;
  budget?: string;
  collection?: string;
  booking?: InquiryBooking;
  coupleEmail?: string;
};

/** POST /inquiries — couple enquiry from a public form (profile, venue, shortlist, book now). */
export async function createInquiry(input: CreateInquiryInput): Promise<Result<Inquiry>> {
  const db = readDb();
  const listing = db.listings.find((l) => l.slug === input.vendorSlug);
  const listingId = listing?.id;
  if (!listingId) return { ok: false, error: "That vendor is not available." };

  const now = new Date().toISOString();
  const inquiry: Inquiry = {
    id: id(),
    listingId,
    name: input.name.trim(),
    partner: input.partner?.trim() || undefined,
    whatsapp: input.whatsapp.trim(),
    email: input.email?.trim() || undefined,
    city: input.city.trim(),
    message: input.message.trim(),
    date: input.date || undefined,
    weddingMonth: input.weddingMonth,
    guests: input.guests,
    budget: input.budget?.trim() || undefined,
    collection: input.collection?.trim() || undefined,
    booking: input.booking,
    source: input.source,
    coupleEmail: input.coupleEmail?.trim().toLowerCase() || undefined,
    status: "new",
    createdAt: now,
    updatedAt: now,
  };
  writeDb({ ...db, inquiries: [...db.inquiries, inquiry] });
  return { ok: true, value: inquiry };
}

export type CoupleInquiryView = Inquiry & { vendorName: string; vendorSlug?: string };

/** GET inquiries for a couple email (couple account). Ensures demo rows exist. */
export async function listCoupleInquiries(emailRaw: string): Promise<CoupleInquiryView[]> {
  let db = readDb();
  const email = emailRaw.trim().toLowerCase();
  if (email === "couple@gmail.com") {
    const missing = demoInquiries().filter(
      (i) => i.coupleEmail === email && !db.inquiries.some((e) => e.id === i.id),
    );
    if (missing.length > 0) {
      db = { ...db, inquiries: [...db.inquiries, ...missing] };
      writeDb(db);
    }
  }
  return db.inquiries
    .filter((i) => i.coupleEmail?.toLowerCase() === email)
    .map((i) => {
      const listing = db.listings.find((l) => l.id === i.listingId);
      const inquiry = normalizeInquiry(i as never);
      return {
        ...inquiry,
        vendorName: listing?.name ?? "Vendor",
        vendorSlug: listing?.status === "published" ? listing.slug : listing?.slug,
      };
    });
}

/** PATCH /me/inquiries/{id} — status, close reason, private note. */
export async function updateInquiry(
  inquiryId: string,
  patch: Partial<Pick<Inquiry, "status" | "closeReason" | "notes">>,
): Promise<Result<Inquiry>> {
  if (isRemoteVendorStudioActive()) return updateRemoteInquiry(inquiryId, patch);
  const db = readDb();
  const listing = myListing(db);
  const inquiry = db.inquiries.find((i) => i.id === inquiryId);
  if (!listing || !inquiry || inquiry.listingId !== listing.id) {
    return { ok: false, error: "No such enquiry on this account." };
  }
  const status = patch.status ?? inquiry.status;
  const closeReason: InquiryCloseReason | undefined =
    status === "closed" ? (patch.closeReason ?? inquiry.closeReason) : undefined;
  const next: Inquiry = normalizeInquiry({
    ...inquiry,
    ...patch,
    status,
    closeReason,
    updatedAt: new Date().toISOString(),
  });
  writeDb({ ...db, inquiries: db.inquiries.map((i) => (i.id === inquiryId ? next : i)) });
  return { ok: true, value: next };
}

/** @deprecated Prefer updateInquiry({ status }). */
export async function setInquiryStatus(id: string, status: InquiryStatus): Promise<Result<Inquiry>> {
  return updateInquiry(id, { status });
}

/* ------------------------------------------- demo admin (/demo only) */

/** GET /admin/applications */
export async function demoListApplications(): Promise<VendorApplication[]> {
  return readDb().applications;
}

/** GET /admin/listings */
export async function demoListListings(): Promise<VendorListing[]> {
  return readDb().listings;
}

/** POST /admin/accounts/{id}/approve — approval creates the listing already
 *  published (complete or not), or publishes an existing draft. */
export async function demoApprove(accountId: string): Promise<void> {
  const db = readDb();
  const account = db.accounts.find((a) => a.id === accountId);
  if (!account) return;
  const today = new Date().toISOString().slice(0, 10);
  let listings = db.listings.map((l) =>
    l.id === account.listingId && l.status === "draft"
      ? { ...l, status: "published" as const, verified: true, publishedAt: l.publishedAt ?? today }
      : l,
  );
  let listingId = account.listingId;
  if (!listingId) {
    const application = db.applications.find((a) => a.accountId === accountId);
    listingId = id();
    listings = [
      ...listings,
      {
        ...emptyListing({
          id: listingId,
          accountId,
          status: "published",
          name: application?.businessName ?? account.contactName,
          slug: slugify(application?.businessName ?? account.contactName, new Set(listings.map((l) => l.slug))),
          category: application?.category ?? "photography-films",
          baseCity: application?.baseCity ?? "mumbai",
        }),
        verified: true,
        publishedAt: today,
      },
    ];
  }
  writeDb({
    ...db,
    listings,
    accounts: db.accounts.map((a) =>
      a.id === accountId ? { ...a, status: "approved", listingId, rejectionNote: undefined } : a,
    ),
  });
}

/** POST /admin/accounts/{id}/reject */
export async function demoReject(accountId: string, note: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    accounts: db.accounts.map((a) => (a.id === accountId ? { ...a, status: "rejected", rejectionNote: note } : a)),
  });
}

/** POST /admin/listings/{id}/publish */
export async function demoPublish(listingId: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    listings: db.listings.map((l) => (l.id === listingId ? { ...l, status: "published" } : l)),
  });
}

/** POST /admin/listings/{id}/unpublish */
export async function demoUnpublish(listingId: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    listings: db.listings.map((l) => (l.id === listingId ? { ...l, status: "unpublished" } : l)),
  });
}

/** POST /admin/listings/{id}/request-changes */
export async function demoRequestChanges(listingId: string, note: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    listings: db.listings.map((l) =>
      l.id === listingId ? { ...l, status: "changes_requested", reviewNote: note } : l,
    ),
  });
}

/** POST /admin/listings/{id}/approve-media — pending photos/films go live. */
export async function demoApproveMedia(listingId: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    listings: db.listings.map((l) => (l.id === listingId ? { ...l, pendingMediaIds: [] } : l)),
  });
}

/** POST /admin/listings/{id}/approve-interview — pending interview goes live. */
export async function demoApproveInterview(listingId: string): Promise<void> {
  const db = readDb();
  writeDb({
    ...db,
    listings: db.listings.map((l) => {
      if (l.id !== listingId || !l.pendingInterview) return l;
      return { ...l, interview: l.pendingInterview, pendingInterview: undefined };
    }),
  });
}

/** Clears the browser's demo data back to the seed state. */
export async function demoReset(): Promise<void> {
  resetDb();
}
