"use client";

/**
 * Soulmates member API. Public marketing pages stay server-rendered; all
 * member reads and writes go through this client module.
 *
 * - Live site (a couple signed in with `remote: true`): every call goes to
 *   `/api/soulmates/*`, which forwards to `/v1/soulmates/*` with the session.
 *   Other members only ever arrive as `SoulmateMemberProfile`, built by the server.
 * - Sample mode: a localStorage mock (+ IndexedDB for files) that follows the
 *   same rules, including the member-safe view of other people.
 */
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type {
  Introduction,
  IntroductionResponse,
  SoulmateBlock,
  SoulmateBlockedMember,
  SoulmateCreatedFor,
  SoulmateDocument,
  SoulmateGender,
  SoulmateIntroductions,
  SoulmateMaritalStatus,
  SoulmateMemberIntroduction,
  SoulmateMemberProfile,
  SoulmatePhoto,
  SoulmatePhotoVisibility,
  SoulmateProfile,
  SoulmateProfileStatus,
  SoulmateReport,
  VendorIdType,
} from "@/data/types";
import { createSampleDocumentBlob, putDocumentBlob } from "@/lib/document-store";
import {
  getCoupleEmail,
  isRemoteCoupleSignedIn,
  refreshCoupleAccount,
  remoteJson,
  useCoupleAccount,
} from "@/lib/couple-auth";
import { uploadIdentityFiles } from "@/lib/identity-upload-client";
import {
  newId,
  readSoulmatesDb,
  updateSoulmatesDb,
  useSoulmatesDb,
  type SoulmatesDb,
} from "@/lib/soulmates-store";

export const SOULMATES_DEMO_EMAIL = "soulmates@gmail.com";
export const SOULMATES_DEMO_PASSWORD = "123456";
export const SOULMATES_DEMO_ACCOUNT_ID = "acct-demo-soulmates";
export const SOULMATES_DEMO_PROFILE_ID = "smp-demo-a";
export const SOULMATES_DEMO_PROFILE_B_ID = "smp-demo-b";
export const SOULMATES_DEMO_PROFILE_C_ID = "smp-demo-c";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** Another member as an introduction (GET /soulmates/me/introductions items). */
export type SoulmateIntroView = SoulmateMemberIntroduction;

/** A photo in a form. New ones carry the file until the profile is saved (live site). */
export type SoulmatePhotoDraft = SoulmatePhoto & { file?: File };

/** A newly chosen identity document, uploaded when the profile is saved. */
export type SoulmateIdentityUpload = {
  type: VendorIdType;
  front: File;
  back?: File | null;
  consentAt: string;
};

export type SoulmateProfileInput = {
  createdFor: SoulmateCreatedFor;
  creator: { name: string; relation: string; whatsapp: string };
  personConsents: boolean;
  basics: SoulmateProfile["basics"];
  work: SoulmateProfile["work"];
  about: SoulmateProfile["about"];
  preferences: SoulmateProfile["preferences"];
  photos: SoulmatePhotoDraft[];
  photoVisibility: SoulmatePhotoVisibility;
  phone: string;
  identityUpload?: SoulmateIdentityUpload;
};

export type SoulmateSettingsPatch = {
  photoVisibility?: SoulmatePhotoVisibility;
  incomePrivate?: boolean;
  familyCanJoin?: boolean;
};

export type SoulmateProfileLookup =
  | { preview: true; profile: SoulmateProfile }
  | { preview: false; introduction: SoulmateIntroView };

const VISIBLE: SoulmateProfileStatus[] = ["live", "paused", "hidden"];
const MOCK_WEEKLY_LIMIT = 5;
const PHOTO_MAX_BYTES = 15 * 1024 * 1024;
export const SOULMATE_PHOTO_MIN_SIDE = 800;

function nowIso(): string {
  return new Date().toISOString();
}

/* -------------------------------------------------------------- helpers */

export function publicDisplayName(profile: Pick<SoulmateProfile, "basics">): string {
  const { firstName, lastName } = profile.basics;
  const initial = lastName.trim()[0]?.toUpperCase() ?? "";
  return initial ? `${firstName} ${initial}.` : firstName;
}

export function ageFromDob(dob: string): number | null {
  if (!dob) return null;
  const b = new Date(dob);
  if (Number.isNaN(b.getTime())) return null;
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export function minMarriageAge(gender: SoulmateGender): number {
  return gender === "man" ? 21 : 18;
}

export function formatHeightCm(cm: number): string {
  const totalIn = Math.round(cm / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn % 12;
  return `${ft}′ ${inch}″ · ${cm} cm`;
}

export function isVerifiedStatus(status: SoulmateProfileStatus): boolean {
  return VISIBLE.includes(status);
}

export function sharedValues(viewer: SoulmateProfile, other: SoulmateMemberProfile): string[] {
  return viewer.preferences.values.filter((v) => other.preferences.values.includes(v));
}

export function preferencesFitBothWays(
  viewer: SoulmateProfile,
  other: SoulmateMemberProfile,
): { ageFits: boolean; locationOverlap: boolean } {
  const otherAge = other.age;
  const viewerAge = ageFromDob(viewer.basics.dateOfBirth);
  const ageFits =
    otherAge !== null &&
    viewerAge !== null &&
    otherAge >= viewer.preferences.ageMin &&
    otherAge <= viewer.preferences.ageMax &&
    viewerAge >= other.preferences.ageMin &&
    viewerAge <= other.preferences.ageMax;
  const mine = viewer.preferences.locations;
  const theirs = other.preferences.locations;
  const locationOverlap =
    mine.length === 0 ||
    theirs.length === 0 ||
    mine.some((l) => theirs.includes(l)) ||
    mine.includes("Anywhere in India") ||
    theirs.includes("Anywhere in India");
  return { ageFits, locationOverlap };
}

/** Name, date of birth, photo and document changes send a verified profile back to review (SOUL-15). */
export function editRequiresReview(
  before: SoulmateProfile,
  after: Pick<SoulmateProfileInput, "basics" | "photos" | "identityUpload">,
): boolean {
  if (before.basics.firstName !== after.basics.firstName) return true;
  if (before.basics.lastName !== after.basics.lastName) return true;
  if (before.basics.dateOfBirth !== after.basics.dateOfBirth) return true;
  if (after.photos.some((p) => p.file)) return true;
  const ids = (list: SoulmatePhoto[]) =>
    list
      .map((p) => p.id)
      .sort()
      .join(",");
  if (ids(before.photos) !== ids(after.photos)) return true;
  return Boolean(after.identityUpload);
}

/* ---------------------------------------------------- live-site cache */

type RemoteOwnProfile = Omit<SoulmateProfile, "identityDocument"> & {
  identityDocument?: Omit<SoulmateDocument, "files"> & {
    files: { side: "front" | "back"; mimeType: string; size: number }[];
  };
  suspendReason?: string;
};

/** The API never returns file names or links for the document, not even to its owner. */
function fromRemoteOwn(raw: RemoteOwnProfile): SoulmateProfile {
  const { identityDocument, suspendReason, ...rest } = raw;
  void suspendReason;
  if (!identityDocument) return rest;
  return {
    ...rest,
    identityDocument: {
      ...identityDocument,
      files: identityDocument.files.map((f) => ({
        name: f.side === "back" ? "Back" : "Front",
        mimeType: f.mimeType,
        size: f.size,
        url: "",
        side: f.side,
      })),
    },
  };
}

type RemoteState = {
  email: string | null;
  loaded: boolean;
  error: string | null;
  profile: SoulmateProfile | null;
  introductions: SoulmateIntroductions | null;
  blocks: SoulmateBlockedMember[] | null;
};

const REMOTE_EMPTY: RemoteState = {
  email: null,
  loaded: false,
  error: null,
  profile: null,
  introductions: null,
  blocks: null,
};
const EMPTY_INTROS: SoulmateIntroductions = {
  thisWeek: [],
  interestedInMe: [],
  waitingForThem: [],
  mutual: [],
  weeklyLimit: MOCK_WEEKLY_LIMIT,
};
const EMPTY_BLOCKS: SoulmateBlockedMember[] = [];

let remoteState = REMOTE_EMPTY;
const remoteListeners = new Set<() => void>();

function setRemote(patch: Partial<RemoteState>) {
  remoteState = { ...remoteState, ...patch };
  remoteListeners.forEach((listener) => listener());
}

function subscribeRemote(listener: () => void) {
  remoteListeners.add(listener);
  return () => {
    remoteListeners.delete(listener);
  };
}

function soulmatesApi<T>(path: string, init?: { method?: string; body?: unknown }) {
  return remoteJson<T>(`/api/soulmates/${path}`, init);
}

let loading: Promise<void> | null = null;
let loadedAt = 0;
/** Photo links from the API last 60 minutes; reload a little before they expire. */
const RELOAD_AFTER_MS = 45 * 60 * 1000;

/** Reload the member's own profile and introductions from the API (live site only). */
export function refreshSoulmates(): Promise<void> {
  if (!isRemoteCoupleSignedIn()) return Promise.resolve();
  if (loading) return loading;
  const email = getCoupleEmail();
  loading = (async () => {
    const me = await soulmatesApi<{ profile: RemoteOwnProfile | null }>("me");
    if (!me.ok) {
      if (me.status === 401) await refreshCoupleAccount();
      setRemote({ email, loaded: true, error: me.error });
      return;
    }
    const profile = me.value.profile ? fromRemoteOwn(me.value.profile) : null;
    const intros = profile ? await soulmatesApi<SoulmateIntroductions>("me/introductions") : null;
    loadedAt = Date.now();
    setRemote({
      email,
      loaded: true,
      error: null,
      profile,
      introductions: intros?.ok ? intros.value : null,
      blocks: remoteState.email === email ? remoteState.blocks : null,
    });
  })().finally(() => {
    loading = null;
  });
  return loading;
}

async function refreshIntroductions(): Promise<void> {
  const res = await soulmatesApi<SoulmateIntroductions>("me/introductions");
  if (res.ok) setRemote({ introductions: res.value });
}

async function refreshBlocks(): Promise<void> {
  const res = await soulmatesApi<SoulmateBlockedMember[]>("blocks");
  setRemote({ blocks: res.ok ? res.value : [] });
}

/** The API copy for a signed-in live account (loaded on first use), or null in sample mode. */
function useRemoteSoulmates(): RemoteState | null {
  const account = useCoupleAccount();
  const state = useSyncExternalStore(subscribeRemote, () => remoteState, () => REMOTE_EMPTY);
  const remote = account?.remote === true;
  const stale = remote && state.email !== (account?.email ?? null);
  useEffect(() => {
    if (stale) void refreshSoulmates();
  }, [stale]);
  useEffect(() => {
    if (!remote) return;
    const reloadIfOld = () => {
      if (document.visibilityState === "visible" && loadedAt && Date.now() - loadedAt > RELOAD_AFTER_MS) {
        void refreshSoulmates();
      }
    };
    const timer = window.setInterval(reloadIfOld, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", reloadIfOld);
    window.addEventListener("focus", reloadIfOld);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", reloadIfOld);
      window.removeEventListener("focus", reloadIfOld);
    };
  }, [remote]);
  if (!remote) return null;
  return stale ? REMOTE_EMPTY : state;
}

/** Member pages wait for this before rendering (always ready in sample mode). */
export function useSoulmatesReady(): { ready: boolean; error: string | null; retry: () => void } {
  const remote = useRemoteSoulmates();
  if (!remote) return { ready: true, error: null, retry: () => undefined };
  return {
    ready: remote.loaded && !remote.error,
    error: remote.error,
    retry: () => void refreshSoulmates(),
  };
}

function apiFail(res: { error: string }): { ok: false; error: string } {
  return { ok: false, error: res.error };
}

/* ------------------------------------------------- sample-mode store */

function accountIdFromEmail(email: string): string {
  if (email === SOULMATES_DEMO_EMAIL) return SOULMATES_DEMO_ACCOUNT_ID;
  return `acct-${email.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function requireEmail(): Result<string> {
  const email = getCoupleEmail();
  if (!email) return { ok: false, error: "Please sign in to continue." };
  return { ok: true, value: email };
}

function emptyDraft(accountId: string): SoulmateProfile {
  const t = nowIso();
  return {
    id: newId("smp"),
    accountId,
    createdFor: "myself",
    creator: { name: "", relation: "self", whatsapp: "" },
    personConsents: false,
    basics: {
      firstName: "",
      lastName: "",
      gender: "woman",
      dateOfBirth: "",
      heightCm: 163,
      maritalStatus: "Never married",
      city: "",
      languages: [],
    },
    work: {
      education: "",
      fieldOfStudy: "",
      profession: "",
      organisation: "",
      incomePrivate: true,
    },
    about: {
      text: "",
      familyType: "Nuclear family",
      familyOutlook: "Moderate",
      familyCanJoin: true,
    },
    preferences: {
      ageMin: 25,
      ageMax: 32,
      locations: [],
      values: [],
    },
    photos: [],
    photoVisibility: "mutual",
    phone: "",
    status: "draft",
    createdAt: t,
    updatedAt: t,
  };
}

function demoProfileA(): SoulmateProfile {
  const t = "2026-10-01T10:00:00.000Z";
  return {
    id: SOULMATES_DEMO_PROFILE_ID,
    accountId: SOULMATES_DEMO_ACCOUNT_ID,
    createdFor: "myself",
    creator: { name: "Meera", relation: "self", whatsapp: "+919811122233" },
    personConsents: true,
    basics: {
      firstName: "Meera",
      lastName: "Nair",
      gender: "woman",
      dateOfBirth: "1996-04-12",
      heightCm: 165,
      maritalStatus: "Never married",
      city: "Bengaluru",
      community: "Malayali",
      languages: ["Malayalam", "English", "Kannada"],
    },
    work: {
      education: "Master’s degree",
      fieldOfStudy: "Design",
      profession: "Product designer",
      organisation: "Quiet Studio",
      incomeBand: "₹10 to 25 lakh",
      incomePrivate: true,
    },
    about: {
      text: "A perfect Sunday looks like coffee, a long walk, and a quiet evening with family. I’m happiest when I’m making something with my hands.",
      familyType: "Nuclear family",
      familyOutlook: "Moderate",
      familyCanJoin: true,
    },
    preferences: {
      ageMin: 28,
      ageMax: 36,
      locations: ["Same city", "South India"],
      values: ["Kindness", "Humour", "Family closeness"],
      note: "Someone kind to waiters, who likes long walks and longer conversations.",
    },
    photos: [],
    photoVisibility: "mutual",
    phone: "+919811122233",
    identityDocument: {
      id: "smdoc-demo-a",
      profileId: SOULMATES_DEMO_PROFILE_ID,
      type: "pan",
      files: [],
      status: "approved",
      consentAt: t,
      submittedAt: t,
      reviewedAt: "2026-10-02T10:00:00.000Z",
    },
    status: "live",
    submittedAt: t,
    verifiedAt: "2026-10-02T12:00:00.000Z",
    createdAt: t,
    updatedAt: t,
  };
}

function demoProfileB(): SoulmateProfile {
  const t = "2026-09-15T10:00:00.000Z";
  return {
    id: SOULMATES_DEMO_PROFILE_B_ID,
    accountId: "acct-demo-soulmates-b",
    createdFor: "myself",
    creator: { name: "Arjun", relation: "self", whatsapp: "+919900011122" },
    personConsents: true,
    basics: {
      firstName: "Arjun",
      lastName: "Menon",
      gender: "man",
      dateOfBirth: "1993-08-03",
      heightCm: 178,
      maritalStatus: "Never married",
      city: "Bengaluru",
      languages: ["Malayalam", "English", "Hindi"],
    },
    work: {
      education: "Master’s degree",
      fieldOfStudy: "Computer science",
      profession: "Software engineer",
      organisation: "Private",
      incomePrivate: true,
    },
    about: {
      text: "I cook on weekends, read more than I should, and I’m looking for someone who laughs easily.",
      familyType: "Joint family",
      familyOutlook: "Traditional",
      familyCanJoin: true,
    },
    preferences: {
      ageMin: 26,
      ageMax: 34,
      locations: ["Same city", "South India"],
      values: ["Kindness", "Shared faith", "Travel"],
    },
    photos: [],
    photoVisibility: "mutual",
    phone: "+919900011122",
    status: "live",
    submittedAt: t,
    verifiedAt: "2026-09-16T12:00:00.000Z",
    createdAt: t,
    updatedAt: t,
  };
}

function demoProfileC(): SoulmateProfile {
  const t = "2026-09-20T10:00:00.000Z";
  return {
    id: SOULMATES_DEMO_PROFILE_C_ID,
    accountId: "acct-demo-soulmates-c",
    createdFor: "myself",
    creator: { name: "Kabir", relation: "self", whatsapp: "+919876543210" },
    personConsents: true,
    basics: {
      firstName: "Kabir",
      lastName: "Shah",
      gender: "man",
      dateOfBirth: "1992-01-20",
      heightCm: 180,
      maritalStatus: "Never married",
      city: "Mumbai",
      languages: ["Hindi", "English", "Gujarati"],
    },
    work: {
      education: "Bachelor’s degree",
      fieldOfStudy: "Business",
      profession: "Founder",
      organisation: "Private",
      incomePrivate: true,
    },
    about: {
      text: "I travel for work and for joy. Looking for a partner who values family and quiet evenings equally.",
      familyType: "Nuclear family",
      familyOutlook: "Liberal",
      familyCanJoin: false,
    },
    preferences: {
      ageMin: 27,
      ageMax: 35,
      locations: ["Anywhere in India"],
      values: ["Ambition", "Travel", "Humour"],
    },
    photos: [],
    photoVisibility: "verified",
    phone: "+919876543210",
    status: "live",
    submittedAt: t,
    verifiedAt: "2026-09-21T12:00:00.000Z",
    createdAt: t,
    updatedAt: t,
  };
}

function demoIntroductions(): Introduction[] {
  return [
    {
      id: "intro-demo-pending",
      profileAId: SOULMATES_DEMO_PROFILE_ID,
      profileBId: SOULMATES_DEMO_PROFILE_B_ID,
      createdBy: "admin-wedoura",
      createdAt: "2026-11-20T09:00:00.000Z",
      note: "Both care about family and South India.",
      responses: { a: "pending", b: "interested" },
      status: "pending",
    },
    {
      id: "intro-demo-mutual",
      profileAId: SOULMATES_DEMO_PROFILE_ID,
      profileBId: SOULMATES_DEMO_PROFILE_C_ID,
      createdBy: "admin-wedoura",
      createdAt: "2026-11-10T09:00:00.000Z",
      note: "Shared interest in travel and humour.",
      responses: { a: "interested", b: "interested" },
      status: "mutual",
    },
  ];
}

/** Seed demo Soulmates data once per browser (sample mode). Safe to call on login. */
export async function ensureSoulmatesDemoSeed(): Promise<void> {
  const db = readSoulmatesDb();
  if (db.profiles.some((p) => p.id === SOULMATES_DEMO_PROFILE_ID)) return;

  let doc: SoulmateDocument | undefined;
  try {
    const blob = await createSampleDocumentBlob("SAMPLE");
    const url = await putDocumentBlob(blob, "soulmates-demo-id");
    doc = {
      id: "smdoc-demo-a",
      profileId: SOULMATES_DEMO_PROFILE_ID,
      type: "pan",
      files: [
        {
          name: "sample-id.png",
          mimeType: "image/png",
          size: blob.size,
          url,
          side: "front",
        },
      ],
      status: "approved",
      consentAt: "2026-10-01T10:00:00.000Z",
      submittedAt: "2026-10-01T10:00:00.000Z",
      reviewedAt: "2026-10-02T10:00:00.000Z",
    };
  } catch {
    /* IndexedDB unavailable */
  }

  const a = demoProfileA();
  if (doc) a.identityDocument = doc;

  updateSoulmatesDb((prev) => ({
    ...prev,
    profiles: [
      ...prev.profiles.filter(
        (p) =>
          p.id !== SOULMATES_DEMO_PROFILE_ID &&
          p.id !== SOULMATES_DEMO_PROFILE_B_ID &&
          p.id !== SOULMATES_DEMO_PROFILE_C_ID,
      ),
      a,
      demoProfileB(),
      demoProfileC(),
    ],
    introductions: [
      ...prev.introductions.filter((i) => !i.id.startsWith("intro-demo-")),
      ...demoIntroductions(),
    ],
  }));
}

function mockMine(): SoulmateProfile | null {
  const email = getCoupleEmail();
  if (!email) return null;
  const accountId = accountIdFromEmail(email);
  return readSoulmatesDb().profiles.find((p) => p.accountId === accountId) ?? null;
}

function mockReplaceMine(next: SoulmateProfile): void {
  updateSoulmatesDb((db) => ({
    ...db,
    profiles: [...db.profiles.filter((p) => p.accountId !== next.accountId), next],
  }));
}

/** Persist an ID upload into IndexedDB (sample mode). */
async function buildSoulmateDocument(
  profileId: string,
  upload: SoulmateIdentityUpload,
): Promise<SoulmateDocument> {
  const files: SoulmateDocument["files"] = [];
  for (const [side, file] of [
    ["front", upload.front],
    ["back", upload.back],
  ] as const) {
    if (!file) continue;
    files.push({
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      url: await putDocumentBlob(file),
      side,
    });
  }
  return {
    id: newId("smdoc"),
    profileId,
    type: upload.type,
    files,
    status: "submitted",
    consentAt: upload.consentAt,
    submittedAt: nowIso(),
  };
}

/** Form input → stored fields (sample mode): photos keep their order, a new document is stored. */
async function mockFields(
  input: SoulmateProfileInput,
  profileId: string,
  existingDoc: SoulmateDocument | undefined,
): Promise<Omit<SoulmateProfileInput, "photos" | "identityUpload"> & {
  photos: SoulmatePhoto[];
  identityDocument?: SoulmateDocument;
}> {
  const { photos, identityUpload, ...fields } = input;
  const identityDocument = identityUpload
    ? await buildSoulmateDocument(profileId, identityUpload)
    : existingDoc;
  return {
    ...fields,
    photos: photos.map((p, i) => ({ id: p.id, url: p.url, order: i, status: p.status })),
    ...(identityDocument ? { identityDocument } : {}),
  };
}

/** SOUL-11 in sample mode: the same rules the server uses to show one member to another. */
function memberView(
  other: SoulmateProfile,
  viewer: SoulmateProfile,
  mutual: boolean,
): SoulmateMemberProfile {
  const showPhotos =
    mutual || (other.photoVisibility === "verified" && isVerifiedStatus(viewer.status));
  const approved = other.photos
    .filter((p) => p.status === "approved")
    .sort((a, b) => a.order - b.order);
  const whatsapp = other.creator.whatsapp;
  return {
    id: other.id,
    displayName: publicDisplayName(other),
    firstName: other.basics.firstName,
    age: ageFromDob(other.basics.dateOfBirth),
    gender: other.basics.gender,
    heightCm: other.basics.heightCm,
    maritalStatus: other.basics.maritalStatus,
    city: other.basics.city,
    ...(other.basics.community ? { community: other.basics.community } : {}),
    languages: other.basics.languages,
    education: other.work.education,
    fieldOfStudy: other.work.fieldOfStudy,
    profession: other.work.profession,
    ...(mutual && !other.work.incomePrivate && other.work.incomeBand
      ? { incomeBand: other.work.incomeBand }
      : {}),
    about: { ...other.about },
    preferences: { ...other.preferences },
    familyLed: other.createdFor !== "myself",
    createdFor: other.createdFor,
    photos: showPhotos ? approved.map((p) => ({ id: p.id, url: p.url, order: p.order })) : [],
    photosHidden: !showPhotos && approved.length > 0,
    ...(mutual && whatsapp ? { whatsapp } : {}),
  };
}

/** The member's own profile as an introduced member reads it, with their own photos shown. */
/** What a verified member you were introduced to sees before a match: approved photos only, and only if your photo setting allows it. */
export function ownPreviewProfile(profile: SoulmateProfile): SoulmateMemberProfile {
  return memberView(profile, { ...profile, status: "live" }, false);
}

function mySideOf(intro: Introduction, mineId: string): "a" | "b" | null {
  if (intro.profileAId === mineId) return "a";
  if (intro.profileBId === mineId) return "b";
  return null;
}

function otherProfileId(intro: Introduction, mineId: string): string {
  return intro.profileAId === mineId ? intro.profileBId : intro.profileAId;
}

function isBlockedPair(a: string, b: string, blocks: SoulmateBlock[]): boolean {
  return blocks.some(
    (x) =>
      (x.blockerProfileId === a && x.blockedProfileId === b) ||
      (x.blockerProfileId === b && x.blockedProfileId === a),
  );
}

function mockIntroView(
  intro: Introduction,
  viewer: SoulmateProfile,
  other: SoulmateProfile,
): SoulmateIntroView {
  const side = mySideOf(intro, viewer.id) ?? "a";
  const theirSide = side === "a" ? "b" : "a";
  return {
    id: intro.id,
    createdAt: intro.createdAt,
    status: intro.status,
    myResponse: intro.responses[side],
    theirResponse: intro.responses[theirSide] === "interested" ? "interested" : "pending",
    profile: memberView(other, viewer, intro.status === "mutual"),
  };
}

function mockIntroViews(mine: SoulmateProfile, db: SoulmatesDb): SoulmateIntroView[] {
  return db.introductions
    .filter((i) => mySideOf(i, mine.id) !== null)
    .filter((i) => !isBlockedPair(mine.id, otherProfileId(i, mine.id), db.blocks))
    .map((i) => {
      const other = db.profiles.find((p) => p.id === otherProfileId(i, mine.id));
      return other ? mockIntroView(i, mine, other) : null;
    })
    .filter((v): v is SoulmateIntroView => Boolean(v));
}

/** Same grouping as GET /v1/soulmates/me/introductions. */
function mockIntroductions(mine: SoulmateProfile | null, db: SoulmatesDb): SoulmateIntroductions {
  if (!mine) return EMPTY_INTROS;
  const items = mockIntroViews(mine, db);
  const unanswered = items
    .filter((i) => i.status === "pending" && i.myResponse === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    thisWeek: unanswered,
    interestedInMe: unanswered.filter((i) => i.theirResponse === "interested"),
    waitingForThem: items
      .filter((i) => i.status === "pending" && i.myResponse === "interested")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    mutual: items.filter((i) => i.status === "mutual"),
    weeklyLimit: MOCK_WEEKLY_LIMIT,
  };
}

function mockSetResponse(
  introductionId: string,
  response: IntroductionResponse,
): Result<SoulmateIntroView> {
  const mine = mockMine();
  if (!mine) return { ok: false, error: "Please sign in." };
  let saved: Introduction | null = null;
  let closed = false;
  updateSoulmatesDb((db) => {
    const intro = db.introductions.find((i) => i.id === introductionId);
    if (!intro) return db;
    const side = mySideOf(intro, mine.id);
    if (!side) return db;
    // Same as the API: nobody can answer once the other side said "not for me".
    if (response !== "pending" && intro.responses[side === "a" ? "b" : "a"] === "not_for_me") {
      closed = true;
      return db;
    }
    const responses = { ...intro.responses, [side]: response };
    let status: Introduction["status"] = "pending";
    if (responses.a === "interested" && responses.b === "interested") status = "mutual";
    else if (responses.a === "not_for_me" || responses.b === "not_for_me") status = "closed";
    const next = { ...intro, responses, status };
    saved = next;
    return {
      ...db,
      introductions: db.introductions.map((i) => (i.id === introductionId ? next : i)),
    };
  });
  const intro = saved as Introduction | null;
  if (closed) return { ok: false, error: "This profile isn't available." };
  if (!intro) return { ok: false, error: "Introduction not found." };
  const other = readSoulmatesDb().profiles.find((p) => p.id === otherProfileId(intro, mine.id));
  if (!other) return { ok: false, error: "This profile isn't available." };
  return { ok: true, value: mockIntroView(intro, mine, other) };
}

/* ------------------------------------------------------ own profile */

/** GET /soulmates/me */
export async function getMySoulmateProfile(): Promise<SoulmateProfile | null> {
  if (isRemoteCoupleSignedIn()) {
    await refreshSoulmates();
    return remoteState.profile;
  }
  const auth = requireEmail();
  if (!auth.ok) return null;
  if (auth.value === SOULMATES_DEMO_EMAIL) await ensureSoulmatesDemoSeed();
  return mockMine();
}

export function useMySoulmateProfile(): SoulmateProfile | null {
  const remote = useRemoteSoulmates();
  const db = useSoulmatesDb();
  const email = useCoupleAccount()?.email ?? null;
  return useMemo(() => {
    if (remote) return remote.profile;
    if (!email) return null;
    const accountId = accountIdFromEmail(email);
    return db.profiles.find((p) => p.accountId === accountId) ?? null;
  }, [remote, db, email]);
}

function photoContentType(file: File): string | null {
  if (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp") {
    return file.type;
  }
  if (/\.jpe?g$/i.test(file.name)) return "image/jpeg";
  if (/\.png$/i.test(file.name)) return "image/png";
  if (/\.webp$/i.test(file.name)) return "image/webp";
  return null;
}

async function shortSide(file: File): Promise<number | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    bitmap.close();
    return side;
  } catch {
    return null;
  }
}

/**
 * Check a chosen photo and keep it for the form. Sample mode stores it in
 * IndexedDB; on the live site it is uploaded when the profile is saved.
 */
export async function uploadSoulmatePhoto(
  file: File,
  order: number,
): Promise<Result<SoulmatePhotoDraft>> {
  if (!photoContentType(file)) return { ok: false, error: "Use a JPG, PNG or WebP photo." };
  if (file.size > PHOTO_MAX_BYTES) return { ok: false, error: "Each photo must be 15 MB or smaller." };
  const side = await shortSide(file);
  if (side !== null && side < SOULMATE_PHOTO_MIN_SIDE) {
    return {
      ok: false,
      error: `Photos must be at least ${SOULMATE_PHOTO_MIN_SIDE} pixels on the short side.`,
    };
  }
  if (isRemoteCoupleSignedIn()) {
    return {
      ok: true,
      value: { id: newId("draft"), url: URL.createObjectURL(file), order, status: "pending", file },
    };
  }
  try {
    const url = await putDocumentBlob(file);
    return { ok: true, value: { id: newId("smph"), url, order, status: "pending" } };
  } catch {
    return { ok: false, error: "This browser could not keep the photo. Please try again." };
  }
}

/** Local draft id → server photo id, so a retried save never uploads the same photo twice. */
const uploadedDrafts = new Map<string, string>();

async function uploadRemotePhoto(
  file: File,
  before: SoulmateProfile,
): Promise<Result<{ profile: SoulmateProfile; photoId: string }>> {
  const contentType = photoContentType(file);
  if (!contentType) return { ok: false, error: "Use a JPG, PNG or WebP photo." };
  const start = await soulmatesApi<{
    uploadId: string;
    uploadUrl: string;
    headers: Record<string, string>;
  }>("me/photos/uploads", { method: "POST", body: { contentType, size: file.size } });
  if (!start.ok) return apiFail(start);
  try {
    const put = await fetch(start.value.uploadUrl, {
      method: "PUT",
      headers: start.value.headers,
      body: file,
    });
    if (!put.ok) return { ok: false, error: "The photo could not be uploaded. Please try again." };
  } catch {
    return { ok: false, error: "The photo could not be uploaded. Please try again." };
  }
  const done = await soulmatesApi<RemoteOwnProfile>("me/photos", {
    method: "POST",
    body: { uploadId: start.value.uploadId, contentType },
  });
  if (!done.ok) return apiFail(done);
  const profile = fromRemoteOwn(done.value);
  const known = new Set(before.photos.map((p) => p.id));
  const added = profile.photos.find((p) => !known.has(p.id));
  return { ok: true, value: { profile, photoId: added?.id ?? "" } };
}

/**
 * Live site: PUT /soulmates/me with the fields, then photo removals, uploads
 * and order, then the identity document. The server decides whether a
 * verified profile goes back to review.
 */
async function remoteSave(input: SoulmateProfileInput): Promise<Result<SoulmateProfile>> {
  const { photos, identityUpload, ...fields } = input;
  // Emptied optional fields go as "" (the API clears them); undefined would be dropped.
  const body = {
    ...fields,
    basics: { ...fields.basics, community: fields.basics.community ?? "" },
    work: { ...fields.work, incomeBand: fields.work.incomeBand ?? "" },
    preferences: { ...fields.preferences, note: fields.preferences.note ?? "" },
  };
  const saved = await soulmatesApi<RemoteOwnProfile>("me", { method: "PUT", body });
  if (!saved.ok) return apiFail(saved);
  let profile = fromRemoteOwn(saved.value);
  setRemote({ profile });

  const serverIdOf = (p: SoulmatePhotoDraft) => (p.file ? uploadedDrafts.get(p.id) : p.id);
  const keep = new Set(photos.map(serverIdOf).filter((id): id is string => Boolean(id)));
  for (const photo of profile.photos) {
    if (keep.has(photo.id)) continue;
    const res = await soulmatesApi<RemoteOwnProfile>(`me/photos/${encodeURIComponent(photo.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return apiFail(res);
    profile = fromRemoteOwn(res.value);
    setRemote({ profile });
  }

  const order: string[] = [];
  for (const draft of photos) {
    const known = serverIdOf(draft);
    if (known && profile.photos.some((p) => p.id === known)) {
      order.push(known);
      continue;
    }
    if (!draft.file) continue;
    const up = await uploadRemotePhoto(draft.file, profile);
    if (!up.ok) return up;
    profile = up.value.profile;
    setRemote({ profile });
    if (up.value.photoId) {
      uploadedDrafts.set(draft.id, up.value.photoId);
      order.push(up.value.photoId);
    }
  }

  const current = profile.photos.map((p) => p.id);
  const wanted = order.filter((id) => current.includes(id));
  if (wanted.length === current.length && wanted.join(",") !== current.join(",")) {
    const res = await soulmatesApi<RemoteOwnProfile>("me/photos/order", {
      method: "PUT",
      body: { photoIds: wanted },
    });
    if (!res.ok) return apiFail(res);
    profile = fromRemoteOwn(res.value);
    setRemote({ profile });
  }

  if (identityUpload) {
    const files = await uploadIdentityFiles({
      type: identityUpload.type,
      front: identityUpload.front,
      back: identityUpload.back,
    });
    if (!files.ok) return apiFail(files);
    const res = await soulmatesApi<RemoteOwnProfile>("me/identity-document", {
      method: "POST",
      body: {
        type: identityUpload.type,
        frontUploadToken: files.frontUploadToken,
        ...(files.backUploadToken ? { backUploadToken: files.backUploadToken } : {}),
        consent: true,
      },
    });
    if (!res.ok) return apiFail(res);
    profile = fromRemoteOwn(res.value);
    setRemote({ profile });
  }
  return { ok: true, value: profile };
}

/** PUT /soulmates/me — create or update the draft (SOUL-01). */
export async function saveMySoulmateProfile(
  input: SoulmateProfileInput,
): Promise<Result<SoulmateProfile>> {
  if (isRemoteCoupleSignedIn()) return remoteSave(input);
  const auth = requireEmail();
  if (!auth.ok) return auth;
  const accountId = accountIdFromEmail(auth.value);
  const existing = mockMine();
  const base = existing ?? { ...emptyDraft(accountId), accountId };
  const fields = await mockFields(input, base.id, existing?.identityDocument);
  const next: SoulmateProfile = { ...base, ...fields, updatedAt: nowIso() };
  mockReplaceMine(next);
  return { ok: true, value: next };
}

/** POST /soulmates/me/submit. `terms` is the tick on the last step; a resubmission keeps the first one. */
export async function submitMySoulmateProfile(opts?: {
  terms?: boolean;
}): Promise<Result<SoulmateProfile>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<RemoteOwnProfile>("me/submit", {
      method: "POST",
      body: opts?.terms ? { terms: true } : {},
    });
    if (!res.ok) return apiFail(res);
    const profile = fromRemoteOwn(res.value);
    setRemote({ profile });
    return { ok: true, value: profile };
  }
  const existing = mockMine();
  if (!existing) return { ok: false, error: "Save your profile before submitting." };
  if (!existing.photos.some((p) => p.status !== "rejected")) {
    return { ok: false, error: "Please add at least one photo." };
  }
  const t = nowIso();
  const next: SoulmateProfile = {
    ...existing,
    status: "in_review",
    submittedAt: t,
    updatedAt: t,
    changeRequest: undefined,
    rejectReason: undefined,
  };
  mockReplaceMine(next);
  return { ok: true, value: next };
}

/**
 * Edit page save. On the live site the server sends a verified profile back to
 * review when needed; `sendToReview` resubmits a profile with requested changes.
 */
export async function updateMySoulmateProfile(
  input: SoulmateProfileInput,
  opts?: { sendToReview?: boolean },
): Promise<Result<SoulmateProfile>> {
  if (isRemoteCoupleSignedIn()) {
    const saved = await remoteSave(input);
    if (!saved.ok) return saved;
    if (opts?.sendToReview && saved.value.status === "changes_requested") {
      return submitMySoulmateProfile();
    }
    return saved;
  }
  const existing = mockMine();
  if (!existing) return { ok: false, error: "No profile to update." };
  const fields = await mockFields(input, existing.id, existing.identityDocument);
  const t = nowIso();
  const wasVisible = isVerifiedStatus(existing.status);
  const toReview =
    Boolean(opts?.sendToReview) && (wasVisible || existing.status === "changes_requested");
  const next: SoulmateProfile = {
    ...existing,
    ...fields,
    updatedAt: t,
    status: toReview ? "in_review" : existing.status,
    submittedAt: toReview ? t : existing.submittedAt,
    changeRequest: toReview ? undefined : existing.changeRequest,
    verifiedAt: toReview && wasVisible ? undefined : existing.verifiedAt,
  };
  mockReplaceMine(next);
  return { ok: true, value: next };
}

/** PATCH /soulmates/me/visibility */
export async function setMySoulmateVisibility(
  status: Extract<SoulmateProfileStatus, "live" | "paused" | "hidden">,
): Promise<Result<SoulmateProfile>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<RemoteOwnProfile>("me/visibility", {
      method: "PATCH",
      body: { status },
    });
    if (!res.ok) return apiFail(res);
    const profile = fromRemoteOwn(res.value);
    setRemote({ profile });
    return { ok: true, value: profile };
  }
  const existing = mockMine();
  if (!existing || !isVerifiedStatus(existing.status)) {
    return { ok: false, error: "Only a verified profile can change visibility." };
  }
  const next = { ...existing, status, updatedAt: nowIso() };
  mockReplaceMine(next);
  return { ok: true, value: next };
}

/** PATCH /soulmates/me/settings — privacy toggles that save immediately. */
export async function updateMySoulmateSettings(
  patch: SoulmateSettingsPatch,
): Promise<Result<SoulmateProfile>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<RemoteOwnProfile>("me/settings", {
      method: "PATCH",
      body: patch,
    });
    if (!res.ok) return apiFail(res);
    const profile = fromRemoteOwn(res.value);
    setRemote({ profile });
    return { ok: true, value: profile };
  }
  const existing = mockMine();
  if (!existing) return { ok: false, error: "No profile to update." };
  const next: SoulmateProfile = {
    ...existing,
    photoVisibility: patch.photoVisibility ?? existing.photoVisibility,
    work: { ...existing.work, incomePrivate: patch.incomePrivate ?? existing.work.incomePrivate },
    about: { ...existing.about, familyCanJoin: patch.familyCanJoin ?? existing.about.familyCanJoin },
    updatedAt: nowIso(),
  };
  mockReplaceMine(next);
  return { ok: true, value: next };
}

/** POST /soulmates/me/delete — the member typed DELETE (D-49). */
export async function deleteMySoulmateProfile(): Promise<Result<true>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<{ deleted: true }>("me/delete", {
      method: "POST",
      body: { confirm: "DELETE" },
    });
    if (!res.ok) return apiFail(res);
    setRemote({ profile: null, introductions: null, blocks: null });
    return { ok: true, value: true };
  }
  const mine = mockMine();
  if (!mine) return { ok: false, error: "No profile to delete." };
  if (mine.status === "suspended") {
    return { ok: false, error: "Your profile is suspended. Please write to us to delete it." };
  }
  updateSoulmatesDb((db) => ({
    ...db,
    profiles: db.profiles.filter((p) => p.id !== mine.id),
    introductions: db.introductions.filter(
      (i) => i.profileAId !== mine.id && i.profileBId !== mine.id,
    ),
    blocks: db.blocks.filter(
      (b) => b.blockerProfileId !== mine.id && b.blockedProfileId !== mine.id,
    ),
  }));
  return { ok: true, value: true };
}

/* ---------------------------------------------------- introductions */

/** GET /soulmates/me/introductions */
export function useMyIntroductions(): SoulmateIntroductions {
  const remote = useRemoteSoulmates();
  const db = useSoulmatesDb();
  const mine = useMySoulmateProfile();
  return useMemo(() => {
    if (remote) return remote.introductions ?? EMPTY_INTROS;
    return mockIntroductions(mine, db);
  }, [remote, db, mine]);
}

export function useThisWeekIntroductions(): SoulmateIntroView[] {
  return useMyIntroductions().thisWeek;
}

/** They said interested first; I have not answered. */
export function useInterestedInMe(): SoulmateIntroView[] {
  return useMyIntroductions().interestedInMe;
}

export function useMutualIntroductions(): SoulmateIntroView[] {
  return useMyIntroductions().mutual;
}

/** I said yes; waiting for the other side. */
export function useWaitingForThem(): SoulmateIntroView[] {
  return useMyIntroductions().waitingForThem;
}

/* The member's last visit to their Soulmates home, kept in this browser, so the
   activity dot lights only for something newer (an introduction, an interest, a match). */
const SEEN_KEY = "wedoura:soulmates-seen";
let seenAt: string | null = null;
const seenListeners = new Set<() => void>();

function readSeenAt(): string {
  if (seenAt === null) {
    try {
      seenAt = window.localStorage.getItem(SEEN_KEY) ?? "";
    } catch {
      seenAt = "";
    }
  }
  return seenAt;
}

function subscribeSeen(listener: () => void) {
  seenListeners.add(listener);
  return () => seenListeners.delete(listener);
}

/** Called by the Soulmates home: everything shown there counts as seen. */
export function markSoulmatesSeen(at: string) {
  if (at <= readSeenAt()) return;
  seenAt = at;
  try {
    window.localStorage.setItem(SEEN_KEY, at);
  } catch {
    /* private mode: the dot just stays session-only */
  }
  for (const listener of seenListeners) listener();
}

/** Newest introduction, interest or match date across the member's lists. */
export function latestSoulmatesActivity(intros: SoulmateIntroductions): string {
  const dates = [
    intros.latestIntroductionAt,
    intros.latestInterestAt,
    ...intros.thisWeek.map((i) => i.createdAt),
    ...intros.interestedInMe.map((i) => i.theirInterestAt ?? i.createdAt),
    ...intros.mutual.map((i) => i.mutualAt ?? i.createdAt),
  ].filter((d): d is string => Boolean(d));
  return dates.sort().at(-1) ?? "";
}

/** Dot when something arrived after the member last opened their Soulmates home. */
export function useSoulmatesActivityDot(): boolean {
  const intros = useMyIntroductions();
  const seen = useSyncExternalStore(subscribeSeen, readSeenAt, () => "");
  const latest = latestSoulmatesActivity(intros);
  return latest !== "" && latest > seen;
}

/** POST /soulmates/introductions/{id}/respond */
export async function respondToIntroduction(
  introductionId: string,
  response: Exclude<IntroductionResponse, "pending">,
): Promise<Result<SoulmateIntroView>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<SoulmateIntroView>(
      `introductions/${encodeURIComponent(introductionId)}/respond`,
      { method: "POST", body: { response } },
    );
    if (!res.ok) return apiFail(res);
    await refreshIntroductions();
    return { ok: true, value: res.value };
  }
  return mockSetResponse(introductionId, response);
}

/** POST /soulmates/introductions/{id}/undo (toast undo). */
export async function undoIntroductionResponse(
  introductionId: string,
): Promise<Result<SoulmateIntroView>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<SoulmateIntroView>(
      `introductions/${encodeURIComponent(introductionId)}/undo`,
      { method: "POST", body: {} },
    );
    if (!res.ok) return apiFail(res);
    await refreshIntroductions();
    return { ok: true, value: res.value };
  }
  return mockSetResponse(introductionId, "pending");
}

/** GET /soulmates/profiles/{id} — someone you were introduced to, or your own preview. */
export async function getSoulmateProfileForMember(
  profileId: string,
): Promise<Result<SoulmateProfileLookup>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<
      | { preview: true; profile: RemoteOwnProfile }
      | { preview: false; introduction: SoulmateIntroView }
    >(`profiles/${encodeURIComponent(profileId)}`);
    if (!res.ok) return apiFail(res);
    return res.value.preview
      ? { ok: true, value: { preview: true, profile: fromRemoteOwn(res.value.profile) } }
      : { ok: true, value: res.value };
  }
  const mine = await getMySoulmateProfile();
  if (!mine) return { ok: false, error: "Please sign in." };
  if (profileId === mine.id) return { ok: true, value: { preview: true, profile: mine } };
  const db = readSoulmatesDb();
  const view = mockIntroViews(mine, db).find(
    (v) => v.profile.id === profileId && v.status !== "closed",
  );
  if (!view) return { ok: false, error: "This profile isn't available." };
  return { ok: true, value: { preview: false, introduction: view } };
}

/* -------------------------------------------------- reports, blocks */

/** POST /soulmates/reports */
export async function reportSoulmateProfile(input: {
  reportedProfileId: string;
  reason: string;
  note: string;
}): Promise<Result<true>> {
  const note = input.note.trim();
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<{ id: string }>("reports", {
      method: "POST",
      body: {
        reportedProfileId: input.reportedProfileId,
        reason: input.reason,
        ...(note ? { note } : {}),
      },
    });
    return res.ok ? { ok: true, value: true } : apiFail(res);
  }
  const mine = mockMine();
  if (!mine) return { ok: false, error: "Please sign in." };
  const report: SoulmateReport = {
    id: newId("smr"),
    reporterProfileId: mine.id,
    reportedProfileId: input.reportedProfileId,
    reason: input.reason.trim(),
    note,
    createdAt: nowIso(),
    status: "open",
  };
  updateSoulmatesDb((db) => ({ ...db, reports: [...db.reports, report] }));
  return { ok: true, value: true };
}

/** GET /soulmates/blocks */
export function useMyBlocks(): SoulmateBlockedMember[] {
  const remote = useRemoteSoulmates();
  const db = useSoulmatesDb();
  const mine = useMySoulmateProfile();
  const needsLoad = Boolean(remote?.loaded && remote.profile && remote.blocks === null);
  useEffect(() => {
    if (needsLoad) void refreshBlocks();
  }, [needsLoad]);
  return useMemo(() => {
    if (remote) return remote.blocks ?? EMPTY_BLOCKS;
    if (!mine) return EMPTY_BLOCKS;
    return db.blocks
      .filter((b) => b.blockerProfileId === mine.id)
      .map((b) => {
        const blocked = db.profiles.find((p) => p.id === b.blockedProfileId);
        return blocked
          ? { profileId: blocked.id, displayName: publicDisplayName(blocked), blockedAt: b.createdAt }
          : null;
      })
      .filter((x): x is SoulmateBlockedMember => Boolean(x));
  }, [remote, db, mine]);
}

/** POST /soulmates/blocks — also closes introductions both ways. */
export async function blockSoulmateProfile(blockedProfileId: string): Promise<Result<true>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<{ blocked: true }>("blocks", {
      method: "POST",
      body: { profileId: blockedProfileId },
    });
    if (!res.ok) return apiFail(res);
    await Promise.all([refreshIntroductions(), refreshBlocks()]);
    return { ok: true, value: true };
  }
  const mine = mockMine();
  if (!mine) return { ok: false, error: "Please sign in." };
  const exists = readSoulmatesDb().blocks.some(
    (b) => b.blockerProfileId === mine.id && b.blockedProfileId === blockedProfileId,
  );
  if (exists) return { ok: true, value: true };
  const block: SoulmateBlock = {
    id: newId("smb"),
    blockerProfileId: mine.id,
    blockedProfileId,
    createdAt: nowIso(),
  };
  updateSoulmatesDb((db) => ({
    ...db,
    blocks: [...db.blocks, block],
    introductions: db.introductions.map((i) =>
      otherProfileId(i, mine.id) === blockedProfileId && mySideOf(i, mine.id)
        ? { ...i, status: "closed" as const }
        : i,
    ),
  }));
  return { ok: true, value: true };
}

/** DELETE /soulmates/blocks/{profileId} */
export async function unblockSoulmateProfile(blockedProfileId: string): Promise<Result<true>> {
  if (isRemoteCoupleSignedIn()) {
    const res = await soulmatesApi<{ blocked: false }>(
      `blocks/${encodeURIComponent(blockedProfileId)}`,
      { method: "DELETE" },
    );
    if (!res.ok) return apiFail(res);
    await refreshBlocks();
    return { ok: true, value: true };
  }
  const mine = mockMine();
  if (!mine) return { ok: false, error: "Please sign in." };
  updateSoulmatesDb((db) => ({
    ...db,
    blocks: db.blocks.filter(
      (b) => !(b.blockerProfileId === mine.id && b.blockedProfileId === blockedProfileId),
    ),
  }));
  return { ok: true, value: true };
}

export type { SoulmateCreatedFor, SoulmateGender, SoulmateMaritalStatus };
