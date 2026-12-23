import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/demo",
          "/login",
          "/vendor/login",
          "/account",
          "/vendor-studio",
          "/saved",
          "/moodboards",
          "/styleguide",
          "/soulmates/me",
          "/soulmates/profile/",
          "/soulmates/create",
          "/api/",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
