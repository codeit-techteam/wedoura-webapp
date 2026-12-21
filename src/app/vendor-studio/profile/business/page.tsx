"use client";

import { useEffect, useState } from "react";
import { CategoryFieldInput } from "@/components/studio/CategoryFieldInput";
import { Field, inputClass, selectClass } from "@/components/studio/Field";
import { SectionCard } from "@/components/studio/SectionCard";
import { ScreenSkeleton, TagListInput, useListingForm } from "@/components/studio/screen";
import type { Category, CategorySlug, City } from "@/data/types";
import { listAllCategories, listAllCities } from "@/lib/api";
import { publicProfileHref } from "@/lib/studio-profile-nav";
import { publishMyListing } from "@/lib/vendor-api";
import { checklistProgress, computeChecklist } from "@/components/studio/checklist";

type Form = {
  name: string;
  tagline: string;
  team: string;
  yearsActive: string;
  category: CategorySlug;
  services: string[];
  styles: string[];
  categoryValues: Record<string, string | string[] | number | boolean>;
  baseCity: string;
  citiesServed: string[];
  travels: string;
};

export default function ProfileBusinessPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/catalogue")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { categories?: Category[]; cities?: City[] } | null) => {
        if (!active) return;
        if (data?.categories?.length && data?.cities?.length) {
          setCategories(data.categories);
          setCities(data.cities);
          return;
        }
        return Promise.all([listAllCategories(), listAllCities()]).then(([cats, cts]) => {
          if (!active) return;
          setCategories(cats);
          setCities(cts);
        });
      })
      .catch(() => {
        void Promise.all([listAllCategories(), listAllCities()]).then(([cats, cts]) => {
          if (!active) return;
          setCategories(cats);
          setCities(cts);
        });
      });
    return () => {
      active = false;
    };
  }, []);

  const { listing, form, apply } = useListingForm<Form>((l) => ({
    name: l.name,
    tagline: l.tagline,
    team: l.team ?? "",
    yearsActive: l.yearsActive ? String(l.yearsActive) : "",
    category: l.category,
    services: l.services,
    styles: l.styles,
    categoryValues: l.categoryValues,
    baseCity: l.baseCity,
    citiesServed: l.citiesServed,
    travels: l.travels ?? "",
  }));

  if (!form || !listing || categories.length === 0 || cities.length === 0) return <ScreenSkeleton />;

  const active = categories.find((c) => c.slug === form.category);
  const profileBase = publicProfileHref(listing);
  const cityName = (slug: string) => cities.find((c) => c.slug === slug)?.name ?? slug;
  const citySlug = (name: string) =>
    cities.find((c) => c.slug === name || c.name.toLowerCase() === name.toLowerCase())?.slug ?? name;
  const baseCityMissing = Boolean(form.baseCity) && !cities.some((c) => c.slug === form.baseCity);
  const isLive = listing.status === "published";
  const progress = checklistProgress(computeChecklist(listing));

  const setValue = (key: string, value: string | string[] | number | boolean | undefined) => {
    const categoryValues = { ...form.categoryValues };
    if (value === undefined || value === "") delete categoryValues[key];
    else categoryValues[key] = value;
    apply({ categoryValues }, { categoryValues });
  };

  return (
    <div className="grid gap-8">
      <SectionCard
        title="Basics"
        help="Name, tagline and at-a-glance facts in the hero and key facts row."
        shownOnProfile={Boolean(listing.name.trim() && listing.tagline.trim())}
        seeOnProfileHref={profileBase}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Field id="pf-name" label="Business name">
            <input
              id="pf-name"
              className={inputClass}
              value={form.name}
              onChange={(e) => apply({ name: e.target.value }, { name: e.target.value.trim() || form.name })}
            />
          </Field>
          <Field id="pf-tag" label="Tagline">
            <input
              id="pf-tag"
              className={inputClass}
              value={form.tagline}
              onChange={(e) => apply({ tagline: e.target.value }, { tagline: e.target.value.trim() })}
            />
          </Field>
          <Field id="pf-team" label="Team">
            <input
              id="pf-team"
              className={inputClass}
              value={form.team}
              onChange={(e) => apply({ team: e.target.value }, { team: e.target.value.trim() || undefined })}
            />
          </Field>
          <Field id="pf-years" label="Years active">
            <input
              id="pf-years"
              className={inputClass}
              inputMode="numeric"
              value={form.yearsActive}
              onChange={(e) => {
                const yearsActive = e.target.value;
                apply(
                  { yearsActive },
                  { yearsActive: /^\d+$/.test(yearsActive) ? Number(yearsActive) : undefined },
                );
              }}
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Category and services"
        help="How couples find you in search and the chips on your About section."
        shownOnProfile={form.services.length > 0 || form.styles.length > 0}
        seeOnProfileHref={publicProfileHref(listing, "about")}
      >
        <div className="grid gap-6">
          <Field id="pf-cat" label="Main category">
            <select
              id="pf-cat"
              className={selectClass}
              value={form.category}
              onChange={(e) => {
                const category = e.target.value as CategorySlug;
                apply({ category, categoryValues: {} }, { category, categoryValues: {} });
              }}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="pf-services" label="Services">
            <TagListInput
              id="pf-services"
              values={form.services}
              onChange={(services) => apply({ services }, { services })}
              placeholder="e.g. Wedding photography"
            />
          </Field>
          <Field id="pf-styles" label="Styles">
            <TagListInput
              id="pf-styles"
              values={form.styles}
              onChange={(styles) => apply({ styles }, { styles })}
              placeholder="e.g. Editorial"
            />
          </Field>
          {active?.fields.map((field) => (
            <CategoryFieldInput
              key={field.key}
              field={field}
              value={form.categoryValues[field.key]}
              onChange={(v) => setValue(field.key, v)}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Locations"
        help="Base city, travel line and extra cities for filters."
        shownOnProfile={Boolean(listing.baseCity && (listing.travels || listing.citiesServed.length > 0))}
        seeOnProfileHref={profileBase}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Field id="pf-city" label="Base city">
            <select
              id="pf-city"
              className={selectClass}
              value={form.baseCity}
              onChange={(e) => apply({ baseCity: e.target.value }, { baseCity: e.target.value })}
            >
              {baseCityMissing ? <option value={form.baseCity}>{form.baseCity}</option> : null}
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="pf-travels" label="Travels">
            <input
              id="pf-travels"
              className={inputClass}
              value={form.travels}
              onChange={(e) => apply({ travels: e.target.value }, { travels: e.target.value.trim() || undefined })}
              placeholder="Across India"
            />
          </Field>
        </div>
        <Field
          id="pf-served"
          label="Also serves"
          hint="Cities couples can filter by. Type one or several separated by commas, e.g. Mumbai, Pune."
        >
          <TagListInput
            id="pf-served"
            values={form.citiesServed.map((slug) => cityName(slug))}
            onChange={(names) => {
              const citiesServed = names.map(citySlug);
              apply({ citiesServed }, { citiesServed });
            }}
            placeholder="e.g. Mumbai, Pune"
            splitOnComma
          />
        </Field>
      </SectionCard>

      <section className="studio-card bg-sand/50">
        {isLive ? (
          <>
            <h2 className="studio-section-title">Your profile is live</h2>
            <p className="mt-2 max-w-prose text-[length:var(--text-dash-body)] text-mute">
              Every change you make here, including new photos and films, appears on your public profile straight
              away. No review needed.
            </p>
            <a
              href={profileBase}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex min-h-12 items-center border border-ink px-6 font-sans text-button font-medium tracking-button text-ink uppercase"
            >
              View public profile
            </a>
          </>
        ) : (
          <>
            <h2 className="studio-section-title">Publish your profile</h2>
            <p className="mt-2 max-w-prose text-[length:var(--text-dash-body)] text-mute">
              Your account is approved, so there is no review step. Publish whenever you like; after that every change
              goes live straight away.
            </p>
            {listing.reviewNote ? (
              <div className="mt-4 border-l-2 border-gold bg-white px-4 py-3" role="note" aria-label="Note from Wedoura">
                <p className="label text-gold-deep">Note from Wedoura</p>
                <p className="mt-1 text-[length:var(--text-dash-body)] text-ink">{listing.reviewNote}</p>
              </div>
            ) : null}
            {!progress.complete ? (
              <p className="mt-4 text-small text-mute">
                Checklist: {progress.done} of {progress.total} done. A complete profile gets more enquiries.
              </p>
            ) : null}
            <button
              type="button"
              className="mt-6 min-h-12 bg-ink px-6 font-sans text-button font-medium tracking-button text-ivory uppercase disabled:opacity-40"
              disabled={publishing}
              onClick={async () => {
                setPublishing(true);
                const result = await publishMyListing();
                setPublishing(false);
                setSubmitMsg(result.ok ? "Your profile is live." : result.error);
              }}
            >
              {publishing ? "Publishing…" : "Publish profile"}
            </button>
          </>
        )}
        {submitMsg ? (
          <p className="mt-3 text-small" role="status">
            {submitMsg}
          </p>
        ) : null}
      </section>
    </div>
  );
}