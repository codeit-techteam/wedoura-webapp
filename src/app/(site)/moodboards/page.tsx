import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedList } from "@/components/browse/SavedList";
import { MaskedHeading } from "@/components/motion/MaskedHeading";
import { Container } from "@/components/ui/Container";
import { Label } from "@/components/ui/Label";
import { listAllCities } from "@/lib/api";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta({
  title: "Moodboards",
  description: "Your moodboard of vendors and real weddings.",
  path: "/moodboards",
  noIndex: true,
});

export default async function MoodboardsPage() {
  // The moodboard lives in the browser; SavedList fetches exactly those
  // slugs, so nothing here grows with the vendor count.
  const cities = await listAllCities();
  const cityNames = Object.fromEntries(cities.map((c) => [c.slug, c.name]));

  return (
    <main className="pb-section-sm">
      <Container className="pt-10 md:pt-16">
        <Label>Moodboards</Label>
        <MaskedHeading
          as="h1"
          className="mt-3.5 max-w-3xl font-serif text-[clamp(2.75rem,5.2vw,4.75rem)] leading-[1.02] text-ink"
          lines={[
            <span key="headline">
              Your <em>moodboard</em>
            </span>,
          ]}
        />
        <p className="mt-5 max-w-[36em] text-[1.1875rem] leading-relaxed text-mute">
          Vendors and stories you pin wait here. Sign in and your saved vendors stay with your account on every
          device; saved stories stay on this device.
        </p>
      </Container>
      <Container width="wide" className="mt-10">
        <Suspense fallback={null}>
          <SavedList cityNames={cityNames} />
        </Suspense>
      </Container>
    </main>
  );
}
