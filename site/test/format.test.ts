import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAge, formatDate, formatSize } from "../lib/format.ts";

test("formats dates in UTC", () => {
  assert.equal(formatDate("2026-01-31T23:59:59Z"), "31 Jan 2026");
});

test("formats sizes in decimal units", () => {
  assert.equal(formatSize(4_250_000), "4.3 MB");
  assert.equal(formatSize(12_345_678), "12 MB");
  assert.equal(formatSize(999_949_999), "1000 MB");
  assert.equal(formatSize(1_500_000_000), "1.5 GB");
});

test("formats ages in the largest unit that fits", () => {
  const age = (iso: string) => formatAge(iso, "2026-12-25T12:00:00Z");
  assert.equal(age("2026-12-25T13:00:00Z"), "Today");
  assert.equal(age("2026-12-24T12:00:00Z"), "1 day ago");
  assert.equal(age("2026-10-27T12:00:00Z"), "59 days ago");
  assert.equal(age("2026-10-26T12:00:00Z"), "1 month ago");
  assert.equal(age("2024-12-26T12:00:00Z"), "23 months ago");
  assert.equal(age("2024-12-25T12:00:00Z"), "2 years ago");
  assert.equal(age("2020-06-01T12:00:00Z"), "6 years ago");
});
