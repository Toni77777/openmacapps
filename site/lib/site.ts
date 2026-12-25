export const SITE_NAME = "openmacapps";
export const SITE_DESCRIPTION =
  "Open source apps for macOS, with checked facts: native or Electron, size, Apple Silicon support, license and project activity.";
export const REPOSITORY_URL = "https://github.com/Toni77777/openmacapps";
export const METHODOLOGY_URL = `${REPOSITORY_URL}/blob/main/METHODOLOGY.md`;
export const SUGGEST_URL = `${REPOSITORY_URL}/issues/new/choose`;

/** Next.js adds the base path to its own links, but not to images and addresses inside an SVG. */
const BASE_PATH = process.env.BASE_PATH ?? "";
export const GLYPHS_URL = `${BASE_PATH}/glyphs.svg`;
export const SCREENSHOTS_URL = `${BASE_PATH}/screenshots`;
