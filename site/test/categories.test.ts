import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CATEGORIES } from "../lib/categories.ts";
import { readCategories } from "../lib/subcategories.ts";

const file = fileURLToPath(new URL("../../data/categories.yaml", import.meta.url));

test("the menu has the categories of the data, in the same order", () => {
  assert.deepEqual(
    Object.entries(CATEGORIES).map(([id, { label }]) => [id, label]),
    readCategories(file).map(({ id, name }) => [id, name]),
  );
});
