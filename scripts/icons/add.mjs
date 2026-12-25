// Copies the icon of an app from its repository to the site and writes the "icon" section of its
// data file. It replaces the icon that the app already has.
// Usage: node scripts/icons/add.mjs --license <SPDX id> [--credit <holder>] [--terms <address>]
//          [--license-file <path> | --license-url <address>] <app id> <path in the repository>
// Read the rules in CONTRIBUTING.md first: the project has to allow this use of its icon.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { findContent, openApp, openRepository } from "../repository.mjs";

const imagesDirectory = fileURLToPath(new URL("../../site/public/icons", import.meta.url));

/** Twice the sizes at which the site shows them, for high resolution displays. */
const LARGE = 512;
const SMALL = 224;
/**
 * The part of the square that the icon itself fills. The rest is room for its shadow.
 * site/components/app-icon.module.css uses the same number.
 */
const FILL = 0.88;

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

/** Returns the largest PNG in a macOS icon file. The other formats in there are for old systems. */
export function readIcns(file) {
  let best = null;
  for (let offset = 8; offset + 8 <= file.length; ) {
    const length = file.readUInt32BE(offset + 4);
    if (length < 8) break;
    const data = file.subarray(offset + 8, offset + length);
    if (data.length > 24 && data.subarray(0, 4).equals(PNG)) {
      const width = data.readUInt32BE(16);
      if (!best || width > best.width) best = { width, data };
    }
    offset += length;
  }
  if (!best) throw new Error("the .icns file has no PNG image, use another file of the same icon");
  return best.data;
}

/** An SVG image may be small, so it is drawn at the size that is needed. */
async function open(source) {
  const { format, width, height, density = 72 } = await sharp(source).metadata();
  if (format !== "svg") return sharp(source);
  const scale = (2 * LARGE) / Math.max(width, height);
  return sharp(source, { density: Math.min(Math.max(density * scale, 1), 100_000) });
}

/**
 * Centres the icon in a transparent square, so that every icon fills the same part of it.
 * Only the size and the empty margin change. Returns the large and the small copy.
 */
export async function convert(source) {
  const file = source.toString("latin1", 0, 4) === "icns" ? readIcns(source) : source;
  const { data, info } = await (await open(file))
    .ensureAlpha()
    .toColourspace("srgb")
    .png()
    .toBuffer({ resolveWithObject: true });
  const alpha = await sharp(data).extractChannel("alpha").raw().toBuffer();
  const content = findContent(alpha, info.width, info.height) ?? { left: 0, top: 0, ...info };

  const side = Math.round(Math.max(content.width, content.height) / FILL);
  const left = Math.round(content.left + content.width / 2 - side / 2);
  const top = Math.round(content.top + content.height / 2 - side / 2);
  const visible = {
    left: Math.max(left, 0),
    top: Math.max(top, 0),
    right: Math.min(left + side, info.width),
    bottom: Math.min(top + side, info.height),
  };
  const square = await sharp(data)
    .extract({
      left: visible.left,
      top: visible.top,
      width: visible.right - visible.left,
      height: visible.bottom - visible.top,
    })
    .extend({
      left: visible.left - left,
      top: visible.top - top,
      right: left + side - visible.right,
      bottom: top + side - visible.bottom,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const copy = (size) =>
    sharp(square)
      .resize({ width: size, height: size, withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
  return { large: await copy(LARGE), small: await copy(SMALL) };
}

async function addIcon(id, path, { license, credit, terms, licenseFile, licenseUrl }) {
  const { app, save } = openApp(id);
  const temporary = mkdtempSync(join(tmpdir(), "icon-"));
  try {
    const repository = openRepository(app.repository, join(temporary, "repository"));
    const licenseText = licenseUrl ? null : repository.readLicense(licenseFile);
    const { large, small } = await convert(repository.read(path));

    // Checks the values, so it goes before the changes to the images.
    save("icon", {
      commit: repository.commit,
      path,
      license,
      ...(licenseUrl && { license_url: licenseUrl }),
      ...(credit && { credit }),
      ...(terms && { terms_url: terms }),
    });

    const directory = join(imagesDirectory, id);
    rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "large.webp"), large);
    writeFileSync(join(directory, "small.webp"), small);
    if (licenseText) writeFileSync(join(directory, "LICENSE.txt"), licenseText);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    options: {
      license: { type: "string" },
      credit: { type: "string" },
      terms: { type: "string" },
      "license-file": { type: "string" },
      "license-url": { type: "string" },
    },
    allowPositionals: true,
  });
  const [id, path] = positionals;
  if (!values.license || positionals.length !== 2) {
    console.error(
      "Usage: npm run add:icon -- --license <SPDX id> [--credit <holder>] [--terms <address>] [--license-file <path> | --license-url <address>] <app id> <path>",
    );
    process.exit(1);
  }
  await addIcon(id, path, {
    license: values.license,
    credit: values.credit,
    terms: values.terms,
    licenseFile: values["license-file"],
    licenseUrl: values["license-url"],
  });
  console.log(`${id}: icon added.`);
}
