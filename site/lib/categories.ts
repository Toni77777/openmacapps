interface CategoryInfo {
  label: string;
  /** The name of a Lucide icon. */
  glyph: string;
}

/**
 * Every category in display order. The menu, the category pages and the filters follow this list.
 * The ids mirror schema/app.schema.json.
 */
export const CATEGORIES = {
  notes: { label: "Notes", glyph: "notebook-pen" },
  tasks: { label: "Tasks", glyph: "list-checks" },
  documents: { label: "PDF and documents", glyph: "file-text" },
  photo: { label: "Photo", glyph: "image" },
  design: { label: "Design and 3D", glyph: "palette" },
  video: { label: "Video", glyph: "film" },
  audio: { label: "Audio and music", glyph: "audio-lines" },
  screenshots: { label: "Screenshots", glyph: "camera" },
  files: { label: "Files and backup", glyph: "folder" },
  internet: { label: "Internet and chat", glyph: "globe" },
  security: { label: "Security and passwords", glyph: "lock" },
  "menu-bar": { label: "Menu bar", glyph: "panel-top" },
  utilities: { label: "Utilities", glyph: "wrench" },
  developer: { label: "Developer tools", glyph: "code-xml" },
} as const satisfies Record<string, CategoryInfo>;

export type Category = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
