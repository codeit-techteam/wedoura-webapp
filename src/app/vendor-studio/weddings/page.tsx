"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, X } from "lucide-react";
import { Photo as PhotoImg } from "@/components/media/Photo";
import { EmptyState } from "@/components/studio/EmptyState";
import { Field, inputClass } from "@/components/studio/Field";
import { ScreenSkeleton, useListingForm } from "@/components/studio/screen";
import type { Photo, WeddingSubmission } from "@/data/types";
import { submitWeddingSubmission, updateWeddingSubmission, uploadSubmissionPhoto } from "@/lib/vendor-api";

const MAX_PHOTOS = 24;

function newSubmissionKey(): string {
  return `ws${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const STATUS_LABEL: Record<WeddingSubmission["status"], string> = {
  pending: "Pending review",
  edits_requested: "Edits requested",
  featured: "Published",
  declined: "Rejected",
};

export default function WeddingsPage() {
  const { listing } = useListingForm<{ weddingSubmissions: WeddingSubmission[] }>((l) => ({
    weddingSubmissions: l.weddingSubmissions ?? [],
  }));
  const submissions = listing?.weddingSubmissions ?? [];
  const [open, setOpen] = useState(false);
  const [coupleNames, setCoupleNames] = useState("");
  const [weddingMonth, setWeddingMonth] = useState("");
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("");
  const [note, setNote] = useState("");
  const [permission, setPermission] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [submissionKey, setSubmissionKey] = useState(newSubmissionKey);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!listing) return <ScreenSkeleton />;

  function resetForm() {
    setOpen(false);
    setEditingId(null);
    setCoupleNames("");
    setWeddingMonth("");
    setVenue("");
    setCity("");
    setNote("");
    setPermission(false);
    setPhotos([]);
    setSubmissionKey(newSubmissionKey());
    setFormError(null);
  }

  function startEdit(w: WeddingSubmission) {
    setEditingId(w.id);
    setCoupleNames(w.coupleNames);
    setWeddingMonth(w.weddingMonth);
    setVenue(w.venue);
    setCity(w.city);
    setNote(w.note ?? "");
    setPermission(true);
    setPhotos(w.photos ?? []);
    setSubmissionKey(newSubmissionKey());
    setFormError(null);
    setOpen(true);
  }

  async function addPhotos(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length);
    if (list.length === 0) return;
    setFormError(null);
    const added: Photo[] = [];
    for (const [i, file] of list.entries()) {
      setUploading(`Uploading ${i + 1} of ${list.length}…`);
      const res = await uploadSubmissionPhoto(file, submissionKey, (pct) =>
        setUploading(`Uploading ${i + 1} of ${list.length}… ${pct}%`),
      );
      if (!res.ok) {
        setFormError(res.error);
        break;
      }
      added.push(res.photo);
    }
    setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
    setUploading(null);
  }

  async function submit() {
    if (!coupleNames.trim() || !weddingMonth || !venue.trim() || !city.trim()) {
      setFormError("Names, month, venue and city are required.");
      return;
    }
    if (!permission) {
      setFormError("Please confirm the couple gave permission.");
      return;
    }
    setFormError(null);
    setBusy(true);
    const input = {
      coupleNames: coupleNames.trim(),
      weddingMonth,
      venue: venue.trim(),
      city: city.trim(),
      note: note.trim() || undefined,
      couplePermission: true,
      photos,
    };
    const res = editingId
      ? await updateWeddingSubmission(editingId, input)
      : await submitWeddingSubmission({ ...input, submissionKey });
    setBusy(false);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    resetForm();
  }

  return (
    <div>
      <p className="mb-6 max-w-prose text-[length:var(--text-dash-body)] text-mute">
        Be featured on Wedoura Real Weddings, our editorial section read by couples planning their own.
      </p>

      <button
        type="button"
        className="studio-btn"
        onClick={() => {
          resetForm();
          setOpen(true);
        }}
      >
        Add a real wedding
      </button>

      {open ? (
        <form
          className="mt-8 grid gap-5 border border-line bg-white p-6 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <h2 className="font-serif text-h3 md:col-span-2">
            {editingId ? "Make the requested edits" : "Submit a wedding"}
          </h2>
          <Field id="ws-names" label="Couple names">
            <input id="ws-names" className={inputClass} value={coupleNames} onChange={(e) => setCoupleNames(e.target.value)} />
          </Field>
          <Field id="ws-month" label="Wedding month">
            <input
              id="ws-month"
              type="month"
              className={inputClass}
              value={weddingMonth}
              onChange={(e) => setWeddingMonth(e.target.value)}
            />
          </Field>
          <Field id="ws-venue" label="Venue">
            <input id="ws-venue" className={inputClass} value={venue} onChange={(e) => setVenue(e.target.value)} />
          </Field>
          <Field id="ws-city" label="City">
            <input id="ws-city" className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field id="ws-note" label="Note (optional)">
              <textarea id="ws-note" className={inputClass + " resize-y"} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <p className="label text-mute tracking-[var(--tracking-dash-label)]">Photographs (optional)</p>
            <p className="mt-1.5 text-[length:var(--text-dash-help)] text-mute">
              Up to {MAX_PHOTOS} photographs from the wedding. JPEG, PNG or WebP.
            </p>
            {photos.length > 0 ? (
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {photos.map((photo) => (
                  <li key={photo.id} className="relative aspect-square overflow-hidden bg-ivory">
                    <PhotoImg photo={photo} mode="cover" sizes="(min-width: 48rem) 12vw, 30vw" />
                    <button
                      type="button"
                      aria-label={`Remove ${photo.alt || "photo"}`}
                      className="tap absolute top-0 right-0 flex items-center justify-center bg-white/90 text-ink"
                      onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {photos.length < MAX_PHOTOS ? (
              <label className="studio-btn mt-3 cursor-pointer">
                {uploading ? "Uploading…" : "Add photographs"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  disabled={Boolean(uploading)}
                  onChange={(e) => {
                    void addPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            ) : null}
            {uploading ? (
              <p className="mt-2 text-[length:var(--text-dash-help)] text-mute" role="status">
                {uploading}
              </p>
            ) : null}
          </div>
          <label className="tap flex items-start gap-3 md:col-span-2">
            <input
              type="checkbox"
              checked={permission}
              onChange={(e) => setPermission(e.target.checked)}
              className="mt-1 size-4 accent-ink"
            />
            <span className="text-small text-mute">
              The couple has given permission for Wedoura to feature their wedding photographs and story.
            </span>
          </label>
          {formError ? (
            <p className="text-small text-ink md:col-span-2" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="flex gap-4 md:col-span-2">
            <button
              type="submit"
              disabled={busy || Boolean(uploading)}
              className="min-h-11 bg-ink px-5 text-button tracking-button text-ivory uppercase"
            >
              {busy ? "Sending…" : editingId ? "Send for review again" : "Submit"}
            </button>
            <button type="button" className="min-h-11 border-b border-gold text-button tracking-[0.2em] uppercase" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-10">
        {submissions.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No submissions yet. Add a wedding the couple has agreed you can share."
            action={
              <button type="button" className="studio-btn" onClick={() => setOpen(true)}>
                Add a real wedding
              </button>
            }
          />
        ) : (
          <ul className="grid gap-4">
            {submissions.map((w) => (
              <li key={w.id} className="studio-card">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="studio-section-title">{w.coupleNames}</h2>
                  <span className="label text-gold-deep">{STATUS_LABEL[w.status]}</span>
                </div>
                <p className="mt-2 text-[length:var(--text-dash-help)] text-mute">
                  {w.weddingMonth} · {w.venue}, {w.city}
                </p>
                {w.photos && w.photos.length > 0 ? (
                  <p className="mt-2 text-[length:var(--text-dash-help)] text-mute">
                    {w.photos.length} {w.photos.length === 1 ? "photograph" : "photographs"}
                  </p>
                ) : null}
                {w.note ? <p className="mt-3 text-mute">{w.note}</p> : null}
                {w.adminNote ? (
                  <div className="mt-3 border-l-2 border-gold bg-sand/50 px-3 py-2" role="note">
                    <p className="label text-gold-deep">Note from Wedoura</p>
                    <p className="mt-1 text-small text-ink">{w.adminNote}</p>
                  </div>
                ) : null}
                {w.status === "edits_requested" ? (
                  <button type="button" className="studio-btn mt-4" onClick={() => startEdit(w)}>
                    Edit and send again
                  </button>
                ) : null}
                {w.status === "featured" && w.storySlug ? (
                  <Link
                    href={`/real-weddings/${w.storySlug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="link-draw tap mt-4 inline-flex items-center text-small text-ink"
                  >
                    Read the story on Wedoura
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
