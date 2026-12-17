import Image from "next/image";
import { PlanningHelpForm } from "@/components/home/PlanningHelpForm";

type Props = {
  cities: { value: string; label: string }[];
};

/** Planning help band — matches the home HTML `.plan` split layout. */
export function HomePlan({ cities }: Props) {
  return (
    <section
      id="plan"
      aria-label="Get a personalised shortlist"
      className="mt-[clamp(8.75rem,14vw,14.375rem)] grid bg-white lg:mx-[clamp(1.25rem,5vw,5.5rem)] lg:grid-cols-[1.15fr_1fr] lg:gap-[clamp(1rem,1.8vw,1.75rem)]"
    >
      <div className="relative min-h-[22rem] overflow-hidden bg-sand lg:min-h-[51.25rem]">
        <Image
          src="/ref/home/image-22.webp"
          alt="A bride’s hand with henna, bangles and jasmine"
          fill
          className="object-cover object-[50%_55%]"
          sizes="(min-width: 64rem) 55vw, 100vw"
          unoptimized
        />
      </div>

      <div className="flex flex-col justify-center bg-white px-[clamp(1.5rem,5vw,6.875rem)] py-[clamp(3.5rem,7vw,8.125rem)]">
        <p className="font-sans text-[0.75rem] font-medium tracking-[0.3em] text-gold-deep uppercase">
          Free planning help
        </p>
        <h2 className="mt-3.5 font-serif text-[clamp(2.375rem,4.2vw,3.875rem)] leading-[1.05] text-ink">
          Tell us about your wedding, we’ll <em>shortlist</em> for you
        </h2>
        <p className="mt-[1.125rem] max-w-[28em] font-serif text-[1.25rem] leading-relaxed text-mute">
          Share your date, city and budget, and our planning team will send you vendors that fit, within a
          day.
        </p>
        <PlanningHelpForm cities={cities} />
      </div>
    </section>
  );
}
