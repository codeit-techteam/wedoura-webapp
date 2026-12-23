"use client";

import Link from "next/link";
import { useMemberPhotoUrls } from "@/components/soulmates/useMemberPhotoUrls";
import type { SoulmateIntroView } from "@/lib/soulmates-api";
import { TINTS } from "@/components/soulmates/soulmates-create-constants";

type Props = {
  view: SoulmateIntroView;
  badge?: string;
  onInterested?: () => void;
  onNotForMe?: () => void;
  busy?: boolean;
};

export function IntroductionCard({ view, badge, onInterested, onNotForMe, busy }: Props) {
  const { profile, myResponse, theirResponse } = view;
  const mutual = view.status === "mutual";
  const photoUrls = useMemberPhotoUrls(profile.photos);
  const tint = TINTS[(profile.firstName.charCodeAt(0) || 0) % 4]!;
  const initial = (profile.firstName[0] || "W").toUpperCase();
  const photo = photoUrls[0];

  return (
    <article className="border border-line bg-white">
      <div
        className="relative flex aspect-[4/4.4] items-center justify-center overflow-hidden"
        style={photo ? undefined : { background: tint[0], color: tint[1] }}
      >
        <span className="absolute top-0 left-0 z-[2] bg-white px-3 py-2 font-sans text-[10.5px] font-medium tracking-[0.18em] text-[#A39C8F] uppercase">
          {mutual ? "✓ Mutual" : theirResponse === "interested" ? "Interested in you" : "Introduction"}
        </span>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <>
            <span
              className="text-[clamp(5rem,12vw,7.5rem)] italic leading-none"
              style={{ fontFamily: '"Bodoni Moda", Didot, serif' }}
            >
              {initial}
            </span>
            <span className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2 font-sans text-[10.5px] font-medium tracking-[0.18em] uppercase">
              Photo shared after mutual interest
            </span>
          </>
        )}
      </div>
      <div className="p-6">
        {badge ? (
          <p className="font-sans text-[11px] font-medium tracking-[0.22em] text-gold-deep uppercase">
            {badge}
          </p>
        ) : null}
        <h3 className="mt-1 font-serif text-[1.75rem] leading-tight text-ink">
          {profile.displayName}
          {profile.age ? <span className="text-mute">, {profile.age}</span> : null}
        </h3>
        <p className="mt-1 font-sans text-[11px] tracking-[0.2em] text-gold-deep uppercase">
          {[profile.city, profile.profession].filter(Boolean).join(" · ")}
        </p>
        {profile.about.text ? (
          <p className="mt-3 line-clamp-3 text-[17px] leading-relaxed text-mute">
            {profile.about.text}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href={`/soulmates/profile/${profile.id}`}
            className="inline-flex min-h-11 items-center border-b border-gold pb-1 font-sans text-[11.5px] font-medium tracking-[0.22em] uppercase"
          >
            View profile
          </Link>
          {myResponse === "pending" && view.status === "pending" ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onInterested}
                className="inline-flex min-h-11 items-center border border-ink bg-ink px-5 font-sans text-[11.5px] font-medium tracking-[0.22em] text-ivory uppercase disabled:opacity-40"
              >
                Interested
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onNotForMe}
                className="inline-flex min-h-11 items-center border border-line px-5 font-sans text-[11.5px] font-medium tracking-[0.22em] uppercase disabled:opacity-40"
              >
                Not for me
              </button>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
