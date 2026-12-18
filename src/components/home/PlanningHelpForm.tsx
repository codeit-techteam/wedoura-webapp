"use client";

import { useState } from "react";
import { submitPlanningRequest } from "@/lib/forms-client";

/** Wedding budget bands from the API contract / Nest PLANNING_BUDGETS. */
export const PLANNING_BUDGET_OPTIONS = [
  { value: "under-10", label: "Under ₹10 lakh" },
  { value: "10-25", label: "₹10 to 25 lakh" },
  { value: "25-50", label: "₹25 to 50 lakh" },
  { value: "50-plus", label: "₹50 lakh and above" },
] as const;

type CityOption = { value: string; label: string };

type State = "idle" | "success" | "error";

const labelClass =
  "mb-0 block font-sans text-[0.6875rem] font-medium tracking-[0.26em] text-gold-deep uppercase";
const fieldClass =
  "w-full border-0 bg-transparent py-1.5 font-sans text-[1.0625rem] text-ink outline-none placeholder:text-mute/70 focus:outline-none";
const cellClass = "block border-b border-line py-3.5";

type Props = {
  /** Cities from GET /v1/cities (or sample), plus Other. */
  cities: CityOption[];
};

export function PlanningHelpForm({ cities }: Props) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [city, setCity] = useState("");
  const [budget, setBudget] = useState("");
  const [nameError, setNameError] = useState("");
  const [waError, setWaError] = useState("");
  const [cityError, setCityError] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const [formError, setFormError] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<State>("idle");

  function validate() {
    let ok = true;
    if (!name.trim()) {
      setNameError("Please add your names.");
      ok = false;
    } else {
      setNameError("");
    }
    if (!whatsapp.trim()) {
      setWaError("Please add a WhatsApp number so we can reach you.");
      ok = false;
    } else {
      setWaError("");
    }
    return ok;
  }

  async function submit() {
    if (!validate()) return;
    setBusy(true);
    setFormError("");
    setCityError("");
    setBudgetError("");
    const result = await submitPlanningRequest({
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      weddingDate: weddingDate || undefined,
      city: city || undefined,
      budget: budget || undefined,
      source: "home",
      company: honeypot,
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields?.name) setNameError(result.fields.name);
      if (result.fields?.whatsapp) setWaError(result.fields.whatsapp);
      if (result.fields?.city) setCityError(result.fields.city);
      if (result.fields?.budget) setBudgetError(result.fields.budget);
      setFormError(result.error);
      setState("error");
      return;
    }
    setState("success");
  }

  if (state === "success") {
    return (
      <div className="mt-10 border-b border-line py-8">
        <p className="font-serif text-[1.4rem] leading-snug text-ink">
          Thank you, {name.trim()}.
          <span className="mt-2 block font-sans text-[1rem] text-mute">
            Our planning team will send your shortlist within 24 hours.
          </span>
        </p>
      </div>
    );
  }

  const cityOptions = [
    ...cities.filter((c) => c.value !== "other"),
    { value: "other", label: "Other" },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
      className="mt-10"
    >
      <div
        aria-hidden="true"
        className="absolute -left-[10000px] h-px w-px overflow-hidden"
      >
        <label htmlFor="plan-company">Company</label>
        <input
          id="plan-company"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
        <label className={`${cellClass} sm:col-span-2`}>
          <span className={labelClass}>Your names</span>
          <input
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "plan-names-err" : undefined}
          />
          {nameError ? (
            <span id="plan-names-err" className="mt-1 block font-sans text-[0.875rem] text-[#9B2C2C]">
              {nameError}
            </span>
          ) : null}
        </label>

        <label className={cellClass}>
          <span className={labelClass}>WhatsApp number</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className={fieldClass}
            aria-invalid={Boolean(waError)}
            aria-describedby={waError ? "plan-wa-err" : undefined}
          />
          {waError ? (
            <span id="plan-wa-err" className="mt-1 block font-sans text-[0.875rem] text-[#9B2C2C]">
              {waError}
            </span>
          ) : null}
        </label>

        <label className={cellClass}>
          <span className={labelClass}>Wedding date</span>
          <input
            type="date"
            value={weddingDate}
            onChange={(e) => setWeddingDate(e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className={cellClass}>
          <span className={labelClass}>City</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={fieldClass}>
            <option value="">Choose a city</option>
            {cityOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {cityError ? (
            <span className="mt-1 block font-sans text-[0.875rem] text-[#9B2C2C]">{cityError}</span>
          ) : null}
        </label>

        <label className={cellClass}>
          <span className={labelClass}>Budget</span>
          <select value={budget} onChange={(e) => setBudget(e.target.value)} className={fieldClass}>
            <option value="">Choose a range</option>
            {PLANNING_BUDGET_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {budgetError ? (
            <span className="mt-1 block font-sans text-[0.875rem] text-[#9B2C2C]">{budgetError}</span>
          ) : null}
        </label>
      </div>

      {formError ? (
        <p className="mt-4 font-sans text-[0.875rem] text-[#9B2C2C]" role="alert">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="mt-8 inline-flex min-h-12 items-center border border-ink bg-ink px-8 font-sans text-[0.75rem] font-medium tracking-[0.24em] text-ivory uppercase hover:border-gold-deep hover:bg-gold-deep"
      >
        {busy ? "Sending…" : "Get my shortlist"}
      </button>
      <p className="mt-4 font-sans text-[0.9375rem] text-mute">
        Free, with no obligation. Replies within 24 hours.
      </p>
    </form>
  );
}
