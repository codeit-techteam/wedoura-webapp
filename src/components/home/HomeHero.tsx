import Image from "next/image";
import { SearchPill } from "@/components/browse/SearchPill";
import type { CategoryGroup, CityOption } from "@/components/browse/SearchPill";
import "@/styles/home-hero.css";

type Props = {
  cities: CityOption[];
  categoryGroups: CategoryGroup[];
};

/**
 * Homepage first screen from the client home HTML:
 * compact centred eyebrow + headline, full-bleed flex photo filling the
 * rest of the viewport, search pill overlapping the photo. No side margins
 * on the photo (client final CSS sets `.first .heroimg { margin: 0 }`).
 */
export function HomeHero({ cities, categoryGroups }: Props) {
  return (
    <div className="home-hero">
      <div className="first">
        <section className="hero" aria-label="Hero">
          <span className="cap">India’s luxury wedding planning platform</span>
          <h1>
            Plan your wedding, <em>beautifully</em>
          </h1>
          <p className="lead">
            Find and book trusted photographers, planners, venues and more, all in one calm place.
          </p>
        </section>

        <div className="heroimg">
          <Image
            src="/ref/home/image-12.webp"
            alt="A couple exchanging vows on a clifftop deck above the sea, framed by tropical flowers and seated guests"
            fill
            className="object-cover"
            sizes="100vw"
            priority
            unoptimized
          />
        </div>
      </div>

      <div className="below">
        <div className="srch-wrap mx-auto max-w-[65rem]">
          <SearchPill cities={cities} categoryGroups={categoryGroups} />
        </div>
        <ul className="chk" aria-label="Why Wedoura">
          {/* HTML says “Verified reviews”; BUILD-PLAN hides invented review claims. */}
          {["Free to use", "Prices shown openly", "Hand-picked vendors"].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
