// Builds that are known to be unreadable because of how they are published. The daily update shows a
// warning for them instead of failing, so that a red run always means a new problem.

/**
 * Only the described error is expected: any other error of the same app is still a failure. Remove
 * an app from the list once its build can be read again.
 */
export const KNOWN_FAILURES = {
  ganttproject: {
    error: /^download answered 404: .*\/ganttproject-3\.3\.3323-/,
    reason: "Homebrew links to a release file that no longer exists",
  },
  "shutter-encoder": {
    error: /^7-Zip cannot read the file: .*Shutter%20Encoder.*\.pkg/,
    reason: "7-Zip cannot open the installer from the project's site",
  },
};

/** Returns why this error of an app is expected, or null when it is a new problem. */
export function knownFailureReason(id, error) {
  const known = Object.hasOwn(KNOWN_FAILURES, id) ? KNOWN_FAILURES[id] : null;
  return known?.error.test(error.message) ? known.reason : null;
}
