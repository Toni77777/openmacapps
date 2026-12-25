import type { Entry } from "../lib/entry.ts";

/** An app for tests, with only the given facts. */
export function makeEntry(id: string, facts: Partial<Entry> = {}): Entry {
  return {
    id,
    name: id,
    description: "",
    hasIcon: false,
    alternativeTo: [],
    stars: null,
    sizeBytes: null,
    framework: null,
    category: "notes",
    subcategory: "markdown-editors",
    isMenuBarApp: false,
    runtime: "native",
    license: "MIT",
    status: "active",
    ...facts,
  };
}
