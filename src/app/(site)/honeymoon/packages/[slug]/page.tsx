import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "@/styles/honeymoon.css";
import { ItineraryAccordion } from "@/components/honeymoon/ItineraryAccordion";
import { PackageActionBar } from "@/components/honeymoon/PackageActionBar";
import { PackageBooking } from "@/components/honeymoon/PackageBooking";
import { packageFromPrice } from "@/components/honeymoon/PackageRow";
import { PackageSnav } from "@/components/honeymoon/PackageSnav";
import { Photo } from "@/components/media/Photo";
import { PhotoGrid } from "@/components/media/PhotoGrid";
import type { SubnavSection } from "@/components/profile/StickySubnav";
import { Accordion } from "@/components/ui/Accordion";
import type { Experience } from "@/data/types";
import { getExperience, getHoneymoonPackage, getPhoto, getStay, getVendor, listHoneymoonPackages } from "@/lib/api";
import { isRemoteApi } from "@/lib/api-config";
import { formatINR } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  // Live packages come from the API at request time.
  if (isRemoteApi()) return [];
  const packages = await listHoneymoonPackages();
  return packages.map((pkg) => ({ slug: pkg.slug }));
}

export async function generateMetadata({ params }: PageProps<"/honeymoon/packages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getHoneymoonPackage(slug);
  if (!pkg) return { title: "Honeymoon package", robots: { index: false, follow: false } };
  return pageMeta({
    title: `${pkg.name} — honeymoon package`,
    description: pkg.summary,
    path: `/honeymoon/packages/${pkg.slug}`,
    image: pkg.cover.src,
  });
}

function accentTitle(text: string, accent?: string) {
  if (!accent || !text.includes(accent)) return text;
  const i = text.lastIndexOf(accent);
  return (
    <>
      {text.slice(0, i)}
      <em>{accent}</em>
      {text.slice(i + accent.length)}
    </>
  );
}

export default async function HoneymoonPackagePage({ params }: PageProps<"/honeymoon/packages/[slug]">) {
  const { slug } = await params;
  const pkg = await getHoneymoonPackage(slug);
  if (!pkg) notFound();

  const [agency, moments, stayPhotos, stayLinks] = await Promise.all([
    pkg.vendorSlug ? getVendor(pkg.vendorSlug) : undefined,
    Promise.all((pkg.momentSlugs ?? []).map((s) => getExperience(s))).then(
      (list) => list.filter(Boolean) as Experience[],
    ),
    Promise.all((pkg.stays ?? []).map(async (s) => s.photo ?? (s.photoId ? await getPhoto(s.photoId) : undefined))),
    Promise.all(
      (pkg.stays ?? []).map(async (s) => (s.staySlug && (await getStay(s.staySlug)) ? s.staySlug : undefined)),
    ),
  ]);

  const from = packageFromPrice(pkg);
  const sections: SubnavSection[] = [
    Boolean(pkg.overview?.length || pkg.glance?.length) && { id: "overview", label: "Overview" },
    pkg.itinerary.length > 0 && { id: "days", label: "Itinerary" },
    pkg.stays && pkg.stays.length > 0 && { id: "stays", label: "Stays" },
    (pkg.inclusions.length > 0 || pkg.exclusions.length > 0) && { id: "included", label: "Included" },
    moments.length > 0 && { id: "moments", label: "Moments" },
    pkg.collections.length > 0 && { id: "prices", label: "Prices" },
    pkg.gallery && pkg.gallery.length > 0 && { id: "gallery", label: "Gallery" },
    pkg.goodToKnow.length > 0 && { id: "know", label: "Good to know" },
    pkg.faqs && pkg.faqs.length > 0 && { id: "faq", label: "FAQ" },
    { id: "enquire", label: "Request" },
  ].filter(Boolean) as SubnavSection[];

  return (
    <main className="hm hm-package pb-section-sm">
      <div className="hhero">
        <Photo photo={pkg.cover} mode="cover" sizes="100vw" priority objectPosition="50% 55%" />
      </div>

      <header className="hname">
        <span className="cap gold">{pkg.heroEyebrow ?? `Honeymoon package · ${pkg.destination}`}</span>
        <h1>{accentTitle(pkg.name, pkg.titleAccent)}</h1>
        <p className="lead">{pkg.summary}</p>
        <div className="hfacts">
          <span>
            <b>{pkg.nights}</b> nights{pkg.days ? ` · ${pkg.days} days` : ""}
          </span>
          <span>
            <b>{pkg.destination}</b>
          </span>
          {agency && (
            <span>
              By <b>{agency.name}</b>
            </span>
          )}
          {from !== undefined && (
            <span>
              From <b>{formatINR(from)}</b> per couple
            </span>
          )}
        </div>
        <div className="hbtns">
          <a className="btn" href="#enquire">
            Request to book
          </a>
          {pkg.itinerary.length > 0 && (
            <a className="lnk" href="#days">
              See the itinerary
            </a>
          )}
          {pkg.collections.length > 1 && (
            <a className="lnk" href="#prices">
              Compare collections
            </a>
          )}
          <Link className="lnk" href="/honeymoon/packages">
            All packages
          </Link>
        </div>
      </header>

      <PackageSnav sections={sections} />

      {Boolean(pkg.overview?.length || pkg.glance?.length) && (
        <section className="sec" id="overview">
          <div className="ov">
            <div>
              <span className="cap gold">The trip</span>
              {pkg.overviewHeadline && <h2>{accentTitle(pkg.overviewHeadline, pkg.overviewAccent)}</h2>}
              <div className="body">
                {pkg.overview?.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
            </div>
            {pkg.glance && pkg.glance.length > 0 && (
              <dl className="glance">
                {pkg.glance.map((g) => (
                  <div key={g.label}>
                    <dt>{g.label}</dt>
                    <dd>{g.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

      {pkg.routeStops && pkg.routeStops.length > 0 ? (
        <section className="sec" style={{ paddingTop: "clamp(80px, 8vw, 120px)" }} aria-label="Route">
          <div className="route">
            <div className="rline">
              {pkg.routeStops.map((stop) => (
                <div key={`${stop.label}-${stop.title}`} className={`rstop${stop.big ? " big" : ""}${stop.end ? " end" : ""}`}>
                  <span className="cap">{stop.label}</span>
                  <b>{stop.title}</b>
                  <p>{stop.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : pkg.routeLabel ? (
        <section className="sec" aria-label="Route">
          <div className="route">
            <div className="rbar">
              <span className="cap">The route</span>
              <p>{pkg.routeLabel}</p>
            </div>
          </div>
        </section>
      ) : null}

      {pkg.itinerary.length > 0 && (
        <section className="sec" id="days">
          <div className="hd">
            <div>
              <span className="cap gold">Day by day</span>
              <h2>
                How the days <em>unfold</em>
              </h2>
              <p>A plan to start from. Move days around, add a night, or leave a day empty — your planner will shape it with you.</p>
            </div>
            <a className="lnk" href="#enquire">
              Request this plan
            </a>
          </div>
          <ItineraryAccordion days={pkg.itinerary} />
        </section>
      )}

      {pkg.quote && (
        <section className="quote" aria-label="Quote">
          <p>{accentTitle(pkg.quote, pkg.quoteAccent)}</p>
        </section>
      )}

      {pkg.stays && pkg.stays.length > 0 && (
        <section className="sec" id="stays">
          <div className="hd">
            <div>
              <span className="cap gold">Where you sleep</span>
              <h2>
                {pkg.staysHeadline ? (
                  accentTitle(pkg.staysHeadline, pkg.staysAccent)
                ) : (
                  <>
                    The <em>stays</em>
                  </>
                )}
              </h2>
            </div>
          </div>
          <div className="stays">
            {pkg.stays.map((stay, i) => {
              const photo = stayPhotos[i];
              const body = (
                <>
                  {photo && (
                    <span className="im zoom block">
                      <Photo photo={photo} mode="cover" sizes="(min-width: 64rem) 45vw, 92vw" />
                    </span>
                  )}
                  <span className="t block">
                    {stay.nights !== undefined && (
                      <span className="cap gold">
                        {stay.nights} {stay.nights === 1 ? "night" : "nights"}
                      </span>
                    )}
                    <h3>{stay.name}</h3>
                    {stay.description && <p>{stay.description}</p>}
                  </span>
                </>
              );
              return (
                <article className="stay" key={stay.name}>
                  {stayLinks[i] ? <Link href={`/honeymoon/stays/${stayLinks[i]}`}>{body}</Link> : body}
                </article>
              );
            })}
          </div>
          <p className="staynote">Hotels are confirmed at booking; a similar stay steps in when one is full.</p>
        </section>
      )}

      {(pkg.inclusions.length > 0 || pkg.exclusions.length > 0) && (
        <section className="sec" id="included" aria-label="What is included">
          <div className="hd">
            <div>
              <span className="cap gold">The fine print, made simple</span>
              <h2>
                What’s <em>included</em>
              </h2>
            </div>
          </div>
          <div className="incl">
            {pkg.inclusions.length > 0 && (
              <div>
                <h3>Included</h3>
                <ul>
                  {pkg.inclusions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {pkg.exclusions.length > 0 && (
              <div className="no">
                <h3>Not included</h3>
                <ul>
                  {pkg.exclusions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <PackageBooking pkg={pkg} moments={moments}>
        {pkg.collections.length > 0 && (
          <section className="sec" id="prices">
            <div className="hd">
              <div>
                <span className="cap gold">
                  {pkg.collections.length > 1 ? "Ways to take it" : "How to take it"}
                </span>
                <h2>
                  The <em>collections</em>
                </h2>
                {pkg.collections.length > 1 ? (
                  <p>The same days in every collection. What changes is the hotels and the extras that come with them.</p>
                ) : null}
              </div>
            </div>
            <div className="tiers">
              {pkg.collections.map((c) => (
                <article className="tier" key={c.name}>
                  <span className="cap gold">
                    {pkg.nights} nights
                  </span>
                  <h3>{c.name}</h3>
                  {c.pricePerCoupleINR !== undefined && (
                    <p className="tp">
                      <b>{formatINR(c.pricePerCoupleINR)}</b>
                      from, per couple
                    </p>
                  )}
                  {c.note && <p className="tnote">{c.note}</p>}
                  <a className="btn ghostb" href="#enquire">
                    Request this
                  </a>
                </article>
              ))}
            </div>
            <p className="pnote">Prices are starting points for two, and move with season and availability.</p>
          </section>
        )}

        {pkg.gallery && pkg.gallery.length > 0 && (
          <section className="sec" id="gallery">
            <div className="hd">
              <div>
                <span className="cap gold">From past trips</span>
                <h2>
                  The <em>gallery</em>
                </h2>
              </div>
            </div>
            <div className="itin">
              <PhotoGrid photos={pkg.gallery} initialCount={6} />
            </div>
          </section>
        )}

        {pkg.goodToKnow.length > 0 && (
          <section className="sec" id="know" aria-label="Good to know">
            <div className="hd">
              <div>
                <span className="cap gold">Before you book</span>
                <h2>
                  Good to <em>know</em>
                </h2>
              </div>
            </div>
            <ul className="knowlist">
              {pkg.goodToKnow.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {pkg.faqs && pkg.faqs.length > 0 && (
          <section className="sec" id="faq" aria-label="Questions">
            <div className="hd">
              <div>
                <span className="cap gold">Questions</span>
                <h2>
                  Asked <em>often</em>
                </h2>
              </div>
            </div>
            <div className="faqwrap">
              <Accordion items={pkg.faqs} />
            </div>
          </section>
        )}
      </PackageBooking>

      <PackageActionBar name={pkg.name} fromPrice={from} />
    </main>
  );
}
