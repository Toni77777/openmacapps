import assert from "node:assert/strict";
import { test } from "node:test";
import { OLD_AFTER_DAYS, QUIET_AFTER_DAYS, projectStatus } from "../scripts/github/status.mjs";

const now = new Date("2026-12-24T00:00:00Z");
const daysAgo = (days) => new Date(now.getTime() - days * 86_400_000).toISOString();
const status = (input) => projectStatus({ archived: false, lastReleaseAt: null, ...input }, now);

test("status changes right after each limit", () => {
  assert.equal(status({ lastCommitAt: daysAgo(QUIET_AFTER_DAYS) }), "active");
  assert.equal(status({ lastCommitAt: daysAgo(QUIET_AFTER_DAYS + 1) }), "quiet");
  assert.equal(status({ lastCommitAt: daysAgo(OLD_AFTER_DAYS) }), "quiet");
  assert.equal(status({ lastCommitAt: daysAgo(OLD_AFTER_DAYS + 1) }), "inactive");
});

test("the newer of commit and release tells whether the project is quiet", () => {
  assert.equal(status({ lastCommitAt: daysAgo(900), lastReleaseAt: daysAgo(10) }), "active");
  assert.equal(status({ lastCommitAt: daysAgo(900), lastReleaseAt: daysAgo(300) }), "quiet");
  assert.equal(status({ lastCommitAt: daysAgo(300), lastReleaseAt: daysAgo(900) }), "quiet");
});

test("recent commits don't hide an old release", () => {
  const lastCommitAt = daysAgo(1);
  assert.equal(status({ lastCommitAt, lastReleaseAt: daysAgo(OLD_AFTER_DAYS) }), "active");
  assert.equal(status({ lastCommitAt, lastReleaseAt: daysAgo(OLD_AFTER_DAYS + 1) }), "old-release");
});

test("a project without releases is judged by its commits", () => {
  assert.equal(status({ lastCommitAt: daysAgo(1), lastReleaseAt: null }), "active");
});

test("an archived repository is inactive even with recent commits", () => {
  assert.equal(status({ archived: true, lastCommitAt: daysAgo(1) }), "inactive");
});

test("an unreadable date is an error, not a status", () => {
  assert.throws(() => status({ lastCommitAt: "yesterday" }), /Invalid/);
  assert.throws(() => status({ lastCommitAt: daysAgo(1), lastReleaseAt: "soon" }), /Invalid/);
});
