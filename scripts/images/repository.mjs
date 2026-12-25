import { execFileSync } from "node:child_process";

/** Clones only the list of files; the content of a file is downloaded when it is read. */
export function openRepository(url, directory) {
  const git = (...args) =>
    execFileSync("git", ["-C", directory, ...args], { maxBuffer: 256 * 1024 * 1024 });
  execFileSync("git", [
    "clone", "--quiet", "--depth=1", "--filter=blob:none", "--no-checkout", "--", url, directory,
  ]);
  const rootFiles = git("ls-tree", "--name-only", "HEAD").toString().trim().split("\n");
  const read = (path) => git("show", `HEAD:${path}`);
  return {
    commit: git("rev-parse", "HEAD").toString().trim(),
    read,
    /** The text of the license: the named file, or the one in the root of the repository. */
    readLicense(path = rootFiles.find((name) => /^((un)?licen[sc]e|copying)/i.test(name))) {
      if (!path) throw new Error("no license file found, name it with --license-file");
      return read(path);
    },
  };
}
