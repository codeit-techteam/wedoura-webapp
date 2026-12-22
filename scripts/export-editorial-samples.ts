/**
 * Exports the sample real wedding stories and Journal articles so the live
 * site can show them from the backend until the team publishes real ones.
 *
 *   stories  → ../wedoura/server/scripts/web/stories-sample-data.json
 *              then, in the server: npm run web:seed-stories -- --yes
 *   honeymoon → ../wedoura/server/scripts/web/honeymoon-sample-data.json
 *              then, in the server: npm run web:seed-honeymoon -- --yes
 *   articles → studio/.sample-import/articles.ndjson (git-ignored, holds local file paths)
 *              then, in studio/: npx sanity dataset import .sample-import/articles.ndjson production --missing
 *
 * Run from the website root: npx tsx scripts/export-editorial-samples.ts
 */
import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import type { BlogPost, HoneymoonPackage, Photo, RealWedding } from "../src/data/types";

const root = path.resolve(__dirname, "..");
const publicDir = path.join(root, "public");

function exportStory(wedding: RealWedding) {
  const { likeCount: _likeCount, ...content } = wedding;
  void _likeCount;
  return {
    ...content,
    chapters: wedding.chapters.map(({ photos, figures, ...chapter }) => ({
      ...chapter,
      figures: figures ?? photos.map((photo) => ({ photo })),
    })),
  };
}

function sanityPhoto(photo: Photo) {
  const file = path.join(publicDir, photo.src);
  if (!fs.existsSync(file)) throw new Error(`Missing photo file: ${photo.src}`);
  return {
    _type: "photo",
    alt: photo.alt,
    ...(photo.credit ? { credit: photo.credit } : {}),
    _sanityAsset: `image@${pathToFileURL(file).href}`,
  };
}

function exportArticle(post: BlogPost) {
  return {
    _id: `sample-article-${post.slug}`,
    _type: "article",
    title: post.title,
    slug: { _type: "slug", current: post.slug },
    excerpt: post.excerpt,
    category: post.category,
    date: post.date,
    readMinutes: post.readMinutes,
    ...(post.author ? { author: post.author } : {}),
    cover: sanityPhoto(post.cover),
    body: post.body.map((section, i) => ({
      _type: "articleSection",
      _key: `section-${i + 1}`,
      ...(section.heading ? { heading: section.heading } : {}),
      paragraphs: section.paragraphs,
      ...(section.photo ? { photo: sanityPhoto(section.photo) } : {}),
    })),
  };
}

/** Package stays point at library photos by id; the backend stores the photo itself. */
function exportPackage(pkg: HoneymoonPackage, photoById: Map<string, Photo>) {
  return {
    ...pkg,
    stays: pkg.stays?.map(({ photoId, ...stay }) => {
      const photo = photoId ? photoById.get(photoId) : undefined;
      if (photoId && !photo) throw new Error(`Unknown photo ${photoId} in ${pkg.slug}`);
      return photo ? { ...stay, photo } : stay;
    }),
  };
}

async function main() {
  delete process.env.WEDOURA_SEED;
  const { realWeddings } = await import("../src/data/real-weddings");
  const { blogPosts } = await import("../src/data/blogs");
  const { destinations } = await import("../src/data/honeymoon");
  const { experiences, honeymoonPackages } = await import("../src/data/journey");
  const { photoList } = await import("../src/data/photos");
  const photoById = new Map(photoList.map((p) => [p.id, p]));

  const serverDir = path.resolve(root, "../../wedoura/server/scripts/web");
  fs.mkdirSync(serverDir, { recursive: true });
  const storiesOut = path.join(serverDir, "stories-sample-data.json");
  fs.writeFileSync(storiesOut, `${JSON.stringify({ stories: realWeddings.map(exportStory) }, null, 2)}\n`);

  const honeymoonOut = path.join(serverDir, "honeymoon-sample-data.json");
  const honeymoon = {
    destinations,
    experiences,
    packages: honeymoonPackages.map((pkg) => exportPackage(pkg, photoById)),
  };
  fs.writeFileSync(honeymoonOut, `${JSON.stringify(honeymoon, null, 2)}\n`);

  const articlesOut = path.join(root, "studio/.sample-import/articles.ndjson");
  fs.mkdirSync(path.dirname(articlesOut), { recursive: true });
  fs.writeFileSync(articlesOut, `${blogPosts.map((post) => JSON.stringify(exportArticle(post))).join("\n")}\n`);

  console.log(`Stories: ${realWeddings.length} → ${storiesOut}`);
  console.log(
    `Honeymoon: ${destinations.length} destinations, ${experiences.length} experiences, ${honeymoonPackages.length} packages → ${honeymoonOut}`,
  );
  console.log(`Articles: ${blogPosts.length} → ${articlesOut}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
