import type { Metadata } from "next";
import { PREVIEW_SIZE, SITE_NAME, SITE_URL } from "./site.ts";

interface Page {
  title: string;
  description: string;
  /** Starts and ends with a slash. */
  path: string;
  /** Name of an image that app/previews makes. */
  preview?: string;
}

/** What search engines and shared links show for a page. */
export function pageMetadata({ title, description, path, preview = "home" }: Page): Metadata {
  const url = `${SITE_URL}${path}`;
  const image = { url: `${SITE_URL}/previews/${preview}.png`, ...PREVIEW_SIZE, alt: title };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
