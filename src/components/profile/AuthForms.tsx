"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { submitPlanningRequest } from "@/lib/forms-client";
import { login } from "@/lib/vendor-api";

const field =
  "w-full border-b border-line bg-transparent pb-2 text-body text-ink outline-offset-4 placeholder:text-mute/60 focus:border-ink";

/** The vendor login: checks the mock store and routes to the studio, which
 *  renders by account status (under review, rejected, approved). */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "An email address, please.";
    if (!password) next.password = "Your password, please.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setPending(true);
    const result = await login(email, password);
    if (!result.ok) {
      setPending(false);
      setErrors({ password: result.error });
      return;
    }
    router.push("/vendor-studio");
  }

  /* Prefer /vendor/login (LoginCard). Kept for demos that still import LoginForm. */
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8">
      <div>
        <label htmlFor="login-email" className="label text-mute">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={cn(field, "mt-3")}
        />
        {errors.email && (
          <p className="mt-2 text-small text-ink" role="alert">
            {errors.email}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="login-password" className="label text-mute">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={cn(field, "mt-3")}
        />
        {errors.password && (
          <p className="mt-2 text-small text-ink" role="alert">
            {errors.password}
          </p>
        )}
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          Sign in
        </Button>
      </div>
    </form>
  );
}

/** The contact form. Sent to the Wedoura team as a planning request with source "contact". */
export function ContactForm() {
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string; form?: string }>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (values.name.trim().length < 2) next.name = "Please tell us your name.";
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) next.email = "An email address, please.";
    if (values.message.trim().length < 10) next.message = "A line or two helps us reply well.";
    else if (values.message.trim().length > 2000) next.message = "Please keep it under 2,000 characters.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setPending(true);
    const result = await submitPlanningRequest({
      source: "contact",
      name: values.name.trim(),
      email: values.email.trim(),
      note: values.message.trim(),
    });
    setPending(false);
    if (!result.ok) {
      setErrors({
        name: result.fields?.name,
        email: result.fields?.email,
        message: result.fields?.note,
        form: result.fields ? undefined : result.error,
      });
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="bg-ivory px-8 py-12" role="status">
        <p className="font-serif text-h2">Got it, {values.name}.</p>
        <p className="mt-3 max-w-prose text-mute">
          We read everything and reply within two working days.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8">
      <div>
        <label htmlFor="ct-name" className="label text-mute">
          Your name
        </label>
        <input id="ct-name" type="text" autoComplete="name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} className={cn(field, "mt-3")} />
        {errors.name && (
          <p className="mt-2 text-small text-ink" role="alert">
            {errors.name}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="ct-email" className="label text-mute">
          Email
        </label>
        <input id="ct-email" type="email" autoComplete="email" value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} className={cn(field, "mt-3")} />
        {errors.email && (
          <p className="mt-2 text-small text-ink" role="alert">
            {errors.email}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="ct-message" className="label text-mute">
          Message
        </label>
        <textarea id="ct-message" rows={5} value={values.message} onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))} className={cn(field, "mt-3 resize-y")} />
        {errors.message && (
          <p className="mt-2 text-small text-ink" role="alert">
            {errors.message}
          </p>
        )}
      </div>
      {errors.form && (
        <p className="text-small text-ink" role="alert">
          {errors.form}
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
