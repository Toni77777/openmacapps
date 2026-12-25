// Refreshes the "github" section of every file in data/apps from the GitHub API.
// Usage: GITHUB_TOKEN=... node scripts/github/sync.mjs [directory]
import { APPS_DIRECTORY, listAppIds, openSection, toTimestamp } from "../shared/app-file.mjs";
import { isMainModule } from "../shared/cli.mjs";
import { RateLimitError, createClient } from "./client.mjs";
import { projectStatus } from "./status.mjs";

/** Convert API metadata to the "github" section defined in schema/app.schema.json. */
export function toGithubSection(metadata, now) {
  const { license, stars, language, lastCommitAt, lastRelease, archived } = metadata;
  return {
    checked_at: toTimestamp(now),
    license,
    stars,
    language,
    last_commit_at: lastCommitAt,
    last_release: lastRelease && { tag: lastRelease.tag, published_at: lastRelease.publishedAt },
    archived,
    status: projectStatus({ archived, lastCommitAt, lastReleaseAt: lastRelease?.publishedAt }, now),
  };
}

/**
 * Update every app file in a directory. One broken app does not stop the others:
 * its file keeps the previous data and the problem is returned.
 */
export async function syncDirectory(directory, { fetchMetadata, now = new Date() }) {
  const files = listAppIds(directory).map((id) => ({ id, name: `${id}.yaml` }));
  const result = { updated: [], renamed: [], failed: [] };

  for (const [index, { id, name }] of files.entries()) {
    try {
      const { app, save } = openSection(id, "github", directory);
      const metadata = await fetchMetadata(app.repository);
      save(toGithubSection(metadata, now));
      result.updated.push(name);
      if (metadata.renamed) {
        result.renamed.push(`${name}: repository is now https://github.com/${metadata.fullName}`);
      }
    } catch (error) {
      result.failed.push(`${name}: ${error.message}`);
      if (error instanceof RateLimitError) {
        const skipped = files.slice(index + 1);
        result.failed.push(...skipped.map((file) => `${file.name}: skipped, rate limit`));
        break;
      }
    }
  }
  return result;
}

if (isMainModule(import.meta.url)) {
  const { updated, renamed, failed } = await syncDirectory(process.argv[2] ?? APPS_DIRECTORY, {
    fetchMetadata: createClient({ token: process.env.GITHUB_TOKEN }),
  });
  // "::warning::" and "::error::" become annotations on the GitHub Actions run page.
  for (const message of renamed) console.log(`::warning::${message}`);
  for (const message of failed) console.log(`::error::${message}`);
  console.log(`${updated.length} updated, ${failed.length} failed.`);
  if (failed.length > 0) process.exitCode = 1;
}
