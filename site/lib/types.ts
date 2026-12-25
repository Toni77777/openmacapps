// Mirrors schema/app.schema.json. `npm run validate` in the repository root checks the files.

import type { Category } from "./categories.ts";

export type Runtime = "native" | "electron" | "other";
export type Status = "active" | "old-release" | "quiet" | "inactive";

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

export interface Icon {
  /** Commit that the image was copied from. */
  commit: string;
  path: string;
  /** SPDX id of the license that covers the image. */
  license: string;
  /** Missing: the text is in public/icons/<app id>/LICENSE.txt. */
  license_url?: string;
  /** Copyright holder or author. Missing: the project names nobody. */
  credit?: string;
  /** The project's rules that allow others to show its logo. */
  terms_url?: string;
}

export interface Screenshots {
  /** Commit that the images were copied from. */
  commit: string;
  /** SPDX id of the license that covers the images. */
  license: string;
  /** Copyright holder. Missing: the license names nobody. */
  credit?: string;
  /** Best first. The copies are public/screenshots/<app id>/1.webp, 2.webp and so on. */
  files: { path: string; width: number; height: number }[];
}

export interface App {
  id: string;
  name: string;
  description: string;
  category: Category;
  /** An id from data/categories.yaml. */
  subcategory: string;
  /** People mainly use the app from its menu bar icon. */
  menu_bar?: true;
  repository: string;
  /** Read by a person. Missing: GitHub identifies the license. */
  license?: string;
  /** Where the project states that license. */
  license_url?: string;
  install: InstallMethod[];
  alternative_to?: string[];
  /** Missing: the site draws an icon. */
  icon?: Icon;
  screenshots?: Screenshots;
  /** Missing: not fetched yet. */
  github?: GitHubFacts;
  /** Missing: not analysed yet. null: the project publishes no ready-made build. */
  bundle?: BundleFacts | null;
}
