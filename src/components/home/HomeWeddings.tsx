import Image from "next/image";
import Link from "next/link";
import type { RealWedding } from "@/data/types";

type Props = {
  /** Featured pair shown as large story cards (first two). */
  weddings: RealWedding[];
  /** Extra stories whose covers fill the 6-up strip under the cards. */
  strip?: RealWedding[];
};

/** Homepage strip images from the client home HTML (`data-k` map). */
const STRIP_IMAGES = [
  "/ref/home/image-14.webp",
  "/ref/home/image-05.webp",
  "/ref/home/image-17.webp",
  "/ref/home/image-06.webp",
  "/ref/home/image-22.webp",
  "/ref/home/image-09.webp",
] as const;

/** Featured card covers from the client home HTML when sample covers differ. */
const FEATURED_COVERS = ["/ref/home/image-01.webp", "/ref/home/image-21.webp"] as const;

function CoupleHeading({ couple, title }: { couple: string; title: string }) {
  const parts = couple.split(/\s*&\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 2) {
    return (
      <>
        {parts[0]} <em>&amp;</em> {parts[1]}
      </>
    );
  }
  const words = title.split(" ");
  if (words.length > 4) {
    const mid = Math.floor(words.length / 2);
    return (
      <>
        {words.slice(0, mid).join(" ")} <em>{words[mid]}</em> {words.slice(mid + 1).join(" ")}
      </>
    );
  }
  return <>{title}</>;
}

function creditLine(story: RealWedding): string {
  if (story.credits.length) {
    return story.credits
      .slice(0, 4)
      .map((c) => c.name)
      .join(" · ");
  }
  return [story.couple, story.city].filter(Boolean).join(" · ");
}

function eyebrow(story: RealWedding): string {
  if (story.heroEyebrow) return story.heroEyebrow;
  if (story.featured) return `Wedding of the week · ${story.style}`;
  return `Real wedding · ${story.style}`;
}

/**
 * Homepage Real weddings from the home HTML:
 * two 4:5 story cards (image then text) + six-up cover strip.
 */
export function HomeWeddings({ weddings, strip = [] }: Props) {
  if (!weddings.length) return null;

  const featured = weddings.slice(0, 2);
  const stripItems = (strip.length ? strip : weddings.slice(2)).slice(0, 6);

  return (
    <section
      id="weddings"
      aria-label="Real weddings"
      className="bg-white pt-[clamp(8.75rem,14vw,14.375rem)]"
    >
      <div className="mx-auto mb-[clamp(3.75rem,6.5vw,6.25rem)] flex max-w-none flex-wrap items-end justify-between gap-6 px-[clamp(1.25rem,5vw,5.5rem)]">
        <div>
          <p className="font-sans text-[0.75rem] font-medium tracking-[0.3em] text-gold-deep uppercase">
            The Wedoura edit
          </p>
          <h2 className="mt-3.5 font-serif text-[clamp(2.625rem,5vw,4.75rem)] leading-[1.02] text-ink">
            Real <em>weddings</em>
          </h2>
        </div>
        <Link
          href="/real-weddings"
          className="border-b border-gold pb-1 font-sans text-[0.75rem] font-medium tracking-[0.26em] text-ink uppercase hover:text-gold-deep"
        >
          Read all stories
        </Link>
      </div>

      <div className="grid gap-[clamp(1.5rem,3vw,3rem)] px-[clamp(1.25rem,5vw,5.5rem)] md:grid-cols-2">
        {featured.map((story, i) => {
          const coverSrc = FEATURED_COVERS[i] ?? story.cover.src;
          return (
            <Link key={story.slug} href={`/real-weddings/${story.slug}`} className="group block">
              <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                <Image
                  src={coverSrc}
                  alt={story.cover.alt || `${story.couple} wedding`}
                  fill
                  className="object-cover transition-transform duration-[1.2s] ease-wedoura group-hover:scale-[1.04]"
                  sizes="(min-width: 48rem) 45vw, 100vw"
                  unoptimized
                />
              </div>
              <div className="max-w-[40rem] pt-[clamp(1.75rem,2.5vw,2.125rem)] pl-2 md:pl-0">
                <p className="font-sans text-[0.75rem] font-medium tracking-[0.3em] text-gold-deep uppercase">
                  {eyebrow(story)}
                </p>
                <h3 className="mt-3 font-serif text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.04] text-ink">
                  <CoupleHeading couple={story.couple} title={story.title} />
                </h3>
                {story.excerpt ? (
                  <p className="mt-3.5 font-serif text-[1.1875rem] leading-relaxed text-mute">
                    {story.excerpt}
                  </p>
                ) : null}
                <p className="mt-4 font-sans text-[0.875rem] tracking-[0.04em] text-mute">
                  {creditLine(story)}
                </p>
                <span className="mt-5 inline-block border-b border-gold pb-1 font-sans text-[0.75rem] font-medium tracking-[0.26em] text-ink uppercase">
                  Read the story
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-[clamp(1.5rem,3vw,3rem)] grid grid-cols-3 gap-[clamp(0.75rem,1.8vw,1.75rem)] px-[clamp(1.25rem,5vw,5.5rem)] md:grid-cols-6">
        {STRIP_IMAGES.map((src, i) => {
          const story = stripItems[i];
          const href = story ? `/real-weddings/${story.slug}` : "/real-weddings";
          return (
            <Link
              key={src}
              href={href}
              className="group relative block aspect-[4/5] overflow-hidden bg-sand"
              aria-label={story ? story.couple || story.title : "Real wedding"}
            >
              <Image
                src={src}
                alt=""
                fill
                className="object-cover transition-transform duration-[1.2s] ease-wedoura group-hover:scale-[1.04]"
                sizes="(min-width: 48rem) 15vw, 33vw"
                unoptimized
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
