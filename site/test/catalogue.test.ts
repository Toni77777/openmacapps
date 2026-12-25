import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countValues,
  type Entry,
  facetOptions,
  filterEntries,
  NO_FILTERS,
  parseFilters,
  serializeFilters,
  sortEntries,
  toEntry,
} from "../lib/catalogue.ts";
import type { App } from "../lib/types.ts";

function entry(id: string, values: Partial<Entry> = {}): Entry {
  return {
    id,
    name: id,
    description: "",
    hasIcon: false,
    alternativeTo: [],
    stars: 0,
    sizeBytes: null,
    framework: null,
    category: "notes",
    subcategory: "knowledge-bases",
    isMenuBarApp: false,
    runtime: "native",
    license: "MIT",
    status: "active",
    ...values,
  };
}

const entries = [
  entry("Alpha", { description: "Takes notes", alternativeTo: ["Notes Pro"] }),
  entry("Beta", { runtime: "electron", license: "unknown" }),
  entry("Gamma", { category: "tasks", license: "GPL-3.0", status: "slow", runtime: "unchecked" }),
];
const options = facetOptions(entries);
const ids = (filters: Partial<typeof NO_FILTERS>) =>
  filterEntries(entries, { ...NO_FILTERS, ...filters }).map(({ id }) => id);

const app: App = {
  id: "app",
  name: "App",
  description: "An app for tests.",
  category: "notes",
  subcategory: "knowledge-bases",
  repository: "https://github.com/example/app",
  install: [{ method: "source" }],
};

test("tells apart facts that are missing, unknown and not applicable", () => {
  assert.equal(toEntry(app).runtime, "unchecked");
  assert.equal(toEntry({ ...app, bundle: null }).runtime, "no-build");
  assert.equal(toEntry(app).license, "unchecked");
  assert.equal(toEntry(app).hasIcon, false);
  const github = {
    checked_at: "2026-01-31T12:00:00Z",
    license: null,
    stars: 1,
    language: null,
    last_commit_at: "2026-01-31T12:00:00Z",
    last_release: null,
    archived: false,
    status: "active" as const,
  };
  assert.equal(toEntry({ ...app, github }).license, "unknown");
});

test("search needs every word and covers alternatives and categories", () => {
  assert.deepEqual(ids({ query: "" }), ["Alpha", "Beta", "Gamma"]);
  assert.deepEqual(ids({ query: " pro NOTES " }), ["Alpha"]);
  assert.deepEqual(ids({ query: "task" }), ["Gamma"]);
  assert.deepEqual(ids({ query: "alpha beta" }), []);
});

test("choices widen a facet, facets narrow the result", () => {
  assert.deepEqual(ids({ license: ["MIT", "unknown"] }), ["Alpha", "Beta"]);
  assert.deepEqual(ids({ license: ["MIT", "unknown"], runtime: ["electron"] }), ["Beta"]);
});

test("counts ignore the facet they belong to", () => {
  const filters = { ...NO_FILTERS, runtime: ["native"] };
  assert.deepEqual(Object.fromEntries(countValues(entries, filters, "runtime")), {
    native: 1,
    electron: 1,
    unchecked: 1,
  });
  assert.deepEqual(Object.fromEntries(countValues(entries, filters, "license")), { MIT: 1 });
});

test("offers choices for missing facts only when some are missing", () => {
  const values = (facet: keyof typeof options) => options[facet].map(({ value }) => value);
  assert.deepEqual(values("license"), ["GPL-3.0", "MIT", "unknown"]);
  assert.deepEqual(values("runtime"), ["native", "electron", "other", "unchecked"]);
  assert.deepEqual(values("status"), ["active", "slow", "abandoned"]);
});

test("filters survive a round trip through the URL", () => {
  const filters = { ...NO_FILTERS, query: "a & b", runtime: ["native", "electron"], status: ["slow"] };
  assert.deepEqual(parseFilters(serializeFilters(filters), options), filters);
  assert.equal(serializeFilters(NO_FILTERS), "");
});

test("ignores values in the URL that are not on offer", () => {
  assert.deepEqual(parseFilters("?license=Nope&license=MIT&other=1", options), {
    ...NO_FILTERS,
    license: ["MIT"],
  });
});

test("sorts by stars, then by name, with missing data last", () => {
  const sorted = sortEntries([
    entry("c", { stars: null }),
    entry("b", { stars: 0 }),
    entry("a", { stars: 0 }),
    entry("d", { stars: 5 }),
  ]);
  assert.deepEqual(sorted.map(({ id }) => id), ["d", "a", "b", "c"]);
});
