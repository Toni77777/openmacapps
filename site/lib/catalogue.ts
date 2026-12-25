import { CATEGORIES, CATEGORY_IDS, type Category } from "./categories.ts";
import type { App } from "./types.ts";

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
  runtime: string;
  license: string;
  status: string;
}

export const FACETS = ["category", "runtime", "license", "status"] as const;
export type Facet = (typeof FACETS)[number];

export type Filters = { query: string } & Record<Facet, string[]>;

export interface Option {
  value: string;
  label: string;
}

export const NO_FILTERS: Filters = { query: "", category: [], runtime: [], license: [], status: [] };

/** No script has looked at the app yet. */
export const UNCHECKED = "unchecked";
/** GitHub was read but could not identify the license. */
export const UNKNOWN = "unknown";
export const NO_BUILD = "no-build";

export const FACET_LABELS: Record<Facet, string> = {
  category: "Category",
  runtime: "Built with",
  license: "License",
  status: "Activity",
};

const VALUE_LABELS: Record<Exclude<Facet, "license">, Record<string, string>> = {
  category: Object.fromEntries(CATEGORY_IDS.map((id) => [id, CATEGORIES[id].label])),
  runtime: { native: "Native", electron: "Electron", other: "Other", [NO_BUILD]: "No ready-made build" },
  status: { active: "Active", slow: "Slow", abandoned: "Abandoned" },
};

export function valueLabel(facet: Facet, value: string): string {
  if (value === UNCHECKED) return "Not checked yet";
  if (facet === "license") return value === UNKNOWN ? "Unknown" : value;
  return VALUE_LABELS[facet][value] ?? value;
}

/** The framework when it says more than the kind of app, as in "Tauri" instead of "Other". */
export function builtWithLabel({ runtime, framework }: Entry): string {
  const hasFramework = runtime !== "native" && runtime !== NO_BUILD;
  return (hasFramework && framework) || valueLabel("runtime", runtime);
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
    license: github ? (github.license ?? UNKNOWN) : UNCHECKED,
    status: github?.status ?? UNCHECKED,
  };
}

/** Most starred first; apps without data last, by name. */
export function sortEntries(entries: Entry[]): Entry[] {
  return entries.toSorted(
    (a, b) => (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name, "en"),
  );
}

/** Every choice of every facet, in display order. */
export function facetOptions(entries: Entry[]): Record<Facet, Option[]> {
  const used = (facet: Facet) => new Set<string>(entries.map((entry) => entry[facet]));
  const options = (facet: Facet, values: string[]) =>
    values.map((value) => ({ value, label: valueLabel(facet, value) }));
  // These say that a fact is missing, so they are only offered when that happens.
  const missing = (facet: Facet, ...values: string[]) =>
    values.filter((value) => used(facet).has(value));

  const licenses = [...used("license")]
    .filter((value) => value !== UNKNOWN && value !== UNCHECKED)
    .sort((a, b) => a.localeCompare(b, "en"));

  return {
    category: options("category", CATEGORY_IDS),
    runtime: options("runtime", [
      "native",
      "electron",
      "other",
      ...missing("runtime", NO_BUILD, UNCHECKED),
    ]),
    license: options("license", [...licenses, ...missing("license", UNKNOWN, UNCHECKED)]),
    status: options("status", [
      ...Object.keys(VALUE_LABELS.status),
      ...missing("status", UNCHECKED),
    ]),
  };
}

function matchesQuery(entry: Entry, query: string): boolean {
  const text = [
    entry.name,
    entry.description,
    entry.framework ?? "",
    valueLabel("category", entry.category),
    ...entry.alternativeTo,
  ]
    .join("\n")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** Choices within a facet widen the result, different facets narrow it. */
export function filterEntries(entries: Entry[], filters: Filters): Entry[] {
  return entries.filter(
    (entry) =>
      matchesQuery(entry, filters.query) &&
      FACETS.every((facet) => filters[facet].length === 0 || filters[facet].includes(entry[facet])),
  );
}

/** How many apps each choice of a facet would show, given the search and the other facets. */
export function countValues(entries: Entry[], filters: Filters, facet: Facet): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of filterEntries(entries, { ...filters, [facet]: [] })) {
    counts.set(entry[facet], (counts.get(entry[facet]) ?? 0) + 1);
  }
  return counts;
}

/** Reads filters from a query string. Values that are not on offer are ignored. */
export function parseFilters(search: string, options: Record<Facet, Option[]>): Filters {
  const params = new URLSearchParams(search);
  const read = (facet: Facet) => {
    const requested = params.getAll(facet);
    return options[facet].map((option) => option.value).filter((value) => requested.includes(value));
  };
  return {
    query: params.get("q") ?? "",
    category: read("category"),
    runtime: read("runtime"),
    license: read("license"),
    status: read("status"),
  };
}

/** Returns "" or a query string that starts with "?". */
export function serializeFilters(filters: Filters): string {
  const params = new URLSearchParams();
  const query = filters.query.trim();
  if (query) params.set("q", query);
  for (const facet of FACETS) {
    for (const value of filters[facet]) params.append(facet, value);
  }
  const search = params.toString();
  return search && `?${search}`;
}
