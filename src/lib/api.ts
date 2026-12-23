/**
 * Public reads. The only module that touches content data; every function
 * mirrors one future backend endpoint (docs/api-contract.md) so the sample
 * data can be swapped for fetch calls by changing this file alone.
 *
 * The lifecycle rule lives HERE, not in pages: every public function sees
 * only listings whose status is "published". Vendor-side (authenticated)
 * functions live in src/lib/vendor-api.ts against the mock store.
 */
import { blogPosts } from "@/data/blogs";
import { categories } from "@/data/categories";
import { cities } from "@/data/cities";
import { promises, siteFaq } from "@/data/faq";
import { destinations } from "@/data/honeymoon";
import {
  coupleAccount,
  experiences,
  honeymoonPackages,
  planningRequests,
  soulmatesWaitlist,
  subscribers,
} from "@/data/journey";
import { partners } from "@/data/partners";
import { photoList } from "@/data/photos";
import { realWeddings } from "@/data/real-weddings";
import type {
  HoneymoonSitemap,
  BlogPost,
  Category,
  CategorySlug,
  City,
  Destination,
  Faq,
  Film,
  Paged,
  CoupleAccount,
  Experience,
  HoneymoonPackage,
  Partner,
  PartnerPlacement,
  Photo,
  PlanningRequest,
  RealWedding,
  SitePromise,
  SoulmatesWaitlist,
  Subscriber,
  VendorDetail,
  VendorListing,
  VendorSummary,
} from "@/data/types";
import { listings } from "@/data/vendors";
import { isRemoteApi } from "@/lib/api-config";
import * as remote from "@/lib/api-remote";
import { HONEYMOON_MOODS } from "@/lib/honeymoon-moods";
import { listingToDetail, listingToSummary } from "@/lib/listing-view";
import { isSanityConfigured } from "@/lib/sanity";
import {
  sanityArticleCategories,
  sanityGetArticle,
  sanityListArticles,
} from "@/lib/sanity-content";

/* ----------------------------------------------------------- internals */

const categoryNames = new Map(categories.map((c) => [c.slug, c.name]));
const cityNames = new Map(cities.map((c) => [c.slug, c.name]));

/** The rule for every public page: only published listings exist. */
function published(): VendorListing[] {
  return listings.filter((l) => l.status === "published");
}

/** Public shapes come from the one shared mapper (src/lib/listing-view.ts),
 *  so the portal preview and the public site can never disagree. */
const toSummary = (l: VendorListing): VendorSummary => listingToSummary(l, categories, cities);
const toDetail = (l: VendorListing): VendorDetail => listingToDetail(l, categories, cities);

function paginate<T>(all: T[], page = 1, limit = 24): Paged<T> {
  const pageCount = Math.max(1, Math.ceil(all.length / limit));
  const safePage = Math.min(Math.max(1, page), pageCount);
  return {
    items: all.slice((safePage - 1) * limit, safePage * limit),
    total: all.length,
    page: safePage,
    pageCount,
  };
}

const byFeatured = (a: VendorListing, b: VendorListing) =>
  Number(b.featured) - Number(a.featured) ||
  (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99) ||
  // Newest published first once featured order is exhausted.
  (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") ||
  a.name.localeCompare(b.name);

/* ------------------------------------------------------------- vendors */

export type VendorSort = "featured" | "price-asc" | "price-desc" | "name";
export const VENDOR_SORTS: { value: VendorSort; label: string }[] = [
  { value: "featured", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name, A to Z" },
];

/** Starting-price bands from the vendors reference (plus legacy b1–b3). */
export type BudgetBand = "under-1l" | "1-3l" | "3-8l" | "8-plus" | "b1" | "b2" | "b3";
export const BUDGET_BANDS: { value: BudgetBand; label: string }[] = [
  { value: "under-1l", label: "Under ₹1L" },
  { value: "1-3l", label: "₹1L – ₹3L" },
  { value: "3-8l", label: "₹3L – ₹8L" },
  { value: "8-plus", label: "₹8L +" },
];

export function budgetToRange(band: string | undefined): { minPrice?: number; maxPrice?: number } {
  if (band === "under-1l" || band === "b1") return { maxPrice: 99999 };
  if (band === "1-3l") return { minPrice: 100000, maxPrice: 300000 };
  if (band === "3-8l") return { minPrice: 300001, maxPrice: 800000 };
  if (band === "8-plus") return { minPrice: 800001 };
  if (band === "b2") return { minPrice: 100000, maxPrice: 499999 };
  if (band === "b3") return { minPrice: 500000 };
  return {};
}

export const STYLE_FILTERS = [
  "Candid",
  "Fine art",
  "Cinematic",
  "Traditional",
  "Destination",
  "Outdoor",
  "Bridal",
] as const;

export interface VendorListParams {
  q?: string;
  category?: CategorySlug | string;
  /** Matches the base city or any city served. */
  city?: string;
  /** Applies to per_event/per_day prices; per_plate and on_request listings
   *  are left out whenever a price bound is set. */
  minPrice?: number;
  maxPrice?: number;
  /** Match any of these style labels (case-insensitive). */
  styles?: string[];
  /** Vendor travels for destination weddings (citiesServed beyond base, or travels text). */
  travels?: boolean;
  /** Wedoura picks only. */
  featuredOnly?: boolean;
  sort?: VendorSort | string;
  page?: number;
  limit?: number;
  /** Category-specific filters, keyed by CategoryFieldDef.key. */
  fields?: Record<string, string>;
}

export type VendorFacetCounts = {
  categories: { slug: string; name: string; count: number }[];
  cities: { slug: string; name: string; count: number }[];
  categoryCityPairs: {
    category: string;
    categoryName: string;
    city: string;
    cityName: string;
    count: number;
  }[];
};

function filterPublishedLocal(params: VendorListParams): VendorListing[] {
  const q = params.q?.trim().toLowerCase();
  const priced = params.minPrice !== undefined || params.maxPrice !== undefined;
  const styleNeed = (params.styles ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);

  return published().filter((l) => {
    if (params.category && l.category !== params.category) return false;
    if (params.city && l.baseCity !== params.city && !l.citiesServed.includes(params.city)) return false;
    if (params.featuredOnly && !l.featured) return false;
    if (params.travels) {
      const travelsAway = l.citiesServed.some((c) => c !== l.baseCity) || Boolean(l.travels?.trim());
      if (!travelsAway) return false;
    }
    if (styleNeed.length) {
      const own = l.styles.map((s) => s.toLowerCase());
      if (!styleNeed.some((need) => own.some((s) => s.includes(need) || need.includes(s)))) return false;
    }
    if (priced) {
      // Per-plate and on-request prices are not comparable to event budgets.
      if (l.priceUnit === "per_plate" || l.priceUnit === "on_request" || l.startingPriceINR === undefined) return false;
      if (params.minPrice !== undefined && l.startingPriceINR < params.minPrice) return false;
      if (params.maxPrice !== undefined && l.startingPriceINR > params.maxPrice) return false;
    }
    if (params.fields) {
      const defs = categories.find((c) => c.slug === l.category)?.fields ?? [];
      for (const [key, value] of Object.entries(params.fields)) {
        if (!value) continue;
        if (!defs.some((d) => d.key === key && d.filterable)) continue;
        const own = l.categoryValues[key];
        const matches = Array.isArray(own) ? own.includes(value) : String(own) === value;
        if (!matches) return false;
      }
    }
    if (q) {
      const haystack = [
        l.name,
        l.tagline,
        l.baseCity,
        cityNames.get(l.baseCity) ?? "",
        l.category,
        categoryNames.get(l.category) ?? "",
        ...l.services,
        ...l.styles,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export async function listVendorsWithCounts(
  params: VendorListParams = {},
): Promise<Paged<VendorSummary> & { counts: VendorFacetCounts }> {
  if (isRemoteApi()) return remote.remoteListVendorsWithCounts(params);

  const result = [...filterPublishedLocal(params)];
  const price = (l: VendorListing) =>
    l.priceUnit === "on_request" || l.startingPriceINR === undefined ? Number.MAX_SAFE_INTEGER : l.startingPriceINR;
  if (params.sort === "price-asc") result.sort((a, b) => price(a) - price(b));
  else if (params.sort === "price-desc")
    result.sort((a, b) => {
      // On-request listings stay last in both price orders.
      const aReq = price(a) === Number.MAX_SAFE_INTEGER;
      const bReq = price(b) === Number.MAX_SAFE_INTEGER;
      if (aReq !== bReq) return aReq ? 1 : -1;
      return price(b) - price(a);
    });
  else if (params.sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
  else result.sort(byFeatured);

  const paged = paginate(result, params.page, params.limit);

  const catBase = filterPublishedLocal({ ...params, category: undefined, fields: undefined });
  const cityBase = filterPublishedLocal({ ...params, city: undefined });
  const pairBase = params.category ? cityBase : catBase;

  const catCounts = categories
    .map((c) => ({ slug: c.slug, name: c.name, count: catBase.filter((l) => l.category === c.slug).length }))
    .filter((c) => c.count > 0);
  const cityCounts = cities
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      count: cityBase.filter((l) => l.baseCity === c.slug || l.citiesServed.includes(c.slug)).length,
    }))
    .filter((c) => c.count > 0);
  const pairs: VendorFacetCounts["categoryCityPairs"] = [];
  for (const cat of categories) {
    for (const city of cities) {
      const count = pairBase.filter(
        (l) => l.category === cat.slug && (l.baseCity === city.slug || l.citiesServed.includes(city.slug)),
      ).length;
      if (count > 0) {
        pairs.push({
          category: cat.slug,
          categoryName: cat.name,
          city: city.slug,
          cityName: city.name,
          count,
        });
      }
    }
  }

  return {
    ...paged,
    items: paged.items.map(toSummary),
    counts: { categories: catCounts, cities: cityCounts, categoryCityPairs: pairs },
  };
}

export async function listVendors(params: VendorListParams = {}): Promise<Paged<VendorSummary>> {
  const { items, total, page, pageCount } = await listVendorsWithCounts(params);
  return { items, total, page, pageCount };
}

export async function getVendor(slug: string): Promise<VendorDetail | undefined> {
  if (isRemoteApi()) return remote.remoteGetVendor(slug);
  const listing = published().find((l) => l.slug === slug);
  return listing ? toDetail(listing) : undefined;
}

export async function getVenue(slug: string): Promise<VendorDetail | undefined> {
  if (isRemoteApi()) return remote.remoteGetVenue(slug);
  const listing = published().find((l) => l.slug === slug && l.category === "venues");
  return listing ? toDetail(listing) : undefined;
}

/** True when the slug exists in the dataset at any status. An unpublished
 *  known slug must 404 outright. With API_URL set, unknown and unpublished
 *  both 404 — there is no demo overlay. */
export async function isKnownVendorSlug(slug: string): Promise<boolean> {
  if (isRemoteApi()) return false;
  return listings.some((l) => l.slug === slug);
}

export async function listFeatured(category?: CategorySlug | string, limit = 6): Promise<VendorSummary[]> {
  if (isRemoteApi()) return remote.remoteListFeatured(category, limit);
  return published()
    .filter((l) => (category ? l.category === category : true))
    .sort(byFeatured)
    .slice(0, limit)
    .map(toSummary);
}

/** Same category first, then same city, never the vendor itself. */
export async function listSimilar(slug: string, limit = 4): Promise<VendorSummary[]> {
  if (isRemoteApi()) return remote.remoteListSimilar(slug, limit);
  const pool = published();
  const self = pool.find((l) => l.slug === slug);
  if (!self) return [];
  const others = pool.filter((l) => l.slug !== slug);
  const sameCategory = others.filter((l) => l.category === self.category);
  const sameCity = others.filter((l) => l.category !== self.category && l.baseCity === self.baseCity);
  const rest = others.filter((l) => l.category !== self.category && l.baseCity !== self.baseCity);
  return [...sameCategory, ...sameCity, ...rest].slice(0, limit).map(toSummary);
}

/* ------------------------------------------- categories and cities */

export type CategoryWithCount = Category & { count: number };
export type CityWithCount = City & { count: number };

/** Only categories with at least one published vendor appear anywhere. */
export async function listCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  if (isRemoteApi()) return remote.remoteListCategoriesWithCounts();
  const pool = published();
  return categories
    .map((c) => ({ ...c, count: pool.filter((l) => l.category === c.slug).length }))
    .filter((c) => c.count > 0);
}

/** Only cities with at least one published vendor (based there or serving it). */
export async function listCitiesWithCounts(): Promise<CityWithCount[]> {
  if (isRemoteApi()) return remote.remoteListCitiesWithCounts();
  const pool = published();
  return cities
    .map((c) => ({
      ...c,
      count: pool.filter((l) => l.baseCity === c.slug || l.citiesServed.includes(c.slug)).length,
    }))
    .filter((c) => c.count > 0);
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  if (isRemoteApi()) return remote.remoteGetCategory(slug);
  return categories.find((c) => c.slug === slug);
}

/** Every category, for forms (signup): applicants may be in a category with
 *  no published vendor yet. Public browsing uses the counted function. */
export async function listAllCategories(): Promise<Category[]> {
  if (isRemoteApi()) return remote.remoteListAllCategories();
  return categories;
}

/** Sync lookup for portal checklist / forms (same source as listAllCategories).
 *  Always local sample defs — studio must not depend on API_URL. */
export function getCategoryDef(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

/** Categories in the search-panel groups, including ones with no vendor yet. */
export async function listCategoryGroups(): Promise<{ group: string; categories: Category[] }[]> {
  if (isRemoteApi()) return remote.remoteListCategoryGroups();
  const groups: { group: string; categories: Category[] }[] = [];
  for (const category of categories) {
    const existing = groups.find((group) => group.group === category.group);
    if (existing) existing.categories.push(category);
    else groups.push({ group: category.group, categories: [category] });
  }
  return groups;
}

/** Every city, for forms (signup). */
export async function listAllCities(): Promise<City[]> {
  if (isRemoteApi()) return remote.remoteListAllCities();
  return cities;
}

/* ---------------------------------------------------- films and photos */

/** Films belonging to published listings. */
export async function listFilms(limit?: number): Promise<Film[]> {
  const result: Film[] = [];
  const seen = new Set<string>();
  for (const listing of published()) {
    for (const film of listing.films) {
      if (!seen.has(film.id)) {
        seen.add(film.id);
        result.push(film);
      }
    }
  }
  return limit ? result.slice(0, limit) : result;
}

export async function getFilm(id: string): Promise<Film | undefined> {
  return (await listFilms()).find((f) => f.id === id);
}

export async function getPhoto(id: string): Promise<Photo | undefined> {
  return photoList.find((p) => p.id === id);
}

/** The gallery wall: photos owned by published vendors, linked back to them. */
export interface GalleryItem {
  photo: Photo;
  vendor?: { slug: string; name: string };
  category?: CategorySlug;
}

export async function listGalleryPhotos(page = 1, limit = 100, category?: CategorySlug | string): Promise<Paged<GalleryItem>> {
  if (isRemoteApi()) {
    const vendors = await remote.remoteListVendors({ category, limit: 500 });
    const seen = new Set<string>();
    const items: GalleryItem[] = [];
    for (const vendor of vendors.items) {
      for (const photo of vendor.stripPhotos) {
        if (seen.has(photo.id) || photo.projection === "equirectangular") continue;
        seen.add(photo.id);
        items.push({ photo, vendor: { slug: vendor.slug, name: vendor.name }, category: vendor.category });
      }
    }
    return paginate(items, page, limit);
  }
  const byPhoto = new Map<string, { slug: string; name: string; category: CategorySlug }>();
  for (const listing of published()) {
    const owned = [listing.cover, ...listing.cardPhotos, ...listing.portfolio].filter(
      (p): p is Photo => p !== undefined,
    );
    for (const photo of owned) {
      if (!byPhoto.has(photo.id)) {
        byPhoto.set(photo.id, { slug: listing.slug, name: listing.name, category: listing.category });
      }
    }
  }
  // Filter before paginating, so a category's photos beyond the first page
  // are never lost.
  const items = photoList
    .filter((photo) => byPhoto.has(photo.id))
    .filter((photo) => !category || byPhoto.get(photo.id)?.category === category)
    .map((photo) => {
      const owner = byPhoto.get(photo.id);
      return {
        photo,
        vendor: owner ? { slug: owner.slug, name: owner.name } : undefined,
        category: owner?.category,
      };
    });
  return paginate(items, page, limit);
}

/** The bundled placeholder photographs, for the internal styleguide only (never live data). */
export async function listStyleguidePhotos(): Promise<Photo[]> {
  return photoList;
}

/* ------------------------------------------------------------ weddings */

export interface WeddingListParams {
  city?: string;
  style?: string;
  /** An explicit list of slugs (GET /weddings?slugs=): moodboards
   *  asks only for what the visitor pinned. */
  slugs?: string[];
  page?: number;
  limit?: number;
}

/** Lists from Sanity fall back to empty when it cannot be reached, so a build never fails on it. */
async function sanitySoft<T>(label: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (err) {
    console.warn(`[sanity] soft-fail ${label}:`, err instanceof Error ? err.message : err);
    return fallback;
  }
}

function emptyPage<T>(params: { page?: number }): Paged<T> {
  return { items: [], total: 0, page: Math.max(1, params.page ?? 1), pageCount: 1 };
}

/** Featured story first, then newest; the cover story is always item one.
 *  Live site: stories written in wedoura-admin (GET /v1/real-weddings). */
export async function listWeddings(params: WeddingListParams = {}): Promise<Paged<RealWedding>> {
  if (isRemoteApi()) return remote.remoteListWeddings(params);
  const all = realWeddings
    .filter(
      (w) =>
        (!params.city || w.city === params.city) &&
        (!params.style || w.style.toLowerCase() === params.style.toLowerCase()) &&
        (!params.slugs || params.slugs.includes(w.slug)),
    )
    .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || b.date.localeCompare(a.date));
  return paginate(all, params.page, params.limit ?? 50);
}

export async function getWedding(slug: string): Promise<RealWedding | undefined> {
  const wedding = isRemoteApi()
    ? await remote.remoteGetWedding(slug)
    : realWeddings.find((w) => w.slug === slug);
  if (!wedding) return undefined;
  // Credits keep their names, but only published vendors keep a link: the
  // published-only rule applies to links and lists, not to erasing names.
  const publishedSlugs = await publishedSlugSet(
    wedding.credits.map((c) => c.venueSlug ?? c.vendorSlug).filter((s): s is string => Boolean(s)),
  );
  return {
    ...wedding,
    credits: wedding.credits.map((c) => {
      const slug = c.venueSlug ?? c.vendorSlug;
      return slug && !publishedSlugs.has(slug) ? { role: c.role, name: c.name } : c;
    }),
  };
}

export async function listWeddingStyles(): Promise<string[]> {
  if (isRemoteApi()) return remote.remoteListWeddingStyles();
  return [...new Set(realWeddings.map((w) => w.style))].sort();
}

/** Cities that have at least one published story (the /real-weddings city filter). */
export async function listWeddingCities(): Promise<City[]> {
  const slugs = new Set(
    isRemoteApi() ? await remote.remoteListWeddingCitySlugs() : realWeddings.map((w) => w.city),
  );
  return (await listAllCities()).filter((c) => slugs.has(c.slug));
}

/* ------------------------------------------------------------ articles */

export interface ArticleListParams {
  category?: string;
  page?: number;
  limit?: number;
}

/** True when Journal articles come from Sanity at request time. */
export function articlesFromCms(): boolean {
  return isSanityConfigured();
}

export async function listArticles(params: ArticleListParams = {}): Promise<Paged<BlogPost>> {
  if (isSanityConfigured()) {
    return sanitySoft(
      "listArticles",
      () => sanityListArticles({ ...params, limit: params.limit ?? 50 }),
      emptyPage<BlogPost>(params),
    );
  }
  // The live site never falls back to the sample Journal.
  if (isRemoteApi()) return emptyPage<BlogPost>(params);
  const all = [...blogPosts]
    .filter((p) => !params.category || p.category.toLowerCase() === params.category.toLowerCase())
    .sort((a, b) => b.date.localeCompare(a.date));
  return paginate(all, params.page, params.limit ?? 50);
}

export async function getArticle(slug: string): Promise<BlogPost | undefined> {
  if (isSanityConfigured()) {
    return sanitySoft("getArticle", () => sanityGetArticle(slug), undefined);
  }
  if (isRemoteApi()) return undefined;
  return blogPosts.find((p) => p.slug === slug);
}

/** Distinct article categories, for the blog tabs. */
export async function listArticleCategories(): Promise<string[]> {
  if (isSanityConfigured()) return sanitySoft("listArticleCategories", sanityArticleCategories, []);
  if (isRemoteApi()) return [];
  return [...new Set(blogPosts.map((p) => p.category))];
}

/* ---------------------------------------------------------------- misc */

export async function listDestinations(): Promise<Destination[]> {
  if (isRemoteApi()) return remote.remoteListDestinations();
  return destinations;
}

export async function getDestination(slug: string): Promise<Destination | undefined> {
  if (isRemoteApi()) return remote.remoteGetDestination(slug);
  return destinations.find((d) => d.slug === slug);
}

export async function getSiteFaq(): Promise<Faq[]> {
  return siteFaq;
}

export async function getPromises(): Promise<SitePromise[]> {
  return promises;
}

/** Active partners for a placement (GET /partners?placement=). Like the
 *  listing rule, visibility is enforced here: only active partners whose
 *  date window includes today ever reach a page. */
export async function listPartners(placement: PartnerPlacement): Promise<Partner[]> {
  const today = new Date().toISOString().slice(0, 10);
  return partners.filter(
    (p) =>
      p.placement === placement &&
      p.active &&
      (!p.startDate || p.startDate <= today) &&
      (!p.endDate || p.endDate >= today),
  );
}

/* -------------------------------------------------------------- search */

/** Capped suggestions for the search overlay (GET /search?q=). The whole
 *  vendor index never ships to the browser; the overlay fetches these. */
export interface SearchSuggestions {
  vendors: { slug: string; name: string; cityName: string; category: CategorySlug }[];
  cities: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
}

const SUGGESTION_CAPS = { vendors: 5, cities: 3, categories: 3 };

/* --------------------------------------------------------------- v2 */

export async function getCoupleAccount(): Promise<CoupleAccount> {
  return coupleAccount;
}

export async function listPlanningRequests(): Promise<PlanningRequest[]> {
  return planningRequests;
}

export async function listSubscribers(): Promise<Subscriber[]> {
  return subscribers;
}

export async function listSoulmatesWaitlist(): Promise<SoulmatesWaitlist[]> {
  return soulmatesWaitlist;
}

export async function listExperiences(mood?: string): Promise<Experience[]> {
  if (isRemoteApi()) return remote.remoteListExperiences(mood);
  if (!mood) return experiences;
  const m = mood.toLowerCase();
  return experiences.filter((e) => !e.moods?.length || e.moods.some((x) => x.toLowerCase() === m));
}

export async function getExperience(slug: string): Promise<Experience | undefined> {
  if (isRemoteApi()) return remote.remoteGetExperience(slug);
  return experiences.find((e) => e.slug === slug);
}

export type PackageListParams = {
  mood?: string;
  destination?: string;
};

export async function listHoneymoonPackages(params: PackageListParams = {}): Promise<HoneymoonPackage[]> {
  if (isRemoteApi()) return remote.remoteListPackages(params);
  let list = [...honeymoonPackages];
  if (params.mood) {
    const m = params.mood.toLowerCase();
    list = list.filter((p) => !p.moods?.length || p.moods.some((x) => x.toLowerCase() === m));
  }
  if (params.destination) {
    const d = params.destination.toLowerCase();
    list = list.filter((p) => p.destination.toLowerCase().includes(d));
  }
  return list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
}

export async function getHoneymoonPackage(slug: string): Promise<HoneymoonPackage | undefined> {
  const pkg = isRemoteApi()
    ? await remote.remoteGetPackage(slug)
    : honeymoonPackages.find((item) => item.slug === slug);
  if (!pkg) return undefined;
  // Drop vendorSlug when the agency is not published.
  if (pkg.vendorSlug && !(await publishedSlugSet([pkg.vendorSlug])).has(pkg.vendorSlug)) {
    return { ...pkg, vendorSlug: undefined };
  }
  return pkg;
}

/** Which of these vendor slugs belong to published listings. */
async function publishedSlugSet(slugs: string[]): Promise<Set<string>> {
  if (slugs.length === 0) return new Set();
  if (isRemoteApi()) {
    const found = await remote.remoteGetVendorSummariesBySlugs([...new Set(slugs)]);
    return new Set(found.map((v) => v.slug));
  }
  return new Set(published().map((l) => l.slug));
}

function hotelMatchesMood(detail: VendorDetail, mood?: string): boolean {
  if (detail.travel?.kind !== "hotel") return false;
  if (!mood) return true;
  const moods = detail.travel.moods;
  const m = mood.toLowerCase();
  return !moods?.length || moods.some((x) => x.toLowerCase() === m);
}

/** Published hotel listings for the honeymoon stays directory. */
export async function listStays(params: { mood?: string; limit?: number } = {}): Promise<VendorSummary[]> {
  // Only hotels that filled in their honeymoon details have a stay page.
  if (isRemoteApi()) return remote.remoteListStays(params);
  let hotels = published().filter((l) => l.category === "hotels" && l.travel?.kind === "hotel");
  if (params.mood) {
    const m = params.mood.toLowerCase();
    hotels = hotels.filter((l) => {
      const moods = l.travel?.kind === "hotel" ? l.travel.moods : undefined;
      return !moods?.length || moods.some((x) => x.toLowerCase() === m);
    });
  }
  hotels.sort(byFeatured);
  const limit = params.limit ?? hotels.length;
  return hotels.slice(0, limit).map(toSummary);
}

export async function getStay(slug: string): Promise<VendorDetail | undefined> {
  if (isRemoteApi()) {
    const detail = await remote.remoteGetVendor(slug);
    return detail && detail.category === "hotels" && hotelMatchesMood(detail) ? detail : undefined;
  }
  const listing = published().find(
    (l) => l.slug === slug && l.category === "hotels" && l.travel?.kind === "hotel",
  );
  return listing ? toDetail(listing) : undefined;
}

export async function listHoneymoonMoods(): Promise<string[]> {
  return [...HONEYMOON_MOODS];
}

export async function searchSuggestions(query: string): Promise<SearchSuggestions> {
  if (isRemoteApi()) return remote.remoteSearchSuggestions(query);
  const q = query.trim().toLowerCase();
  if (!q) return { vendors: [], cities: [], categories: [] };
  const [cats, cits] = await Promise.all([listCategoriesWithCounts(), listCitiesWithCounts()]);
  const vendors = published()
    .filter((l) =>
      [l.name, l.tagline, cityNames.get(l.baseCity) ?? "", categoryNames.get(l.category) ?? "", ...l.services, ...l.styles]
        .join(" ")
        .toLowerCase()
        .includes(q),
    )
    .sort(byFeatured)
    .slice(0, SUGGESTION_CAPS.vendors)
    .map((l) => ({
      slug: l.slug,
      name: l.name,
      cityName: cityNames.get(l.baseCity) ?? l.baseCity,
      category: l.category,
    }));
  return {
    vendors,
    cities: cits
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, SUGGESTION_CAPS.cities)
      .map((c) => ({ slug: c.slug, name: c.name })),
    categories: cats
      .filter((c) => c.name.toLowerCase().includes(q) || c.shortName.toLowerCase().includes(q))
      .slice(0, SUGGESTION_CAPS.categories)
      .map((c) => ({ slug: c.slug, name: c.name })),
  };
}

/* ------------------------------------------------- scale-safe helpers */

/** Summaries for an explicit set of slugs (GET /vendors?slugs=): the saved
 *  page asks only for what the visitor pinned. Order follows the input;
 *  unknown and unpublished slugs are simply absent. */
export async function getVendorSummariesBySlugs(slugs: string[]): Promise<VendorSummary[]> {
  if (isRemoteApi()) return remote.remoteGetVendorSummariesBySlugs(slugs);
  const bySlug = new Map(published().map((l) => [l.slug, l]));
  return slugs
    .map((slug) => bySlug.get(slug))
    .filter((l): l is VendorListing => l !== undefined)
    .map(toSummary);
}

/** Category × city pairs with at least one published vendor (base or served):
 *  the category-in-city pages, their links and the sitemap come from this. */
export interface CategoryCityPair {
  category: CategorySlug;
  categoryName: string;
  city: string;
  cityName: string;
  count: number;
}

export async function listCategoryCityPairs(): Promise<CategoryCityPair[]> {
  if (isRemoteApi()) return remote.remoteListCategoryCityPairs();
  const pool = published();
  const pairs: CategoryCityPair[] = [];
  for (const category of categories) {
    for (const city of cities) {
      const count = pool.filter(
        (l) => l.category === category.slug && (l.baseCity === city.slug || l.citiesServed.includes(city.slug)),
      ).length;
      if (count > 0)
        pairs.push({ category: category.slug, categoryName: category.name, city: city.slug, cityName: city.name, count });
    }
  }
  return pairs;
}

/** Published vendor slugs for the sitemap when API_URL is set. */
export async function listSitemapVendors(): Promise<
  { slug: string; category: string; updatedAt: string }[]
> {
  if (isRemoteApi()) return remote.remoteListSitemapVendors();
  const { items } = await listVendors({ limit: 10000 });
  return items.map((v) => ({
    slug: v.slug,
    category: v.category,
    updatedAt: v.publishedAt ?? "",
  }));
}

/** GET /sitemap/honeymoon — published destination and package slugs with their last change (HNY-12). */
export async function listHoneymoonSitemap(): Promise<HoneymoonSitemap> {
  if (isRemoteApi()) return remote.remoteListHoneymoonSitemap();
  const [places, packages] = await Promise.all([listDestinations(), listHoneymoonPackages()]);
  return {
    destinations: places.map((d) => ({ slug: d.slug })),
    packages: packages.map((p) => ({ slug: p.slug })),
  };
}
