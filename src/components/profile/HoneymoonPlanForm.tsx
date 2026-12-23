"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { submitPlanningRequest } from "@/lib/forms-client";
import { HONEYMOON_MOODS } from "@/lib/honeymoon-moods";
import { usePlan } from "@/lib/honeymoon-plan";

type Props = {
  destinationName: string;
};

type Values = {
  name: string;
  partner: string;
  whatsapp: string;
  travelMonth: string;
  mood: string;
  nights: string;
  message: string;
};

const EMPTY: Values = {
  name: "",
  partner: "",
  whatsapp: "",
  travelMonth: "",
  mood: "",
  nights: "",
  message: "",
};

function validate(values: Values): Partial<Record<keyof Values, string>> {
  const errors: Partial<Record<keyof Values, string>> = {};
  if (!values.name.trim()) errors.name = "Please tell us your name.";
  if (!/^(\+91)?[ -]?[6-9]\d{9}$/.test(values.whatsapp.replace(/\s/g, "")))
    errors.whatsapp = "A 10-digit Indian mobile number, with or without +91.";
  if (!values.message.trim() || values.message.trim().length < 10)
    errors.message = "A line or two about dates and pace helps us reply well.";
  return errors;
}

const field =
  "w-full border-b border-line bg-transparent pb-2 text-body text-ink outline-offset-4 placeholder:text-mute/60 focus:border-ink";

/**
 * Honeymoon planning inquiry on a destination page. Sends a planning request with
 * source "honeymoon"; the partner joins the name, and destination, nights and the
 * message go in the note (the API has no fields for them).
 */
export function HoneymoonPlanForm({ destinationName }: Props) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const plan = usePlan();

  const set =
    (key: keyof Values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate(values);
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length > 0) return;
    const name = values.name.trim();
    const partner = values.partner.trim();
    const nights = values.nights.trim();
    const note = [
      `Destination: ${destinationName}`,
      nights ? `Nights: ${nights}` : "",
      "",
      values.message.trim(),
    ]
      .filter((line, i) => line || i === 2)
      .join("\n");
    setBusy(true);
    const result = await submitPlanningRequest({
      source: "honeymoon",
      name: partner ? `${name} & ${partner}` : name,
      whatsapp: values.whatsapp.replace(/\D/g, "").slice(-10),
      travelMonth: values.travelMonth || undefined,
      mood: values.mood || undefined,
      moments: plan.map((item) => item.name),
      note,
    });
    setBusy(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="bg-white px-6 py-10 md:px-10 md:py-12" role="status">
        <p className="font-serif text-h2">Thank you. We will reply with ideas for {destinationName}.</p>
        <p className="mt-4 max-w-prose text-mute">Our team replies on WhatsApp within 24 hours.</p>
        <Button
          variant="link"
          className="mt-6"
          onClick={() => {
            setValues(EMPTY);
            setSent(false);
          }}
        >
          Send another note
        </Button>
      </div>
    );
  }

  const error = (key: keyof Values) =>
    errors[key] ? (
      <p className="mt-2 text-small text-ink" role="alert">
        {errors[key]}
      </p>
    ) : null;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-x-10 gap-y-6 md:grid-cols-2 md:gap-y-8">
      <div>
        <label htmlFor="hm-name" className="label text-mute">
          Your name
        </label>
        <input id="hm-name" type="text" autoComplete="name" value={values.name} onChange={set("name")} className={cn(field, "mt-3")} />
        {error("name")}
      </div>
      <div>
        <label htmlFor="hm-partner" className="label text-mute">
          Partner&apos;s name (optional)
        </label>
        <input id="hm-partner" type="text" value={values.partner} onChange={set("partner")} className={cn(field, "mt-3")} />
      </div>
      <div>
        <label htmlFor="hm-whatsapp" className="label text-mute">
          WhatsApp number
        </label>
        <input
          id="hm-whatsapp"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91"
          value={values.whatsapp}
          onChange={set("whatsapp")}
          className={cn(field, "mt-3")}
        />
        {error("whatsapp")}
      </div>
      <div>
        <label htmlFor="hm-month" className="label text-mute">
          When you are thinking of travelling
        </label>
        <input
          id="hm-month"
          type="month"
          value={values.travelMonth}
          onChange={set("travelMonth")}
          className={cn(field, "mt-3")}
        />
      </div>
      <div>
        <label htmlFor="hm-mood" className="label text-mute">
          Mood (optional)
        </label>
        <select id="hm-mood" value={values.mood} onChange={set("mood")} className={cn(field, "mt-3")}>
          <option value="">Surprise me</option>
          {HONEYMOON_MOODS.map((mood) => (
            <option key={mood} value={mood}>
              {mood}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="hm-nights" className="label text-mute">
          How many nights (optional)
        </label>
        <input id="hm-nights" type="text" inputMode="numeric" value={values.nights} onChange={set("nights")} className={cn(field, "mt-3")} />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="hm-message" className="label text-mute">
          What you have in mind
        </label>
        <textarea
          id="hm-message"
          rows={4}
          maxLength={1800}
          value={values.message}
          onChange={set("message")}
          placeholder={`Dates, budget sense, and anything you want from ${destinationName}.`}
          className={cn(field, "mt-3 resize-y")}
        />
        {error("message")}
      </div>
      <div className="md:col-span-2">
        {formError ? (
          <p className="mb-4 text-small text-ink" role="alert">
            {formError}
          </p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Plan it with us"}
        </Button>
      </div>
    </form>
  );
}