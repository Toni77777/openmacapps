import assert from "node:assert/strict";
import { test } from "node:test";
import { facetOptions } from "../lib/facets.ts";
import {
  countValues,
  filterEntries,
  LIGHT_BYTES,
  NO_FILTERS,
  parseFilters,
  serializeFilters,
} from "../lib/filters.ts";
import { makeEntry } from "../testing/make-entry.ts";

const entries = [
  makeEntry("Alpha", { description: "Takes notes", alternativeTo: ["Notes Pro"] }),
  makeEntry("Beta", { runtime: "electron", license: "unknown" }),
  makeEntry("Gamma", { category: "tasks", license: "GPL-3.0", status: "quiet", runtime: "unchecked" }),
];
const options = facetOptions(entries);
const ids = (filters: Partial<typeof NO_FILTERS>) =>
  filterEntries(entries, { ...NO_FILTERS, ...filters }).map(({ id }) => id);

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
  assert.deepEqual(values("status"), ["active", "old-release", "quiet", "inactive"]);
});

test("native and light needs a native app with a known size below the limit", () => {
  const apps = [
    makeEntry("light", { sizeBytes: LIGHT_BYTES - 1 }),
    makeEntry("at the limit", { sizeBytes: LIGHT_BYTES }),
    makeEntry("unknown size", { sizeBytes: null }),
    makeEntry("electron", { sizeBytes: 1, runtime: "electron" }),
    makeEntry("other", { sizeBytes: 1, runtime: "other" }),
    makeEntry("unchecked", { runtime: "unchecked" }),
    makeEntry("no build", { runtime: "no-build" }),
  ];
  const filters = { ...NO_FILTERS, light: true };
  assert.deepEqual(filterEntries(apps, filters).map(({ id }) => id), ["light"]);
  assert.deepEqual(Object.fromEntries(countValues(apps, filters, "runtime")), { native: 1 });
});

test("filters survive a round trip through the URL", () => {
  const filters = {
    ...NO_FILTERS,
    query: "a & b",
    light: true,
    runtime: ["native", "electron"],
    status: ["old-release"],
  };
  assert.deepEqual(parseFilters(serializeFilters(filters), options), filters);
  assert.equal(serializeFilters(NO_FILTERS), "");
});

test("ignores values in the URL that are not on offer", () => {
  assert.deepEqual(parseFilters("?license=Nope&license=MIT&other=1", options), {
    ...NO_FILTERS,
    license: ["MIT"],
  });
});

test("ignores a facet that the page does not offer", () => {
  const filters = parseFilters("?category=tasks&license=MIT", options, ["license", "status"]);
  assert.deepEqual(filters, { ...NO_FILTERS, license: ["MIT"] });
});

test("finds an app with two licenses by either of them", () => {
  const dual = [...entries, makeEntry("Delta", { license: "GPL-3.0 OR MPL-2.0" })];
  const find = (license: string) =>
    filterEntries(dual, { ...NO_FILTERS, license: [license] }).map(({ id }) => id);
  assert.deepEqual(find("GPL-3.0"), ["Gamma", "Delta"]);
  assert.deepEqual(find("MPL-2.0"), ["Delta"]);
  assert.equal(countValues(dual, NO_FILTERS, "license").get("GPL-3.0"), 2);
  const offered = facetOptions(dual).license.map(({ value }) => value);
  assert.deepEqual(offered, ["GPL-3.0", "MIT", "MPL-2.0", "unknown"]);
});
