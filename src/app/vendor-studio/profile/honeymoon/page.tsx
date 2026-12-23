"use client";

import Link from "next/link";
import { StudioCard } from "@/components/studio/Field";
import { SectionCard } from "@/components/studio/SectionCard";
import {
  AgencyFields,
  EMPTY_AGENCY,
  EMPTY_HOTEL,
  ExperienceFields,
  HotelFields,
} from "@/components/studio/TravelFields";
import { ScreenSkeleton, useListingForm } from "@/components/studio/screen";
import type { AgencyProfile, Experience, HotelProfile } from "@/data/types";

type Form = {
  category: string;
  travel?: HotelProfile | AgencyProfile;
  experiences?: Experience[];
};

export default function ProfileHoneymoonPage() {
  const { listing, form, apply, fieldErrors } = useListingForm<Form>((l) => ({
    category: l.category,
    travel: l.travel,
    experiences: l.experiences,
  }));

  if (!form || !listing) return <ScreenSkeleton />;

  if (form.category === "hotels") {
    const hotel = form.travel?.kind === "hotel" ? form.travel : EMPTY_HOTEL;
    const experiences = form.experiences ?? [];
    const stayHref = `/honeymoon/stays/${listing.slug}`;
    return (
      <div className="grid gap-6">
        <SectionCard
          title="Hotel details"
          help="Property type, rooms, meals, dining and how to get there. Shown on your stay page in Honeymoon."
          shownOnProfile={listing.travel?.kind === "hotel" && Boolean(listing.travel.propertyType)}
          seeOnProfileHref={stayHref}
        >
          <HotelFields
            hotel={hotel}
            portfolio={listing.portfolio}
            onChange={(travel) => apply({ travel }, { travel })}
            errors={fieldErrors}
          />
        </SectionCard>
        <SectionCard
          title="Experiences at your hotel"
          help="Moments couples can add when they ask to book, with a price or included with the stay."
          shownOnProfile={Boolean(listing.experiences?.length)}
          seeOnProfileHref={`${stayHref}#moments`}
        >
          <ExperienceFields
            items={experiences}
            onChange={(next) => apply({ experiences: next }, { experiences: next })}
          />
        </SectionCard>
      </div>
    );
  }

  if (form.category === "travel-agencies") {
    const agency = form.travel?.kind === "agency" ? form.travel : EMPTY_AGENCY;
    return (
      <StudioCard title="Agency details" text="The destinations you plan trips to and your travel registrations.">
        <AgencyFields agency={agency} onChange={(travel) => apply({ travel }, { travel })} />
      </StudioCard>
    );
  }

  return (
    <section className="studio-card">
      <h2 className="studio-section-title">Honeymoon details</h2>
      <p className="mt-2 max-w-prose text-[length:var(--text-dash-body)] text-mute">
        These details are for hotels and travel agencies. Change your category under Business details if that is
        what you are.
      </p>
      <Link href="/vendor-studio/profile/business" className="studio-btn mt-6 inline-flex">
        Business details
      </Link>
    </section>
  );
}
