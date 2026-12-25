// Tells from its name what a release file holds.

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

/** Whether a release has a file that says it is for macOS. */
export const hasMacAsset = (assets) =>
  rankAssets(assets).some(({ name }) => /\.dmg$/i.test(name) || MAC.test(name));
