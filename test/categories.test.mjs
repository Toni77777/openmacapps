import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const categories = parse(read("data/categories.yaml"));
const ids = categories.map((category) => category.id);

test("the schema offers the same categories", () => {
  assert.deepEqual(JSON.parse(read("schema/app.schema.json")).properties.category.enum, ids);
});

test("the issue form offers the same categories", () => {
  const form = parse(read(".github/ISSUE_TEMPLATE/add-app.yml"));
  assert.deepEqual(form.body.find((field) => field.id === "category").attributes.options, ids);
});

test("CONTRIBUTING.md describes the same categories", () => {
  const guide = read("CONTRIBUTING.md");
  for (const { id, description } of categories) {
    assert.ok(guide.includes(`| \`${id}\` | ${description} |`), id);
  }
});

test("every subcategory has an app, and ids are not repeated", () => {
  const used = new Set(
    readdirSync(new URL("../data/apps", import.meta.url)).map((file) => {
      const { category, subcategory } = parse(read(`data/apps/${file}`));
      return `${category}/${subcategory}`;
    }),
  );
  const listed = categories.flatMap(({ id, subcategories }) =>
    subcategories.map((subcategory) => `${id}/${subcategory.id}`),
  );
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...used].sort(), listed.sort());
});
