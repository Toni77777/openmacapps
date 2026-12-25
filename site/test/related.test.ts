import assert from "node:assert/strict";
import { test } from "node:test";
import { relatedEntries } from "../lib/related.ts";
import { makeEntry } from "../testing/make-entry.ts";

test("lists the same subcategory first, then the rest of the category", () => {
  const app = makeEntry("app");
  const entries = [
    makeEntry("far", { subcategory: "handwriting" }),
    app,
    makeEntry("near"),
    makeEntry("elsewhere", { category: "tasks" }),
  ];
  const ids = (limit: number) => relatedEntries(app, entries, limit).map(({ id }) => id);
  assert.deepEqual(ids(6), ["near", "far"]);
  assert.deepEqual(ids(1), ["near"]);
});
