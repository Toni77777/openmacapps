import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { RateLimitError } from "../scripts/github/client.mjs";
import { syncDirectory, toGithubSection } from "../scripts/github/sync.mjs";
import { setSection } from "../scripts/shared/app-file.mjs";
import { checkApp } from "../scripts/shared/check-app.mjs";

const complete = readFileSync(new URL("fixtures/complete.yaml", import.meta.url), "utf8");
const now = new Date("2026-12-24T12:00:00.123Z");
const metadata = {
  fullName: "example/example-app",
  renamed: false,
  archived: false,
  stars: 7,
  license: "MIT",
  language: "Swift",
  lastCommitAt: "2026-12-01T10:00:00Z",
  lastRelease: { tag: "1.10", publishedAt: "2026-11-01T10:00:00Z" },
};
const app = (name) => `# Written by hand.
name: ${name}
description: Made-up app whose description is long enough that a YAML writer would like to fold it, which must not happen.
category: notes
subcategory: markdown-editors
repository: https://github.com/example/${name}
install:
  - method: source # no builds
`;

async function inDirectory(files, run) {
  const directory = mkdtempSync(join(tmpdir(), "sync-"));
  try {
    for (const [file, text] of Object.entries(files)) writeFileSync(join(directory, file), text);
    await run(directory, (file) => readFileSync(join(directory, file), "utf8"));
  } finally {
    rmSync(directory, { recursive: true });
  }
}

test("adds a valid section and keeps the hand-written text", () => {
  const updated = setSection(app("one"), "github", toGithubSection(metadata, now));
  assert.ok(updated.startsWith(app("one")));
  assert.deepEqual(checkApp("one.yaml", updated).errors, []);
  assert.deepEqual(checkApp("one.yaml", updated).app.github, {
    checked_at: "2026-12-24T12:00:00Z",
    license: "MIT",
    stars: 7,
    language: "Swift",
    last_commit_at: "2026-12-01T10:00:00Z",
    last_release: { tag: "1.10", published_at: "2026-11-01T10:00:00Z" },
    archived: false,
    status: "active",
  });
});

test("replaces an existing section in place and touches nothing else", () => {
  const updated = setSection(complete, "github", toGithubSection({ ...metadata, lastRelease: null }, now));
  const outside = (text) => text.replace(/^github:\n(?: .*\n)+/m, "");
  assert.equal(outside(updated), outside(complete));
  assert.deepEqual(checkApp("a.yaml", updated).errors, []);
  assert.equal(checkApp("a.yaml", updated).app.github.last_release, null);
});

test("a failed app keeps its file, the others are updated", async () => {
  await inDirectory({ "bad.yaml": app("bad"), "good.yaml": app("good") }, async (directory, read) => {
    const fetchMetadata = async (url) => {
      if (url.endsWith("/bad")) throw new Error("HTTP 404");
      return { ...metadata, renamed: true, fullName: "new/good" };
    };
    assert.deepEqual(await syncDirectory(directory, { fetchMetadata, now }), {
      updated: ["good.yaml"],
      renamed: ["good.yaml: repository is now https://github.com/new/good"],
      failed: ["bad.yaml: HTTP 404"],
    });
    assert.equal(read("bad.yaml"), app("bad"));
  });
});

test("data that breaks the schema is not written", async () => {
  await inDirectory({ "one.yaml": app("one") }, async (directory, read) => {
    const fetchMetadata = async () => ({ ...metadata, stars: -1 });
    const { failed } = await syncDirectory(directory, { fetchMetadata, now });
    assert.match(failed[0], /github\.stars/);
    assert.equal(read("one.yaml"), app("one"));
  });
});

test("a rate limit stops the run and reports the apps that were skipped", async () => {
  await inDirectory({ "a.yaml": app("a"), "b.yaml": app("b") }, async (directory) => {
    let calls = 0;
    const fetchMetadata = async () => {
      calls++;
      throw new RateLimitError("limit");
    };
    const { failed } = await syncDirectory(directory, { fetchMetadata, now });
    assert.equal(calls, 1);
    assert.deepEqual(failed, ["a.yaml: limit", "b.yaml: skipped, rate limit"]);
  });
});
