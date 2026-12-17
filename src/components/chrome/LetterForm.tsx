"use client";

import { useState } from "react";
import { submitNewsletter } from "@/lib/forms-client";

/** "The Wedoura Letter". Posts to /api/newsletter (Nest when API_URL is set). */
export function LetterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  return (
    <form
      className="mt-8 max-w-xl"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const value = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          setError("Enter an email address.");
          setDone(false);
          return;
        }
        setBusy(true);
        setError("");
        const result = await submitNewsletter({
          email: value,
          source: "footer",
          company: honeypot,
        });
        setBusy(false);
        if (!result.ok) {
          setError(result.fields?.email ?? result.error);
          setDone(false);
          return;
        }
        setDone(true);
      }}
    >
      <div
        aria-hidden="true"
        className="absolute -left-[10000px] h-px w-px overflow-hidden"
      >
        <label htmlFor="wedoura-letter-company">Company</label>
        <input
          id="wedoura-letter-company"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-4 border-b-[1.5px] border-ink">
        <label htmlFor="wedoura-letter" className="sr-only">
          Email address
        </label>
        <input
          id="wedoura-letter"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Your email address"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setDone(false);
            setError("");
          }}
          className="min-w-0 flex-1 bg-transparent py-3.5 text-body text-ink outline-offset-4 placeholder:text-mute"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 shrink-0 font-sans text-[0.8125rem] font-medium tracking-[0.3em] text-ink uppercase hover:text-gold-deep"
        >
          {busy ? "…" : "Subscribe"}
        </button>
      </div>
      <p role="status" className="mt-3 min-h-6 font-sans text-small text-gold-deep">
        {error || (done ? "You’re on the list. One letter a month." : "")}
      </p>
    </form>
  );
}
