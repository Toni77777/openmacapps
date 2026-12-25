import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkApp } from "../scripts/shared/check-app.mjs";
import { checkDirectory } from "../scripts/validate.mjs";

const complete = readFileSync(new URL("fixtures/complete.yaml", import.meta.url), "utf8");
const minimal = `name: Example App
description: Made-up app used only in tests.
category: notes
subcategory: markdown-editors
repository: https://github.com/example/example-app
install:
  - method: source
`;

const errorsFor = (text, file = "example-app.yaml") => checkApp(file, text).errors;

function edit(from, to) {
  assert.ok(complete.includes(from), `fixture has no "${from}"`);
  return complete.replace(from, to);
}

test("accepts a complete file", () => {
  assert.deepEqual(errorsFor(complete), []);
});

test("accepts a file with only the hand-written fields", () => {
  assert.deepEqual(errorsFor(minimal), []);
});

test("accepts null where a value is known to be absent", () => {
  assert.deepEqual(errorsFor(`${minimal}bundle: null\n`), []);
  assert.deepEqual(errorsFor(edit("license: MIT", "license: null")), []);
  assert.deepEqual(errorsFor(edit("framework: SwiftUI", "framework: null")), []);
  const noRelease = complete.replace(/last_release:\n.*\n.*\n/, "last_release: null\n");
  assert.notEqual(noRelease, complete);
  assert.deepEqual(errorsFor(noRelease), []);
});

const rejected = [
  ["a missing field", edit("\ncategory: tasks\n", "\n"), /required property 'category'/],
  ["an unknown field", `${complete}rating: 5\n`, /unknown field "rating"/],
  ["an unknown category", edit("category: tasks", "category: games"), /^category: must be one of notes/],
  ["a missing subcategory", edit("subcategory: planning\n", ""), /required property 'subcategory'/],
  ["a subcategory of another category", edit("subcategory: planning", "subcategory: terminals"), /^subcategory: must be one of planning, .* in tasks/],
  ["menu_bar other than true", edit("menu_bar: true", "menu_bar: false"), /^menu_bar:/],
  ["a repository outside GitHub", edit("https://github.com/example/", "https://gitlab.com/example/"), /^repository:/],
  ["a repository URL that ends in .git", edit("example/example-app\n", "example/example-app.git\n"), /^repository:/],
  ["a license without its source", edit(/license_url: .*blob.*\n/.exec(complete)[0], ""), /'?license_url'?/],
  ["a license that GitHub writes differently", edit("license: GPL-3.0 OR", "license: GPL-3.0-or-later OR"), /^license: must match/],
  ["a license read from a branch", edit("blob/0123456789abcdef0123456789abcdef01234567", "blob/main"), /^license_url: must match/],
  ["Homebrew without a cask", edit("    cask: example-app\n", ""), /install\.0: .*'cask'/],
  ["an unknown install method", edit("method: source", "method: appstore"), /install\.2/],
  ["an unquoted version", edit('"13.0"', "13.0"), /bundle\.min_macos: .*in quotes/],
  ["an unquoted date", edit('last_commit_at: "2026-01-30T08:15:00Z"', "last_commit_at: 2026-01-30T08:15:00Z"), /last_commit_at: .*in quotes/],
  ["a date that is not UTC", edit("2026-01-30T08:15:00Z", "2026-01-30T08:15:00+02:00"), /last_commit_at/],
  ["a partial github section", edit("  stars: 1234\n", ""), /github: .*'stars'/],
  ["bundle facts for a source-only app", `${minimal}${complete.slice(complete.indexOf("bundle:"))}`, /^bundle: must be null/],
  ["a repeated key", `${complete}name: Other\n`, /unique/],
  ["broken YAML", "name: [", /./],
  ["an empty file", "", /must be object/],
];

for (const [what, text, expected] of rejected) {
  test(`rejects ${what}`, () => {
    const errors = errorsFor(text);
    assert.ok(errors.some((error) => expected.test(error)), `got: ${JSON.stringify(errors)}`);
  });
}

test("rejects bad file names", () => {
  assert.match(errorsFor(complete, "Example App.yaml")[0], /file name/);
  assert.match(errorsFor(complete, "example-app.yml")[0], /extension/);
});

test("rejects two files with the same repository", () => {
  const directory = mkdtempSync(join(tmpdir(), "apps-"));
  try {
    writeFileSync(join(directory, "a.yaml"), minimal);
    writeFileSync(join(directory, "b.yaml"), minimal.replace("example/example-app", "Example/Example-App"));
    assert.deepEqual(checkDirectory(directory), {
      count: 2,
      problems: ["b.yaml: repository: already used by a.yaml"],
    });
  } finally {
    rmSync(directory, { recursive: true });
  }
});

test("rejects an empty directory", () => {
  const directory = mkdtempSync(join(tmpdir(), "apps-"));
  try {
    assert.equal(checkDirectory(directory).problems.length, 1);
  } finally {
    rmSync(directory, { recursive: true });
  }
});
