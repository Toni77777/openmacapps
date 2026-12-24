// Works out how an unpacked .app was built. Nothing in the bundle is executed.
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { parse, parseBinary } from "plist";
import { readMachO } from "./macho.mjs";

const VERSION = /^\d+(\.\d+){0,2}$/;

// Toolkits that ship as separate files in the bundle, matched against file names.
// Order matters: Electron and NW.js also contain Chromium.
const BUNDLED_TOOLKITS = [
  ["Electron", /^Electron Framework\.framework$/],
  ["NW.js", /^nwjs Framework\.framework$/],
  ["CEF", /^Chromium Embedded Framework\.framework$/],
  ["Flutter", /^FlutterMacOS\.framework$/],
  ["Qt", /^(QtCore\.framework|libQt\d*Core\..*dylib)$/],
  ["GTK", /^libgtk-.*\.dylib$/],
  ["wxWidgets", /^libwx_.*\.dylib$/],
  ["Avalonia", /^libAvaloniaNative\.dylib$/],
  ["Java", /^libjvm\.dylib$/],
];

// Toolkits linked into the main executable, matched against its bytes.
const LINKED_TOOLKITS = [
  ["Tauri", "__TAURI"],
  ["Wails", "github.com/wailsapp/wails"],
  ["Fyne", "fyne.io/fyne"],
  ["GPUI", "crates/gpui"],
  ["React Native", "RCTRootView"],
  ["wxWidgets", "wxEvtHandler"],
];

// Mangled name of SwiftUI.App.main(), the entry point of an app with the SwiftUI life cycle.
const SWIFTUI_APP_MAIN = "$s7SwiftUI3AppPAAE4mainyyFZ";

export function readPlist(file) {
  const data = readFileSync(file);
  return data.subarray(0, 6).toString("latin1") === "bplist"
    ? parseBinary(data)
    : parse(data.toString("utf8"));
}

/** Lists real files and folders below a directory, without following symlinks. */
function* walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    yield { path, name: entry.name, isFile: entry.isFile() };
    if (entry.isDirectory()) yield* walk(path);
  }
}

function detectFramework(names, executable, slice) {
  for (const [framework, pattern] of BUNDLED_TOOLKITS) {
    if (names.some((name) => pattern.test(name))) {
      return { runtime: framework === "Electron" ? "electron" : "other", framework };
    }
  }
  for (const [framework, marker] of LINKED_TOOLKITS) {
    if (executable.includes(marker)) return { runtime: "other", framework };
  }

  const links = (name) => slice.libraries.some((library) => library.includes(`/${name}.framework/`));
  const has = (section) => slice.sections.has(section);
  // Rust and Go programs that draw their own UI also link AppKit, so linking it proves nothing there.
  const isSwift = has("__swift5_types");
  const isRustOrGo = has("__gopclntab") || executable.includes("/rustc/");
  if (!isSwift && (isRustOrGo || !has("__objc_classlist"))) return { runtime: "other", framework: null };

  if (slice.libraries.some((library) => library.startsWith("/System/iOSSupport/"))) {
    return { runtime: "native", framework: "Mac Catalyst" };
  }
  if (links("SwiftUI") && executable.includes(SWIFTUI_APP_MAIN)) return { runtime: "native", framework: "SwiftUI" };
  if (links("AppKit") || links("Cocoa")) {
    return { runtime: "native", framework: links("SwiftUI") ? "AppKit + SwiftUI" : "AppKit" };
  }
  return { runtime: "native", framework: links("SwiftUI") ? "SwiftUI" : null };
}

/** Returns the measured fields of the "bundle" section for one .app directory. */
export function analyseApp(app) {
  const info = readPlist(join(app, "Contents/Info.plist"));
  const executablePath = join(app, "Contents/MacOS", basename(String(info.CFBundleExecutable ?? "")));
  if (!info.CFBundleExecutable || !existsSync(executablePath)) throw new Error("main executable not found");

  const executable = readFileSync(executablePath);
  const slices = readMachO(executable);
  if (slices.length === 0) throw new Error("main executable is not a 64-bit Mach-O file");
  const slice = slices.find(({ arch }) => arch === "arm64") ?? slices[0];

  const entries = [...walk(app)];
  const declared = String(info.LSMinimumSystemVersion ?? "").trim();
  return {
    ...detectFramework(entries.map(({ name }) => name), executable, slice),
    size_bytes: entries.reduce((sum, { path, isFile }) => (isFile ? sum + lstatSync(path).size : sum), 0),
    architectures: [...new Set(slices.map(({ arch }) => arch))].sort(),
    min_macos: VERSION.test(declared) ? declared : slice.minMacos,
  };
}
