"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useCoupleAccount, useCoupleHydrated } from "@/lib/couple-auth";
import { useSoulmatesReady } from "@/lib/soulmates-api";

type Props = {
  next: string;
  children: ReactNode;
};

/** Redirects signed-out visitors to /login?next=… and waits for the member's Soulmates data. */
export function SoulmatesAuthGate({ next, children }: Props) {
  const router = useRouter();
  const hydrated = useCoupleHydrated();
  const account = useCoupleAccount();
  const { ready, error, retry } = useSoulmatesReady();

  useEffect(() => {
    if (!hydrated) return;
    if (!account) {
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [hydrated, account, router, next]);

  if (hydrated && account && error) {
    return (
      <main className="bg-ivory px-5 py-16 md:px-10">
        <p className="font-sans text-body text-mute">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="tap mt-4 border-b border-gold pb-1 font-sans text-[12px] font-medium tracking-[0.22em] uppercase"
        >
          Try again
        </button>
      </main>
    );
  }

  if (!hydrated || !account || !ready) {
    return (
      <main className="bg-ivory px-5 py-16 md:px-10">
        <p className="font-sans text-body text-mute">Loading…</p>
      </main>
    );
  }

  return <>{children}</>;
}
