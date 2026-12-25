// Copies screenshots of an app from its repository to the site and writes the "screenshots"
// section of its data file. It replaces the screenshots that the app already has.
// Usage: node scripts/screenshots/add.mjs --license <SPDX id> [--credit <holder>]
//          [--license-file <path>] <app id> <path in the repository> ...
// Read the rules in CONTRIBUTING.md first: the license has to cover the images.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { parseDocument } from "yaml";
import { checkApp } from "../validate.mjs";

const appsDirectory = fileURLToPath(new URL("../../data/apps", import.meta.url));
const imagesDirectory = fileURLToPath(new URL("../../site/public/screenshots", import.meta.url));

/** Twice the size at which the site shows them, for high resolution displays. */
const MAX_SIDE = 1400;
/** Shadows around a window are more transparent than this, its own pixels are not. */
const OPAQUE = 200;

/** Finds the part of an image that is not a shadow or empty. Returns null when that is all of it. */
export function findContent(alpha, width, height) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < OPAQUE) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  const content = { left, top, width: right - left + 1, height: bottom - top + 1 };
  const isWhole = content.width === width && content.height === height;
  return right < 0 || isWhole ? null : content;
}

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

/** Sets the "screenshots" section and keeps the rest of the file, comments included. */
export function writeScreenshots(text, screenshots) {
  const doc = parseDocument(text, { version: "1.1" });
  doc.set("screenshots", doc.createNode(screenshots));
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

/** Clones only the list of files; the content of a file is downloaded when it is read. */
function openRepository(url, directory) {
  const git = (...args) =>
    execFileSync("git", ["-C", directory, ...args], { maxBuffer: 256 * 1024 * 1024 });
  execFileSync("git", [
    "clone", "--quiet", "--depth=1", "--filter=blob:none", "--no-checkout", "--", url, directory,
  ]);
  return {
    commit: git("rev-parse", "HEAD").toString().trim(),
    rootFiles: git("ls-tree", "--name-only", "HEAD").toString().trim().split("\n"),
    read: (path) => git("show", `HEAD:${path}`),
  };
}

async function addScreenshots(id, paths, { license, credit, licenseFile }) {
  const file = join(appsDirectory, `${id}.yaml`);
  const text = readFileSync(file, "utf8");
  const { app, errors } = checkApp(`${id}.yaml`, text);
  if (errors.length > 0) throw new Error(errors.join("; "));

  const temporary = mkdtempSync(join(tmpdir(), "screenshots-"));
  try {
    const repository = openRepository(app.repository, join(temporary, "repository"));
    const licensePath =
      licenseFile ?? repository.rootFiles.find((name) => /^(licen[sc]e|copying)/i.test(name));
    if (!licensePath) throw new Error("no license file found, name it with --license-file");
    const licenseText = repository.read(licensePath);
    const images = [];
    for (const path of paths) images.push(await convert(repository.read(path)));

    const updated = writeScreenshots(text, {
      commit: repository.commit,
      license,
      ...(credit && { credit }),
      files: images.map(({ width, height }, index) => ({ path: paths[index], width, height })),
    });
    const problems = checkApp(`${id}.yaml`, updated).errors;
    if (problems.length > 0) throw new Error(problems.join("; "));

    const directory = join(imagesDirectory, id);
    rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory, { recursive: true });
    images.forEach(({ data }, index) => writeFileSync(join(directory, `${index + 1}.webp`), data));
    writeFileSync(join(directory, "LICENSE.txt"), licenseText);
    writeFileSync(file, updated);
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
