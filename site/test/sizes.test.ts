import assert from "node:assert/strict";
import { test } from "node:test";
import { type Entry, toEntry } from "../lib/catalogue.ts";
import { compareSizes } from "../lib/sizes.ts";

function entry(id: string, sizeBytes: number | null, subcategory = "markdown-editors"): Entry {
  const app = toEntry({
    id,
    name: id.toUpperCase(),
    description: "Does something useful.",
    category: "notes",
    subcategory,
    repository: `https://github.com/example/${id}`,
    install: [{ method: "source" }],
  });
  return { ...app, sizeBytes };
}

test("compares an app with its subcategory, smallest first", () => {
  const entries = [entry("a", 300), entry("b", 100), entry("c", null), entry("d", 50, "other")];
  assert.deepEqual(compareSizes("a", entries), [
    { id: "b", name: "B", bytes: 100 },
    { id: "a", name: "A", bytes: 300 },
  ]);
});

test("takes the first four others and always keeps the app itself", () => {
  const entries = [1, 2, 3, 4, 5, 6].map((size) => entry(`app-${size}`, size));
  const ids = compareSizes("app-6", entries).map(({ id }) => id);
  assert.deepEqual(ids, ["app-1", "app-2", "app-3", "app-4", "app-6"]);
});

test("is empty without anything to compare", () => {
  assert.deepEqual(compareSizes("a", [entry("a", null), entry("b", 1)]), []);
  assert.deepEqual(compareSizes("a", [entry("a", 1), entry("b", null)]), []);
  assert.deepEqual(compareSizes("missing", [entry("a", 1)]), []);
});
