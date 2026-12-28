import type { Metadata } from "next";

import { publicEnv } from "@/lib/env/public";

import { OG_SIZE } from "./cards";

interface SocialPage {
  title: string;
  description?: string;
  path: string;
  image: string;
  /** Article dates; their presence makes the page an `article`. */
  article?: { publishedTime?: string; modifiedTime?: string };
}

/**
 * Complete Open Graph and Twitter tags of a page. Next.js replaces the layout's `openGraph` and `twitter` objects as a
 * whole instead of merging them, so every page has to repeat the site name, locale and picture.
 */
export function socialMetadata({ title, description, path, image, article }: SocialPage): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: image, ...OG_SIZE, alt: title, type: "image/jpeg" }];
  const shared = { siteName: publicEnv.NEXT_PUBLIC_SITE_NAME, locale: "fa_IR", title, description, url: path, images };
  return {
    openGraph: article ? { type: "article", ...shared, ...article } : { type: "website", ...shared },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: title }] },
  };
}
