// Addresses of the pages. They end with a slash, as next.config.ts asks for.

export const HOME_PATH = "/";
export const ALL_APPS_PATH = "/apps/";

export const appPath = (id: string) => `/apps/${id}/`;
export const categoryPath = (id: string) => `/categories/${id}/`;
export const collectionPath = (id: string) => `/collections/${id}/`;
export const searchPath = (query: string) => `${ALL_APPS_PATH}?${new URLSearchParams({ q: query })}`;

const withoutSlash = (path: string) => path.replace(/\/$/, "");

/** Whether two addresses are the same page. The browser may report one without the last slash. */
export const isSamePath = (a: string, b: string) => withoutSlash(a) === withoutSlash(b);
