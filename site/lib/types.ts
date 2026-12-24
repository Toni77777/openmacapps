// Mirrors schema/app.schema.json. `npm run validate` in the repository root checks the files.

export type Category =
  | "notes"
  | "tasks"
  | "documents"
  | "photo"
  | "design"
  | "video"
  | "audio"
  | "screenshots"
  | "files"
  | "internet"
  | "security"
  | "menu-bar"
  | "utilities"
  | "developer";
export type Runtime = "native" | "electron" | "other";
export type Status = "active" | "slow" | "abandoned";

export type InstallMethod =
  | { method: "homebrew"; cask: string }
  | { method: "download"; url: string }
  | { method: "source" };

export interface GitHubFacts {
  checked_at: string;
  license: string | null;
  stars: number;
  language: string | null;
  last_commit_at: string;
  last_release: { tag: string; published_at: string } | null;
  archived: boolean;
  status: Status;
}

export interface BundleFacts {
  checked_at: string;
  release_tag: string;
  source_url: string;
  runtime: Runtime;
  framework: string | null;
  size_bytes: number;
  architectures: ("arm64" | "x86_64")[];
  min_macos: string | null;
}

export interface App {
  id: string;
  name: string;
  description: string;
  category: Category;
  repository: string;
  install: InstallMethod[];
  replaces?: string[];
  /** Missing: not fetched yet. */
  github?: GitHubFacts;
  /** Missing: not analysed yet. null: the project publishes no ready-made build. */
  bundle?: BundleFacts | null;
}
