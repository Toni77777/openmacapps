// Finds the build of an app on GitHub and in Homebrew.
import { basename } from "node:path";
import { parseRepoUrl } from "../github/client.mjs";
import { hasMacAsset, rankAssets } from "./assets.mjs";

const releasesPath = (repository) => {
  const { owner, name } = parseRepoUrl(repository);
  return `/repos/${owner}/${name}/releases`;
};

const toRelease = ({ tag_name: tag, assets }) => ({
  tag,
  assets: assets.map((asset) => ({ name: asset.name, url: asset.browser_download_url })),
});

/** Returns the latest full release, or null when the repository has none. */
export async function fetchLatestRelease(github, repository) {
  const release = await github.requestOrNull(`${releasesPath(repository)}/latest`);
  return release && toRelease(release);
}

/**
 * Returns the newest of the last 30 releases with a file for macOS, or null. Finds the Mac build of
 * projects that release each platform on its own, or only publish pre-releases.
 */
export async function fetchLatestMacRelease(github, repository) {
  const releases = (await github.requestOrNull(`${releasesPath(repository)}?per_page=30`)) ?? [];
  return releases
    .filter(({ draft }) => !draft)
    .map(toRelease)
    .find(({ assets }) => hasMacAsset(assets)) ?? null;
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
    assets: [file(url), ...(intel ? [{ ...file(intel[1].url), arch: "x86_64" }] : [])],
  };
}

const ranked = (release) => release && { ...release, candidates: rankAssets(release.assets) };

/**
 * The places to look for the build of an app, best first. "find" returns a release, or null when
 * the place has none: its tag, all its files, and the candidates, which are the files that can hold
 * a Mac app, best first.
 */
export function createSources(github) {
  return [
    {
      name: "the latest GitHub release",
      find: async ({ repository }) => ranked(await fetchLatestRelease(github, repository)),
    },
    {
      name: "Homebrew",
      async find({ install }) {
        const token = install.find(({ method }) => method === "homebrew")?.cask;
        const cask = token ? await fetchCask(token) : null;
        return cask && { ...cask, candidates: cask.assets };
      },
    },
    {
      name: "earlier GitHub releases",
      find: async ({ repository }) => ranked(await fetchLatestMacRelease(github, repository)),
    },
  ];
}
