import { getApps } from "./apps.ts";
import { type Entry, sortEntries, toEntry } from "./catalogue.ts";

/** The whole catalogue in display order. Reads files, so it only works while building. */
export function getEntries(): Entry[] {
  return sortEntries(getApps().map(toEntry));
}
