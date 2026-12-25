// Unpacks the app of a release file with 7-Zip.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync } from "node:fs";
import { join } from "node:path";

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
