import { type Entry, isNativeUnder } from "./entry.ts";
import { type Facet, FACETS, facetValues, type Option, valueLabel } from "./facets.ts";

export type Filters = {
  query: string;
  /** Only native apps smaller than LIGHT_BYTES. */
  light: boolean;
} & Record<Facet, string[]>;

export const NO_FILTERS: Filters = {
  query: "",
  light: false,
  category: [],
  runtime: [],
  license: [],
  status: [],
};

/** A quarter of the smallest Electron app in the catalogue when this was chosen. */
export const LIGHT_BYTES = 50e6;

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
export function filterEntries(entries: readonly Entry[], filters: Filters): Entry[] {
  return entries.filter(
    (entry) =>
      matchesQuery(entry, filters.query) &&
      (!filters.light || isNativeUnder(entry, LIGHT_BYTES)) &&
      FACETS.every(
        (facet) =>
          filters[facet].length === 0 ||
          facetValues(entry, facet).some((value) => filters[facet].includes(value)),
      ),
  );
}

/** How many apps each choice of a facet would show, given the search and the other facets. */
export function countValues(entries: readonly Entry[], filters: Filters, facet: Facet): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of filterEntries(entries, { ...filters, [facet]: [] })) {
    for (const value of facetValues(entry, facet)) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

/** Reads filters from a query string. Facets and values that are not on offer are ignored. */
export function parseFilters(
  search: string,
  options: Record<Facet, Option[]>,
  facets: readonly Facet[] = FACETS,
): Filters {
  const params = new URLSearchParams(search);
  const read = (facet: Facet) => {
    if (!facets.includes(facet)) return [];
    const requested = params.getAll(facet);
    return options[facet].map((option) => option.value).filter((value) => requested.includes(value));
  };
  return {
    query: params.get("q") ?? "",
    light: params.get("light") === "1",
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
  if (filters.light) params.set("light", "1");
  for (const facet of FACETS) {
    for (const value of filters[facet]) params.append(facet, value);
  }
  const search = params.toString();
  return search && `?${search}`;
}
