import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Whether Node was started with this module, so that tests can import a script without running it. */
export function isMainModule(moduleUrl) {
  return Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(moduleUrl);
}
