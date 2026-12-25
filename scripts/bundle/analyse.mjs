// Works out how an unpacked .app was built. Nothing in the bundle is executed.
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { parse, parseBinary } from "plist";
import { readMachO } from "./macho.mjs";

const VERSION = /^\d+(\.\d+){0,2}$/;

// Toolkits that ship as separate files in the bundle, matched against file names.
// Order matters: Electron and NW.js also contain Chromium, and Qt apps can embed CEF.
const BUNDLED_TOOLKITS = [
  ["Electron", /^Electron Framework\.framework$/],
  ["NW.js", /^nwjs Framework\.framework$/],
  ["Chromium", /^(Chromium|.+ Browser) Framework\.framework$/],
  ["Gecko", /^XUL$/],
  ["Flutter", /^FlutterMacOS\.framework$/],
  ["Qt", /^(lib)?Qt\d*Core(\.framework|(\.\d+)*\.dylib)?$/],
  ["CEF", /^Chromium Embedded Framework\.framework$/],
  ["GTK", /^libgtk-.*\.dylib$/],
  ["wxWidgets", /^libwx_.*\.dylib$/],
  ["Avalonia", /^libAvaloniaNative\.dylib$/],
];

// Toolkits linked into the main executable, matched against its bytes.
const LINKED_TOOLKITS = [
  ["Tauri", "__TAURI"],
  ["Wails", "github.com/wailsapp/wails"],
  ["Fyne", "fyne.io/fyne"],
  ["GPUI", "crates/gpui"],
  ["React Native", "RCTRootView"],
  ["wxWidgets", "wxEvtHandler"],
  ["Lazarus", "TCocoaW"],
  ["JUCE", "JUCEView_"],
  ["Qt", "QGuiApplication"],
];

// Language runtimes. An app that ships one usually draws its UI with a toolkit made for it.
const RUNTIMES = [
  ["Java", /^(libjvm\.dylib|JavaApplicationStub)$/],
  [".NET", /^libcoreclr\.dylib$/],
];

// Mangled name of SwiftUI.App.main(), the entry point of an app with the SwiftUI life cycle.
const SWIFTUI_APP_MAIN = "$s7SwiftUI3AppPAAE4mainyyFZ";

export function readPlist(file) {
  const data = readFileSync(file);
  if (data.subarray(0, 6).toString("latin1") === "bplist") return parseBinary(data);
  const text = data.toString("utf8");
  try {
    return parse(text);
  } catch {
    // macOS also accepts a header that is not valid XML.
    return parse(`<plist version="1.0">${text.slice(text.indexOf("<dict"))}`);
  }
}

/** Lists real files and folders below a directory, without following symlinks. */
function* walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    yield { path, name: entry.name, isFile: entry.isFile() };
    if (entry.isDirectory()) yield* walk(path);
  }
}

const findByFile = (list, names) => list.find(([, pattern]) => names.some((name) => pattern.test(name)))?.[0];

function detectFramework(app, entries, executable, slice) {
  const names = entries.map(({ name }) => name);
  const bundled = findByFile(BUNDLED_TOOLKITS, names);
  if (bundled) return { runtime: bundled === "Electron" ? "electron" : "other", framework: bundled };
  const linked = LINKED_TOOLKITS.find(([, marker]) => executable.includes(marker))?.[0];
  if (linked) return { runtime: "other", framework: linked };

  const links = (name) => slice.libraries.some((library) => library.includes(`/${name}.framework/`));
  const has = (section) => slice.sections.has(section);
  // Ghostty has a debug panel made with Dear ImGui, but its own UI is SwiftUI.
  if (executable.includes("ImGui") && !links("SwiftUI")) return { runtime: "other", framework: "Dear ImGui" };

  // Interface files made with Xcode. Apps that draw their own UI have at most a main menu.
  const interfaces = entries
    .filter(({ path }) => /^Contents[/\\]Resources[/\\][^.]*(\.lproj[/\\])?[^/\\]+\.(nib|storyboardc)$/.test(relative(app, path)))
    .map(({ name }) => name);
  const hasOwnInterface = interfaces.some((name) => !/^MainMenu\./.test(name));

  const runtime = findByFile(RUNTIMES, names);
  if (runtime && !hasOwnInterface) return { runtime: "other", framework: runtime };

  // Linking AppKit or having Objective-C classes proves nothing on its own: Rust, Go and C++
  // programs that draw their own UI do so too.
  const isSwift = has("__swift5_types");
  const isRustOrGo = has("__gopclntab") || executable.includes("/rustc/");
  const isCpp = slice.libraries.some((library) => library.endsWith("/libc++.1.dylib"));
  const isCocoa = has("__objc_classlist") && !isRustOrGo && (interfaces.length > 0 || !isCpp);
  if (!isSwift && !hasOwnInterface && !isCocoa) return { runtime: "other", framework: null };

  if (slice.libraries.some((library) => library.startsWith("/System/iOSSupport/"))) {
    return { runtime: "native", framework: "Mac Catalyst" };
  }
  if (links("SwiftUI") && executable.includes(SWIFTUI_APP_MAIN)) return { runtime: "native", framework: "SwiftUI" };
  // The main executable can be a small launcher that does not link AppKit itself.
  if (links("AppKit") || links("Cocoa") || hasOwnInterface) {
    return { runtime: "native", framework: links("SwiftUI") ? "AppKit + SwiftUI" : "AppKit" };
  }
  return { runtime: "native", framework: links("SwiftUI") ? "SwiftUI" : null };
}

/** The declared program, if it is a path to a file elsewhere in the app. */
function declaredPath(app, directory, declared) {
  if (!/[/\\]/.test(declared)) return [];
  const path = resolve(directory, declared);
  if (!existsSync(path) || !realpathSync(path).startsWith(realpathSync(app) + sep)) return [];
  return statSync(path).isFile() ? [path] : [];
}

/**
 * Finds the program that the app starts and its Mach-O slices. macOS ignores case in file names and
 * uses the name of the bundle if none is declared. If a script starts the app, takes the largest
 * program next to it.
 */
function findExecutable(app, info) {
  const directory = join(app, "Contents/MacOS");
  const files = readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isFile());
  const declared = String(info.CFBundleExecutable || basename(app, ".app"));
  const size = ({ name }) => lstatSync(join(directory, name)).size;
  const isMain = ({ name }) => name.toLowerCase() === declared.toLowerCase();
  const candidates = files
    .sort((a, b) => isMain(b) - isMain(a) || size(b) - size(a))
    .map(({ name }) => join(directory, name));
  for (const path of [...declaredPath(app, directory, declared), ...candidates]) {
    const executable = readFileSync(path);
    const slices = readMachO(executable);
    if (slices.length > 0) return { executable, slices };
  }
  throw new Error(`no 64-bit program in Contents/MacOS (${files.map(({ name }) => name).join(", ")})`);
}

/** Returns the measured fields of the "bundle" section for one .app directory. */
export function analyseApp(app) {
  const info = readPlist(join(app, "Contents/Info.plist"));
  const { executable, slices } = findExecutable(app, info);
  const slice = slices.find(({ arch }) => arch === "arm64") ?? slices[0];

  const entries = [...walk(app)];
  const declared = String(info.LSMinimumSystemVersion ?? "").trim();
  return {
    ...detectFramework(app, entries, executable, slice),
    size_bytes: entries.reduce((sum, { path, isFile }) => (isFile ? sum + lstatSync(path).size : sum), 0),
    architectures: [...new Set(slices.map(({ arch }) => arch))].sort(),
    min_macos: VERSION.test(declared) ? declared : slice.minMacos,
  };
}
