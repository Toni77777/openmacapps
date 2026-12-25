import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { getApps } from "../lib/apps.ts";
import { isDarkIcon } from "../lib/icons.ts";

const catalogue = fileURLToPath(new URL("../../data/apps", import.meta.url));

test("every app in the list of dark icons has an icon", () => {
  const source = readFileSync(new URL("../lib/icons.ts", import.meta.url), "utf8");
  const listed = [...source.matchAll(/^ {2}"(.+)",$/gm)].map(([, id]) => id);
  const found = getApps(catalogue).filter(({ id, icon }) => icon && isDarkIcon(id));
  assert.deepEqual(found.map(({ id }) => id).sort(), listed.sort());
});
