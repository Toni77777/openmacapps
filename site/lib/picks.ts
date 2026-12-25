import type { Entry } from "./entry.ts";

/** A hand-written theme whose apps follow from the checked facts. */
export interface Collection {
  id: string;
  title: string;
  description: string;
  includes: (entry: Entry) => boolean;
}

const SMALL_BYTES = 10e6;

export const SMALL_MENU_BAR_APPS: Collection = {
  id: "small-menu-bar-apps",
  title: "Small apps for the menu bar",
  description: "Native menu bar apps that take up less than 10 MB.",
  includes: (entry) =>
    entry.isMenuBarApp &&
    entry.runtime === "native" &&
    entry.sizeBytes !== null &&
    entry.sizeBytes < SMALL_BYTES,
};

export const COLLECTIONS = [SMALL_MENU_BAR_APPS];

/** The most popular apps whose release was inspected, so that a short list shows real facts. */
export function findPopular(entries: readonly Entry[], limit: number): Entry[] {
  return entries.filter(({ sizeBytes }) => sizeBytes !== null).slice(0, limit);
}

export interface Alternative {
  /** The closed source product. */
  product: string;
  /** The first open source app that does a similar job, in the order of the entries. */
  first: Entry;
  others: Entry[];
}

/** Closed source products that something in the catalogue is an alternative to, by name. */
export function findAlternatives(entries: readonly Entry[]): Alternative[] {
  const byProduct = new Map<string, Alternative>();
  for (const entry of entries) {
    for (const product of entry.alternativeTo) {
      const known = byProduct.get(product);
      if (known) known.others.push(entry);
      else byProduct.set(product, { product, first: entry, others: [] });
    }
  }
  return [...byProduct.values()].sort((a, b) => a.product.localeCompare(b.product, "en"));
}
