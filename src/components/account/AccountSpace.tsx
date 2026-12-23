"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Wordmark } from "@/components/chrome/Wordmark";
import { Photo } from "@/components/media/Photo";
import { Button } from "@/components/ui/Button";
import type { InquiryStatus, VendorSummary } from "@/data/types";
import {
  coupleLogout,
  deleteCoupleAccountRemote,
  listMyCoupleEnquiries,
  markCoupleNotificationsRead,
  refreshCoupleAccount,
  updateCoupleDetails,
  useCoupleAccount,
  useCoupleHydrated,
} from "@/lib/couple-auth";
import { useMySoulmateProfile, useSoulmatesActivityDot } from "@/lib/soulmates-api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { INQUIRY_STATUS_LABEL, inquiryWeddingLabel } from "@/lib/inquiry";
import { useSavedVendors, toggleSaved } from "@/lib/saved";
import { changePasswordRemote } from "@/lib/vendor-auth-client";
import { listCoupleInquiries } from "@/lib/vendor-api";

type Tab = "overview" | "shortlist" | "enquiries" | "compare" | "details" | "notify";

/** One enquiry as the couple sees it: the vendor's status, never their notes. */
type EnquiryRow = {
  id: string;
  vendorName: string;
  vendorSlug?: string;
  city: string;
  wedding: string;
  sentAt?: string;
  status: InquiryStatus;
  message: string;
};

function sentLabel(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `Sent ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "shortlist", label: "Shortlist" },
  { id: "enquiries", label: "Enquiries" },
  { id: "compare", label: "Compare" },
  { id: "details", label: "Details" },
  { id: "notify", label: "Alerts" },
];

function monthLabel(value: string) {
  if (!value) return "—";
  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return value;
  return new Date(y, m - 1, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
}

function tabFromSearch(): Tab {
  if (typeof window === "undefined") return "overview";
  const raw = new URLSearchParams(window.location.search).get("tab");
  if (
    raw === "overview" ||
    raw === "shortlist" ||
    raw === "enquiries" ||
    raw === "compare" ||
    raw === "details" ||
    raw === "notify"
  ) {
    return raw;
  }
  return "overview";
}

export function AccountSpace() {
  const router = useRouter();
  const hydrated = useCoupleHydrated();
  const account = useCoupleAccount();
  const savedSlugs = useSavedVendors();
  const [tab, setTab] = useState<Tab>(tabFromSearch);
  const savedKey = savedSlugs.join(",");
  const [fetchedVendors, setFetchedVendors] = useState<{ key: string; items: VendorSummary[] }>({
    key: "",
    items: [],
  });
  const vendors = savedKey === "" ? [] : fetchedVendors.key === savedKey ? fetchedVendors.items : [];
  const [inquiries, setInquiries] = useState<EnquiryRow[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const soulmatesProfile = useMySoulmateProfile();
  const soulmatesDot = useSoulmatesActivityDot();

  useEffect(() => {
    if (!hydrated) return;
    if (!account) {
      router.replace("/login");
      return;
    }
    if (!account.onboarded) {
      router.replace("/login");
    }
  }, [hydrated, account, router]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    const sync = () => setTab(tabFromSearch());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [hydrated]);

  function goTab(next: Tab) {
    setTab(next);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  const remote = account?.remote === true;

  useEffect(() => {
    if (hydrated && remote) void refreshCoupleAccount();
  }, [hydrated, remote]);

  useEffect(() => {
    if (!account?.email) return;
    const email: string = account.email;
    const isRemote = account.remote === true;
    let cancelled = false;
    async function load() {
      const list: EnquiryRow[] = isRemote
        ? (await listMyCoupleEnquiries()).map((e) => ({
            id: e.id,
            vendorName: e.vendorName,
            vendorSlug: e.vendorSlug,
            city: e.city,
            wedding: e.weddingMonth ? monthLabel(e.weddingMonth) : "—",
            sentAt: e.createdAt,
            status: e.status,
            message: e.message,
          }))
        : (await listCoupleInquiries(email)).map((inq) => ({
            id: inq.id,
            vendorName: inq.vendorName,
            vendorSlug: inq.vendorSlug,
            city: inq.city,
            wedding: inquiryWeddingLabel(inq),
            sentAt: inq.createdAt,
            status: inq.status,
            message: inq.message,
          }));
      if (!cancelled) setInquiries(list);
    }
    void load();
    const onStore = () => {
      void load();
    };
    window.addEventListener("storage", onStore);
    window.addEventListener("wedoura:mock-db-change", onStore);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStore);
      window.removeEventListener("wedoura:mock-db-change", onStore);
    };
  }, [account]);

  useEffect(() => {
    if (!savedKey) return;
    const controller = new AbortController();
    fetch(`/api/vendors/by-slugs?slugs=${encodeURIComponent(savedKey)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<{ vendors?: VendorSummary[] }>) : null))
      .then((data) => {
        if (data && !controller.signal.aborted) {
          setFetchedVendors({ key: savedKey, items: data.vendors ?? [] });
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [savedKey]);

  useEffect(() => {
    if (tab === "notify") markCoupleNotificationsRead();
  }, [tab]);

  const unread = useMemo(
    () => account?.notifications.filter((n) => !n.read).length ?? 0,
    [account?.notifications],
  );

  function toggleCompare(slug: string) {
    setCompare((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  if (!hydrated || !account?.onboarded) {
    return (
      <div className="flex min-h-[50svh] items-center justify-center bg-ivory text-mute">
        Opening your wedding space…
      </div>
    );
  }

  const compareVendors = vendors.filter((v) => compare.includes(v.slug));
  // D-23: no in-app notifications on the live site; each enquiry shows its status instead.
  const tabs = remote ? TABS.filter((t) => t.id !== "notify") : TABS;

  return (
    <div className="acct-shell">
      <header className="acct-h">
        <Wordmark />
        <nav aria-label="Your wedding">
          <ul className="acct-tabs">
            {tabs.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className={cn(tab === t.id && "on")}
                  onClick={() => goTab(t.id)}
                >
                  {t.label}
                  {t.id === "notify" && unread > 0 ? ` (${unread})` : ""}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="acct-right relative">
          <Link href="/vendors" className="hidden border-b border-gold pb-1 font-sans text-button font-medium tracking-[0.22em] uppercase md:inline">
            Find vendors
          </Link>
          <button
            type="button"
            className="tap flex size-11 items-center justify-center border border-line bg-white font-serif text-h3"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Account menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {(account.names || "?").slice(0, 1)}
          </button>
          {menuOpen ? (
            <div
              className="absolute top-full right-0 z-40 mt-2 min-w-[12rem] border border-line bg-white py-2"
              role="menu"
            >
              <button type="button" role="menuitem" className="block w-full px-4 py-2 text-left text-small hover:bg-sand" onClick={() => { goTab("details"); setMenuOpen(false); }}>
                Wedding details
              </button>
              {soulmatesProfile ? (
                <Link
                  role="menuitem"
                  href="/soulmates/me"
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-small hover:bg-sand"
                  onClick={() => setMenuOpen(false)}
                >
                  <span>Soulmates</span>
                  {soulmatesDot ? (
                    <span className="size-2 rounded-full bg-gold-deep" aria-label="New activity" />
                  ) : null}
                </Link>
              ) : null}
              {remote ? null : (
                <button type="button" role="menuitem" className="block w-full px-4 py-2 text-left text-small hover:bg-sand" onClick={() => { goTab("notify"); setMenuOpen(false); }}>
                  Notifications
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-small hover:bg-sand"
                onClick={async () => {
                  await coupleLogout();
                  router.push("/login");
                }}
              >
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="acct-main" id="view" tabIndex={-1}>
        {tab === "overview" && (
          <Overview
            names={account.names}
            city={account.city}
            month={account.weddingMonth}
            shortlistCount={vendors.length}
            enquiryCount={inquiries.length}
            unread={remote ? null : unread}
            onTab={goTab}
          />
        )}
        {tab === "shortlist" && (
          <Shortlist
            vendors={vendors}
            compare={compare}
            onCompare={toggleCompare}
          />
        )}
        {tab === "enquiries" && <Enquiries items={inquiries} />}
        {tab === "compare" && (
          <Compare vendors={compareVendors} onClear={() => setCompare([])} />
        )}
        {tab === "details" && (
          <>
            <Details
              names={account.names}
              weddingMonth={account.weddingMonth}
              city={account.city}
            />
            {remote ? (
              <>
                {account.hasPassword === false ? (
                  <GooglePasswordNote />
                ) : (
                  <PasswordSection />
                )}
                <DeleteAccountSection onDeleted={() => router.push("/")} />
              </>
            ) : null}
          </>
        )}
        {tab === "notify" && !remote && <Notifications items={account.notifications} />}
      </main>

      <nav className="acct-bar" aria-label="Your wedding">
        {tabs.filter((t) => t.id !== "notify").map((t) => (
          <button key={t.id} type="button" className={cn(tab === t.id && "on")} onClick={() => goTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Overview({
  names,
  city,
  month,
  shortlistCount,
  enquiryCount,
  unread,
  onTab,
}: {
  names: string;
  city: string;
  month: string;
  shortlistCount: number;
  enquiryCount: number;
  /** Null when notifications are off (live site, D-23). */
  unread: number | null;
  onTab: (t: Tab) => void;
}) {
  return (
    <div>
      <p className="label text-gold-deep">Your wedding space</p>
      <h1 className="mt-3 font-serif text-h1 text-ink">
        {names || "Your wedding"}, in <em>one</em> place
      </h1>
      <p className="mt-4 max-w-prose text-mute">
        {monthLabel(month)}
        {city ? ` · ${city}` : ""}
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <button type="button" className="acct-card text-left tap" onClick={() => onTab("shortlist")}>
          <p className="label text-gold-deep">Shortlist</p>
          <p className="mt-3 font-serif text-h2">{shortlistCount}</p>
          <p className="mt-2 text-small text-mute">Vendors you&apos;ve saved</p>
        </button>
        <button type="button" className="acct-card text-left tap" onClick={() => onTab("enquiries")}>
          <p className="label text-gold-deep">Enquiries</p>
          <p className="mt-3 font-serif text-h2">{enquiryCount}</p>
          <p className="mt-2 text-small text-mute">Status from each vendor</p>
        </button>
        {unread === null ? null : (
          <button type="button" className="acct-card text-left tap" onClick={() => onTab("notify")}>
            <p className="label text-gold-deep">Notifications</p>
            <p className="mt-3 font-serif text-h2">{unread}</p>
            <p className="mt-2 text-small text-mute">Unread updates</p>
          </button>
        )}
      </div>
      <div className="mt-10">
        <Button href="/vendors" variant="outline">
          Find more vendors
        </Button>
      </div>
    </div>
  );
}

function Shortlist({
  vendors,
  compare,
  onCompare,
}: {
  vendors: VendorSummary[];
  compare: string[];
  onCompare: (slug: string) => void;
}) {
  if (vendors.length === 0) {
    return (
      <div>
        <h1 className="font-serif text-h2">Your shortlist</h1>
        <p className="mt-4 text-mute">Nothing on your moodboard yet. Browse vendors and tap the bookmark.</p>
        <Button href="/vendors" className="mt-6">
          Find vendors
        </Button>
      </div>
    );
  }
  return (
    <div>
      <h1 className="font-serif text-h2">Your shortlist</h1>
      <p className="mt-3 text-mute">Synced with Moodboards. Select up to three to compare.</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((v) => {
          const inCompare = compare.includes(v.slug);
          return (
            <li key={v.slug} className="acct-card">
              {v.cardPhotos[0] ? (
                <div className="relative aspect-4/5 overflow-hidden bg-sand">
                  <Photo photo={v.cardPhotos[0]} sizes="(min-width: 64rem) 25vw, 50vw" mode="cover" />
                </div>
              ) : null}
              <p className="mt-4 font-serif text-h3">{v.name}</p>
              <p className="mt-1 text-small text-gold-deep">{v.categoryName}</p>
              <p className="mt-2 text-small text-mute">
                {formatPrice(v.startingPriceINR, v.priceUnit)}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href={`/vendors/${v.slug}`} className="border-b border-gold pb-1 font-sans text-button font-medium tracking-[0.2em] uppercase">
                  View
                </Link>
                <button
                  type="button"
                  className="border-b border-line pb-1 font-sans text-button font-medium tracking-[0.2em] uppercase"
                  onClick={() => onCompare(v.slug)}
                  disabled={!inCompare && compare.length >= 3}
                >
                  {inCompare ? "In compare" : "Compare"}
                </button>
                <button
                  type="button"
                  className="border-b border-line pb-1 font-sans text-button font-medium tracking-[0.2em] uppercase"
                  onClick={() => toggleSaved(v.slug, "vendor")}
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Enquiries({ items }: { items: EnquiryRow[] }) {
  if (items.length === 0) {
    return (
      <div>
        <h1 className="font-serif text-h2">Enquiries</h1>
        <p className="mt-4 text-mute">
          When you enquire with a vendor, the status appears here. Replies stay on WhatsApp.
        </p>
      </div>
    );
  }
  return (
    <div>
      <h1 className="font-serif text-h2">Enquiries</h1>
      <p className="mt-3 text-mute">Status from each enquiry. No in-app chat.</p>
      <ul className="mt-8 grid gap-4">
        {items.map((inq) => (
          <li key={inq.id} className="acct-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-serif text-h3">
                  {inq.vendorSlug ? (
                    <Link href={`/vendors/${inq.vendorSlug}`} className="link-draw">
                      {inq.vendorName ?? "Vendor"}
                    </Link>
                  ) : (
                    inq.vendorName ?? "Vendor"
                  )}
                </p>
                <p className="mt-2 text-small text-mute">
                  {[inq.city, inq.wedding !== "—" ? inq.wedding : null, sentLabel(inq.sentAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="acct-pill">{INQUIRY_STATUS_LABEL[inq.status]}</span>
            </div>
            <p className="mt-4 max-w-prose text-mute">{inq.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Compare({ vendors, onClear }: { vendors: VendorSummary[]; onClear: () => void }) {
  if (vendors.length === 0) {
    return (
      <div>
        <h1 className="font-serif text-h2">Compare</h1>
        <p className="mt-4 text-mute">Pick up to three vendors from your shortlist to compare side by side.</p>
      </div>
    );
  }
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-h2">Compare</h1>
        <button type="button" className="border-b border-gold pb-1 font-sans text-button font-medium tracking-[0.2em] uppercase" onClick={onClear}>
          Clear
        </button>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {vendors.map((v) => (
          <div key={v.slug} className="acct-card">
            {v.cardPhotos[0] ? (
              <div className="relative aspect-4/5 overflow-hidden bg-sand">
                <Photo photo={v.cardPhotos[0]} sizes="(min-width: 48rem) 30vw, 90vw" mode="cover" />
              </div>
            ) : null}
            <p className="mt-4 font-serif text-h3">{v.name}</p>
            <dl className="mt-4 grid gap-3 text-small">
              <div>
                <dt className="label text-gold-deep">Category</dt>
                <dd className="mt-1">{v.categoryName}</dd>
              </div>
              <div>
                <dt className="label text-gold-deep">City</dt>
                <dd className="mt-1">{v.cityName}</dd>
              </div>
              <div>
                <dt className="label text-gold-deep">From</dt>
                <dd className="mt-1">{formatPrice(v.startingPriceINR, v.priceUnit)}</dd>
              </div>
            </dl>
            <Link href={`/vendors/${v.slug}`} className="mt-6 inline-block border-b border-gold pb-1 font-sans text-button font-medium tracking-[0.2em] uppercase">
              View profile
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function Details({
  names,
  weddingMonth,
  city,
}: {
  names: string;
  weddingMonth: string;
  city: string;
}) {
  const [values, setValues] = useState({ names, weddingMonth, city });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const months = Array.from({ length: 24 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + i);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-IN", { month: "long", year: "numeric" });
    return { value, label };
  });

  const cities = [
    "Bengaluru",
    "Mumbai",
    "Delhi NCR",
    "Chennai",
    "Hyderabad",
    "Kolkata",
    "Pune",
    "Jaipur",
    "Udaipur",
    "Goa",
    "Kochi",
    "Mysuru",
    "Destination abroad",
    "Not decided yet",
  ];

  return (
    <div className="max-w-lg">
      <h1 className="font-serif text-h2">Wedding details</h1>
      <form
        className="mt-8 grid gap-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaved(false);
          const result = await updateCoupleDetails(values);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setError(null);
          setSaved(true);
        }}
      >
        <label className="block">
          <span className="label text-gold-deep">Your names</span>
          <input
            className="mt-2 w-full border-b border-line bg-transparent pb-2 text-body outline-offset-4 focus:border-ink"
            value={values.names}
            onChange={(e) => setValues((v) => ({ ...v, names: e.target.value }))}
          />
        </label>
        <label className="block">
          <span className="label text-gold-deep">Wedding month</span>
          <select
            className="mt-2 w-full border-b border-line bg-transparent pb-2 text-body outline-offset-4 focus:border-ink"
            value={values.weddingMonth}
            onChange={(e) => setValues((v) => ({ ...v, weddingMonth: e.target.value }))}
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label text-gold-deep">City</span>
          <select
            className="mt-2 w-full border-b border-line bg-transparent pb-2 text-body outline-offset-4 focus:border-ink"
            value={values.city}
            onChange={(e) => setValues((v) => ({ ...v, city: e.target.value }))}
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div>
          <Button type="submit">Save details</Button>
          {saved ? (
            <p className="mt-3 text-small text-mute" role="status">
              Saved.
            </p>
          ) : null}
          {error ? (
            <p className="mt-3 text-small text-ink" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}

const fieldClass =
  "mt-2 w-full border-b border-line bg-transparent pb-2 text-body outline-offset-4 focus:border-ink";

function GooglePasswordNote() {
  return (
    <div className="mt-14 max-w-lg border-t border-line pt-10">
      <h2 className="font-serif text-h3">Password</h2>
      <p className="mt-4 text-body text-mute">
        You sign in with Google. Use Forgot password on the sign-in page if you want to add a password.
      </p>
    </div>
  );
}

/** COUP-11: change password (live site). Same endpoint and rules as vendors. */
function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-14 max-w-lg border-t border-line pt-10">
      <h2 className="font-serif text-h3">Password</h2>
      <form
        className="mt-6 grid gap-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (next.length < 8) {
            setMessage({ ok: false, text: "The new password needs at least 8 characters." });
            return;
          }
          setBusy(true);
          const result = await changePasswordRemote({ currentPassword: current, newPassword: next });
          setBusy(false);
          if (!result.ok) {
            setMessage({ ok: false, text: result.error });
            return;
          }
          setCurrent("");
          setNext("");
          setMessage({ ok: true, text: "Password changed." });
        }}
      >
        <label className="block">
          <span className="label text-gold-deep">Current password</span>
          <input
            type="password"
            autoComplete="current-password"
            className={fieldClass}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="label text-gold-deep">New password (8 or more characters)</span>
          <input
            type="password"
            autoComplete="new-password"
            className={fieldClass}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </label>
        <div>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </Button>
          {message ? (
            <p className="mt-3 text-small text-ink" role={message.ok ? "status" : "alert"}>
              {message.text}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}

/** COUP-12 / D-22: the couple deletes their own account after typing DELETE. */
function DeleteAccountSection({ onDeleted }: { onDeleted: () => void }) {
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-14 max-w-lg border-t border-line pt-10">
      <h2 className="font-serif text-h3">Delete account</h2>
      <p className="mt-3 text-mute">
        This removes your account, wedding details and shortlist. Enquiries you already sent stay with the vendors.
      </p>
      <form
        className="mt-6 grid gap-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (confirm !== "DELETE") {
            setError("Type DELETE to confirm.");
            return;
          }
          setBusy(true);
          const result = await deleteCoupleAccountRemote(confirm);
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onDeleted();
        }}
      >
        <label className="block">
          <span className="label text-gold-deep">Type DELETE to confirm</span>
          <input className={fieldClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <div>
          <Button type="submit" variant="outline" disabled={busy}>
            {busy ? "Deleting…" : "Delete my account"}
          </Button>
          {error ? (
            <p className="mt-3 text-small text-ink" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}

function Notifications({
  items,
}: {
  items: { id: string; text: string; read: boolean; at: string }[];
}) {
  if (items.length === 0) {
    return (
      <div>
        <h1 className="font-serif text-h2">Notifications</h1>
        <p className="mt-4 text-mute">You&apos;re all caught up.</p>
      </div>
    );
  }
  return (
    <div>
      <h1 className="font-serif text-h2">Notifications</h1>
      <ul className="mt-8 grid gap-3">
        {items.map((n) => (
          <li key={n.id} className={cn("acct-card", !n.read && "border-gold")}>
            <p className="text-body">{n.text}</p>
            <p className="mt-2 text-small text-mute">
              {new Date(n.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
