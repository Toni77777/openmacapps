import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { listAppIds, openSection, toTimestamp } from "../scripts/shared/app-file.mjs";

const complete = readFileSync(new URL("fixtures/complete.yaml", import.meta.url), "utf8");

function inDirectory(files, run) {
  const directory = mkdtempSync(join(tmpdir(), "app-file-"));
  try {
    for (const [file, text] of Object.entries(files)) writeFileSync(join(directory, file), text);
    run(directory);
  } finally {
    rmSync(directory, { recursive: true });
  }
}

test("lists the ids of the app files in order", () => {
  inDirectory({ "b.yaml": "", "a.yaml": "", ".DS_Store": "" }, (directory) => {
    assert.deepEqual(listAppIds(directory), ["a", "b"]);
  });
});

test("writes times in UTC without milliseconds", () => {
  assert.equal(toTimestamp(new Date("2026-12-24T12:00:00.123Z")), "2026-12-24T12:00:00Z");
});

test("replaces a section that no longer matches the schema", () => {
  const outdated = complete.replace("  stars: 1234\n", "");
  assert.notEqual(outdated, complete);
  inDirectory({ "app.yaml": outdated }, (directory) => {
    const { app, current, save } = openSection("app", "github", directory);
    assert.equal(app.github, undefined);
    assert.equal(current.license, "MIT");
    save({ ...current, stars: 1234 });
    assert.equal(openSection("app", "github", directory).current.stars, 1234);
  });
});

test("does not open a file with a mistake elsewhere, and does not write one", () => {
  const broken = complete.replace("category: tasks", "category: games");
  inDirectory({ "app.yaml": complete, "broken.yaml": broken }, (directory) => {
    assert.throws(() => openSection("broken", "github", directory), /category/);
    const { current, save } = openSection("app", "github", directory);
    assert.throws(() => save({ ...current, stars: -1 }), /github\.stars/);
    assert.equal(readFileSync(join(directory, "app.yaml"), "utf8"), complete);
  });
});
