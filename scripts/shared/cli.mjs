import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Whether Node was started with this module, so that tests can import a script without running it. */
export function isMainModule(moduleUrl) {
  return Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(moduleUrl);
}

/** The message of an error and of its causes. fetch hides the reason of a network error in there. */
export function describeError(error) {
  const messages = [];
  for (let cause = error; cause instanceof Error; cause = cause.cause) messages.push(cause.message);
  return messages.join(": ");
}
