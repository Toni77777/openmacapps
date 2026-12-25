import type { Entry } from "./entry.ts";

const COMPARED_APPS = 4;

export interface SizedApp {
  id: string;
  name: string;
  bytes: number;
}

/**
 * An app and the best known apps of its subcategory, smallest first.
 * Empty when there is nothing to compare: its size or the size of all the others is unknown.
 */
export function compareSizes(id: string, entries: readonly Entry[]): SizedApp[] {
  const app = entries.find((entry) => entry.id === id);
  if (!app || app.sizeBytes === null) return [];
  const others = entries
    .filter(
      (entry) =>
        entry.id !== id &&
        entry.sizeBytes !== null &&
        entry.category === app.category &&
        entry.subcategory === app.subcategory,
    )
    .slice(0, COMPARED_APPS);
  if (others.length === 0) return [];
  return [app, ...others]
    .map((entry) => ({ id: entry.id, name: entry.name, bytes: entry.sizeBytes ?? 0 }))
    .sort((a, b) => a.bytes - b.bytes);
}
