import type { Category } from "./categories.ts";
import type { App, Runtime, Status } from "./types.ts";

/** No script has looked at the app yet. */
export const UNCHECKED = "unchecked";
/** GitHub was read but could not identify the license, and no person has read it. */
export const UNKNOWN = "unknown";
export const NO_BUILD = "no-build";

/** The part of an app that the catalogue page needs in the browser. */
export interface Entry {
  id: string;
  name: string;
  description: string;
  /** false: the site draws an icon. */
  hasIcon: boolean;
  /** Closed source products that do a similar job. */
  alternativeTo: string[];
  /** null: not checked yet. */
  stars: number | null;
  /** null: not checked yet, or there is no build. */
  sizeBytes: number | null;
  framework: string | null;
  category: Category;
  subcategory: string;
  isMenuBarApp: boolean;
  runtime: Runtime | typeof NO_BUILD | typeof UNCHECKED;
  /** SPDX ids joined by OR or AND, UNKNOWN or UNCHECKED. */
  license: string;
  status: Status | typeof UNCHECKED;
}

export function toEntry(app: App): Entry {
  const { github, bundle } = app;
  return {
    id: app.id,
    name: app.name,
    description: app.description,
    hasIcon: app.icon !== undefined,
    alternativeTo: app.alternative_to ?? [],
    stars: github?.stars ?? null,
    sizeBytes: bundle?.size_bytes ?? null,
    framework: bundle?.framework ?? null,
    category: app.category,
    subcategory: app.subcategory,
    isMenuBarApp: app.menu_bar ?? false,
    runtime: bundle === null ? NO_BUILD : (bundle?.runtime ?? UNCHECKED),
    license: app.license ?? (github ? (github.license ?? UNKNOWN) : UNCHECKED),
    status: github?.status ?? UNCHECKED,
  };
}

/** A size that is not known never counts as small. */
export function isNativeUnder({ runtime, sizeBytes }: Entry, bytes: number): boolean {
  return runtime === "native" && sizeBytes !== null && sizeBytes < bytes;
}

/** Most starred first; apps without data last, by name. */
export function sortEntries(entries: readonly Entry[]): Entry[] {
  return entries.toSorted(
    (a, b) => (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name, "en"),
  );
}
