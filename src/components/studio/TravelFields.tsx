"use client";

import type { ReactNode } from "react";
import { Field, inputClass, selectClass } from "@/components/studio/Field";
import { TagListInput } from "@/components/studio/screen";
import type { AgencyProfile, Experience, HotelDining, HotelProfile, HotelRoom, Photo } from "@/data/types";
import { cn } from "@/lib/cn";
import { HONEYMOON_MOODS } from "@/lib/honeymoon-moods";

const addButtonClass = "mt-4 border-b border-gold pb-1 text-button tracking-[0.2em] uppercase";
const removeButtonClass = "mt-1 justify-self-start text-small text-mute";
const cardClass = "grid gap-3 border border-line p-4";

type GettingThere = NonNullable<HotelProfile["gettingThere"]>[number];

function numOptional(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

function Subheading({ children }: { children: string }) {
  return <p className="label mt-8 text-mute first:mt-0">{children}</p>;
}

/** Cards for a list of rows, with remove on each and one add button. */
function Rows<T>({
  items,
  onChange,
  blank,
  addLabel,
  removeLabel,
  limit,
  render,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  addLabel: string;
  removeLabel: string;
  limit: number;
  render: (item: T, set: (patch: Partial<T>) => void, index: number) => ReactNode;
}) {
  return (
    <>
      <ul className="mt-3 grid gap-4">
        {items.map((item, i) => (
          <li key={i} className={cardClass}>
            {render(item, (patch) => onChange(items.map((x, idx) => (idx === i ? { ...x, ...patch } : x))), i)}
            <button
              type="button"
              className={removeButtonClass}
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            >
              {removeLabel}
            </button>
          </li>
        ))}
      </ul>
      {items.length < limit && (
        <button type="button" className={addButtonClass} onClick={() => onChange([...items, blank()])}>
          {addLabel}
        </button>
      )}
    </>
  );
}

export const EMPTY_HOTEL: HotelProfile = { kind: "hotel", propertyType: "", rooms: [] };

export function HotelFields({
  hotel,
  portfolio,
  onChange,
  errors = {},
}: {
  hotel: HotelProfile;
  portfolio: Photo[];
  onChange: (hotel: HotelProfile) => void;
  errors?: Record<string, string>;
}) {
  const patch = (partial: Partial<HotelProfile>) => onChange({ ...hotel, ...partial });
  const moods = hotel.moods ?? [];
  const photos = portfolio.filter((p) => p.projection !== "equirectangular");
  const err = (key: string) => errors[key];

  return (
    <div className="grid gap-2">
      <Subheading>Overview</Subheading>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field
          id="tf-type"
          label="Property type"
          hint="For example Beach resort or Rainforest estate."
          error={err("travel.propertyType")}
        >
          <input
            id="tf-type"
            className={inputClass}
            value={hotel.propertyType}
            onChange={(e) => patch({ propertyType: e.target.value })}
          />
        </Field>
        <Field id="tf-star" label="Star rating" hint="Only if the hotel has an official rating." error={err("travel.starRating")}>
          <select
            id="tf-star"
            className={selectClass}
            value={hotel.starRating ?? ""}
            onChange={(e) => patch({ starRating: numOptional(e.target.value) })}
          >
            <option value="">No official rating</option>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n} star
              </option>
            ))}
          </select>
        </Field>
        <Field id="tf-headline" label="Overview headline" className="sm:col-span-2">
          <input
            id="tf-headline"
            className={inputClass}
            value={hotel.overviewHeadline ?? ""}
            onChange={(e) => patch({ overviewHeadline: e.target.value || undefined })}
          />
        </Field>
      </div>
      <fieldset className="mt-4">
        <legend className="label text-mute tracking-[var(--tracking-dash-label)]">Moods</legend>
        <p className="mt-1.5 text-[length:var(--text-dash-help)] text-mute">
          Couples filter stays by mood on the honeymoon pages.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {HONEYMOON_MOODS.map((mood) => {
            const on = moods.includes(mood);
            return (
              <button
                key={mood}
                type="button"
                aria-pressed={on}
                className={cn(
                  "tap border px-4 text-[length:var(--text-dash-body)]",
                  on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink",
                )}
                onClick={() =>
                  patch({ moods: on ? moods.filter((m) => m !== mood) : [...moods, mood] })
                }
              >
                {mood}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Subheading>Rooms</Subheading>
      <Rows<HotelRoom>
        items={hotel.rooms}
        onChange={(rooms) => patch({ rooms })}
        blank={() => ({ name: "New room" })}
        addLabel="+ Add room"
        removeLabel="Remove room"
        limit={20}
        render={(room, set, i) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`tf-room-name-${i}`} label="Room name" error={err(`travel.rooms.${i}.name`)}>
              <input
                id={`tf-room-name-${i}`}
                className={inputClass}
                value={room.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </Field>
            <Field id={`tf-room-count-${i}`} label="Number of rooms" error={err(`travel.rooms.${i}.count`)}>
              <input
                id={`tf-room-count-${i}`}
                className={inputClass}
                inputMode="numeric"
                value={room.count ?? ""}
                onChange={(e) => set({ count: numOptional(e.target.value) || undefined })}
              />
            </Field>
            <Field id={`tf-room-size-${i}`} label="Size" error={err(`travel.rooms.${i}.size`)}>
              <input
                id={`tf-room-size-${i}`}
                className={inputClass}
                placeholder="320 sq ft"
                value={room.size ?? ""}
                onChange={(e) => set({ size: e.target.value || undefined })}
              />
            </Field>
            <Field id={`tf-room-view-${i}`} label="View" error={err(`travel.rooms.${i}.view`)}>
              <input
                id={`tf-room-view-${i}`}
                className={inputClass}
                placeholder="Sea"
                value={room.view ?? ""}
                onChange={(e) => set({ view: e.target.value || undefined })}
              />
            </Field>
            <Field id={`tf-room-rate-${i}`} label="Rate from (INR per night)" error={err(`travel.rooms.${i}.rateFromINR`)}>
              <input
                id={`tf-room-rate-${i}`}
                className={inputClass}
                inputMode="numeric"
                value={room.rateFromINR ?? ""}
                onChange={(e) => set({ rateFromINR: numOptional(e.target.value) || undefined })}
              />
            </Field>
            <Field
              id={`tf-room-photo-${i}`}
              label="Photo"
              hint="Chosen from your uploaded photos."
              error={err(`travel.rooms.${i}.photoId`)}
            >
              <select
                id={`tf-room-photo-${i}`}
                className={selectClass}
                value={room.photoId ?? ""}
                onChange={(e) => set({ photoId: e.target.value || undefined })}
              >
                <option value="">None</option>
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.alt || p.id}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={`tf-room-desc-${i}`} label="Description" className="sm:col-span-2" error={err(`travel.rooms.${i}.description`)}>
              <textarea
                id={`tf-room-desc-${i}`}
                className={cn(inputClass, "resize-y")}
                rows={2}
                value={room.description ?? ""}
                onChange={(e) => set({ description: e.target.value || undefined })}
              />
            </Field>
          </div>
        )}
      />

      <Subheading>Stay</Subheading>
      <div className="mt-3 grid gap-4">
        <Field id="tf-meals" label="Meal plans" error={err("travel.mealPlans")}>
          <TagListInput
            id="tf-meals"
            values={hotel.mealPlans ?? []}
            onChange={(mealPlans) => patch({ mealPlans })}
            placeholder="Breakfast"
          />
        </Field>
        <Field id="tf-touches" label="Honeymoon touches" error={err("travel.honeymoonTouches")}>
          <TagListInput
            id="tf-touches"
            values={hotel.honeymoonTouches ?? []}
            onChange={(honeymoonTouches) => patch({ honeymoonTouches })}
            placeholder="Flower bath"
          />
        </Field>
        <Field id="tf-policies" label="Policies" error={err("travel.policies")}>
          <TagListInput
            id="tf-policies"
            values={hotel.policies ?? []}
            onChange={(policies) => patch({ policies })}
            placeholder="Check-in from 2 pm"
          />
        </Field>
      </div>

      <Subheading>Dining</Subheading>
      <Rows<HotelDining>
        items={hotel.dining ?? []}
        onChange={(dining) => patch({ dining })}
        blank={() => ({ name: "New restaurant" })}
        addLabel="+ Add place to eat"
        removeLabel="Remove"
        limit={12}
        render={(d, set, i) => (
          <div className="grid gap-4">
            <Field id={`tf-dining-name-${i}`} label="Name" error={err(`travel.dining.${i}.name`)}>
              <input
                id={`tf-dining-name-${i}`}
                className={inputClass}
                value={d.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </Field>
            <Field id={`tf-dining-desc-${i}`} label="Description" error={err(`travel.dining.${i}.description`)}>
              <input
                id={`tf-dining-desc-${i}`}
                className={inputClass}
                value={d.description ?? ""}
                onChange={(e) => set({ description: e.target.value || undefined })}
              />
            </Field>
          </div>
        )}
      />
      <Field id="tf-evening" label="Evening note" className="mt-4" error={err("travel.eveningNote")}>
        <textarea
          id="tf-evening"
          className={cn(inputClass, "resize-y")}
          rows={2}
          value={hotel.eveningNote ?? ""}
          onChange={(e) => patch({ eveningNote: e.target.value || undefined })}
        />
      </Field>

      <Subheading>Getting there</Subheading>
      <Rows<GettingThere>
        items={hotel.gettingThere ?? []}
        onChange={(gettingThere) => patch({ gettingThere })}
        blank={() => ({ label: "", value: "" })}
        addLabel="+ Add route"
        removeLabel="Remove route"
        limit={12}
        render={(g, set, i) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`tf-reach-from-${i}`} label="From" error={err(`travel.gettingThere.${i}.label`)}>
              <input
                id={`tf-reach-from-${i}`}
                className={inputClass}
                placeholder="Goa airport"
                value={g.label}
                onChange={(e) => set({ label: e.target.value })}
              />
            </Field>
            <Field id={`tf-reach-time-${i}`} label="Time" error={err(`travel.gettingThere.${i}.value`)}>
              <input
                id={`tf-reach-time-${i}`}
                className={inputClass}
                placeholder="45 min"
                value={g.value}
                onChange={(e) => set({ value: e.target.value })}
              />
            </Field>
            <Field
              id={`tf-reach-detail-${i}`}
              label="Detail"
              className="sm:col-span-2"
              error={err(`travel.gettingThere.${i}.detail`)}
            >
              <input
                id={`tf-reach-detail-${i}`}
                className={inputClass}
                value={g.detail ?? ""}
                onChange={(e) => set({ detail: e.target.value || undefined })}
              />
            </Field>
          </div>
        )}
      />
    </div>
  );
}

function newMomentSlug(): string {
  return `moment-${Date.now().toString(36)}`;
}

/** A hotel's own experiences (HNY-07). */
export function ExperienceFields({
  items,
  onChange,
}: {
  items: Experience[];
  onChange: (items: Experience[]) => void;
}) {
  return (
    <Rows<Experience>
      items={items}
      onChange={onChange}
      blank={() => ({ slug: newMomentSlug(), name: "New experience", description: "" })}
      addLabel="+ Add experience"
      removeLabel="Remove experience"
      limit={12}
      render={(xp, set, i) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`tf-xp-name-${i}`} label="Name">
            <input
              id={`tf-xp-name-${i}`}
              className={inputClass}
              value={xp.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </Field>
          <Field id={`tf-xp-price-${i}`} label="Price from (INR)" hint="Leave empty when included with the stay.">
            <input
              id={`tf-xp-price-${i}`}
              className={inputClass}
              inputMode="numeric"
              value={xp.priceFromINR ?? ""}
              onChange={(e) => set({ priceFromINR: numOptional(e.target.value) })}
            />
          </Field>
          <Field id={`tf-xp-desc-${i}`} label="Description" className="sm:col-span-2">
            <textarea
              id={`tf-xp-desc-${i}`}
              className={cn(inputClass, "resize-y")}
              rows={2}
              value={xp.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </Field>
        </div>
      )}
    />
  );
}

export const EMPTY_AGENCY: AgencyProfile = { kind: "agency", destinations: [] };

export function AgencyFields({
  agency,
  onChange,
}: {
  agency: AgencyProfile;
  onChange: (agency: AgencyProfile) => void;
}) {
  return (
    <div className="grid gap-4">
      <Field id="tf-destinations" label="Destinations you cover">
        <TagListInput
          id="tf-destinations"
          values={agency.destinations}
          onChange={(destinations) => onChange({ ...agency, destinations })}
          placeholder="Bali, Coorg"
          splitOnComma
        />
      </Field>
      <Field id="tf-registrations" label="Registrations" hint="For example IATA. Add only the ones you hold.">
        <TagListInput
          id="tf-registrations"
          values={agency.registrations ?? []}
          onChange={(registrations) => onChange({ ...agency, registrations })}
          placeholder="IATA"
        />
      </Field>
    </div>
  );
}
