export const SITE_NAME = "openmacapps";
export const SITE_DESCRIPTION =
  "Open source apps for macOS, with checked facts: native or Electron, size, Apple Silicon support, license and project activity.";
export const REPOSITORY_URL = "https://github.com/Toni77777/openmacapps";
export const METHODOLOGY_URL = `${REPOSITORY_URL}/blob/main/METHODOLOGY.md`;
export const SUGGEST_URL = `${REPOSITORY_URL}/issues/new/choose`;
/** Next.js adds the base path to links, but not to addresses inside an SVG. */
export const GLYPHS_URL = `${process.env.BASE_PATH ?? ""}/glyphs.svg`;
