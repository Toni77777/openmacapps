import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { App } from "./types.ts";

// npm runs scripts from the package directory, so this is site/../data/apps.
const DATA_DIRECTORY = join(process.cwd(), "../data/apps");

export function getAppIds(directory = DATA_DIRECTORY): string[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".yaml"))
    .map((file) => file.slice(0, -".yaml".length))
    .sort();
}

export function getApp(id: string, directory = DATA_DIRECTORY): App {
  // Same YAML version as scripts/shared/check-app.mjs, so both read the same values.
  const data = parse(readFileSync(join(directory, `${id}.yaml`), "utf8"), { version: "1.1" });
  return { id, ...data };
}

export function getApps(directory = DATA_DIRECTORY): App[] {
  return getAppIds(directory).map((id) => getApp(id, directory));
}
