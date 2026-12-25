import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { findContent } from "../scripts/images/content.mjs";
import { convert } from "../scripts/screenshots/add.mjs";
import { setSection } from "../scripts/shared/app-file.mjs";
import { checkApp } from "../scripts/shared/check-app.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("findContent ignores what is nearly transparent", () => {
  const alpha = [
    [0, 90, 90, 0],
    [90, 255, 255, 90],
    [0, 90, 90, 0],
  ].flat();
  assert.deepEqual(findContent(alpha, 4, 3), { left: 1, top: 1, width: 2, height: 1 });
});

test("findContent keeps an image that is opaque, or empty, as it is", () => {
  assert.equal(findContent([255, 255, 255, 255], 2, 2), null);
  assert.equal(findContent([0, 0, 0, 0], 2, 2), null);
});

test("convert cuts off the shadow and limits the size", async () => {
  const window = await sharp({
    create: { width: 2000, height: 1000, channels: 4, background: "#ffffff" },
  })
    .extend({ top: 50, bottom: 50, left: 50, right: 50, background: { r: 0, g: 0, b: 0, alpha: 0.2 } })
    .png()
    .toBuffer();
  const { data, width, height } = await convert(window);
  assert.deepEqual([width, height], [1400, 700]);
  assert.equal((await sharp(data).metadata()).format, "webp");
});

test("convert does not enlarge a small image", async () => {
  const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: "red" } })
    .jpeg()
    .toBuffer();
  const { width, height } = await convert(small);
  assert.deepEqual([width, height], [300, 200]);
});

test("setSection keeps comments and passes validation", () => {
  const text = readFileSync(join(root, "test/fixtures/complete.yaml"), "utf8");
  const screenshots = {
    commit: "0123456789abcdef0123456789abcdef01234567",
    license: "MIT",
    files: [{ path: "docs/a.png", width: 10, height: 20 }],
  };
  const { app, errors } = checkApp("complete.yaml", setSection(`# note\n${text}`, "screenshots", screenshots));
  assert.deepEqual(errors, []);
  assert.deepEqual(app.screenshots, screenshots);
});

test("every listed screenshot has its image and license, and nothing else is stored", async () => {
  const apps = join(root, "data/apps");
  const images = join(root, "site/public/screenshots");
  const expected = new Set();
  for (const file of readdirSync(apps)) {
    const { app } = checkApp(file, readFileSync(join(apps, file), "utf8"));
    if (!app.screenshots) continue;
    const id = basename(file, ".yaml");
    expected.add(id);
    const names = [...app.screenshots.files.keys()].map((index) => `${index + 1}.webp`);
    assert.deepEqual(readdirSync(join(images, id)).sort(), [...names, "LICENSE.txt"].sort(), id);
    for (const [index, { width, height }] of app.screenshots.files.entries()) {
      const metadata = await sharp(join(images, id, names[index])).metadata();
      assert.deepEqual([metadata.width, metadata.height], [width, height], `${id}/${names[index]}`);
    }
  }
  const stored = existsSync(images) ? readdirSync(images) : [];
  assert.deepEqual(stored.sort(), [...expected].sort());
});
