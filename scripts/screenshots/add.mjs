// Copies screenshots of an app from its repository to the site and writes the "screenshots"
// section of its data file. It replaces the screenshots that the app already has.
// Usage: node scripts/screenshots/add.mjs --license <SPDX id> [--credit <holder>]
//          [--license-file <path>] <app id> <path in the repository> ...
// Read the rules in CONTRIBUTING.md first: the license has to cover the images.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { findContent, openApp, openRepository } from "../repository.mjs";

const imagesDirectory = fileURLToPath(new URL("../../site/public/screenshots", import.meta.url));

/** Twice the size at which the site shows them, for high resolution displays. */
const MAX_SIDE = 1400;

/** Cuts off the shadow, makes the image smaller if needed and converts it to WebP. */
export async function convert(source) {
  let image = sharp(source).rotate();
  if ((await sharp(source).metadata()).hasAlpha) {
    const { data, info } = await image
      .clone()
      .extractChannel("alpha")
      .raw()
      .toBuffer({ resolveWithObject: true });
    const content = findContent(data, info.width, info.height);
    // sharp applies one crop per pipeline before resizing, so start again from the pixels.
    if (content) image = sharp(await image.png().toBuffer()).extract(content);
  }
  const { data, info } = await image
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function addScreenshots(id, paths, { license, credit, licenseFile }) {
  const { app, save } = openApp(id);
  const temporary = mkdtempSync(join(tmpdir(), "screenshots-"));
  try {
    const repository = openRepository(app.repository, join(temporary, "repository"));
    const licenseText = repository.readLicense(licenseFile);
    const images = [];
    for (const path of paths) images.push(await convert(repository.read(path)));

    // Checks the values, so it goes before the changes to the images.
    save("screenshots", {
      commit: repository.commit,
      license,
      ...(credit && { credit }),
      files: images.map(({ width, height }, index) => ({ path: paths[index], width, height })),
    });

    const directory = join(imagesDirectory, id);
    rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory, { recursive: true });
    images.forEach(({ data }, index) => writeFileSync(join(directory, `${index + 1}.webp`), data));
    writeFileSync(join(directory, "LICENSE.txt"), licenseText);
    return images.length;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    options: {
      license: { type: "string" },
      credit: { type: "string" },
      "license-file": { type: "string" },
    },
    allowPositionals: true,
  });
  const [id, ...paths] = positionals;
  if (!values.license || paths.length === 0) {
    console.error(
      "Usage: npm run add:screenshots -- --license <SPDX id> [--credit <holder>] [--license-file <path>] <app id> <path> ...",
    );
    process.exit(1);
  }
  const count = await addScreenshots(id, paths, {
    license: values.license,
    credit: values.credit,
    licenseFile: values["license-file"],
  });
  console.log(`${id}: ${count} screenshot(s) added.`);
}
