/**
 * Exports the sample real wedding stories and Journal articles so the live
 * site can show them from the backend until the team publishes real ones.
 *
 *   stories  → ../wedoura/server/scripts/web/stories-sample-data.json
 *              then, in the server: npm run web:seed-stories -- --yes
 *   articles → studio/.sample-import/articles.ndjson (git-ignored, holds local file paths)
 *              then, in studio/: npx sanity dataset import .sample-import/articles.ndjson production --missing
 *
 * Run from the website root: npx tsx scripts/export-editorial-samples.ts
 */
import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import type { BlogPost, Photo, RealWedding } from "../src/data/types";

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

async function main() {
  delete process.env.WEDOURA_SEED;
  const { realWeddings } = await import("../src/data/real-weddings");
  const { blogPosts } = await import("../src/data/blogs");

  const storiesOut = path.resolve(root, "../../wedoura/server/scripts/web/stories-sample-data.json");
  fs.mkdirSync(path.dirname(storiesOut), { recursive: true });
  fs.writeFileSync(storiesOut, `${JSON.stringify({ stories: realWeddings.map(exportStory) }, null, 2)}\n`);

  const articlesOut = path.join(root, "studio/.sample-import/articles.ndjson");
  fs.mkdirSync(path.dirname(articlesOut), { recursive: true });
  fs.writeFileSync(articlesOut, `${blogPosts.map((post) => JSON.stringify(exportArticle(post))).join("\n")}\n`);

  console.log(`Stories: ${realWeddings.length} → ${storiesOut}`);
  console.log(`Articles: ${blogPosts.length} → ${articlesOut}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
