import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatSize } from "../lib/format.ts";

test("formats dates in UTC", () => {
  assert.equal(formatDate("2026-01-31T23:59:59Z"), "31 Jan 2026");
});

test("formats sizes in decimal units", () => {
  assert.equal(formatSize(4_250_000), "4.3 MB");
  assert.equal(formatSize(12_345_678), "12 MB");
  assert.equal(formatSize(999_949_999), "1000 MB");
  assert.equal(formatSize(1_500_000_000), "1.5 GB");
});
