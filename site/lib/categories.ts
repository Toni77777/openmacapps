interface CategoryInfo {
  label: string;
  /** The name of a Lucide icon. */
  glyph: string;
}

/**
 * Every category in display order. The menu, the category pages and the filters follow this list.
 * The ids and labels mirror data/categories.yaml. A test compares them, because this file is also
 * used in the browser, which cannot read the YAML file.
 */
export const CATEGORIES = {
  notes: { label: "Notes", glyph: "notebook-pen" },
  tasks: { label: "Tasks and time", glyph: "list-checks" },
  documents: { label: "PDF and documents", glyph: "file-text" },
  books: { label: "Books and comics", glyph: "book-open" },
  photo: { label: "Photo", glyph: "image" },
  design: { label: "Drawing and design", glyph: "palette" },
  "3d": { label: "3D and CAD", glyph: "box" },
  video: { label: "Video", glyph: "film" },
  audio: { label: "Audio and music", glyph: "audio-lines" },
  screenshots: { label: "Screenshots and recording", glyph: "camera" },
  files: { label: "Files and backup", glyph: "folder" },
  internet: { label: "Browsers and web", glyph: "globe" },
  chat: { label: "Mail and chat", glyph: "message-circle" },
  security: { label: "Security and passwords", glyph: "lock" },
  system: { label: "System and displays", glyph: "gauge" },
  "windows-input": { label: "Windows and input", glyph: "app-window" },
  utilities: { label: "Utilities", glyph: "wrench" },
  developer: { label: "Developer tools", glyph: "code-xml" },
} as const satisfies Record<string, CategoryInfo>;

export type Category = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
