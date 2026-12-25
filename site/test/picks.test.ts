import assert from "node:assert/strict";
import { test } from "node:test";
import type { Entry } from "../lib/catalogue.ts";
import { CATEGORIES } from "../lib/categories.ts";
import { appGlyph } from "../lib/glyphs.ts";
import { findAlternatives, findPopular, SMALL_MENU_BAR_APPS } from "../lib/picks.ts";

function entry(id: string, values: Partial<Entry> = {}): Entry {
  return {
    id,
    name: id,
    description: "",
    hasIcon: false,
    alternativeTo: [],
    stars: null,
    sizeBytes: null,
    framework: null,
    category: "system",
    subcategory: "displays",
    isMenuBarApp: true,
    runtime: "native",
    license: "MIT",
    status: "active",
    ...values,
  };
}

test("groups open source apps by the product they are an alternative to", () => {
  const alternatives = findAlternatives([
    entry("one", { alternativeTo: ["Product B"] }),
    entry("two", { alternativeTo: ["Product B", "Product A"] }),
    entry("three"),
  ]);
  assert.deepEqual(
    alternatives.map(({ product, first, others }) => [product, first.id, others.map(({ id }) => id)]),
    [
      ["Product A", "two", []],
      ["Product B", "one", ["two"]],
    ],
  );
});

test("small menu bar apps need a measured size below the limit", () => {
  const includes = (values: Partial<Entry>) => SMALL_MENU_BAR_APPS.includes(entry("app", values));
  assert.equal(includes({ sizeBytes: 9_999_999 }), true);
  assert.equal(includes({ sizeBytes: 10_000_000 }), false);
  assert.equal(includes({ sizeBytes: null }), false);
  assert.equal(includes({ sizeBytes: 1, runtime: "electron" }), false);
  assert.equal(includes({ sizeBytes: 1, isMenuBarApp: false }), false);
});

test("an app without its own icon gets the icon of its category", () => {
  const [glyph, tone] = appGlyph("constructor", "notes");
  assert.equal(glyph, CATEGORIES.notes.glyph);
  assert.equal(Number.isInteger(tone), true);
  assert.deepEqual(appGlyph("constructor", "notes"), [glyph, tone]);
});

test("lists popular apps only when their release was inspected", () => {
  const popular = findPopular(
    [
      entry("unchecked"),
      entry("first", { sizeBytes: 5_000_000 }),
      entry("second", { sizeBytes: 6_000_000 }),
      entry("third", { sizeBytes: 7_000_000 }),
    ],
    2,
  );
  assert.deepEqual(
    popular.map(({ id }) => id),
    ["first", "second"],
  );
});
