import { getApps } from "./apps.ts";
import { type Entry, sortEntries, toEntry } from "./entry.ts";

const readEntries = () => sortEntries(getApps().map(toEntry));

let built: readonly Entry[] | undefined;

/**
 * The whole catalogue in display order. Reads files, so it only works while building.
 * Every page needs it, so a build reads the files once. "next dev" reads them each time, to show
 * changes to the data.
 */
export function getEntries(): readonly Entry[] {
  if (process.env.NODE_ENV !== "production") return readEntries();
  return (built ??= readEntries());
}
