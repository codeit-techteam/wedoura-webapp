import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sanityListArticles, toBlogPost, toPhoto, type SanityPhoto } from "@/lib/sanity-content";

const photo: SanityPhoto = {
  id: "image-abc-1200x800-jpg",
  src: "https://cdn.sanity.io/images/p1/production/abc-1200x800.jpg",
  width: 1200,
  height: 800,
  lqip: "data:image/jpeg;base64,xyz",
  alt: "Lakeside mandap",
};

describe("toPhoto", () => {
  it("maps a Sanity image to Photo with its blur preview", () => {
    expect(toPhoto(photo)).toEqual({
      id: "image-abc-1200x800-jpg",
      src: photo!.src,
      width: 1200,
      height: 800,
      alt: "Lakeside mandap",
      blurDataURL: "data:image/jpeg;base64,xyz",
    });
  });

  it("skips images without an uploaded file or size", () => {
    expect(toPhoto(null)).toBeUndefined();
    expect(toPhoto({ alt: "x" })).toBeUndefined();
  });
});

describe("toBlogPost", () => {
  it("maps the article and keeps the author only when filled", () => {
    const post = toBlogPost({
      slug: "venue-guide",
      title: "Venue guide",
      excerpt: "How to choose.",
      category: "Venues",
      date: "2026-12-01",
      readMinutes: 6,
      author: "  ",
      cover: photo,
      body: [{ heading: "Start", paragraphs: ["Para", ""], photo }],
    });
    expect(post).toMatchObject({ slug: "venue-guide", readMinutes: 6, category: "Venues" });
    expect(post!.author).toBeUndefined();
    expect(post!.body[0].paragraphs).toEqual(["Para"]);
    expect(post!.body[0].photo?.alt).toBe("Lakeside mandap");
  });

  it("drops an article without a slug, title or cover", () => {
    expect(toBlogPost({ slug: "x", title: "X" })).toBeUndefined();
    expect(toBlogPost({ title: "X", cover: photo })).toBeUndefined();
    expect(
      toBlogPost({ slug: "venue-guide", title: "Venue guide", cover: photo }),
    ).toBeUndefined();
  });
});

describe("sanityListArticles", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    process.env.SANITY_PROJECT_ID = "p1";
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            items: [{ slug: "venue-guide", title: "Venue guide", date: "2026-12-01", cover: photo }],
            total: 13,
          },
        }),
      ),
    );
  });

  afterEach(() => {
    delete process.env.SANITY_PROJECT_ID;
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("asks for published content only, pages on the server and tags the fetch", async () => {
    const page = await sanityListArticles({ category: "Venues", page: 2, limit: 6 });
    expect(page).toMatchObject({ total: 13, page: 2, pageCount: 3 });
    expect(page.items[0].slug).toBe("venue-guide");

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit & { next?: { tags?: string[] } }];
    expect(url.hostname).toBe("p1.apicdn.sanity.io");
    expect(url.searchParams.get("perspective")).toBe("published");
    expect(url.searchParams.get("$category")).toBe('"Venues"');
    expect(url.searchParams.get("query")).toContain("[6...12]");
    expect(init.next?.tags).toEqual(["sanity"]);
  });
});
