import Link from "next/link";
import { Photo } from "@/components/media/Photo";
import { ImageReveal } from "@/components/motion/ImageReveal";
import type { BlogPost } from "@/data/types";
import { formatArticleDate } from "@/lib/format";

type Props = {
  post: BlogPost;
  sizes?: string;
  delay?: number;
  /** Show the excerpt and read time under the title (list pages). */
  showExcerpt?: boolean;
};

/** The one article card: large image, date · category, serif title. */
export function ArticleCard({
  post,
  sizes = "(min-width: 48rem) 33vw, 100vw",
  delay = 0,
  showExcerpt = true,
}: Props) {
  return (
    <Link href={`/blogs/${post.slug}`} className="group block">
      <ImageReveal delay={delay}>
        <div className="relative aspect-4/3 overflow-hidden bg-ivory">
          <Photo
            photo={post.cover}
            mode="cover"
            sizes={sizes}
            className="transition-transform duration-1200 ease-wedoura group-hover:scale-104"
          />
        </div>
      </ImageReveal>
      <p className="mt-4 text-small text-mute">
        {formatArticleDate(post.date, "month")
          ? `${formatArticleDate(post.date, "month")} · `
          : ""}
        {post.category}
        {showExcerpt ? ` · ${post.readMinutes} min read` : ""}
      </p>
      <h3 className="mt-1 font-serif text-h3 leading-snug transition-colors duration-300 ease-wedoura group-hover:text-mute">
        {post.title}
      </h3>
      {showExcerpt && <p className="mt-3 line-clamp-3 max-w-prose text-mute">{post.excerpt}</p>}
    </Link>
  );
}
