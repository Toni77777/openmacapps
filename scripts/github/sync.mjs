// Refreshes the "github" section of every file in data/apps from the GitHub API.
// Usage: GITHUB_TOKEN=... node scripts/github/sync.mjs [directory]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { checkApp } from "../validate.mjs";
import { RateLimitError, createClient } from "./client.mjs";
import { projectStatus } from "./status.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** Convert API metadata to the "github" section defined in schema/app.schema.json. */
export function toGithubSection(metadata, now) {
  const { license, stars, language, lastCommitAt, lastRelease, archived } = metadata;
  return {
    checked_at: now.toISOString().replace(/\.\d+Z$/, "Z"),
    license,
    stars,
    language,
    last_commit_at: lastCommitAt,
    last_release: lastRelease && { tag: lastRelease.tag, published_at: lastRelease.publishedAt },
    archived,
    status: projectStatus({ archived, lastCommitAt, lastReleaseAt: lastRelease?.publishedAt }, now),
  };
}

/** Replace the "github" section and leave the rest of the file, comments included, as it was. */
export function updateAppFile(text, section) {
  // Version 1.1 matches scripts/validate.mjs and makes the writer quote dates.
  const doc = parseDocument(text, { version: "1.1" });
  if (doc.errors.length > 0) throw doc.errors[0];
  doc.set("github", doc.createNode(section));
  // Without these options long lines are folded and [a, b] turns into [ a, b ].
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

/**
 * Update every app file in a directory. One broken app does not stop the others:
 * its file keeps the previous data and the problem is returned.
 */
export async function syncDirectory(directory, { fetchMetadata, now = new Date() }) {
  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".yaml"))
    .sort();
  const result = { updated: [], renamed: [], failed: [] };

  for (const [index, file] of files.entries()) {
    const path = join(directory, file);
    try {
      const text = readFileSync(path, "utf8");
      const repository = parseDocument(text, { version: "1.1" }).get("repository");
      const metadata = await fetchMetadata(repository);
      const updated = updateAppFile(text, toGithubSection(metadata, now));
      const { errors } = checkApp(file, updated);
      if (errors.length > 0) throw new Error(errors.join("; "));

      writeFileSync(path, updated);
      result.updated.push(file);
      if (metadata.renamed) {
        result.renamed.push(`${file}: repository is now https://github.com/${metadata.fullName}`);
      }
    } catch (error) {
      result.failed.push(`${file}: ${error.message}`);
      if (error instanceof RateLimitError) {
        result.failed.push(...files.slice(index + 1).map((rest) => `${rest}: skipped, rate limit`));
        break;
      }
    }
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { updated, renamed, failed } = await syncDirectory(process.argv[2] ?? join(root, "data/apps"), {
    fetchMetadata: createClient({ token: process.env.GITHUB_TOKEN }),
  });
  // "::warning::" and "::error::" become annotations on the GitHub Actions run page.
  for (const message of renamed) console.log(`::warning::${message}`);
  for (const message of failed) console.log(`::error::${message}`);
  console.log(`${updated.length} updated, ${failed.length} failed.`);
  if (failed.length > 0) process.exitCode = 1;
}
