import "@/styles/vendor-profile.css";
import { Rail } from "@/components/browse/Rail";
import { VendorCard } from "@/components/cards/VendorCard";
import { PhotoTile } from "@/components/cards/PhotoTile";
import { FilmPreview } from "@/components/media/FilmPreview";
import { Photo } from "@/components/media/Photo";
import { AlbumList } from "@/components/profile/AlbumList";
import { FounderBand } from "@/components/profile/FounderBand";
import { InquiryForm } from "@/components/profile/InquiryForm";
import { InsideStories } from "@/components/profile/InsideStories";
import { InterviewBlock } from "@/components/profile/InterviewBlock";
import { PackageBookButton } from "@/components/profile/PackageBookButton";
import { PortfolioCarousel } from "@/components/profile/PortfolioCarousel";
import { ProfileChipNav } from "@/components/profile/ProfileChipNav";
import { ShareProfileButton } from "@/components/profile/ShareProfileButton";
import { StickyActionBar } from "@/components/profile/StickyActionBar";
import { FilmYouTube } from "@/components/profile/FilmYouTube";
import { VenueTour } from "@/components/profile/VenueTour";
import { Accordion } from "@/components/ui/Accordion";
import { SaveButton } from "@/components/ui/SaveButton";
import type { CategoryFieldDef, Film, VendorDetail, VendorSummary } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { profileSubnav } from "@/lib/profile-sections";
import { resolveTour } from "@/lib/tour";

type Props = {
  vendor: VendorDetail;
  similar: VendorSummary[];
  /** The vendor's category field definitions; filled values become key facts. */
  categoryFields?: CategoryFieldDef[];
};

/** "mumbai-suburbs" -> "Mumbai Suburbs" */
function cityLabel(slug: string): string {
  return slug
    .split("-")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

/** Italicise the last word of a short headline when it has two+ words. */
function accentLast(text: string) {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 2) return text;
  const last = parts.pop()!;
  return (
    <>
      {parts.join(" ")} <em>{last}</em>
    </>
  );
}

function filmPlayable(f: Film): boolean {
  return Boolean(f.youtubeUrl || f.previewSrc || f.fullSrc);
}

/**
 * Vendor profile matched to the client Wedding Bells HTML: mast + hero cover,
 * trust strip from real listing data (no invented ratings), chip nav, then
 * sections that hide when empty. Portfolio 360 photos open in PhotoViewer /
 * PhotoSphere; venue tours use VenueTour unchanged.
 */
export function VendorProfile({ vendor, similar, categoryFields }: Props) {
  const startingPrice = formatPrice(vendor.startingPriceINR, vendor.priceUnit);
  const films = vendor.films.filter(filmPlayable);
  const whatsapp = vendor.contact.whatsapp;
  const whatsappHref = whatsapp ? `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}` : undefined;
  const tour = vendor.venue ? resolveTour(vendor.venue.tour, vendor.portfolio) : null;

  const fieldFacts = (categoryFields ?? []).map((def) => {
    const value = vendor.categoryValues[def.key];
    if (value === undefined || value === "" || value === false) return undefined;
    const display = value === true ? "Yes" : Array.isArray(value) ? value.join(", ") : String(value);
    return { label: def.label, value: display };
  });

  const trustItems: { value: string; label: string }[] = [
    vendor.yearsActive ? { value: `${vendor.yearsActive} years`, label: "Shooting weddings" } : undefined,
    vendor.citiesServed.length > 1
      ? { value: `${vendor.citiesServed.length} cities`, label: "Cities served" }
      : undefined,
    startingPrice ? { value: startingPrice, label: "Starting investment" } : undefined,
    vendor.travels ? { value: vendor.travels, label: "Travels" } : undefined,
    vendor.team ? { value: vendor.team, label: "Team" } : undefined,
    vendor.verified ? { value: "Wedoura Verified", label: "Identity and work checked" } : undefined,
    ...fieldFacts
      .filter((f): f is { label: string; value: string } => f !== undefined)
      .slice(0, 2)
      .map((f) => ({ value: f.value, label: f.label })),
  ].filter((f): f is { value: string; label: string } => f !== undefined);

  const aboutFacts: { value: string; label: string }[] = [
    vendor.yearsActive ? { value: String(vendor.yearsActive), label: "years shooting weddings" } : undefined,
    vendor.citiesServed.length > 0
      ? { value: String(vendor.citiesServed.length), label: "cities covered" }
      : undefined,
  ].filter((f): f is { value: string; label: string } => f !== undefined);

  const alsoServes = vendor.citiesServed.filter((slug) => slug !== vendor.baseCity).map(cityLabel);
  const agency = vendor.travel?.kind === "agency" ? vendor.travel : undefined;
  const chips = [...new Set([...vendor.services, ...vendor.styles])];
  const validTestimonials = (vendor.testimonials ?? []).filter(
    (t) => Boolean(t?.quote?.trim()),
  );
  const validPackages = (vendor.packages ?? []).filter(
    (p) => Boolean(p?.label?.trim()),
  );
  const validFaqs = (vendor.faqs ?? []).filter(
    (f) => Boolean(f?.question?.trim() && f?.answer?.trim()),
  );
  const hasFounder = Boolean(
    vendor.founder &&
      (vendor.founder.caption?.trim() ||
        (vendor.founder.about ?? []).some((p) => Boolean(p?.trim()))),
  );
  const packageLabels = validPackages.map((p) => p.label);
  const sections = profileSubnav("vendor", {
    ...vendor,
    testimonials: validTestimonials,
    packages: validPackages,
    faqs: validFaqs,
    founder: hasFounder ? vendor.founder : undefined,
  });
  const mastLeft = [vendor.categoryName, vendor.cityName, vendor.travels].filter(Boolean);

  return (
    <main className="vp pb-24 lg:pb-0">
      {/* Cover */}
      <section className="vp-cover" aria-label="Cover">
        <div className="vp-mast">
          <div className="l">
            {mastLeft.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          <h1 className="n">{vendor.name}</h1>
          <div className="r">
            <a href="#inquire" className="vp-inquire">
              Inquire <span aria-hidden="true">⟶</span>
            </a>
            <ShareProfileButton title={vendor.name} className="vp-share-btn" />
          </div>
        </div>
        <p className="vp-mmeta">
          {[vendor.categoryName, vendor.cityName, vendor.travels].filter(Boolean).join(" · ")}
        </p>
        <div className="vp-hero">
          {vendor.cover && (
            <div className="vp-hero-ph">
              <Photo
                photo={vendor.cover}
                mode="cover"
                sizes="100vw"
                priority
                quality={75}
                objectPosition="50% 34%"
              />
            </div>
          )}
          <div className="vp-hero-shade" aria-hidden="true" />
          {vendor.tagline && (
            <p className="vp-hero-cap">
              {accentLast(vendor.tagline)}
            </p>
          )}
        </div>
      </section>

      {/* Trust / at a glance — only real listing fields */}
      {trustItems.length > 0 && (
        <section className="vp-trust" aria-label="At a glance">
          {trustItems.map((item) => (
            <div key={`${item.label}-${item.value}`}>
              <b>{item.value}</b>
              <span>{item.label}</span>
            </div>
          ))}
        </section>
      )}

      <ProfileChipNav sections={sections} />

      {/* Inside the stories */}
      {vendor.albums.length > 0 && (
        <div className="vp-inside">
          <InsideStories albums={vendor.albums} />
        </div>
      )}

      {/* Portfolio */}
      {vendor.portfolio.length > 0 && (
        <section className="vp-sec" id="portfolio" aria-label="Portfolio">
          <div className="vp-hd">
            <span className="vp-cap">Portfolio</span>
            <h2>
              Frames we still <em>think about</em>
            </h2>
            <p>
              {vendor.yearsActive
                ? `${vendor.yearsActive} years of weddings, and the frames we still think about.`
                : "Recent work — the same frames you will see on your day."}
            </p>
          </div>
          <PortfolioCarousel photos={vendor.portfolio} />
        </section>
      )}

      {/* Venue summary + 360 tour */}
      {vendor.venue && (
        <section className="vp-sec" id="venue" aria-label="The venue">
          <div className="vp-hd">
            <span className="vp-cap">The venue</span>
            <h2>
              Spaces and the <em>tour</em>
            </h2>
          </div>
          <div className={cn("vp-venue", tour && vendor.cover && "has-tour")}>
            <div>
              <span className="vp-cap">Capacity</span>
              <p className="mt-2 font-serif text-h3 text-ink">
                {vendor.venue.capacity.min} to {vendor.venue.capacity.max} guests
              </p>
              {vendor.portfolio.length > 0 && vendor.venue.spaces.length > 0 && (
                <ul className="vp-venue-spaces">
                  {vendor.venue.spaces.map((space, i) => (
                    <li key={space}>
                      <PhotoTile
                        photo={vendor.portfolio[i % vendor.portfolio.length]}
                        title={space}
                        sizes="(min-width: 48rem) 15vw, 50vw"
                        titleClassName="text-lead p-4"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {tour && vendor.cover && (
              <div>
                <span className="vp-cap">360° view</span>
                <div className="mt-4">
                  <VenueTour tour={tour} still={vendor.cover} venueName={vendor.name} />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Wedding stories / albums */}
      {vendor.albums.length > 0 && (
        <section className="vp-sec alt" id="albums" aria-label="Wedding stories">
          <div className="vp-hd">
            <span className="vp-cap">Stories</span>
            <h2>
              Wedding <em>stories</em>
            </h2>
            <p>Open a story to read it frame by frame.</p>
          </div>
          <AlbumList albums={vendor.albums} />
        </section>
      )}

      {/* Kind words — testimonials only, never verified review counts */}
      {(validTestimonials.length > 0 || (vendor.press?.length ?? 0) > 0) && (
        <section className="vp-sec" id="kind-words" aria-label="Kind words">
          <div className="vp-hd">
            <span className="vp-cap">Kind words</span>
            <h2>
              What couples <em>say</em>
            </h2>
          </div>
          {validTestimonials.length > 0 && (
            <div className="vp-rev">
              {validTestimonials.map((t) => (
                <figure key={`${t.couple}-${t.quote.slice(0, 24)}`}>
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption>
                    {t.couple}
                    {t.location && <span>{t.location}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          {(vendor.press?.length ?? 0) > 0 && (
            <ul className="vp-press" aria-label="As seen in">
              {vendor.press!.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* About */}
      {vendor.about.length > 0 && (
        <section className="vp-sec alt" id="about" aria-label="About">
          <div className="vp-about">
            {vendor.aboutPhoto && (
              <div className="vp-about-ph">
                <Photo photo={vendor.aboutPhoto} mode="cover" sizes="(min-width: 48rem) 40vw, 100vw" />
              </div>
            )}
            <div>
              <span className="vp-cap">About the studio</span>
              <h2>{vendor.tagline ? accentLast(vendor.tagline) : <>About <em>{vendor.name}</em></>}</h2>
              <div className="body">
                {vendor.about.map((paragraph) => (
                  <p key={paragraph.slice(0, 28)}>{paragraph}</p>
                ))}
              </div>
              {aboutFacts.length > 0 && (
                <div className="vp-facts">
                  {aboutFacts.map((f) => (
                    <div key={f.label}>
                      <b>{f.value}</b>
                      <span>{f.label}</span>
                    </div>
                  ))}
                </div>
              )}
              {chips.length > 0 && (
                <ul className="vp-chips" aria-label="Services and styles">
                  {chips.map((chip) => (
                    <li key={chip}>{chip}</li>
                  ))}
                </ul>
              )}
              {alsoServes.length > 0 && (
                <p className="mt-6 text-small text-mute">Also serves {alsoServes.join(", ")}.</p>
              )}
              {agency && agency.destinations.length > 0 && (
                <p className="mt-6 text-small text-mute">
                  Plans honeymoons to {agency.destinations.join(", ")}.
                </p>
              )}
              {agency?.registrations?.length ? (
                <p className="mt-2 text-small text-mute">Registered with {agency.registrations.join(", ")}.</p>
              ) : null}
            </div>
          </div>
        </section>
      )}

      {/* Voices / interview */}
      {vendor.interview && <InterviewBlock interview={vendor.interview} />}

      {/* Founder */}
      {hasFounder && vendor.founder && (
        <FounderBand founder={vendor.founder} vendorName={vendor.name} />
      )}

      {/* Pricing */}
      {validPackages.length > 0 && (
        <section className="vp-sec alt" id="pricing" aria-label="Pricing">
          <div className="vp-hd">
            <span className="vp-cap">Pricing</span>
            <h2>
              Collections, priced <em>openly</em>
            </h2>
            <p>Starting prices, shown openly. Ask for a quote that fits your day.</p>
          </div>
          <div className="vp-pk">
            {validPackages.map((pkg) => (
              <article key={pkg.label} className={pkg.featured ? "best" : undefined}>
                {pkg.featured && <span className="best-label">Most booked</span>}
                <h3>{pkg.label}</h3>
                <div className="pr">{formatPrice(pkg.priceINR, pkg.unit)}</div>
                {pkg.note && <p className="note">{pkg.note}</p>}
                {pkg.inclusions && pkg.inclusions.length > 0 && (
                  <ul className="incs" aria-label={`What ${pkg.label} includes`}>
                    {pkg.inclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                <div className="book">
                  <PackageBookButton
                    vendorName={vendor.name}
                    vendorSlug={vendor.slug}
                    packageLabel={pkg.label}
                    packageLabels={packageLabels}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Films */}
      {films.length > 0 && (
        <section className="vp-sec" id="films" aria-label="Films">
          <div className="vp-hd">
            <span className="vp-cap">Films</span>
            <h2>
              All <em>films</em>
            </h2>
            <p>Wedding films, made to be watched again and again.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 max-w-[1440px] mx-auto">
            {films.map((film) =>
              film.youtubeUrl ? (
                <FilmYouTube
                  key={film.id}
                  film={film}
                  sizes="(min-width: 64rem) 33vw, (min-width: 48rem) 50vw, 100vw"
                />
              ) : (
                <FilmPreview
                  key={film.id}
                  film={film}
                  sizes="(min-width: 64rem) 33vw, (min-width: 48rem) 50vw, 100vw"
                />
              ),
            )}
          </div>
        </section>
      )}

      {/* FAQ */}
      {validFaqs.length > 0 && (
        <section className="vp-sec alt" id="faq" aria-label="Frequently asked questions">
          <div className="vp-hd">
            <span className="vp-cap">Good to know</span>
            <h2>
              Questions, <em>answered</em>
            </h2>
          </div>
          <div className="vp-faq">
            <Accordion items={validFaqs} />
          </div>
        </section>
      )}

      {/* Inquire */}
      <section className="vp-inq" id="inquire" aria-label="Check availability">
        {vendor.cover && (
          <div className="vp-inq-ph hidden md:block">
            <Photo photo={vendor.cover} mode="cover" sizes="(min-width: 48rem) 50vw, 0vw" quality={60} />
          </div>
        )}
        <div className="vp-inq-fm">
          <span className="vp-cap">Check availability</span>
          <h2>
            Tell us your <em>date</em>
          </h2>
          <p className="sub">Free to ask, with no obligation. Replies usually within a day.</p>
          <div className="vp-inq-actions">
            <SaveButton
              slug={vendor.slug}
              name={vendor.name}
              tone="ink"
              withLabel
              className="border border-line px-4 py-3 hover:border-ink"
            />
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                aria-label={`WhatsApp ${vendor.name}`}
                className="tap label inline-flex items-center gap-2 border border-line px-4 py-3 text-ink transition-chrome hover:border-ink"
              >
                WhatsApp
              </a>
            )}
          </div>
          <InquiryForm
            vendorName={vendor.name}
            vendorSlug={vendor.slug}
            packageLabels={vendor.packages.length > 0 ? packageLabels : undefined}
          />
        </div>
      </section>

      {similar.length > 0 && (
        <section className="vp-similar" aria-label="Similar vendors">
          <h2>You might also like</h2>
          <Rail label="Similar vendors" itemClassName="w-3/4 sm:w-2/5 xl:w-[23%]">
            {similar.map((v) => (
              <VendorCard key={v.slug} vendor={v} sizes="(min-width: 48rem) 24vw, 72vw" />
            ))}
          </Rail>
        </section>
      )}

      <StickyActionBar
        slug={vendor.slug}
        name={vendor.name}
        startingPrice={startingPrice}
        whatsapp={whatsapp}
        inquireHref="#inquire"
      />
    </main>
  );
}
