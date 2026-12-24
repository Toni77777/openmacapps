import type { Entry } from "./catalogue.ts";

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
    entry.category === "menu-bar" &&
    entry.runtime === "native" &&
    entry.sizeBytes !== null &&
    entry.sizeBytes < SMALL_BYTES,
};

export const COLLECTIONS = [SMALL_MENU_BAR_APPS];

export interface Alternative {
  /** The paid app. */
  paid: string;
  /** The first open app that can replace it, in the order of the entries. */
  first: Entry;
  others: Entry[];
}

/** Paid apps that something in the catalogue can replace, by name. */
export function findAlternatives(entries: Entry[]): Alternative[] {
  const byPaidApp = new Map<string, Alternative>();
  for (const entry of entries) {
    for (const paid of entry.replaces) {
      const known = byPaidApp.get(paid);
      if (known) known.others.push(entry);
      else byPaidApp.set(paid, { paid, first: entry, others: [] });
    }
  }
  return [...byPaidApp.values()].sort((a, b) => a.paid.localeCompare(b.paid, "en"));
}
