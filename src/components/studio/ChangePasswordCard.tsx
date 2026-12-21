"use client";

import { useState, type FormEvent } from "react";
import { Field, inputClass } from "@/components/studio/Field";
import { changePasswordRemote } from "@/lib/vendor-auth-client";

const MIN_LENGTH = 8;

type Errors = Partial<Record<"current" | "next" | "confirm" | "form", string>>;

/** Settings card: change the sign-in password (live site only). */
export function ChangePasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!current) found.current = "Your current password, please.";
    if (next.length < MIN_LENGTH) found.next = `At least ${MIN_LENGTH} characters.`;
    else if (next === current) found.next = "Choose a password that differs from the current one.";
    if (confirm !== next) found.confirm = "The two new passwords do not match.";
    setErrors(found);
    setDone(false);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const result = await changePasswordRemote({ currentPassword: current, newPassword: next });
    setBusy(false);
    if (!result.ok) {
      setErrors(
        result.code === "wrong_password"
          ? { current: result.error }
          : result.code === "weak_password" || result.code === "same_password"
            ? { next: result.error }
            : { form: result.error },
      );
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setDone(true);
  }

  return (
    <section className="studio-card" aria-label="Password">
      <h2 className="studio-section-title">Password</h2>
      <p className="mt-3 text-[length:var(--text-dash-help)] text-mute">
        Change the password you use to sign in. You stay signed in on this device.
      </p>
      <form onSubmit={onSubmit} noValidate className="mt-5 grid gap-5">
        <Field id="pw-current" label="Current password" error={errors.current}>
          <input
            id="pw-current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="pw-new" label="New password" hint={`At least ${MIN_LENGTH} characters.`} error={errors.next}>
          <input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="pw-confirm" label="Confirm new password" error={errors.confirm}>
          <input
            id="pw-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
        </Field>
        {errors.form ? (
          <p className="text-small text-ink" role="alert">
            {errors.form}
          </p>
        ) : null}
        {done ? (
          <p className="text-small text-ink" role="status">
            Password changed.
          </p>
        ) : null}
        <div>
          <button type="submit" className="studio-btn" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </section>
  );
}
