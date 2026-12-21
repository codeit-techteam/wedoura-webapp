"use client";

import { useState } from "react";
import { submitPlanningRequest } from "@/lib/forms-client";
import { clearPlan, usePlan } from "@/lib/honeymoon-plan";

/** Values match the API's honeymoon budget bands (HONEYMOON_BUDGETS). */
const BUDGETS = [
  { value: "under-1", label: "Under ₹1 lakh" },
  { value: "1-2", label: "₹1 to 2 lakh" },
  { value: "2-4", label: "₹2 to 4 lakh" },
  { value: "4-plus", label: "₹4 lakh and above" },
];

type Props = { moods: string[] };

/**
 * The landing "Tell us your dream" form. Sends a planning request with source
 * "honeymoon" (names, WhatsApp, travel month, mood, budget) and the moments
 * from the plan tray.
 */
export function HoneymoonLandingPlanForm({ moods }: Props) {
  const plan = usePlan();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [month, setMonth] = useState("");
  const [mood, setMood] = useState("");
  const [budget, setBudget] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function submit() {
    const nm = name.trim();
    const digits = whatsapp.replace(/\D/g, "").slice(-10);
    if (nm.length < 2) {
      setError("Please add your names.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Please enter a 10-digit Indian WhatsApp number.");
      return;
    }
    setError("");
    setBusy(true);
    const result = await submitPlanningRequest({
      source: "honeymoon",
      name: nm,
      whatsapp: digits,
      travelMonth: month || undefined,
      mood: mood || undefined,
      budget: budget || undefined,
      moments: plan.map((i) => i.name),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    clearPlan();
    setSentTo(nm);
  }

  if (sentTo) {
    return (
      <p className="note" role="status" style={{ marginTop: 28, fontSize: 18 }}>
        Thank you, {sentTo}. Our team will send honeymoon ideas within 24 hours.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="fld">
        <label className="w">
          <span>Your names</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        <label>
          <span>WhatsApp number</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
        </label>
        <label>
          <span>Travel month</span>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
        <label>
          <span>Mood</span>
          <select value={mood} onChange={(e) => setMood(e.target.value)}>
            <option value="">Surprise me</option>
            {moods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Budget per couple</span>
          <select value={budget} onChange={(e) => setBudget(e.target.value)}>
            <option value="">Choose a range</option>
            {BUDGETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {plan.length > 0 && <p className="picked">Your plan: {plan.map((i) => i.name).join(", ")}</p>}
      {error && <p className="berr">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Sending…" : "Get honeymoon ideas"}
      </button>
      <p className="note" role="status">
        Free, with no obligation. Replies within 24 hours.
      </p>
    </form>
  );
}
