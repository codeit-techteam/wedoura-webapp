"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SoulmatesAuthGate } from "@/components/soulmates/SoulmatesAuthGate";
import { SoulmateProfileView } from "@/components/soulmates/SoulmateProfileView";
import { SoulmatesToast } from "@/components/soulmates/SoulmatesToast";
import { Container } from "@/components/ui/Container";
import {
  blockSoulmateProfile,
  getSoulmateProfileForMember,
  isVerifiedStatus,
  ownPreviewProfile,
  reportSoulmateProfile,
  respondToIntroduction,
  undoIntroductionResponse,
  useMySoulmateProfile,
  type SoulmateProfileLookup,
} from "@/lib/soulmates-api";

type Loaded = { profileId: string; result: SoulmateProfileLookup | null };

function Unavailable() {
  return (
    <main className="bg-ivory pb-section-sm">
      <Container className="pt-16">
        <h1 className="font-serif text-h2 text-ink">This profile isn’t available</h1>
        <p className="mt-3 max-w-prose text-body text-mute">
          Soulmates only shows people you have been introduced to.
        </p>
        <Link
          href="/soulmates/me"
          className="mt-8 inline-flex min-h-11 items-center border-b border-gold pb-1 font-sans text-[12px] font-medium tracking-[0.22em] uppercase"
        >
          Back to Soulmates
        </Link>
      </Container>
    </main>
  );
}

function ProfileBody({ profileId }: { profileId: string }) {
  const router = useRouter();
  const mine = useMySoulmateProfile();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; introId?: string } | null>(null);
  const [blockedLocal, setBlockedLocal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getSoulmateProfileForMember(profileId).then((res) => {
      if (!cancelled) setLoaded({ profileId, result: res.ok ? res.value : null });
    });
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const lookup = loaded?.profileId === profileId ? loaded.result : undefined;
  const preview = useMemo(
    () => (lookup?.preview ? ownPreviewProfile(lookup.profile) : null),
    [lookup],
  );

  if (lookup === undefined) {
    return (
      <main className="bg-ivory pb-section-sm">
        <Container className="pt-12">
          <p className="text-body text-mute">Loading…</p>
        </Container>
      </main>
    );
  }

  if (preview) {
    return (
      <main className="bg-ivory pb-section-sm">
        <Container className="pt-8">
          <SoulmateProfileView
            profile={preview}
            preview
            unverified={!lookup?.preview || !isVerifiedStatus(lookup.profile.status)}
          />
        </Container>
      </main>
    );
  }

  if (!lookup || lookup.preview || blockedLocal) return <Unavailable />;

  const view = lookup.introduction;
  const setView = (next: typeof view) =>
    setLoaded({ profileId, result: { preview: false, introduction: next } });

  return (
    <main className="bg-ivory pb-section-sm">
      <Container className="pt-8 md:pt-12">
        <Link
          href="/soulmates/me"
          className="inline-flex min-h-11 items-center font-sans text-[11.5px] font-medium tracking-[0.22em] text-mute uppercase"
        >
          ← Soulmates
        </Link>
        <div className="mt-8">
          <SoulmateProfileView
            profile={view.profile}
            intro={view}
            viewer={mine}
            busy={busy}
            onInterested={async () => {
              setBusy(true);
              const result = await respondToIntroduction(view.id, "interested");
              setBusy(false);
              if (!result.ok) {
                setToast({ message: result.error });
                return;
              }
              setView(result.value);
              setToast({
                message:
                  result.value.status === "mutual" ? "It’s a mutual match." : "Marked as interested.",
              });
            }}
            onNotForMe={async () => {
              setBusy(true);
              const result = await respondToIntroduction(view.id, "not_for_me");
              setBusy(false);
              if (!result.ok) {
                setToast({ message: result.error });
                return;
              }
              setView(result.value);
              // Stays on this page until the toast is closed, so Undo is there to use.
              setToast({ message: "Removed from your introductions.", introId: view.id });
            }}
            onReport={async (reason, note) => {
              const result = await reportSoulmateProfile({
                reportedProfileId: view.profile.id,
                reason,
                note,
              });
              setToast({ message: result.ok ? "Report sent to our team." : result.error });
            }}
            onBlock={async () => {
              const result = await blockSoulmateProfile(view.profile.id);
              if (!result.ok) {
                setToast({ message: result.error });
                return;
              }
              setBlockedLocal(true);
              setToast({ message: "Blocked. They won’t appear in your introductions." });
              router.push("/soulmates/me");
            }}
          />
        </div>
      </Container>
      {toast ? (
        <SoulmatesToast
          message={toast.message}
          actionLabel={toast.introId ? "Undo" : undefined}
          onAction={
            toast.introId
              ? async () => {
                  const result = await undoIntroductionResponse(toast.introId!);
                  if (!result.ok) {
                    setToast({ message: result.error });
                    return;
                  }
                  setView(result.value);
                  setToast({ message: "Undone. The introduction is back." });
                }
              : undefined
          }
          onDismiss={() => {
            const leave = toast.introId !== undefined;
            setToast(null);
            if (leave) router.push("/soulmates/me");
          }}
        />
      ) : null}
    </main>
  );
}

export function SoulmatesProfileClient({ profileId }: { profileId: string }) {
  return (
    <SoulmatesAuthGate next={`/soulmates/profile/${profileId}`}>
      <ProfileBody profileId={profileId} />
    </SoulmatesAuthGate>
  );
}
