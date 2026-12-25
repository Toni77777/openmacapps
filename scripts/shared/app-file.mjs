// Reads and writes the files in data/apps. Every script goes through here, so that all of them
// format a file in the same way and none of them can write an invalid one.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { checkApp } from "./check-app.mjs";

export const APPS_DIRECTORY = fileURLToPath(new URL("../../data/apps", import.meta.url));

export function listAppIds(directory = APPS_DIRECTORY) {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".yaml"))
    .map((file) => basename(file, ".yaml"))
    .sort();
}

/** The format of every time in an app file: UTC, without milliseconds. */
export const toTimestamp = (date) => date.toISOString().replace(/\.\d+Z$/, "Z");

function parseText(text) {
  // Version 1.1 matches check-app.mjs and makes the writer quote dates.
  const doc = parseDocument(text, { version: "1.1" });
  if (doc.errors.length > 0) throw doc.errors[0];
  return doc;
}

// Without these options long lines are folded and [a, b] turns into [ a, b ].
const format = (doc) => doc.toString({ lineWidth: 0, flowCollectionPadding: false });

function check(id, text) {
  const { app, errors } = checkApp(`${id}.yaml`, text);
  if (errors.length > 0) throw new Error(errors.join("; "));
  return app;
}

/** Sets one section of an app file and keeps the rest of the text, comments included. */
export function setSection(text, section, value) {
  const doc = parseText(text);
  doc.set(section, doc.createNode(value));
  return format(doc);
}

/**
 * Opens the data file of an app to replace one of its sections. The current section may be missing,
 * broken or older than the schema, but the rest of the file has to be valid.
 *
 * @returns {{ app: object, current: any, save: (value: any) => void }}
 *   the app without the section, the section, and a function that writes a new one, unless the
 *   file would be invalid with it
 */
export function openSection(id, section, directory = APPS_DIRECTORY) {
  const file = join(directory, `${id}.yaml`);
  const text = readFileSync(file, "utf8");
  const doc = parseText(text);
  const current = doc.toJS()?.[section];
  if (current !== undefined) doc.delete(section);
  return {
    app: check(id, current === undefined ? text : format(doc)),
    current,
    save(value) {
      const updated = setSection(text, section, value);
      check(id, updated);
      writeFileSync(file, updated);
    },
  };
}
