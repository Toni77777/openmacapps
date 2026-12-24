import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { getApp, getApps } from "../lib/apps.ts";
import { toEntry } from "../lib/catalogue.ts";

const fixtures = fileURLToPath(new URL("../../test/fixtures", import.meta.url));
const catalogue = fileURLToPath(new URL("../../data/apps", import.meta.url));

test("reads an app file and takes the id from its name", () => {
  const app = getApp("complete", fixtures);
  assert.equal(app.id, "complete");
  assert.equal(app.name, "Example App");
  assert.equal(app.bundle?.min_macos, "13.0");
});

test("every app in the catalogue can be shown", () => {
  const entries = getApps(catalogue).map(toEntry);
  assert.ok(entries.length > 0);
  for (const entry of entries) assert.ok(entry.id && entry.name && entry.category);
});
