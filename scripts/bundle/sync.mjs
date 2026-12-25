// Analyses the latest release of each app and writes the "bundle" section of its data file.
// Usage: node scripts/bundle/sync.mjs [--force] [app id ...]
// Set GITHUB_TOKEN to raise the GitHub API rate limit.
import { createWriteStream } from "node:fs";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";
import { createClient } from "../github/client.mjs";
import { updateEach } from "../github/update-each.mjs";
import { listAppIds, openSection } from "../shared/app-file.mjs";
import { describeError } from "../shared/cli.mjs";
import { withTemporaryDirectory } from "../shared/temporary.mjs";
import { analyseApp } from "./analyse.mjs";
import { knownFailureReason } from "./known-failures.mjs";
import { createSources } from "./sources.mjs";
import { unpackApp } from "./unpack.mjs";
import { updateBundle } from "./update.mjs";

async function download(url, file) {
  // A stalled download must not use up the time of the whole run.
  const response = await fetch(url, { signal: AbortSignal.timeout(10 * 60_000) });
  if (!response.ok) throw new Error(`download answered ${response.status}: ${url}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
}

/** Downloads one release file and analyses the app in it. Returns null when it holds no app. */
function analyseAsset({ name, url }, appName) {
  return withTemporaryDirectory("bundle-", async (directory) => {
    const archive = join(directory, basename(name));
    await download(url, archive);
    const app = unpackApp(archive, join(directory, "unpacked"), appName);
    return app && analyseApp(app);
  });
}

const { values, positionals } = parseArgs({
  options: { force: { type: "boolean", default: false } },
  allowPositionals: true,
});
const options = {
  sources: createSources(createClient({ token: process.env.GITHUB_TOKEN })),
  analyse: analyseAsset,
  force: values.force,
};
const ids = positionals.length > 0 ? positionals : listAppIds();
const update = (id) => updateBundle(openSection(id, "bundle"), options);

for await (const { id, result, error } of updateEach(ids, update)) {
  if (error) {
    console.error(`${id}: failed: ${describeError(error)}`);
    const reason = knownFailureReason(id, error);
    // "::warning::" becomes an annotation on the GitHub Actions run page.
    if (reason) console.log(`::warning::${id} was not updated: ${reason}`);
    else process.exitCode = 1;
  } else {
    console.log(`${id}: ${result}`);
  }
}
