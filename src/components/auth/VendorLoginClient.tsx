"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoginCard } from "@/components/auth/LoginCard";
import { LoginShell } from "@/components/auth/LoginShell";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo-credentials";
import { HELP_LINK } from "@/lib/site-config";
import { login } from "@/lib/vendor-api";
import {
  vendorForgotPasswordRemote,
  vendorGoogleRemote,
  vendorSignInRemote,
} from "@/lib/vendor-auth-client";

function loginHint(code?: string) {
  if (code === "no_account") {
    return (
      <>
        No account for this email. <Link href="/list-your-business">List your business</Link>
      </>
    );
  }
  if (code === "couple_account") {
    return (
      <>
        This is a couple account. <Link href="/login">Couple sign-in</Link>
      </>
    );
  }
  if (code === "no_website_account") {
    return (
      <>
        This login is from the old app. <Link href="/list-your-business">Apply on List your business</Link>
      </>
    );
  }
  return null;
}

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/vendor-studio")) return "/vendor-studio";
  return raw;
}

export function VendorLoginClient({
  remote,
  googleClientId = null,
}: {
  remote: boolean;
  googleClientId?: string | null;
}) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));

  return (
    <LoginShell
      imageSrc="/ref/vendor-login/image-01.webp"
      imageAlt=""
      credit="Photograph by a Wedoura vendor"
      topRight={{ href: "/list-your-business", label: "List your business" }}
    >
      <LoginCard
        eyebrow="Vendor login"
        title={
          <>
            Welcome <em>back</em>
          </>
        }
        lead="Log in to see your enquiries, profile and photos."
        emailPlaceholder="studio@example.com"
        demoHint={remote ? "" : `Demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`}
        successMessage="Taking you to your dashboard…"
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
          if (!remote) {
            const result = await login(email, password);
            return result.ok ? { ok: true } : { ok: false, error: result.error };
          }
          const result = await vendorSignInRemote(email, password, keepSignedIn);
          if (!result.ok) {
            return { ok: false, error: result.error, hint: loginHint(result.code) };
          }
          return { ok: true, redirectTo: next };
        }}
        onGoogle={async (credential, keepSignedIn) => {
          if (remote) {
            if (!credential) return { ok: false, error: "Google sign-in did not work. Please try again." };
            const result = await vendorGoogleRemote(credential, keepSignedIn);
            if (!result.ok) {
              return { ok: false, error: result.error, hint: loginHint(result.code) };
            }
            return { ok: true };
          }
          const result = await login(DEMO_EMAIL, DEMO_PASSWORD);
          return result.ok ? { ok: true } : { ok: false, error: result.error };
        }}
        footer={
          <>
            <p>
              New to Wedoura? <Link href="/list-your-business">List your business</Link>
            </p>
            <p className="mt-2 text-small">
              Planning your own wedding? <Link href="/login">Couple login</Link>
              {" · "}
              Need help?{" "}
              <a href={HELP_LINK.href} rel="noreferrer">
                {HELP_LINK.label}
              </a>
            </p>
          </>
        }
      />
    </LoginShell>
  );
}
