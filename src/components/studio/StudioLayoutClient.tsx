"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { DirtyProvider } from "@/components/studio/autosave";
import { AccountStatusScreen } from "@/components/studio/StatusScreens";
import { StudioShell } from "@/components/studio/StudioShell";
import { Skeleton } from "@/components/ui/Skeleton";
import type { VendorAccount } from "@/data/types";
import { hydrateRemoteVendorStudio } from "@/lib/remote-vendor-store";
import { SITE_EMAIL } from "@/lib/site-config";
import { meToAccount, vendorMeRemote } from "@/lib/vendor-auth-client";
import type { VendorMe } from "@/lib/vendor-me";
import { useMyAccount, useMyListing, useSessionHydrated } from "@/lib/vendor-api";

/**
 * The portal gate and shell. Logged-out visitors go to /vendor/login; applied,
 * rejected and suspended accounts see their status screen; approved vendors
 * get the studio around every child screen.
 */
export function StudioLayoutClient({
  children,
  remote = false,
}: {
  children: ReactNode;
  remote?: boolean;
}) {
  if (remote) return <RemoteStudioGate>{children}</RemoteStudioGate>;
  return <SampleStudioGate>{children}</SampleStudioGate>;
}

function SampleStudioGate({ children }: { children: ReactNode }) {
  const hydrated = useSessionHydrated();
  const account = useMyAccount();
  const listing = useMyListing();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !account) router.replace("/vendor/login");
  }, [hydrated, account, router]);

  if (!hydrated || !account) {
    return <StudioSkeleton />;
  }

  if (account.status !== "approved") {
    return <AccountStatusScreen account={account} />;
  }

  return (
    <DirtyProvider>
      <StudioShell account={account} listing={listing}>
        {children}
      </StudioShell>
    </DirtyProvider>
  );
}

function RemoteStudioGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const listing = useMyListing();
  const [me, setMe] = useState<VendorMe | null>(null);
  const [ready, setReady] = useState(false);
  // Loaded once per visit: reloading on every studio page could overwrite a
  // newer autosaved listing with an older copy (version conflicts).
  const [firstPath] = useState(pathname);

  useEffect(() => {
    let cancelled = false;
    void vendorMeRemote().then(async (result) => {
      if (cancelled) return;
      if (!result.ok) {
        const next = encodeURIComponent(firstPath || "/vendor-studio");
        router.replace(`/vendor/login?next=${next}`);
        return;
      }
      if (result.value.role !== "vendor") {
        router.replace("/vendor/login");
        return;
      }
      if (result.value.status === "approved" && result.value.document?.status !== "rejected") {
        await hydrateRemoteVendorStudio(
          meToAccount(result.value) as VendorAccount,
          result.value.document ?? null,
        );
      }
      if (!cancelled) {
        setMe(result.value);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [firstPath, router]);

  if (!ready || !me) return <StudioSkeleton />;

  const account = meToAccount(me) as VendorAccount;
  if (account.status !== "approved" || me.document?.status === "rejected") {
    return (
      <AccountStatusScreen
        account={account}
        document={me.document}
        remote
      />
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-gutter py-section-sm text-center" role="alert">
        <h1 className="font-serif text-h3 text-ink">We couldn&apos;t load your profile</h1>
        <p className="mt-3 text-mute">
          Reload the page in a minute. If this keeps happening, email us at {SITE_EMAIL}.
        </p>
      </div>
    );
  }

  return (
    <DirtyProvider>
      <StudioShell account={account} listing={listing}>
        {children}
      </StudioShell>
    </DirtyProvider>
  );
}

function StudioSkeleton() {
  return (
    <div className="min-h-dvh bg-ivory/60 p-gutter lg:flex lg:gap-10 lg:p-0" aria-busy="true">
      <Skeleton className="hidden h-dvh w-64 lg:block" />
      <div className="flex-1 space-y-4 py-10 lg:pr-10">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-2/3" />
      </div>
    </div>
  );
}
