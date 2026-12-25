import type { MetadataRoute } from "next";
import { getAppIds } from "@/lib/apps";
import { CATEGORY_IDS } from "@/lib/categories";
import { COLLECTIONS } from "@/lib/picks";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/apps/",
    ...CATEGORY_IDS.map((id) => `/categories/${id}/`),
    ...COLLECTIONS.map(({ id }) => `/collections/${id}/`),
    ...getAppIds().map((id) => `/apps/${id}/`),
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
