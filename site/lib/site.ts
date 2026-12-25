export const SITE_NAME = "openmacapps";
export const SITE_TITLE = `${SITE_NAME}: open source Mac apps`;
export const SITE_DESCRIPTION =
  "A catalogue of open source apps for macOS. See an app's license and activity and, once its release is inspected, what it is built with and how big it is.";
export const REPOSITORY_URL = "https://github.com/Toni77777/openmacapps";
export const METHODOLOGY_URL = `${REPOSITORY_URL}/blob/main/METHODOLOGY.md`;
export const SUGGEST_URL = `${REPOSITORY_URL}/issues/new/choose`;

/** Next.js adds the base path to its own links, but not to images and addresses inside an SVG. */
const BASE_PATH = process.env.BASE_PATH ?? "";
/** Full address without a slash at the end, for search engines and shared links. */
export const SITE_URL = `https://toni77777.github.io${BASE_PATH}`;
export const GLYPHS_URL = `${BASE_PATH}/glyphs.svg`;
export const ICONS_URL = `${BASE_PATH}/icons`;
export const SCREENSHOTS_URL = `${BASE_PATH}/screenshots`;

/** Pixels. Large enough for a full-width card where a link is shared. */
export const PREVIEW_SIZE = { width: 1200, height: 630 };
