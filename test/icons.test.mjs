import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { convert, readIcns } from "../scripts/icons/add.mjs";
import { findContent } from "../scripts/images/content.mjs";
import { checkApp } from "../scripts/shared/check-app.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

const square = (size, margin = 0) =>
  sharp({ create: { width: size, height: size, channels: 4, background: "#ff0000" } })
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: "#0000" })
    .png()
    .toBuffer();

function icns(...images) {
  const entries = images.map(([type, data]) => {
    const header = Buffer.from(`${type}....`, "latin1");
    header.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([header, data]);
  });
  return Buffer.concat([Buffer.from("icns....", "latin1"), ...entries]);
}

async function contentOf(image) {
  const alpha = sharp(image).extractChannel("alpha").raw();
  const { data, info } = await alpha.toBuffer({ resolveWithObject: true });
  return { size: info.width, ...findContent(data, info.width, info.height) };
}

test("readIcns returns the largest PNG and skips other formats", async () => {
  const [small, large] = [await square(16), await square(64)];
  const file = icns(["is32", Buffer.alloc(100)], ["ic11", small], ["ic07", large]);
  assert.deepEqual(readIcns(file), large);
  assert.throws(() => readIcns(icns(["is32", Buffer.alloc(100)])), /no PNG/);
});

test("convert gives icons with and without a margin the same size", async () => {
  for (const source of [await square(1000), await square(800, 300)]) {
    const { large, small } = await convert(source);
    const { size, width, height, left, top } = await contentOf(large);
    assert.equal(size, 512);
    for (const side of [width, height]) assert.ok(Math.abs(side - 512 * 0.88) <= 2, `${side}`);
    for (const margin of [left, top]) assert.ok(Math.abs(margin - 512 * 0.06) <= 2, `${margin}`);
    assert.equal((await contentOf(small)).size, 224);
  }
});

test("convert draws a small SVG image at full size but does not enlarge a small PNG", async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16"/></svg>';
  assert.equal((await contentOf((await convert(Buffer.from(svg))).large)).size, 512);
  assert.equal((await contentOf((await convert(await square(88))).large)).size, 100);
});

test("every listed icon has its files, and nothing else is stored", () => {
  const apps = join(root, "data/apps");
  const images = join(root, "site/public/icons");
  const expected = [];
  for (const file of readdirSync(apps)) {
    const { app } = checkApp(file, readFileSync(join(apps, file), "utf8"));
    if (!app.icon) continue;
    const id = basename(file, ".yaml");
    expected.push(id);
    const names = ["large.webp", "small.webp", ...(app.icon.license_url ? [] : ["LICENSE.txt"])];
    assert.deepEqual(readdirSync(join(images, id)).sort(), names.sort(), id);
  }
  const stored = existsSync(images) ? readdirSync(images) : [];
  assert.deepEqual(stored.sort(), expected.sort());
});
