/**
 * Nest /v1 implementations for the public reads wired in api.ts.
 * Only imported when API_URL is set.
 */
import { permanentRedirect } from "next/navigation";
import type {
  HoneymoonSitemap,
  Category,
  CategorySlug,
  City,
  Destination,
  Experience,
  HoneymoonPackage,
  Paged,
  RealWedding,
  VendorDetail,
  VendorSummary,
} from "@/data/types";
import { backendGet, backendGetSoft, BackendHttpError } from "@/lib/backend";

export type RemoteVendorListParams = {
  q?: string;
  category?: CategorySlug | string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  styles?: string[];
  travels?: boolean;
  featuredOnly?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  fields?: Record<string, string>;
};

export type RemoteCategoryWithCount = Category & { count: number };
export type RemoteCityWithCount = City & { count: number };
export type RemoteCategoryCityPair = {
  category: CategorySlug;
  categoryName: string;
  city: string;
  cityName: string;
  count: number;
};
export type RemoteSearchSuggestions = {
  vendors: { slug: string; name: string; cityName: string; category: CategorySlug }[];
  cities: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
};

type HomePayload = {
  categoryGroups: {
    group: string;
    categories: { slug: string; name: string; shortName: string; icon: string }[];
  }[];
  cities: { slug: string; name: string; state: string }[];
  citiesWithCounts: { slug: string; name: string; count: number }[];
  categoriesWithCounts: { slug: string; name: string; count: number; shortName: string }[];
  featured: VendorSummary[];
  featuredTabs: { slug: string; label: string }[];
};

type VendorListValue = {
  items: VendorSummary[];
  total: number;
  page: number;
  pageCount: number;
  counts: {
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
};

type ProfileValue = VendorDetail | { redirectTo: string };

const EMPTY_COUNTS: VendorListValue["counts"] = {
  categories: [],
  cities: [],
  categoryCityPairs: [],
};

/** Same as the API's own catalogue cache, so a city a vendor just added shows up within minutes. */
const CATALOGUE_CACHE_MS = 5 * 60 * 1000;

let categoriesCache: { at: number; rows: Category[] } | null = null;
let citiesCache: { at: number; rows: City[] } | null = null;

function fresh<T>(cache: { at: number; rows: T[] } | null): T[] | null {
  return cache && Date.now() - cache.at < CATALOGUE_CACHE_MS ? cache.rows : null;
}

async function loadCategories(): Promise<Category[]> {
  const cached = fresh(categoriesCache);
  if (cached) return cached;
  const rows = await backendGetSoft<Category[]>("categories", []);
  const mapped = rows.map((c) => ({
    ...c,
    slug: c.slug as CategorySlug,
  }));
  if (mapped.length > 0) categoriesCache = { at: Date.now(), rows: mapped };
  return mapped.length > 0 ? mapped : (categoriesCache?.rows ?? []);
}

async function loadCities(): Promise<City[]> {
  const cached = fresh(citiesCache);
  if (cached) return cached;
  const rows = await backendGetSoft<City[]>("cities", []);
  if (rows.length > 0) citiesCache = { at: Date.now(), rows };
  return rows.length > 0 ? rows : (citiesCache?.rows ?? []);
}

async function vendorCounts(): Promise<VendorListValue["counts"]> {
  const page = await backendGetSoft<VendorListValue>(
    "vendors",
    { items: [], total: 0, page: 1, pageCount: 1, counts: EMPTY_COUNTS },
    { limit: 1, page: 1 },
  );
  return page.counts ?? EMPTY_COUNTS;
}

export async function remoteListVendorsWithCounts(
  params: RemoteVendorListParams = {},
): Promise<Paged<VendorSummary> & { counts: VendorListValue["counts"] }> {
  const query: Record<string, string | number | boolean | undefined> = {
    q: params.q,
    category: params.category,
    city: params.city,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    travels: params.travels === true ? "1" : params.travels === false ? "0" : undefined,
    featuredOnly: params.featuredOnly ? "1" : undefined,
    sort: params.sort,
    page: params.page ?? 1,
    limit: params.limit ?? 24,
  };
  if (params.styles?.length) query.styles = params.styles.join(",");
  if (params.fields) {
    for (const [key, value] of Object.entries(params.fields)) {
      if (value) query[key] = value;
    }
  }
  const value = await backendGetSoft<VendorListValue>(
    "vendors",
    { items: [], total: 0, page: 1, pageCount: 1, counts: EMPTY_COUNTS },
    query,
  );
  return {
    items: value.items as VendorSummary[],
    total: value.total,
    page: value.page,
    pageCount: value.pageCount,
    counts: value.counts ?? EMPTY_COUNTS,
  };
}

export async function remoteListVendors(
  params: RemoteVendorListParams = {},
): Promise<Paged<VendorSummary>> {
  const { items, total, page, pageCount } = await remoteListVendorsWithCounts(params);
  return { items, total, page, pageCount };
}

export async function remoteGetVendor(slug: string): Promise<VendorDetail | undefined> {
  try {
    const value = await backendGet<ProfileValue>(`vendors/${encodeURIComponent(slug)}`);
    if (value && typeof value === "object" && "redirectTo" in value && value.redirectTo) {
      permanentRedirect(`/vendors/${value.redirectTo}`);
    }
    return value as VendorDetail;
  } catch (err) {
    if (err instanceof BackendHttpError) {
      if (err.status === 404 || err.code === "not_found") return undefined;
      if (err.status >= 500 || err.code === "timeout" || err.code === "network_error") {
        console.warn(`[api] soft-fail GET vendors/${slug}: ${err.code}`);
        return undefined;
      }
    }
    throw err;
  }
}

export async function remoteGetVenue(slug: string): Promise<VendorDetail | undefined> {
  const vendor = await remoteGetVendor(slug);
  if (!vendor || vendor.category !== "venues") return undefined;
  return vendor;
}

export async function remoteListFeatured(
  category?: CategorySlug | string,
  limit = 6,
): Promise<VendorSummary[]> {
  const home = await backendGetSoft<HomePayload>(
    "home",
    {
      categoryGroups: [],
      cities: [],
      citiesWithCounts: [],
      categoriesWithCounts: [],
      featured: [],
      featuredTabs: [],
    },
    { featuredLimit: limit },
  );
  const items = home.featured as VendorSummary[];
  if (!category) return items.slice(0, limit);
  return items.filter((v) => v.category === category).slice(0, limit);
}

export async function remoteListSimilar(slug: string, limit = 4): Promise<VendorSummary[]> {
  return backendGetSoft<VendorSummary[]>(
    `vendors/${encodeURIComponent(slug)}/similar`,
    [],
    { limit },
  );
}

export async function remoteListCategoriesWithCounts(): Promise<RemoteCategoryWithCount[]> {
  const [cats, counts] = await Promise.all([loadCategories(), vendorCounts()]);
  const bySlug = new Map(counts.categories.map((c) => [c.slug, c.count]));
  return cats
    .map((c) => ({ ...c, count: bySlug.get(c.slug) ?? 0 }))
    .filter((c) => c.count > 0);
}

export async function remoteListCitiesWithCounts(): Promise<RemoteCityWithCount[]> {
  const [cits, counts] = await Promise.all([loadCities(), vendorCounts()]);
  const bySlug = new Map(counts.cities.map((c) => [c.slug, c.count]));
  return cits
    .map((c) => ({ ...c, count: bySlug.get(c.slug) ?? 0 }))
    .filter((c) => c.count > 0);
}

export async function remoteGetCategory(slug: string): Promise<Category | undefined> {
  return (await loadCategories()).find((c) => c.slug === slug);
}

export async function remoteListAllCategories(): Promise<Category[]> {
  return loadCategories();
}

export async function remoteListCategoryGroups(): Promise<{ group: string; categories: Category[] }[]> {
  const cats = await loadCategories();
  const groups: { group: string; categories: Category[] }[] = [];
  for (const category of cats) {
    const existing = groups.find((g) => g.group === category.group);
    if (existing) existing.categories.push(category);
    else groups.push({ group: category.group, categories: [category] });
  }
  return groups;
}

export async function remoteListAllCities(): Promise<City[]> {
  return loadCities();
}

export async function remoteSearchSuggestions(query: string): Promise<RemoteSearchSuggestions> {
  const value = await backendGetSoft<{
    vendors: { slug: string; name: string; cityName: string; category: string }[];
    cities: { slug: string; name: string }[];
    categories: { slug: string; name: string }[];
  }>("search", { vendors: [], cities: [], categories: [] }, { q: query });
  return {
    vendors: value.vendors.map((v) => ({
      ...v,
      category: v.category as CategorySlug,
    })),
    cities: value.cities,
    categories: value.categories,
  };
}

export async function remoteGetVendorSummariesBySlugs(slugs: string[]): Promise<VendorSummary[]> {
  if (slugs.length === 0) return [];
  // API max 30 per call; chunk if needed.
  const out: VendorSummary[] = [];
  for (let i = 0; i < slugs.length; i += 30) {
    const chunk = slugs.slice(i, i + 30);
    const items = await backendGetSoft<VendorSummary[]>("vendors/by-slugs", [], {
      slugs: chunk.join(","),
    });
    out.push(...(items as VendorSummary[]));
  }
  // Preserve request order across chunks.
  const bySlug = new Map(out.map((v) => [v.slug, v]));
  return slugs.map((s) => bySlug.get(s)).filter((v): v is VendorSummary => Boolean(v));
}

export async function remoteListCategoryCityPairs(): Promise<RemoteCategoryCityPair[]> {
  const counts = await vendorCounts();
  return counts.categoryCityPairs.map((p) => ({
    category: p.category as CategorySlug,
    categoryName: p.categoryName,
    city: p.city,
    cityName: p.cityName,
    count: p.count,
  }));
}

/* Real wedding stories, written in wedoura-admin (GET /v1/real-weddings). */

/** Keep each slugs query under the API's length cap. */
function slugChunks(slugs: string[]): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let length = 0;
  for (const slug of slugs) {
    const next = length + (current.length ? 1 : 0) + slug.length;
    if (current.length && next > 3500) {
      chunks.push(current);
      current = [];
      length = 0;
    }
    current.push(slug);
    length += (current.length > 1 ? 1 : 0) + slug.length;
  }
  if (current.length) chunks.push(current);
  return chunks;
}

export async function remoteListWeddings(params: {
  city?: string;
  style?: string;
  slugs?: string[];
  page?: number;
  limit?: number;
}): Promise<Paged<RealWedding>> {
  const page = Math.max(1, params.page ?? 1);
  const empty = { items: [], total: 0, page, pageCount: 0 };
  if (params.slugs && params.slugs.length > 0) {
    const items: RealWedding[] = [];
    for (const chunk of slugChunks(params.slugs)) {
      const result = await backendGetSoft<Paged<RealWedding>>("real-weddings", empty, {
        slugs: chunk.join(","),
        limit: chunk.length,
      });
      items.push(...result.items);
    }
    const bySlug = new Map(items.map((item) => [item.slug, item]));
    const ordered = params.slugs
      .map((slug) => bySlug.get(slug))
      .filter((item): item is RealWedding => Boolean(item));
    return { items: ordered, total: ordered.length, page: 1, pageCount: 1 };
  }
  return backendGetSoft<Paged<RealWedding>>("real-weddings", empty, {
    city: params.city,
    style: params.style,
    page,
    limit: params.limit ?? 50,
  });
}

export async function remoteGetWedding(slug: string): Promise<RealWedding | undefined> {
  try {
    return await backendGet<RealWedding>(`real-weddings/${encodeURIComponent(slug)}`);
  } catch (err) {
    if (err instanceof BackendHttpError && (err.status === 404 || err.code === "story_not_found")) {
      return undefined;
    }
    throw err;
  }
}

export async function remoteListWeddingStyles(): Promise<string[]> {
  return backendGetSoft<string[]>("real-weddings/styles", []);
}

export async function remoteListWeddingCitySlugs(): Promise<string[]> {
  try {
    return await backendGet<string[]>("real-weddings/cities");
  } catch (err) {
    // Older deploys treat "cities" as a story slug (404 story_not_found).
    if (err instanceof BackendHttpError && err.status === 404) {
      console.warn("[api] GET real-weddings/cities is not available yet.");
      return [];
    }
    throw err;
  }
}

/* Honeymoon content (HNY-01…HNY-05): written in wedoura-admin, published only. */

const EMPTY_PAGE = { items: [], total: 0, page: 1, pageCount: 0 };

async function getOrUndefined<T>(path: string, notFoundCode: string): Promise<T | undefined> {
  try {
    return await backendGet<T>(path);
  } catch (err) {
    if (err instanceof BackendHttpError && (err.status === 404 || err.code === notFoundCode)) return undefined;
    throw err;
  }
}

export async function remoteListDestinations(): Promise<Destination[]> {
  return (await backendGetSoft<Paged<Destination>>("honeymoon/destinations", EMPTY_PAGE)).items;
}

export async function remoteGetDestination(slug: string): Promise<Destination | undefined> {
  return getOrUndefined(`honeymoon/destinations/${encodeURIComponent(slug)}`, "destination_not_found");
}

export async function remoteListExperiences(mood?: string): Promise<Experience[]> {
  return (await backendGetSoft<Paged<Experience>>("honeymoon/experiences", EMPTY_PAGE, { mood })).items;
}

export async function remoteGetExperience(slug: string): Promise<Experience | undefined> {
  return getOrUndefined(`honeymoon/experiences/${encodeURIComponent(slug)}`, "experience_not_found");
}

export async function remoteListPackages(params: { mood?: string; destination?: string }): Promise<HoneymoonPackage[]> {
  return (
    await backendGetSoft<Paged<HoneymoonPackage>>("honeymoon/packages", EMPTY_PAGE, {
      mood: params.mood,
      destination: params.destination,
    })
  ).items;
}

/** GET /v1/honeymoon/stays — published hotels with honeymoon details. */
export async function remoteListStays(params: { mood?: string; limit?: number }): Promise<VendorSummary[]> {
  try {
    return (
      await backendGetSoft<Paged<VendorSummary>>("honeymoon/stays", EMPTY_PAGE, {
        mood: params.mood,
        limit: params.limit,
      })
    ).items;
  } catch (err) {
    // Older deploys do not have this route yet ("Cannot GET /v1/honeymoon/stays").
    if (err instanceof BackendHttpError && err.status === 404) {
      console.warn("[api] GET honeymoon/stays is not available yet.");
      return [];
    }
    throw err;
  }
}

export async function remoteGetPackage(slug: string): Promise<HoneymoonPackage | undefined> {
  return getOrUndefined(`honeymoon/packages/${encodeURIComponent(slug)}`, "package_not_found");
}

export async function remoteListSitemapVendors(): Promise<
  { slug: string; category: string; updatedAt: string }[]
> {
  return backendGetSoft("sitemap/vendors", []);
}

export async function remoteListHoneymoonSitemap(): Promise<HoneymoonSitemap> {
  return backendGetSoft<HoneymoonSitemap>("sitemap/honeymoon", { destinations: [], packages: [] });
}
