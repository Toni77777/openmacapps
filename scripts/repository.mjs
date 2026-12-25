// Helpers for the scripts that copy images from the repository of an app.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parseDocument } from "yaml";
import { checkApp } from "./validate.mjs";

const appsDirectory = fileURLToPath(new URL("../data/apps", import.meta.url));

/** Shadows around an image are more transparent than this, its own pixels are not. */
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

/** Sets one section of an app file and keeps the rest of the file, comments included. */
export function writeSection(text, name, value) {
  const doc = parseDocument(text, { version: "1.1" });
  doc.set(name, doc.createNode(value));
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

/** Reads the data file of an app. "save" writes a section, unless the result would be invalid. */
export function openApp(id) {
  const file = join(appsDirectory, `${id}.yaml`);
  const text = readFileSync(file, "utf8");
  const check = (content) => {
    const { app, errors } = checkApp(`${id}.yaml`, content);
    if (errors.length > 0) throw new Error(errors.join("; "));
    return app;
  };
  return {
    app: check(text),
    save(name, value) {
      const updated = writeSection(text, name, value);
      check(updated);
      writeFileSync(file, updated);
    },
  };
}

/** Clones only the list of files; the content of a file is downloaded when it is read. */
export function openRepository(url, directory) {
  const git = (...args) =>
    execFileSync("git", ["-C", directory, ...args], { maxBuffer: 256 * 1024 * 1024 });
  execFileSync("git", [
    "clone", "--quiet", "--depth=1", "--filter=blob:none", "--no-checkout", "--", url, directory,
  ]);
  const rootFiles = git("ls-tree", "--name-only", "HEAD").toString().trim().split("\n");
  const read = (path) => git("show", `HEAD:${path}`);
  return {
    commit: git("rev-parse", "HEAD").toString().trim(),
    read,
    /** The text of the license: the named file, or the one in the root of the repository. */
    readLicense(path = rootFiles.find((name) => /^((un)?licen[sc]e|copying)/i.test(name))) {
      if (!path) throw new Error("no license file found, name it with --license-file");
      return read(path);
    },
  };
}
