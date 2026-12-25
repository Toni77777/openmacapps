// Analyses the latest release of each app and writes the "bundle" section of its data file.
// Usage: node scripts/bundle/sync.mjs [--force] [app id ...]
// Set GITHUB_TOKEN to raise the GitHub API rate limit.
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { listAppIds, openSection, toTimestamp } from "../shared/app-file.mjs";
import { isMainModule } from "../shared/cli.mjs";
import { withTemporaryDirectory } from "../shared/temporary.mjs";
import { analyseApp } from "./analyse.mjs";
import { download, fetchCask, fetchLatestMacRelease, fetchLatestRelease, namedArch, rankAssets, unpackApp } from "./release.mjs";

/** Downloads one release file and analyses the app in it. Returns null when it holds no app. */
function analyseAsset({ name, url }, appName) {
  return withTemporaryDirectory("bundle-", async (directory) => {
    const archive = join(directory, basename(name));
    await download(url, archive);
    const app = unpackApp(archive, join(directory, "unpacked"), appName);
    return app && analyseApp(app);
  });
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
      checked_at: toTimestamp(new Date()),
      release_tag: tag,
      source_url: asset.url,
      ...facts,
      architectures: [...architectures].sort(),
    };
  }
  return null;
}

async function updateApp(id, force) {
  const { app, current, save } = openSection(id, "bundle");

  let bundle = null;
  if (app.install.some(({ method }) => method !== "source")) {
    const analyse = (file) => analyseAsset(file, app.name);
    const isKnown = (tag) => !force && current?.release_tag === tag;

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
  } else if (current === null) {
    return "unchanged: built from source only";
  }

  save(bundle);
  return bundle ? `updated: ${JSON.stringify(bundle)}` : "updated: built from source only";
}

if (isMainModule(import.meta.url)) {
  const { values, positionals } = parseArgs({
    options: { force: { type: "boolean", default: false } },
    allowPositionals: true,
  });
  const ids = positionals.length > 0 ? positionals : listAppIds();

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
