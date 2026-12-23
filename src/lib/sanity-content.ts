import type { BlogPost, Paged, Photo } from "@/data/types";
import { sanityQuery } from "@/lib/sanity";

/**
 * GROQ queries for Journal articles (JRN-01..04), mapped into the website's
 * BlogPost type so pages do not change. Real wedding stories come from the API. Drafts
 * are never returned (published perspective).
 */

/* ------------------------------------------------------------- photos */

const PHOTO = `{
  "id": asset._ref,
  "src": asset->url,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height,
  "lqip": asset->metadata.lqip,
  alt,
  credit
}`;

export type SanityPhoto = {
  id?: string;
  src?: string;
  width?: number;
  height?: number;
  lqip?: string;
  alt?: string;
  credit?: string;
} | null;

/** A tiny ivory pixel when Sanity has no blur preview yet. */
const FALLBACK_BLUR =
  "data:image/gif;base64,R0lGODlhAQABAIAAAPr38gAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==";

export function toPhoto(raw: SanityPhoto): Photo | undefined {
  if (!raw?.src || !raw.width || !raw.height) return undefined;
  return {
    id: raw.id ?? raw.src,
    src: raw.src,
    width: raw.width,
    height: raw.height,
    alt: raw.alt ?? "",
    ...(raw.credit ? { credit: raw.credit } : {}),
    blurDataURL: raw.lqip || FALLBACK_BLUR,
  };
}

function pageWindow(page = 1, limit = 50) {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.max(1, Math.floor(limit));
  return { page: safePage, limit: safeLimit, start: (safePage - 1) * safeLimit, end: safePage * safeLimit };
}

function paged<T>(items: T[], total: number, page: number, limit: number): Paged<T> {
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / limit)) };
}

/* ----------------------------------------------------------- articles */

export type SanityArticle = {
  slug?: string;
  title?: string;
  excerpt?: string;
  category?: string;
  date?: string;
  readMinutes?: number;
  author?: string;
  cover?: SanityPhoto;
  body?: { heading?: string; paragraphs?: string[]; photo?: SanityPhoto }[];
};

const ARTICLE_FILTER = `_type == "article" && defined(slug.current) && defined(cover.asset)`;

const ARTICLE_CARD = `
  "slug": slug.current,
  title, excerpt, category, date, readMinutes, author,
  "cover": cover${PHOTO}`;

/** Maps a Sanity article into BlogPost. Returns undefined when a required field is missing. */
export function toBlogPost(raw: SanityArticle): BlogPost | undefined {
  const cover = toPhoto(raw.cover ?? null);
  if (!raw.slug || !raw.title || !cover || !raw.date) return undefined;
  return {
    slug: raw.slug,
    title: raw.title,
    excerpt: raw.excerpt ?? "",
    category: raw.category ?? "",
    date: raw.date ?? "",
    readMinutes: raw.readMinutes && raw.readMinutes > 0 ? raw.readMinutes : 1,
    ...(raw.author?.trim() ? { author: raw.author.trim() } : {}),
    cover,
    body: (raw.body ?? []).map((section) => {
      const photo = toPhoto(section.photo ?? null);
      return {
        ...(section.heading ? { heading: section.heading } : {}),
        paragraphs: (section.paragraphs ?? []).filter(Boolean),
        ...(photo ? { photo } : {}),
      };
    }),
  };
}

/** JRN-02: newest first, optional category (case-insensitive). */
export async function sanityListArticles(params: { category?: string; page?: number; limit?: number } = {}) {
  const { page, limit, start, end } = pageWindow(params.page, params.limit);
  const filter = `${ARTICLE_FILTER} && ($category == "" || lower(category) == lower($category))`;
  const result = await sanityQuery<{ items: SanityArticle[]; total: number }>(
    `{
      "items": *[${filter}] | order(date desc) [${start}...${end}] { ${ARTICLE_CARD} },
      "total": count(*[${filter}])
    }`,
    { category: params.category ?? "" },
  );
  const items = result.items.flatMap((raw) => toBlogPost(raw) ?? []);
  return paged(items, result.total, page, limit);
}

/** JRN-03: one published article by slug. */
export async function sanityGetArticle(slug: string): Promise<BlogPost | undefined> {
  const raw = await sanityQuery<SanityArticle | null>(
    `*[${ARTICLE_FILTER} && slug.current == $slug][0]{
      ${ARTICLE_CARD},
      "body": body[]{ heading, paragraphs, "photo": photo${PHOTO} }
    }`,
    { slug },
  );
  return raw ? toBlogPost(raw) : undefined;
}

/** Categories that have at least one published article. */
export async function sanityArticleCategories(): Promise<string[]> {
  const categories = await sanityQuery<(string | null)[]>(`array::unique(*[${ARTICLE_FILTER}].category)`);
  return categories.filter((category): category is string => Boolean(category));
}
