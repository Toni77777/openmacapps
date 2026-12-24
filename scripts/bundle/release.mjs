// Finds, downloads and unpacks the macOS build of a GitHub release.
import { spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseRepoUrl } from "../github/client.mjs";

const MAC = /mac|osx|darwin|\.app\b/i;
// Whole words only, so that "darwin" and "WindowManager" do not count as Windows.
const NOT_MAC_APP = /(?<![a-z])(win(dows)?|linux|android|ios|freebsd|source|src|dsyms?|symbols)(?![a-z])/i;
const ARM = /arm64|aarch64|apple[-_. ]?silicon|\bm1\b/i;
const INTEL = /x86[-_]?64|x64|amd64|intel/i;

/** What a file name says about the architecture: "universal", "arm64", "x86_64" or null. */
export function namedArch(name) {
  if (/universal/i.test(name) || (ARM.test(name) && INTEL.test(name))) return "universal";
  if (ARM.test(name)) return "arm64";
  return INTEL.test(name) ? "x86_64" : null;
}

// Next to an arm64 file, a file that names no architecture is usually the Intel build.
const ARCH_ORDER = ["universal", "arm64", null, "x86_64"];

/**
 * Orders the release files that can hold a Mac app, best first: files that say they are for
 * macOS, then by architecture, then .dmg before .zip.
 */
export function rankAssets(assets) {
  const score = ({ name }) => {
    const isDmg = /\.dmg$/i.test(name);
    return (isDmg || MAC.test(name) ? 0 : 10) + 2 * ARCH_ORDER.indexOf(namedArch(name)) + (isDmg ? 0 : 1);
  };
  return assets
    .filter(({ name }) => /\.dmg$/i.test(name) || (/\.zip$/i.test(name) && !NOT_MAC_APP.test(name)))
    .sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
}

/** Returns the latest full release, or null when the repository has none. */
export async function fetchLatestRelease(repository, token) {
  const { owner, name } = parseRepoUrl(repository);
  const response = await fetch(`https://api.github.com/repos/${owner}/${name}/releases/latest`, {
    signal: AbortSignal.timeout(30_000),
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "openmacapps-bundle-sync",
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub API answered ${response.status} for ${owner}/${name}`);
  const { tag_name: tag, assets } = await response.json();
  return { tag, assets: assets.map((asset) => ({ name: asset.name, url: asset.browser_download_url })) };
}

export async function download(url, file) {
  // A stalled download must not use up the time of the whole run.
  const response = await fetch(url, { signal: AbortSignal.timeout(10 * 60_000) });
  if (!response.ok) throw new Error(`download answered ${response.status}: ${url}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
}

function sevenZip(args) {
  for (const command of ["7zz", "7z"]) {
    const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28 });
    if (result.error?.code === "ENOENT") continue;
    if (result.error) throw result.error;
    return result;
  }
  throw new Error("7-Zip is not installed (looked for 7zz and 7z)");
}

/** Unpacks the outermost .app of a .dmg or .zip. Returns its path, or null when there is none. */
export function unpackApp(archive, directory) {
  const listing = sevenZip(["l", "-slt", "-sns-", "--", archive]);
  const apps = [...listing.stdout.matchAll(/^Path = (.+\.app)[/\\]Contents[/\\]Info\.plist$/gm)]
    .map(([, path]) => path)
    .filter((path) => !/\.app[/\\]/.test(path) && !path.startsWith("__MACOSX"))
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
  if (apps.length === 0) {
    if (listing.status !== 0) throw new Error(`7-Zip cannot read the file: ${listing.stderr.trim()}`);
    return null;
  }

  // Only the .app is unpacked: disk images also hold a link to /Applications, which 7-Zip rejects.
  // -spd takes the name literally, -sns- leaves out extended attributes.
  const result = sevenZip(["x", "-y", "-spd", "-sns-", `-o${directory}`, `-i!${apps[0]}`, "--", archive]);
  // Recent versions refuse links that pass through another link, which every framework has, and
  // leave an empty file instead. The analysis does not follow links, so this changes nothing.
  const errors = result.stderr.split("\n").filter((line) => line.startsWith("ERROR"));
  const onlyLinks = errors.length > 0 && errors.every((line) => /^ERROR: Dangerous (symbolic )?link/.test(line));
  if (result.status !== 0 && !onlyLinks) {
    throw new Error(`7-Zip cannot unpack the file: ${result.stderr.trim()}`);
  }
  return join(directory, apps[0]);
}
