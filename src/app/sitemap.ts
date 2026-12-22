import type { MetadataRoute } from "next";
import {
  listArticles,
  listCategoryCityPairs,
  listHoneymoonSitemap,
  listSitemapVendors,
  listStays,
  listWeddings,
} from "@/lib/api";
import { absoluteUrl } from "@/lib/site-config";

/**
 * Everything public and indexable. Deliberately absent: /demo, /login,
 * /vendor/login, /account, /saved, /moodboards, /styleguide, /vendor-studio, /api
 * (see robots.ts) — and every listing that is not published, which
 * listSitemapVendors / listVendors guarantees.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [vendors, weddings, articles, pairs, honeymoon, stays] = await Promise.all([
    listSitemapVendors(),
    listWeddings({ limit: 10000 }),
    listArticles({ limit: 10000 }),
    listCategoryCityPairs(),
    listHoneymoonSitemap(),
    listStays(),
  ]);
  const vendorUpdated = new Map(vendors.map((v) => [v.slug, v.updatedAt]));
  const dated = (path: string, updatedAt?: string) => ({
    url: absoluteUrl(path),
    ...(updatedAt ? { lastModified: updatedAt } : {}),
  });

  const staticPages: MetadataRoute.Sitemap = [
    "/",
    "/vendors",
    "/real-weddings",
    "/blogs",
    "/gallery",
    "/honeymoon",
    "/honeymoon/packages",
    "/honeymoon/stays",
    "/soulmates",
    "/about",
    "/contact",
    "/faq",
    "/list-your-business",
    "/privacy-policy",
    "/terms",
  ].map((path) => ({ url: absoluteUrl(path) }));

  return [
    ...staticPages,
    ...vendors.map((v) => ({
      url: absoluteUrl(v.category === "venues" ? `/venues/${v.slug}` : `/vendors/${v.slug}`),
      ...(v.updatedAt ? { lastModified: v.updatedAt } : {}),
    })),
    ...pairs.map((p) => ({ url: absoluteUrl(`/vendors/${p.category}/${p.city}`) })),
    ...weddings.items.map((w) => ({ url: absoluteUrl(`/real-weddings/${w.slug}`), lastModified: w.date })),
    ...articles.items.map((a) => ({ url: absoluteUrl(`/blogs/${a.slug}`), lastModified: a.date })),
    ...honeymoon.destinations.map((d) => dated(`/honeymoon/${d.slug}`, d.updatedAt)),
    ...honeymoon.packages.map((p) => dated(`/honeymoon/packages/${p.slug}`, p.updatedAt)),
    ...stays.map((s) => dated(`/honeymoon/stays/${s.slug}`, vendorUpdated.get(s.slug))),
  ];
}
