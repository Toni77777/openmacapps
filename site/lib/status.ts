import type { GitHubFacts } from "./types.ts";

/**
 * Says what the project status means for a visitor. scripts/github/status.mjs sets the limits.
 * The dates can't tell whether an app works, so no text claims that it does or doesn't.
 */
export function explainStatus({ status, archived }: Pick<GitHubFacts, "status" | "archived">): string {
  if (archived) {
    return "The owner archived the repository, so no more updates are expected from it.";
  }
  switch (status) {
    case "active":
      return "The project had a commit or a release in the last six months.";
    case "old-release":
      return "The code still changes, but the last stable release is more than two years old.";
    case "quiet":
      return "No commits or releases for more than six months. A small app can also simply be finished.";
    case "inactive":
      return "No commits or releases for more than two years. The app may still work, but don't count on fixes.";
  }
}
