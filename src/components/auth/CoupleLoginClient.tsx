"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CoupleOnboarding, LoginCard } from "@/components/auth/LoginCard";
import { LoginShell } from "@/components/auth/LoginShell";
import {
  completeCoupleOnboarding,
  coupleLogin,
  coupleGoogleRemote,
  coupleLoginWithGoogle,
  coupleSignInRemote,
  coupleSignUpRemote,
  useCoupleAccount,
  useCoupleHydrated,
  COUPLE_DEMO_EMAIL,
  COUPLE_DEMO_PASSWORD,
  SOULMATES_DEMO_EMAIL,
  SOULMATES_DEMO_PASSWORD,
} from "@/lib/couple-auth";
import { mergeSavedIntoAccount } from "@/lib/saved";
import { HELP_LINK } from "@/lib/site-config";
import { vendorForgotPasswordRemote } from "@/lib/vendor-auth-client";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

/** Shown when the email has no account yet: creates one with the same email and password. */
function CreateAccountHint({
  email,
  password,
  keepSignedIn,
  onCreated,
}: {
  email: string;
  password: string;
  keepSignedIn: boolean;
  onCreated: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      No account for this email yet.{" "}
      <button
        type="button"
        className="border-b border-gold pb-0.5 text-ink"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const result = await coupleSignUpRemote(email, password, keepSignedIn);
          setBusy(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          await mergeSavedIntoAccount();
          onCreated();
        }}
      >
        {busy ? "Creating…" : "Create an account with this email and password"}
      </button>
      {error ? <span className="mt-1 block">{error}</span> : null}
    </>
  );
}

export function CoupleLoginClient({
  remote,
  googleClientId = null,
}: {
  remote: boolean;
  googleClientId?: string | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const hydrated = useCoupleHydrated();
  const account = useCoupleAccount();
  const [justLoggedInNeedsOnboard, setJustLoggedInNeedsOnboard] = useState(false);

  const showOnboard =
    justLoggedInNeedsOnboard || Boolean(hydrated && account && !account.onboarded);

  useEffect(() => {
    if (!hydrated || !account?.onboarded || showOnboard) return;
    router.replace(next);
  }, [hydrated, account, showOnboard, router, next]);

  return (
    <LoginShell
      imageSrc="/ref/couple-account/image-01.webp"
      imageAlt=""
      credit="Photograph from a wedding on Wedoura"
      topRight={{ href: "/vendors", label: "Find vendors" }}
    >
      {showOnboard ? (
        <CoupleOnboarding
          onDone={async (values) => {
            const result = await completeCoupleOnboarding(values);
            if (!result.ok) return result.error;
            setJustLoggedInNeedsOnboard(false);
            router.push(next);
          }}
        />
      ) : (
        <LoginCard
          eyebrow="Couple login"
          title={
            <>
              Your wedding, in <em>one</em> place
            </>
          }
          lead="Keep your shortlist, vendor replies and bookings together — on your phone and your laptop."
          demoHint={
            remote
              ? ""
              : `Demo: ${COUPLE_DEMO_EMAIL} / ${COUPLE_DEMO_PASSWORD} · Soulmates: ${SOULMATES_DEMO_EMAIL} / ${SOULMATES_DEMO_PASSWORD}`
          }
          successMessage="Opening your space…"
          redirectTo={next}
          showGoogle={!remote || Boolean(googleClientId)}
          googleClientId={remote ? googleClientId : null}
          onForgot={
            remote
              ? async (email) => {
                  const result = await vendorForgotPasswordRemote(email);
                  return result.ok ? { ok: true } : { ok: false, error: result.error };
                }
              : undefined
          }
          onLogin={async (email, password, keepSignedIn) => {
            if (remote) {
              const result = await coupleSignInRemote(email, password, keepSignedIn);
              if (!result.ok) {
                if (result.code === "no_account") {
                  return {
                    ok: false,
                    error: "",
                    hint: (
                      <CreateAccountHint
                        email={email}
                        password={password}
                        keepSignedIn={keepSignedIn}
                        onCreated={() => setJustLoggedInNeedsOnboard(true)}
                      />
                    ),
                  };
                }
                if (result.code === "vendor_account") {
                  return {
                    ok: false,
                    error: result.error,
                    hint: <Link href="/vendor/login">Vendor login</Link>,
                  };
                }
                return result;
              }
              await mergeSavedIntoAccount();
              if (!result.value.onboarded) {
                setJustLoggedInNeedsOnboard(true);
                return { ok: true, skipSuccess: true };
              }
              return { ok: true };
            }
            const result = await coupleLogin(email, password);
            if (!result.ok) return result;
            if (!result.value.onboarded) {
              setJustLoggedInNeedsOnboard(true);
              return { ok: true, skipSuccess: true };
            }
            return { ok: true };
          }}
          onGoogle={async (credential, keepSignedIn) => {
            if (remote) {
              if (!credential) return { ok: false, error: "Google sign-in did not work. Please try again." };
              const result = await coupleGoogleRemote(credential, keepSignedIn);
              if (!result.ok) {
                if (result.code === "vendor_account") {
                  return {
                    ok: false,
                    error: result.error,
                    hint: <Link href="/vendor/login">Vendor login</Link>,
                  };
                }
                return result;
              }
              await mergeSavedIntoAccount();
              if (!result.value.onboarded) {
                setJustLoggedInNeedsOnboard(true);
                return { ok: true, skipSuccess: true };
              }
              return { ok: true };
            }
            const result = await coupleLoginWithGoogle();
            if (!result.ok) return result;
            return { ok: true };
          }}
          footer={
            <>
              <p>
                {remote
                  ? "New here? Enter your email and a password of 8 or more characters, then choose Create an account."
                  : "New here? Enter any email and password — we'll set up your account."}
              </p>
              <p className="mt-2 text-small">
                A wedding professional? <Link href="/vendor/login">Vendor login</Link>
                {" · "}
                Need help?{" "}
                <a href={HELP_LINK.href} rel="noreferrer">
                  {HELP_LINK.label}
                </a>
              </p>
            </>
          }
        />
      )}
    </LoginShell>
  );
}
