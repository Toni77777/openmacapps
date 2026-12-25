import assert from "node:assert/strict";
import { test } from "node:test";
import { sortEntries, toEntry } from "../lib/entry.ts";
import type { App } from "../lib/types.ts";
import { makeEntry } from "../testing/make-entry.ts";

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
  assert.equal(toEntry({ ...app, github, license: "GPL-3.0" }).license, "GPL-3.0");
});

test("sorts by stars, then by name, with missing data last", () => {
  const sorted = sortEntries([
    makeEntry("c", { stars: null }),
    makeEntry("b", { stars: 0 }),
    makeEntry("a", { stars: 0 }),
    makeEntry("d", { stars: 5 }),
  ]);
  assert.deepEqual(sorted.map(({ id }) => id), ["d", "a", "b", "c"]);
});
