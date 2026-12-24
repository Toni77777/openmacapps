const DAY_MS = 24 * 60 * 60 * 1000;

/** A project is active if it had a commit or a stable release this recently. */
export const ACTIVE_MAX_DAYS = 180;
/** Past ACTIVE_MAX_DAYS it is slow; past this limit it is abandoned. */
export const SLOW_MAX_DAYS = 730;

/**
 * Derive the project status from dates that GitHub reports.
 *
 * @param {object} input
 * @param {boolean} input.archived repository is archived by its owner
 * @param {string} input.lastCommitAt ISO date of the last commit on the default branch
 * @param {string | null} input.lastReleaseAt ISO date of the last stable release
 * @param {Date} now
 * @returns {'active' | 'slow' | 'abandoned'}
 */
export function projectStatus({ archived, lastCommitAt, lastReleaseAt }, now) {
  if (archived) return "abandoned";

  const dates = [lastCommitAt, lastReleaseAt ?? lastCommitAt].map((date) => Date.parse(date));
  if (dates.some(Number.isNaN)) throw new Error("Invalid commit or release date");

  const idleDays = (now.getTime() - Math.max(...dates)) / DAY_MS;
  if (idleDays <= ACTIVE_MAX_DAYS) return "active";
  if (idleDays <= SLOW_MAX_DAYS) return "slow";
  return "abandoned";
}
