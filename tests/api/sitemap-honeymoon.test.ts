/** HNY-12: the honeymoon landing, lists and every destination, package and stay are in the sitemap. */
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { listDestinations, listHoneymoonPackages, listStays } from "@/lib/api";

describe("sitemap honeymoon pages", () => {
  it("lists the landing, the lists and every destination, package and stay", async () => {
    const urls = new Set((await sitemap()).map((e) => new URL(e.url).pathname));
    const [places, packages, stays] = await Promise.all([
      listDestinations(),
      listHoneymoonPackages(),
      listStays(),
    ]);
    expect(places.length).toBeGreaterThan(0);
    expect(packages.length).toBeGreaterThan(0);
    expect(stays.length).toBeGreaterThan(0);
    const expected = [
      "/honeymoon",
      "/honeymoon/packages",
      "/honeymoon/stays",
      ...places.map((d) => `/honeymoon/${d.slug}`),
      ...packages.map((p) => `/honeymoon/packages/${p.slug}`),
      ...stays.map((s) => `/honeymoon/stays/${s.slug}`),
    ];
    for (const path of expected) expect(urls.has(path), path).toBe(true);
  });
});
