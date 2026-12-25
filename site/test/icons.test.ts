import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { getApps } from "../lib/apps.ts";
import { DARK_ICONS } from "../lib/icons.ts";

const catalogue = fileURLToPath(new URL("../../data/apps", import.meta.url));

test("every app in the list of dark icons has an icon", () => {
  const withIcon = new Set(getApps(catalogue).filter(({ icon }) => icon).map(({ id }) => id));
  assert.deepEqual([...DARK_ICONS].filter((id) => !withIcon.has(id)), []);
});
