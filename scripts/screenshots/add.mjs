// Copies screenshots of an app from its repository to the site and writes the "screenshots"
// section of its data file. It replaces the screenshots that the app already has.
// Usage: node scripts/screenshots/add.mjs --license <SPDX id> [--credit <holder>]
//          [--license-file <path>] <app id> <path in the repository> ...
// Read the rules in CONTRIBUTING.md first: the license has to cover the images.
import { parseArgs } from "node:util";
import sharp from "sharp";
import { findContent } from "../images/content.mjs";
import { importImages } from "../images/import.mjs";
import { isMainModule } from "../shared/cli.mjs";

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

function addScreenshots(id, paths, { license, credit, licenseFile }) {
  return importImages({
    id,
    section: "screenshots",
    folder: "screenshots",
    licenseFile,
    async convert({ commit, read }) {
      const images = [];
      for (const path of paths) images.push({ path, ...(await convert(read(path))) });
      return {
        value: {
          commit,
          license,
          ...(credit && { credit }),
          files: images.map(({ path, width, height }) => ({ path, width, height })),
        },
        files: Object.fromEntries(images.map(({ data }, index) => [`${index + 1}.webp`, data])),
      };
    },
  });
}

if (isMainModule(import.meta.url)) {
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
  await addScreenshots(id, paths, {
    license: values.license,
    credit: values.credit,
    licenseFile: values["license-file"],
  });
  console.log(`${id}: ${paths.length} screenshot(s) added.`);
}
