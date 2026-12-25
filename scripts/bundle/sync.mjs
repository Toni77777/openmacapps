// Analyses the latest release of each app and writes the "bundle" section of its data file.
// Usage: node scripts/bundle/sync.mjs [--force] [app id ...]
// Set GITHUB_TOKEN to raise the GitHub API rate limit.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parseDocument } from "yaml";
import { analyseApp } from "./analyse.mjs";
import { download, fetchCask, fetchLatestMacRelease, fetchLatestRelease, namedArch, rankAssets, unpackApp } from "./release.mjs";
import { checkApp } from "../validate.mjs";

const appsDirectory = fileURLToPath(new URL("../../data/apps", import.meta.url));

/** Downloads one release file and analyses the app in it. Returns null when it holds no app. */
async function analyseAsset({ name, url }, appName) {
  const directory = mkdtempSync(join(tmpdir(), "bundle-"));
  try {
    const archive = join(directory, basename(name));
    await download(url, archive);
    const app = unpackApp(archive, join(directory, "unpacked"), appName);
    return app && analyseApp(app);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * Returns the "bundle" section for a release, or null when no file in it holds a Mac app.
 * The candidates are the files that can hold one, best first.
 */
export async function analyseRelease(tag, candidates, analyse = analyseAsset) {
  for (const asset of candidates) {
    const facts = await analyse(asset);
    if (!facts) continue;

    // Some projects publish one file for each architecture. Read the other one too, so that
    // the app is not listed as Apple Silicon only, or Intel only, by mistake.
    const architectures = new Set(facts.architectures);
    if (architectures.size === 1) {
      const missing = architectures.has("arm64") ? "x86_64" : "arm64";
      const rest = candidates.filter((candidate) => candidate !== asset);
      const other = [missing, null].map((arch) => rest.find((file) => (file.arch ?? namedArch(file.name)) === arch)).find(Boolean);
      for (const arch of (other && (await analyse(other)))?.architectures ?? []) architectures.add(arch);
    }

    return {
      checked_at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
      release_tag: tag,
      source_url: asset.url,
      ...facts,
      architectures: [...architectures].sort(),
    };
  }
  return null;
}

/** Sets the "bundle" section and keeps the rest of the file, comments included. */
export function writeBundle(text, bundle) {
  const doc = parseDocument(text, { version: "1.1" });
  doc.set("bundle", doc.createNode(bundle));
  // Without these options long lines are folded and [a, b] turns into [ a, b ].
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

async function updateApp(id, force) {
  const file = join(appsDirectory, `${id}.yaml`);
  const text = readFileSync(file, "utf8");
  const { app, errors } = checkApp(`${id}.yaml`, text);
  if (errors.length > 0) throw new Error(errors.join("; "));

  let bundle = null;
  if (app.install.some(({ method }) => method !== "source")) {
    const analyse = (file) => analyseAsset(file, app.name);
    const isKnown = (tag) => !force && app.bundle?.release_tag === tag;

    const release = await fetchLatestRelease(app.repository, process.env.GITHUB_TOKEN);
    if (release && isKnown(release.tag)) return `unchanged: ${release.tag}`;
    bundle = release && (await analyseRelease(release.tag, rankAssets(release.assets), analyse));

    const token = app.install.find(({ method }) => method === "homebrew")?.cask;
    if (!bundle && token) {
      const cask = await fetchCask(token);
      if (cask && isKnown(cask.tag)) return `unchanged: ${cask.tag} from Homebrew`;
      bundle = cask && (await analyseRelease(cask.tag, cask.files, analyse));
    }
    if (!bundle) {
      const earlier = await fetchLatestMacRelease(app.repository, process.env.GITHUB_TOKEN);
      if (earlier && isKnown(earlier.tag)) return `unchanged: ${earlier.tag}`;
      bundle = earlier && (await analyseRelease(earlier.tag, rankAssets(earlier.assets), analyse));
    }
    // The build may be published elsewhere, so this is not proof that there is none.
    if (!bundle) {
      const files = release ? release.assets.map(({ name }) => name).join(", ") || "no files" : "no release";
      return `skipped: no Mac app found. GitHub: ${release?.tag ?? "-"} (${files}). Homebrew: ${token ?? "-"}`;
    }
  } else if (app.bundle === null) {
    return "unchanged: built from source only";
  }

  const updated = writeBundle(text, bundle);
  const problems = checkApp(`${id}.yaml`, updated).errors;
  if (problems.length > 0) throw new Error(problems.join("; "));
  writeFileSync(file, updated);
  return bundle ? `updated: ${JSON.stringify(bundle)}` : "updated: built from source only";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    options: { force: { type: "boolean", default: false } },
    allowPositionals: true,
  });
  const ids = positionals.length > 0
    ? positionals
    : readdirSync(appsDirectory).filter((file) => file.endsWith(".yaml")).map((file) => basename(file, ".yaml")).sort();

  // One broken release must not stop the others.
  for (const id of ids) {
    try {
      console.log(`${id}: ${await updateApp(id, values.force)}`);
    } catch (error) {
      // fetch hides the reason of a network error in its cause.
      console.error(`${id}: failed: ${[error.message, error.cause?.message].filter(Boolean).join(": ")}`);
      process.exitCode = 1;
    }
  }
}
