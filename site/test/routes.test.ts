import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_APPS_PATH, HOME_PATH, isSamePath, searchPath } from "../lib/routes.ts";

test("a missing slash at the end does not make another page", () => {
  assert.ok(isSamePath("/apps", ALL_APPS_PATH));
  assert.ok(isSamePath("/", HOME_PATH));
  assert.ok(!isSamePath("/apps/stats/", ALL_APPS_PATH));
});

test("a search can contain any character", () => {
  assert.equal(searchPath("A & B"), "/apps/?q=A+%26+B");
});
