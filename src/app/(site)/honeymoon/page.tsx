import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import "@/styles/honeymoon.css";
import { AddToPlanButton } from "@/components/honeymoon/AddToPlanButton";
import { HoneymoonFilm } from "@/components/honeymoon/HoneymoonFilm";
import { HoneymoonLandingPlanForm } from "@/components/honeymoon/HoneymoonLandingPlanForm";
import { HoneymoonSearch } from "@/components/honeymoon/HoneymoonSearch";
import { PackageRow } from "@/components/honeymoon/PackageRow";
import { PlanTray } from "@/components/honeymoon/PlanTray";
import { StayCard } from "@/components/honeymoon/StayCard";
import { PartnerBand } from "@/components/home/PartnerBand";
import { Photo } from "@/components/media/Photo";
import {
  listDestinations,
  listExperiences,
  listHoneymoonMoods,
  listHoneymoonPackages,
  listPartners,
  listStays,
} from "@/lib/api";
import { formatINR } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { patchedHref, pickParams } from "@/lib/url";

export const metadata: Metadata = pageMeta({
  title: "Honeymoon",
  description:
    "Five-star hotels, packages from trusted travel agencies, and small moments made for two, all in one calm place.",
  path: "/honeymoon",
});

/** Mood covers from the client honeymoon HTML image map. */
const MOOD_COVERS: Record<string, { src: string; pos: string }> = {
  Beach: { src: "/ref/honeymoon/image-02.webp", pos: "50% 60%" },
  Hills: { src: "/ref/honeymoon/image-13.webp", pos: "50% 40%" },
  Heritage: { src: "/ref/honeymoon/image-11.webp", pos: "50% 50%" },
  Backwaters: { src: "/ref/honeymoon/image-09.webp", pos: "50% 50%" },
  Overseas: { src: "/ref/honeymoon/image-04.webp", pos: "50% 60%" },
};

const MOOD_LINES: Record<string, string> = {
  Beach: "Sand, sea and slow mornings",
  Hills: "Tea estates and log fires",
  Heritage: "Palaces, courtyards, old stories",
  Backwaters: "Houseboats and lake views",
  Overseas: "Islands and far-away cities",
};

export default async function HoneymoonPage({ searchParams }: PageProps<"/honeymoon">) {
  const params = pickParams(await searchParams, ["place", "mood", "where"]);
  if (params.place) redirect(`/honeymoon/${params.place}`);

  const mood = params.mood ?? "";
  const where = params.where ?? "";

  const [destinations, moods, allStays, experiences, partners] = await Promise.all([
    listDestinations(),
    listHoneymoonMoods(),
    listStays({ mood: mood || undefined }),
    listExperiences(mood || undefined),
    listPartners("honeymoon"),
  ]);

  const whereDest = destinations.find((d) => d.slug === where);
  const packages = await listHoneymoonPackages({
    mood: mood || undefined,
    destination: whereDest?.name,
  });

  const stays = whereDest
    ? allStays.filter((s) => s.cityName.toLowerCase().includes(whereDest.name.toLowerCase()))
    : allStays;

  const india = destinations.filter((d) => d.country === "India");
  const overseas = destinations.filter((d) => d.country !== "India");

  const filmSrc = existsSync(path.join(process.cwd(), "public", "ref", "honeymoon", "video-01.mp4"))
    ? "/ref/honeymoon/video-01.mp4"
    : existsSync(path.join(process.cwd(), "public", "films", "honeymoon.mp4"))
      ? "/films/honeymoon.mp4"
      : undefined;
  const filmPoster = existsSync(path.join(process.cwd(), "public", "ref", "honeymoon", "image-04.webp"))
    ? "/ref/honeymoon/image-04.webp"
    : undefined;

  return (
    <main className="hm hm-page pb-section-sm">
      {/* Hero — client honeymoon HTML */}
      <section className="first">
        <div className="hero">
          <span className="cap gold">Wedoura Honeymoon</span>
          <h1>
            Quiet escapes, <em>planned</em> by people who care
          </h1>
          <p className="lead">
            Five-star hotels, packages from trusted travel agencies, and small moments made for two, all in one
            calm place.
          </p>
        </div>
        <div className="heroimg">
          <Image
            src="/ref/honeymoon/image-04.webp"
            alt="A bride standing on a wooden deck above turquoise water"
            fill
            className="object-cover object-[50%_62%]"
            sizes="100vw"
            priority
            unoptimized
          />
        </div>
      </section>

      <div className="below">
        <HoneymoonSearch
          destinations={destinations.map((d) => ({ slug: d.slug, name: d.name, country: d.country }))}
          moods={moods}
          initialWhere={where}
          initialMood={mood}
        />
        <div className="chk">
          <span>Hand-picked stays</span>
          <span>Trusted travel agencies</span>
          <span>Candlelight and spa moments</span>
        </div>
      </div>

      {/* Moods */}
      <section className="sec" id="moods" aria-label="Honeymoon moods">
        <div className="hd">
          <div>
            <span className="cap gold">Start with a feeling</span>
            <h2>
              Choose your <em>mood</em>
            </h2>
          </div>
        </div>
        <div className="moods">
          {moods.map((m) => {
            const cover = MOOD_COVERS[m];
            return (
              <Link key={m} className="mood" href={`/honeymoon?mood=${encodeURIComponent(m)}#stay`}>
                {cover ? (
                  <span className="im zoom block relative overflow-hidden">
                    <Image
                      src={cover.src}
                      alt=""
                      fill
                      className="object-cover"
                      style={{ objectPosition: cover.pos }}
                      sizes="(min-width: 64rem) 19vw, 64vw"
                      unoptimized
                    />
                  </span>
                ) : null}
                <span className="t block">
                  <h3>{m}</h3>
                  {MOOD_LINES[m] ? <p>{MOOD_LINES[m]}</p> : null}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Stays */}
      {stays.length > 0 || mood || whereDest ? (
        <section className="sec" id="stay">
          <div className="hd">
            <div>
              <span className="cap gold">Stays</span>
              <h2>
                Hotels worth the <em>journey</em>
              </h2>
            </div>
            <Link className="lnk" href="/honeymoon/stays">
              View all hotels
            </Link>
          </div>
          <nav className="tabs" aria-label="Filter stays by mood">
            <Link className={mood === "" ? "on" : ""} href={`${patchedHref("/honeymoon", params, { mood: null })}#stay`}>
              All moods
            </Link>
            {moods.map((m) => (
              <Link
                key={m}
                className={mood === m ? "on" : ""}
                href={`${patchedHref("/honeymoon", params, { mood: m })}#stay`}
              >
                {m}
              </Link>
            ))}
          </nav>
          {stays.length > 0 ? (
            <div className="vgrid">
              {stays.map((stay) => (
                <StayCard key={stay.slug} stay={stay} />
              ))}
            </div>
          ) : (
            <p className="vempty">
              No stays match{mood ? " that mood" : ""}
              {whereDest ? ` around ${whereDest.name}` : ""} yet.{" "}
              <Link className="lnk" href="/honeymoon#stay">
                See every stay
              </Link>
            </p>
          )}
        </section>
      ) : null}

      {filmSrc ? <HoneymoonFilm src={filmSrc} poster={filmPoster} label="A Wedoura honeymoon, on film" /> : null}

      <section className="state">
        <p>
          The wedding is for everyone. <em>The honeymoon</em> is just for you two.
        </p>
      </section>

      {/* Packages */}
      {packages.length > 0 || mood || whereDest ? (
        <section className="sec" id="packages" style={{ paddingTop: 0 }}>
          <div className="hd">
            <div>
              <span className="cap gold">From trusted travel agencies</span>
              <h2>
                Honeymoon <em>packages</em>
              </h2>
            </div>
            <Link className="lnk" href="/honeymoon/packages">
              Compare all packages
            </Link>
          </div>
          {packages.length > 0 ? (
            <div className="pks">
              {packages.map((pkg) => (
                <PackageRow key={pkg.slug} pkg={pkg} />
              ))}
            </div>
          ) : (
            <p className="vempty">
              No packages match that yet.{" "}
              <Link className="lnk" href="/honeymoon/packages">
                See every package
              </Link>
            </p>
          )}
        </section>
      ) : null}

      {experiences.length > 0 ? (
        <section className="sec" id="experiences">
          <div className="hd">
            <div>
              <span className="cap gold">Small moments, big memories</span>
              <h2>
                Moments to plan <em>for two</em>
              </h2>
              <p>Add the ones you love. We’ll arrange them wherever you stay.</p>
            </div>
          </div>
          <div className="xps">
            {experiences.map((xp) => (
              <article className="xp" key={xp.slug}>
                {xp.cover ? (
                  <div className="im zoom">
                    <Photo photo={xp.cover} mode="cover" sizes="(min-width: 64rem) 30vw, 46vw" />
                  </div>
                ) : null}
                <div className="t">
                  <h3>{xp.name}</h3>
                  <p>{xp.description}</p>
                  <div className="row">
                    <span>{xp.priceFromINR ? `From ${formatINR(xp.priceFromINR)}` : "On request"}</span>
                    <AddToPlanButton slug={xp.slug} name={xp.name} priceFromINR={xp.priceFromINR} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* How it works */}
      <section className="how" id="how" aria-label="How it works" style={{ marginTop: "clamp(140px,14vw,230px)" }}>
        <div className="hd" style={{ marginBottom: "clamp(50px,6vw,80px)" }}>
          <div>
            <span className="cap gold">How Honeymoon works</span>
            <h2>
              Three easy <em>steps</em>
            </h2>
          </div>
        </div>
        <div className="steps">
          <div>
            <b>1</b>
            <h3>Tell us your dream</h3>
            <p>Share your month, budget and mood, from quiet hills to a private island.</p>
          </div>
          <div>
            <b>2</b>
            <h3>Compare stays and packages</h3>
            <p>See hotels, agency itineraries and open prices side by side, with nothing hidden.</p>
          </div>
          <div>
            <b>3</b>
            <h3>Travel with a planner by your side</h3>
            <p>We help you book, add the small surprises, and stay reachable for the whole trip.</p>
          </div>
        </div>
      </section>

      {/* Destinations */}
      {destinations.length > 0 ? (
        <section className="sec" id="destinations" aria-label="Destinations">
          <div className="dest">
            {india.length > 0 ? (
              <div>
                <span className="cap gold">Browse in India</span>
                <div className="loc">
                  {india.map((d) => (
                    <Link key={d.slug} href={`/honeymoon/${d.slug}`}>
                      {d.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            {overseas.length > 0 ? (
              <div>
                <span className="cap gold">Browse overseas</span>
                <div className="loc">
                  {overseas.map((d) => (
                    <Link key={d.slug} href={`/honeymoon/${d.slug}`}>
                      {d.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Planning form */}
      <section className="plan" id="plan">
        <div className="im">
          <Image
            src="/ref/honeymoon/image-12.webp"
            alt="A couple in silk and temple jewellery, sharing a quiet moment"
            fill
            className="object-cover object-[40%_40%]"
            sizes="(min-width: 64rem) 54vw, 100vw"
            unoptimized
          />
        </div>
        <div className="fm">
          <span className="cap gold">Free honeymoon planning</span>
          <h2>
            Tell us your dream, we’ll <em>shape</em> the trip
          </h2>
          <p className="sub">
            Share your month, mood and budget, and our team will send hotels and packages that fit, within a day.
          </p>
          <HoneymoonLandingPlanForm moods={moods} />
        </div>
      </section>

      {partners[0] ? (
        <div className="mt-section">
          <PartnerBand partner={partners[0]} />
        </div>
      ) : null}

      <section className="join" id="join" aria-label="For hotels and travel agencies">
        <span className="cap">For hotels and travel agencies</span>
        <h2>
          Host Wedoura <em>couples</em>
        </h2>
        <p>
          List your property or itineraries with open pricing, and meet newly-weds who are planning something special.
        </p>
        <Link className="btn" href="/list-your-business">
          Partner with us
        </Link>
      </section>

      <PlanTray />
    </main>
  );
}
