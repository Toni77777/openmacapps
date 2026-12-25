// Decides which build of an app to analyse and writes what was found.
import { toTimestamp } from "../shared/app-file.mjs";
import { namedArch } from "./assets.mjs";

/**
 * Returns the "bundle" section for a release, or null when no file in it holds a Mac app.
 * The candidates are the files that can hold one, best first.
 */
export async function analyseRelease(tag, candidates, analyse) {
  for (const asset of candidates) {
    const facts = await analyse(asset);
    if (!facts) continue;

    // Some projects publish one file for each architecture. Read the other one too, so that
    // the app is not listed as Apple Silicon only, or Intel only, by mistake.
    const architectures = new Set(facts.architectures);
    if (architectures.size === 1) {
      const missing = architectures.has("arm64") ? "x86_64" : "arm64";
      const rest = candidates.filter((candidate) => candidate !== asset);
      const byArch = (arch) => rest.find((file) => (file.arch ?? namedArch(file.name)) === arch);
      const other = byArch(missing) ?? byArch(null);
      const otherFacts = other && (await analyse(other));
      for (const arch of otherFacts?.architectures ?? []) architectures.add(arch);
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

const namesOf = (assets) => assets.map(({ name }) => name).join(", ") || "no files";

/**
 * Updates the "bundle" section of an app, opened with openSection. Returns what was done, for the
 * log.
 *
 * @param {object} section
 * @param {object} options
 * @param {ReturnType<import("./sources.mjs").createSources>} options.sources
 * @param {(asset: { name: string, url: string }, appName: string) => Promise<object | null>} options.analyse
 *   returns the facts about the app in a file, or null when it holds none
 * @param {boolean} [options.force] analyse a release again that was already analysed
 */
export async function updateBundle({ app, current, save }, { sources, analyse, force = false }) {
  if (app.install.every(({ method }) => method === "source")) {
    if (current === null) return "unchanged: built from source only";
    save(null);
    return "updated: built from source only";
  }

  const misses = [];
  for (const { name, find } of sources) {
    const release = await find(app);
    if (!release) {
      misses.push(`${name}: none`);
      continue;
    }
    const { tag, assets, candidates } = release;
    if (!force && current?.release_tag === tag) return `unchanged: ${tag} from ${name}`;
    const bundle = await analyseRelease(tag, candidates, (asset) => analyse(asset, app.name));
    if (bundle) {
      save(bundle);
      return `updated: ${JSON.stringify(bundle)}`;
    }
    misses.push(`${name}: ${tag} (${namesOf(assets)})`);
  }
  // The build may be published elsewhere, so this is not proof that there is none.
  return `skipped: no Mac app found in ${misses.join("; ")}`;
}
