// Finds, downloads and unpacks the macOS build of an app.
import { spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, mkdtempSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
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
  // "Universal" next to i386 means a build for old Intel Macs.
  if (/i386/i.test(name)) return "x86_64";
  if (/universal/i.test(name) || (ARM.test(name) && INTEL.test(name))) return "universal";
  if (ARM.test(name)) return "arm64";
  return INTEL.test(name) ? "x86_64" : null;
}

// Next to an arm64 file, a file that names no architecture is usually the Intel build.
const ARCH_ORDER = ["universal", "arm64", null, "x86_64"];

const FORMATS = [/\.dmg$/i, /\.zip$/i, /\.(tar\.(gz|xz|bz2)|tgz|txz|tbz2?)$/i, /\.pkg$/i];

/**
 * Orders the release files that can hold a Mac app, best first: files that say they are for
 * macOS, then by architecture, then by format.
 */
export function rankAssets(assets) {
  const ranked = [];
  for (const asset of assets) {
    const { name } = asset;
    const format = FORMATS.findIndex((pattern) => pattern.test(name));
    const isDmg = format === 0;
    const isMac = isDmg || MAC.test(name);
    // Tar files that do not mention macOS are source code or Linux builds.
    if (format === -1 || (!isDmg && NOT_MAC_APP.test(name)) || (format === 2 && !isMac)) continue;
    // Extra builds for old Macs come last.
    const isLegacy = /(?<![a-z])legacy(?![a-z])/i.test(name);
    ranked.push({ asset, score: (isMac ? 0 : 100) + (isLegacy ? 50 : 0) + 10 * ARCH_ORDER.indexOf(namedArch(name)) + format });
  }
  return ranked
    .sort((a, b) => a.score - b.score || a.asset.name.localeCompare(b.asset.name))
    .map(({ asset }) => asset);
}

async function requestReleases(repository, path, token) {
  const { owner, name } = parseRepoUrl(repository);
  const response = await fetch(`https://api.github.com/repos/${owner}/${name}/releases${path}`, {
    signal: AbortSignal.timeout(30_000),
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "openmacapps-bundle-sync",
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub API answered ${response.status} for ${owner}/${name}`);
  return response.json();
}

const toRelease = ({ tag_name: tag, assets }) => ({
  tag,
  assets: assets.map((asset) => ({ name: asset.name, url: asset.browser_download_url })),
});

/** Returns the latest full release, or null when the repository has none. */
export async function fetchLatestRelease(repository, token) {
  const release = await requestReleases(repository, "/latest", token);
  return release && toRelease(release);
}

/**
 * Returns the newest of the last 30 releases with a file for macOS, or null. Finds the Mac build of
 * projects that release each platform on its own, or only publish pre-releases.
 */
export async function fetchLatestMacRelease(repository, token) {
  const releases = (await requestReleases(repository, "?per_page=30", token)) ?? [];
  return releases
    .filter(({ draft }) => !draft)
    .map(toRelease)
    .find(({ assets }) => rankAssets(assets).some(({ name }) => /\.dmg$/i.test(name) || MAC.test(name))) ?? null;
}

/**
 * Returns the build that Homebrew installs, for projects that do not attach one to their GitHub
 * releases. null when Homebrew does not know the cask, which includes casks from other taps.
 */
export async function fetchCask(token) {
  if (token.includes("/")) return null;
  const response = await fetch(`https://formulae.brew.sh/api/cask/${token}.json`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Homebrew answered ${response.status} for ${token}`);
  const { version, url, variations = {} } = await response.json();

  // The main address is for Apple Silicon. Variations are named after macOS versions, with an
  // "arm64_" prefix unless they are for Intel.
  const intel = Object.entries(variations).find(([system, { url: other }]) =>
    !/^arm64_|linux/.test(system) && other && other !== url);
  const file = (address) => ({ name: basename(new URL(address).pathname) || "download", url: address });
  return {
    tag: version.split(",")[0],
    files: [file(url), ...(intel ? [{ ...file(intel[1].url), arch: "x86_64" }] : [])],
  };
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

/** Unpacks one entry of an archive, or everything when no path is given. */
function extract(archive, directory, path) {
  // -spd takes the name literally, -sns- leaves out extended attributes.
  const only = path ? [`-i!${path}`] : [];
  const result = sevenZip(["x", "-y", "-spd", "-sns-", `-o${directory}`, ...only, "--", archive]);
  // Recent versions refuse links that pass through another link, which every framework has, and
  // leave an empty file instead. The analysis does not follow links, so this changes nothing.
  const errors = result.stderr.split("\n").filter((line) => line.startsWith("ERROR"));
  const onlyLinks = errors.length > 0 && errors.every((line) => /^ERROR: Dangerous (symbolic )?link/.test(line));
  if (result.status !== 0 && !onlyLinks) {
    throw new Error(`7-Zip cannot unpack the file: ${result.stderr.trim()}`);
  }
  return join(directory, path ?? readdirSync(directory)[0]);
}

const plain = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// An archive in an archive: an installer in a disk image, the tar in a .tar.gz, and the payload of
// an installer, which is a compressed cpio archive.
const NESTED = /(^|[/\\])(Payload|[^/\\]+\.(dmg|zip|pkg|tar))$/i;

/**
 * Unpacks the app of a release file, also from an installer. When there are several apps, takes the
 * one called appName, or else the one with the shortest path. Returns its path, or null.
 */
export function unpackApp(archive, directory, appName = "", depth = 4) {
  const listing = sevenZip(["l", "-slt", "-sns-", "--", archive]);
  const paths = [...listing.stdout.matchAll(/^Path = (.+)$/gm)].map(([, path]) => path);
  const isWanted = (path) => plain(path.split(/[/\\]/).at(-1).slice(0, -4)) === plain(appName);
  const apps = paths
    .map((path) => /^(.+\.app)[/\\]Contents[/\\]Info\.plist$/.exec(path)?.[1])
    .filter((path) => path && !path.startsWith("__MACOSX"))
    // Leaves out helpers inside an app, and installers, whose size and frameworks say nothing about
    // the app. The app itself can be inside its installer.
    .filter((path) => isWanted(path) || (!/\.app[/\\]/.test(path) && !/\b(un)?install(er)?\b[^/\\]*$/i.test(path)))
    .sort((a, b) => isWanted(b) - isWanted(a) || a.length - b.length || a.localeCompare(b));
  // Only the .app is unpacked: disk images also hold a link to /Applications, which 7-Zip rejects.
  if (apps.length > 0) return extract(archive, directory, apps[0]);

  // A compressed file holds one file, which can have any name or none.
  const isCompressed = /^Type = (gzip|xz|bzip2)$/.test(/^Type = .+$/m.exec(listing.stdout)?.[0]);
  // The first path is the archive itself. A folder can also be called .pkg.
  const nested = isCompressed ? [undefined] : paths.slice(1).filter((path) =>
    NESTED.test(path) && !path.startsWith("__MACOSX") && !paths.some((other) => other.startsWith(`${path}/`)));
  if (nested.length === 0 && listing.status !== 0) {
    throw new Error(`7-Zip cannot read the file: ${listing.stderr.trim()}`);
  }
  if (depth === 0) return null;
  mkdirSync(directory, { recursive: true });
  for (const path of nested) {
    const inner = extract(archive, mkdtempSync(join(directory, "nested-")), path);
    const app = unpackApp(inner, mkdtempSync(join(directory, "nested-")), appName, depth - 1);
    if (app) return app;
  }
  return null;
}
