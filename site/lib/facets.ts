import { CATEGORIES, CATEGORY_IDS } from "./categories.ts";
import { type Entry, NO_BUILD, UNCHECKED, UNKNOWN } from "./entry.ts";

/** The facts that a list can be filtered by, in display order. */
export const FACETS = ["category", "runtime", "license", "status"] as const;
export type Facet = (typeof FACETS)[number];

export interface Option {
  value: string;
  label: string;
}

export const FACET_LABELS: Record<Facet, string> = {
  category: "Category",
  runtime: "Built with",
  license: "License",
  status: "Activity",
};

const VALUE_LABELS: Record<Exclude<Facet, "license">, Record<string, string>> = {
  category: Object.fromEntries(CATEGORY_IDS.map((id) => [id, CATEGORIES[id].label])),
  runtime: { native: "Native", electron: "Electron", other: "Other", [NO_BUILD]: "No ready-made build" },
  status: {
    active: "Active",
    "old-release": "Old release",
    quiet: "Quiet",
    inactive: "Inactive",
  },
};

export function valueLabel(facet: Facet, value: string): string {
  if (value === UNCHECKED) return "Not checked yet";
  if (facet === "license") return value === UNKNOWN ? "Unknown" : value;
  return VALUE_LABELS[facet][value] ?? value;
}

/** The choices that show an app. An app with two licenses is found by either of them. */
export function facetValues(entry: Entry, facet: Facet): string[] {
  return facet === "license" ? entry.license.split(/ (?:OR|AND) /) : [entry[facet]];
}

/** The framework when it says more than the kind of app, as in "Tauri" instead of "Other". */
export function builtWithLabel({ runtime, framework }: Entry): string {
  const hasFramework = runtime !== "native" && runtime !== NO_BUILD;
  return (hasFramework && framework) || valueLabel("runtime", runtime);
}

/** Every choice of every facet, in display order. */
export function facetOptions(entries: readonly Entry[]): Record<Facet, Option[]> {
  const used = (facet: Facet) => new Set(entries.flatMap((entry) => facetValues(entry, facet)));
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
