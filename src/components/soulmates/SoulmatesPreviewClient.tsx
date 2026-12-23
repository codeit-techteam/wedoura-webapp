"use client";

import Link from "next/link";
import { useMemo } from "react";
import { SoulmatesAuthGate } from "@/components/soulmates/SoulmatesAuthGate";
import { SoulmateProfileView } from "@/components/soulmates/SoulmateProfileView";
import { Container } from "@/components/ui/Container";
import { isVerifiedStatus, ownPreviewProfile, useMySoulmateProfile } from "@/lib/soulmates-api";

function Preview() {
  const profile = useMySoulmateProfile();
  const asMember = useMemo(() => (profile ? ownPreviewProfile(profile) : null), [profile]);

  if (!asMember) {
    return (
      <main className="bg-ivory pb-section-sm">
        <Container className="pt-12">
          <p className="text-body text-mute">No profile yet.</p>
          <Link href="/soulmates/create" className="mt-4 inline-block border-b border-gold pb-1">
            Create a profile
          </Link>
        </Container>
      </main>
    );
  }

  return (
    <main className="bg-ivory pb-section-sm">
      <Container className="pt-8 md:pt-12">
        <Link
          href="/soulmates/me"
          className="inline-flex min-h-11 items-center font-sans text-[11.5px] font-medium tracking-[0.22em] text-mute uppercase"
        >
          ← Soulmates
        </Link>
        {profile?.photos.some((p) => p.status === "pending") ? (
          <p className="mt-6 text-body text-mute">Photos waiting for our review are not shown to anyone yet.</p>
        ) : null}
        <div className="mt-8">
          <SoulmateProfileView
            profile={asMember}
            preview
            unverified={!profile || !isVerifiedStatus(profile.status)}
          />
        </div>
      </Container>
    </main>
  );
}

export function SoulmatesPreviewClient() {
  return (
    <SoulmatesAuthGate next="/soulmates/me/profile">
      <Preview />
    </SoulmatesAuthGate>
  );
}
