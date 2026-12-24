import assert from "node:assert/strict";
import { test } from "node:test";
import { ACTIVE_MAX_DAYS, SLOW_MAX_DAYS, projectStatus } from "../scripts/github/status.mjs";

const now = new Date("2026-12-24T00:00:00Z");
const daysAgo = (days) => new Date(now.getTime() - days * 86_400_000).toISOString();
const status = (input) => projectStatus({ archived: false, lastReleaseAt: null, ...input }, now);

test("status changes right after each limit", () => {
  assert.equal(status({ lastCommitAt: daysAgo(ACTIVE_MAX_DAYS) }), "active");
  assert.equal(status({ lastCommitAt: daysAgo(ACTIVE_MAX_DAYS + 1) }), "slow");
  assert.equal(status({ lastCommitAt: daysAgo(SLOW_MAX_DAYS) }), "slow");
  assert.equal(status({ lastCommitAt: daysAgo(SLOW_MAX_DAYS + 1) }), "abandoned");
});

test("the newer of commit and release counts", () => {
  assert.equal(status({ lastCommitAt: daysAgo(900), lastReleaseAt: daysAgo(10) }), "active");
  assert.equal(status({ lastCommitAt: daysAgo(10), lastReleaseAt: daysAgo(900) }), "active");
});

test("an archived repository is abandoned even with recent commits", () => {
  assert.equal(status({ archived: true, lastCommitAt: daysAgo(1) }), "abandoned");
});

test("an unreadable date is an error, not a status", () => {
  assert.throws(() => status({ lastCommitAt: "yesterday" }), /Invalid/);
});
