const DAY_MS = 24 * 60 * 60 * 1000;

/** A project goes quiet when its last commit and its last stable release are both older than this. */
export const QUIET_AFTER_DAYS = 180;
/** A quiet project counts as inactive, and a release as old, when they are older than this. */
export const OLD_AFTER_DAYS = 730;

/**
 * Derive the project status from dates that GitHub reports.
 *
 * @param {object} input
 * @param {boolean} input.archived repository is archived by its owner
 * @param {string} input.lastCommitAt ISO date of the last commit on the default branch
 * @param {string | null} [input.lastReleaseAt] ISO date of the last stable release, if there is one
 * @param {Date} now
 * @returns {'active' | 'old-release' | 'quiet' | 'inactive'}
 */
export function projectStatus({ archived, lastCommitAt, lastReleaseAt }, now) {
  if (archived) return "inactive";

  const daysSince = (date) => (now.getTime() - Date.parse(date)) / DAY_MS;
  const commitAge = daysSince(lastCommitAt);
  // Without releases on GitHub, only the commits can tell something.
  const releaseAge = daysSince(lastReleaseAt ?? lastCommitAt);
  if (Number.isNaN(commitAge) || Number.isNaN(releaseAge)) {
    throw new Error("Invalid commit or release date");
  }

  const idleDays = Math.min(commitAge, releaseAge);
  if (idleDays > OLD_AFTER_DAYS) return "inactive";
  if (idleDays > QUIET_AFTER_DAYS) return "quiet";
  return releaseAge > OLD_AFTER_DAYS ? "old-release" : "active";
}
