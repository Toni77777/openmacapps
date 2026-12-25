import type { Entry } from "./entry.ts";

/** Other apps of the category, closest first: the same subcategory, then the rest. */
export function relatedEntries(
  app: Pick<Entry, "id" | "category" | "subcategory">,
  entries: readonly Entry[],
  limit: number,
): Entry[] {
  const others = entries.filter(({ id, category }) => category === app.category && id !== app.id);
  const isClose = (entry: Entry) => entry.subcategory === app.subcategory;
  return [...others.filter(isClose), ...others.filter((entry) => !isClose(entry))].slice(0, limit);
}
