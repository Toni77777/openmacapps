import type { MetadataRoute } from "next";
import { getAppIds } from "@/lib/apps";
import { CATEGORY_IDS } from "@/lib/categories";
import { COLLECTIONS } from "@/lib/picks";
import { ALL_APPS_PATH, appPath, categoryPath, collectionPath, HOME_PATH } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    HOME_PATH,
    ALL_APPS_PATH,
    ...CATEGORY_IDS.map(categoryPath),
    ...COLLECTIONS.map(({ id }) => collectionPath(id)),
    ...getAppIds().map(appPath),
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
