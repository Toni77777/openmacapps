import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORIES } from "../lib/categories.ts";
import type { Entry } from "../lib/entry.ts";
import { appGlyph } from "../lib/glyphs.ts";
import { findAlternatives, findPopular, SMALL_MENU_BAR_APPS } from "../lib/picks.ts";
import { makeEntry } from "../testing/make-entry.ts";

test("groups open source apps by the product they are an alternative to", () => {
  const alternatives = findAlternatives([
    makeEntry("one", { alternativeTo: ["Product B"] }),
    makeEntry("two", { alternativeTo: ["Product B", "Product A"] }),
    makeEntry("three"),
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
  const includes = (values: Partial<Entry>) => SMALL_MENU_BAR_APPS.includes(makeEntry("app", { isMenuBarApp: true, ...values }));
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
      makeEntry("unchecked"),
      makeEntry("first", { sizeBytes: 5_000_000 }),
      makeEntry("second", { sizeBytes: 6_000_000 }),
      makeEntry("third", { sizeBytes: 7_000_000 }),
    ],
    2,
  );
  assert.deepEqual(
    popular.map(({ id }) => id),
    ["first", "second"],
  );
});
