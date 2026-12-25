import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, buildBinary } from "plist";
import { analyseApp } from "../scripts/bundle/analyse.mjs";
import { namedArch, rankAssets } from "../scripts/bundle/assets.mjs";
import { KNOWN_FAILURES, knownFailureReason } from "../scripts/bundle/known-failures.mjs";
import { readMachO } from "../scripts/bundle/macho.mjs";
import { createSources, fetchCask, fetchLatestMacRelease, fetchLatestRelease } from "../scripts/bundle/sources.mjs";
import { unpackApp } from "../scripts/bundle/unpack.mjs";
import { analyseRelease, updateBundle } from "../scripts/bundle/update.mjs";
import { createClient } from "../scripts/github/client.mjs";
import { listAppIds, setSection } from "../scripts/shared/app-file.mjs";
import { checkApp } from "../scripts/shared/check-app.mjs";

const CPU = { arm64: 0x0100000c, x86_64: 0x01000007, i386: 7 };
const APPKIT = "/System/Library/Frameworks/AppKit.framework/Versions/C/AppKit";
const SWIFTUI = "/System/Library/Frameworks/SwiftUI.framework/Versions/A/SwiftUI";
const COCOA_APP = { libraries: [APPKIT], sections: ["__objc_classlist"] };

/** Builds the smallest Mach-O file with the given facts. */
function machO({ arch = "arm64", minos = [13, 0], libraries = [], sections = [], text = "" } = {}) {
  const commands = libraries.map((library) => {
    const command = Buffer.alloc(24 + Math.ceil((library.length + 1) / 8) * 8);
    command.writeUInt32LE(0x0c, 0);
    command.writeUInt32LE(24, 8);
    command.write(library, 24);
    return command;
  });
  if (minos) {
    const command = Buffer.alloc(24);
    command.writeUInt32LE(0x32, 0);
    command.writeUInt32LE(1, 8);
    command.writeUInt32LE((minos[0] << 16) | (minos[1] << 8), 12);
    commands.push(command);
  }
  const segment = Buffer.alloc(72 + 80 * sections.length);
  segment.writeUInt32LE(0x19, 0);
  segment.writeUInt32LE(sections.length, 64);
  sections.forEach((name, i) => {
    segment.write(name, 72 + 80 * i);
    segment.writeBigUInt64LE(8n, 72 + 80 * i + 40);
  });
  commands.push(segment);
  for (const command of commands) command.writeUInt32LE(command.length, 4);

  const header = Buffer.alloc(32);
  header.writeUInt32LE(0xfeedfacf, 0);
  header.writeUInt32LE(CPU[arch], 4);
  header.writeUInt32LE(commands.length, 16);
  return Buffer.concat([header, ...commands, Buffer.from(text)]);
}

function universal(...slices) {
  const header = Buffer.alloc(8 + 20 * slices.length);
  header.writeUInt32BE(0xcafebabe, 0);
  header.writeUInt32BE(slices.length, 4);
  let offset = header.length;
  slices.forEach((slice, i) => {
    header.writeUInt32BE(offset, 8 + 20 * i + 8);
    offset += slice.length;
  });
  return Buffer.concat([header, ...slices]);
}

function inTemporaryDirectory(run) {
  const directory = mkdtempSync(join(tmpdir(), "bundle-test-"));
  try {
    return run(directory);
  } finally {
    rmSync(directory, { recursive: true });
  }
}

function makeApp(directory, { executable = machO(COCOA_APP), info = {}, files = {}, plist = build } = {}) {
  const app = join(directory, "Example.app");
  const contents = {
    "MacOS/Example": executable,
    "Info.plist": plist({ CFBundleExecutable: "Example", ...info }),
    "Resources/Base.lproj/MainMenu.nib": "",
    ...files,
  };
  for (const [path, data] of Object.entries(contents)) {
    if (data === null) continue;
    const file = join(app, "Contents", path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, data);
  }
  return app;
}

const analyse = (options) => inTemporaryDirectory((directory) => analyseApp(makeApp(directory, options)));

test("reads every 64-bit slice of a universal executable", () => {
  const slices = readMachO(universal(machO({ arch: "x86_64", minos: [10, 15] }), machO({ arch: "i386" }), machO()));
  assert.deepEqual(slices.map(({ arch, minMacos }) => [arch, minMacos]), [["x86_64", "10.15"], ["arm64", "13.0"]]);
  assert.deepEqual(readMachO(Buffer.from("#!/bin/sh\nexec something else entirely\n")), []);
});

const frameworks = [
  ["AppKit", "native", COCOA_APP],
  ["AppKit + SwiftUI", "native", { libraries: [APPKIT, SWIFTUI], sections: ["__swift5_types"] }],
  ["SwiftUI", "native", { libraries: [APPKIT, SWIFTUI], sections: ["__swift5_types"], text: "_$s7SwiftUI3AppPAAE4mainyyFZ" }],
  ["Mac Catalyst", "native", { libraries: ["/System/iOSSupport/System/Library/Frameworks/UIKit.framework/UIKit"], sections: ["__objc_classlist"] }],
  ["Tauri", "other", { ...COCOA_APP, text: "/rustc/ window.__TAURI_INTERNALS__" }],
  [null, "other", { ...COCOA_APP, text: "/rustc/abc" }],
  [null, "other", { libraries: [APPKIT], sections: ["__objc_classlist", "__gopclntab"] }],
  [null, "other", { libraries: [APPKIT] }],
  ["AppKit", "native", { libraries: [APPKIT], sections: ["__swift5_types"], text: "/rustc/abc" }],
];
for (const [framework, runtime, options] of frameworks) {
  test(`detects ${framework ?? "an unknown framework"} (${runtime}) in ${JSON.stringify(options)}`, () => {
    const facts = analyse({ executable: machO(options) });
    assert.deepEqual([facts.framework, facts.runtime], [framework, runtime]);
  });
}

const bundled = [
  ["Electron", "electron", "Electron Framework.framework/Electron Framework"],
  ["Flutter", "other", "FlutterMacOS.framework/FlutterMacOS"],
  ["Qt", "other", "QtCore.framework/QtCore"],
  ["Qt", "other", "libQt6Core.6.dylib"],
];
for (const [framework, runtime, file] of bundled) {
  test(`detects ${framework} from ${file}`, () => {
    const facts = analyse({ files: { [`Frameworks/${file}`]: "" } });
    assert.deepEqual([facts.framework, facts.runtime], [framework, runtime]);
  });
}

const otherEvidence = [
  ["native", "AppKit", "Objective-C code without interface files", { files: { "Resources/Base.lproj/MainMenu.nib": null } }],
  ["other", null, "C++ and Objective-C code without interface files", {
    executable: machO({ ...COCOA_APP, libraries: [APPKIT, "/usr/lib/libc++.1.dylib"] }),
    files: { "Resources/Base.lproj/MainMenu.nib": null },
  }],
  ["native", "AppKit", "a launcher with interface files", { executable: machO(), files: { "Resources/en.lproj/Player.nib": "" } }],
  ["other", null, "a launcher with only a main menu", { executable: machO() }],
  ["other", null, "interface files of a framework", {
    executable: machO(), files: { "Frameworks/Sparkle.framework/Resources/Update.nib": "" },
  }],
  ["other", ".NET", "the .NET runtime", { files: { "MonoBundle/libcoreclr.dylib": "" } }],
  ["other", "Java", "the Java runtime", { files: { "runtime/Contents/Home/lib/server/libjvm.dylib": "" } }],
  ["native", "AppKit", "Java and its own interface files", {
    files: { "PlugIns/Runtime.jre/libjvm.dylib": "", "Resources/en.lproj/Browser.nib": "" },
  }],
  ["other", "Dear ImGui", "Dear ImGui", { executable: machO({ ...COCOA_APP, text: "ImGui" }) }],
  ["other", "JUCE", "JUCE", { executable: machO({ ...COCOA_APP, text: "JUCEView_" }) }],
  ["other", "Gecko", "Gecko", { files: { "MacOS/XUL": "" } }],
  ["other", "Qt", "Qt next to CEF", {
    files: { "Frameworks/QtCore.framework/QtCore": "", "Frameworks/Chromium Embedded Framework.framework/x": "" },
  }],
];
for (const [runtime, framework, what, options] of otherEvidence) {
  test(`detects ${framework ?? "an unknown framework"} (${runtime}) from ${what}`, () => {
    const facts = analyse(options);
    assert.deepEqual([facts.runtime, facts.framework], [runtime, framework]);
  });
}

test("finds the main program like macOS does", () => {
  assert.equal(analyse({ info: { CFBundleExecutable: "EXAMPLE" } }).framework, "AppKit");
  assert.equal(analyse({ info: { CFBundleExecutable: "" } }).framework, "AppKit");
  const elsewhere = { info: { CFBundleExecutable: "../Resources/bin/app" }, executable: "" };
  assert.equal(analyse({ ...elsewhere, files: { "Resources/bin/app": machO(COCOA_APP) } }).framework, "AppKit");
  assert.throws(() => analyse({ info: { CFBundleExecutable: "../../../outside" }, executable: "" }), /no 64-bit/);
  const files = { "MacOS/helper": machO({ arch: "x86_64" }), "MacOS/program": machO({ ...COCOA_APP, text: "larger" }) };
  assert.equal(analyse({ executable: "#!/bin/sh\n", files }).framework, "AppKit");
});

test("reads an Info.plist with a malformed header", () => {
  const plist = (value) => build(value).replaceAll(/<(\?xml|!DOCTYPE|plist)[^>]*>/g, (tag) => tag.replaceAll('"', ""));
  assert.equal(analyse({ info: { LSMinimumSystemVersion: "14.0" }, plist }).min_macos, "14.0");
});

test("prefers the declared minimum macOS and falls back to the executable", () => {
  assert.equal(analyse({ info: { LSMinimumSystemVersion: "12" } }).min_macos, "12");
  assert.equal(analyse({ info: { LSMinimumSystemVersion: "" } }).min_macos, "13.0");
  assert.equal(analyse({ executable: machO({ minos: null }) }).min_macos, null);
});

test("reads a binary Info.plist", () => {
  assert.equal(analyse({ info: { LSMinimumSystemVersion: "14.0" }, plist: buildBinary }).min_macos, "14.0");
});

test("counts file sizes once, without following symlinks", () => {
  inTemporaryDirectory((directory) => {
    const app = makeApp(directory);
    const before = analyseApp(app).size_bytes;
    writeFileSync(join(app, "Contents/data"), Buffer.alloc(1000));
    symlinkSync("data", join(app, "Contents/link"));
    symlinkSync("..", join(app, "Contents/loop"));
    assert.equal(analyseApp(app).size_bytes, before + 1000);
  });
});

test("rejects a bundle without a usable executable", () => {
  assert.throws(() => analyse({ executable: "#!/bin/sh\n" }), /no 64-bit program in .*Example/);
});

test("ranks release files", () => {
  const names = [
    "App-1.0-linux-x64.zip", "App-win64.zip", "App-1.0-x64.dmg", "App-1.0-arm64.dmg", "App-1.0-arm64-mac.zip",
    "App-1.0-arm64.dmg.blockmap", "App.dSYM.zip", "extra.zip", "App-1.0-universal.dmg", "App-darwin.zip",
  ];
  assert.deepEqual(rankAssets(names.map((name) => ({ name }))).map(({ name }) => name), [
    "App-1.0-universal.dmg", "App-1.0-arm64.dmg", "App-1.0-arm64-mac.zip", "App-darwin.zip", "App-1.0-x64.dmg", "extra.zip",
  ]);
  assert.equal(rankAssets([{ name: "WindowManager.zip" }]).length, 1);
  const legacy = rankAssets([{ name: "App-1.0-legacy.dmg" }, { name: "App-1.0.dmg" }]);
  assert.equal(legacy[0].name, "App-1.0.dmg");
  const others = ["App.pkg", "App-macos.tar.gz", "App-1.0.tar.gz", "App-linux.tar.xz", "App-mac.zip", "App.exe"];
  assert.deepEqual(rankAssets(others.map((name) => ({ name }))).map(({ name }) => name), [
    "App-mac.zip", "App-macos.tar.gz", "App.pkg",
  ]);
});

test("reads the architecture from a file name", () => {
  assert.equal(namedArch("App_aarch64.dmg"), "arm64");
  assert.equal(namedArch("App-x86_64.dmg"), "x86_64");
  assert.equal(namedArch("App-arm64-x64.dmg"), "universal");
  assert.equal(namedArch("App.dmg"), null);
  assert.equal(namedArch("App-Universal-i386-x86_64.dmg"), "x86_64");
});

const facts = { runtime: "native", framework: "AppKit", size_bytes: 1, architectures: ["arm64"], min_macos: "13.0" };
const asset = (name) => ({ name, url: `https://example.com/${name}` });

for (const intel of ["App-x64.dmg", "App.dmg"]) {
  test(`combines the architectures of App-arm64.dmg and ${intel}`, async () => {
    const files = rankAssets([asset(intel), asset("App-arm64.dmg")]);
    const bundle = await analyseRelease("v1", files, async ({ name }) => ({
      ...facts, architectures: [name === intel ? "x86_64" : "arm64"],
    }));
    assert.equal(bundle.source_url, "https://example.com/App-arm64.dmg");
    assert.deepEqual(bundle.architectures, ["arm64", "x86_64"]);
  });
}

test("moves on when a file holds no app, and reports when none does", async () => {
  const files = [asset("cli-macos.zip"), asset("tool.zip")];
  const bundle = await analyseRelease("v1", files, async ({ name }) => (name === "tool.zip" ? facts : null));
  assert.equal(bundle.source_url, "https://example.com/tool.zip");
  assert.equal(await analyseRelease("v1", files, async () => null), null);
});

test("writes a section that passes the schema and keeps the rest", async () => {
  const complete = readFileSync(new URL("fixtures/complete.yaml", import.meta.url), "utf8");
  const bundle = await analyseRelease("1.0", [asset("App.dmg")], async () => facts);
  const text = setSection(complete, "bundle", bundle);
  const { app, errors } = checkApp("example-app.yaml", text);
  assert.deepEqual(errors, []);
  assert.deepEqual(app.bundle, bundle);
  assert.equal(text.split("\nbundle:")[0], complete.split("\nbundle:")[0]);
});

test("reads the latest release from the GitHub API", async (t) => {
  const answers = [
    Response.json({ tag_name: "v2", assets: [{ name: "App.dmg", browser_download_url: "https://example.com/App.dmg" }] }),
    new Response("", { status: 404 }),
    new Response("", { status: 403 }),
  ];
  const mock = t.mock.method(globalThis, "fetch", async () => answers.shift());
  const repository = "https://github.com/example/example-app";
  assert.deepEqual(await fetchLatestRelease(createClient({ token: "secret" }), repository), { tag: "v2", assets: [asset("App.dmg")] });
  assert.equal(mock.mock.calls[0].arguments[0], "https://api.github.com/repos/example/example-app/releases/latest");
  assert.equal(mock.mock.calls[0].arguments[1].headers.authorization, "Bearer secret");
  assert.equal(await fetchLatestRelease(createClient(), repository), null);
  await assert.rejects(fetchLatestRelease(createClient(), repository), /403/);
});

test("finds the newest release with a Mac build", async (t) => {
  const release = (tag_name, name, rest) => ({ tag_name, assets: [{ ...asset(name), browser_download_url: asset(name).url }], ...rest });
  t.mock.method(globalThis, "fetch", async () => Response.json([
    release("v4", "App.dmg", { draft: true }), release("windows/3", "App.exe"), release("cli-3", "tool.zip"),
    release("v2-beta", "App-mac.zip", { prerelease: true }), release("v1", "App.dmg"),
  ]));
  const { tag, assets } = await fetchLatestMacRelease(createClient(), "https://github.com/example/example-app");
  assert.deepEqual([tag, assets], ["v2-beta", [asset("App-mac.zip")]]);
});

test("reads the build that Homebrew installs", async (t) => {
  const cask = {
    version: "3.0,abc",
    url: "https://example.com/App-3.0-arm64.dmg",
    variations: {
      arm64_sonoma: { url: "https://example.com/App-2.0-arm64.dmg" },
      sonoma: { url: "https://example.com/App-3.0-intel64.dmg" },
    },
  };
  const answers = [Response.json(cask), new Response("", { status: 404 }), new Response("", { status: 500 })];
  t.mock.method(globalThis, "fetch", async () => answers.shift());
  const { tag, assets } = await fetchCask("app");
  assert.equal(tag, "3.0");
  assert.deepEqual(assets, [asset("App-3.0-arm64.dmg"), { ...asset("App-3.0-intel64.dmg"), arch: "x86_64" }]);
  assert.equal(await fetchCask("missing"), null);
  assert.equal(await fetchCask("someone/tap/app"), null);
  await assert.rejects(fetchCask("app"), /500/);
});

/** Runs updateBundle on an app with made-up sources. A source is a tag and file names, or null. */
async function update({ current, releases = [], install = [{ method: "download" }], force, holdsApp = () => true }) {
  const analysed = [];
  const saved = [];
  const message = await updateBundle(
    { app: { name: "App", install }, current, save: (bundle) => saved.push(bundle) },
    {
      force,
      sources: releases.map((release, index) => ({
        name: `source ${index + 1}`,
        find: async () => release && { tag: release[0], assets: release[1].map(asset), candidates: release[1].map(asset) },
      })),
      analyse: async ({ name }, appName) => {
        assert.equal(appName, "App");
        analysed.push(name);
        return holdsApp(name) ? { ...facts, architectures: ["arm64", "x86_64"] } : null;
      },
    },
  );
  return { message, analysed, saved };
}

test("takes the first source with an app", async () => {
  const releases = [null, ["v2", ["cli.zip"]], ["v1", ["App.dmg"]], ["v0", ["Old.dmg"]]];
  const { message, analysed, saved } = await update({ releases, holdsApp: (name) => name !== "cli.zip" });
  assert.match(message, /^updated: /);
  assert.deepEqual(analysed, ["cli.zip", "App.dmg"]);
  assert.deepEqual(saved.map(({ release_tag, source_url }) => [release_tag, source_url]), [["v1", asset("App.dmg").url]]);
});

test("reads a known release again only when it is told to", async () => {
  const known = { current: { release_tag: "v1" }, releases: [["v1", ["App.dmg"]]] };
  assert.deepEqual(await update(known), { message: "unchanged: v1 from source 1", analysed: [], saved: [] });
  assert.equal((await update({ ...known, force: true })).saved.length, 1);
});

test("keeps the data when no source has an app, and says what there was", async () => {
  const { message, saved } = await update({ releases: [["v2", ["a.zip", "b.zip"]], null, ["v1", []]], holdsApp: () => false });
  assert.equal(message, "skipped: no Mac app found in source 1: v2 (a.zip, b.zip); source 2: none; source 3: v1 (no files)");
  assert.deepEqual(saved, []);
});

test("an app that is only built from source has no bundle", async () => {
  const install = [{ method: "source" }];
  assert.deepEqual((await update({ install })).saved, [null]);
  assert.deepEqual((await update({ install, current: null })).saved, []);
});

test("expects only the described error of a build that is known to be unreadable", () => {
  const notFound = (version) => new Error(
    `download answered 404: https://github.com/bardsoftware/ganttproject/releases/download/ganttproject-${version}/ganttproject-${version}-silicon.dmg`,
  );
  const unreadable = new Error("7-Zip cannot read the file: ERROR: /tmp/bundle-1/Shutter%20Encoder%2020.6%20Mac%2064bits.pkg\nOpen ERROR");

  assert.match(knownFailureReason("ganttproject", notFound("3.3.3323")), /no longer exists/);
  assert.match(knownFailureReason("shutter-encoder", unreadable), /cannot open/);

  assert.equal(knownFailureReason("ganttproject", notFound("3.5.1")), null);
  assert.equal(knownFailureReason("ganttproject", new Error("fetch failed")), null);
  assert.equal(knownFailureReason("shutter-encoder", new Error("7-Zip is not installed (looked for 7zz and 7z)")), null);
  assert.equal(knownFailureReason("joplin", unreadable), null);
});

test("the list of unreadable builds names apps of the catalogue", () => {
  const ids = listAppIds();
  assert.deepEqual(Object.keys(KNOWN_FAILURES).filter((id) => !ids.includes(id)), []);
});

test("looks at the latest release, then Homebrew, then earlier releases", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url.replace(/^https:\/\/[^/]+/, ""));
    return new Response("", { status: 404 });
  });
  const app = { repository: "https://github.com/example/app", install: [{ method: "homebrew", cask: "app" }] };
  for (const { find } of createSources(createClient())) assert.equal(await find(app), null);
  assert.deepEqual(calls, [
    "/repos/example/app/releases/latest", "/api/cask/app.json", "/repos/example/app/releases?per_page=30",
  ]);
});

const sevenZip = ["7zz", "7z"].find((command) => !spawnSync(command).error);
test("unpacks only the outermost app of an archive", { skip: !sevenZip && "7-Zip is not installed" }, () => {
  inTemporaryDirectory((directory) => {
    makeApp(directory, { files: { "Helpers/Inner.app/Contents/Info.plist": build({}) } });
    writeFileSync(join(directory, "README.txt"), "read me");
    const archive = join(directory, "app.zip");
    assert.equal(spawnSync(sevenZip, ["a", archive, "Example.app", "README.txt"], { cwd: directory }).status, 0);
    const app = unpackApp(archive, join(directory, "out"));
    assert.equal(app, join(directory, "out/Example.app"));
    assert.equal(analyseApp(app).framework, "AppKit");

    const empty = join(directory, "empty.zip");
    spawnSync(sevenZip, ["a", empty, "README.txt"], { cwd: directory });
    assert.equal(unpackApp(empty, join(directory, "out2")), null);
    writeFileSync(join(directory, "broken.dmg"), "not an archive");
    assert.throws(() => unpackApp(join(directory, "broken.dmg"), directory), /cannot read/);
  });
});

test("unpacks frameworks, whose links pass through another link", { skip: !sevenZip && "7-Zip is not installed" }, () => {
  inTemporaryDirectory((directory) => {
    const app = makeApp(directory, { files: { "Frameworks/QtCore.framework/Versions/A/QtCore": "code" } });
    const framework = join(app, "Contents/Frameworks/QtCore.framework");
    symlinkSync("A", join(framework, "Versions/Current"));
    // 7-Zip only objects when the first link is unpacked first, hence a name after "Versions".
    symlinkSync("Versions/Current/QtCore", join(framework, "Z"));
    const archive = join(directory, "app.zip");
    assert.equal(spawnSync(sevenZip, ["a", "-snl", archive, "Example.app"], { cwd: directory }).status, 0);
    assert.deepEqual(analyseApp(unpackApp(archive, join(directory, "out"))), analyseApp(app));
  });
});

test("unpacks an app from a tar and from an archive in an archive", { skip: !sevenZip && "7-Zip is not installed" }, () => {
  inTemporaryDirectory((directory) => {
    const expected = analyseApp(makeApp(directory));
    const run = (command, ...args) => assert.equal(spawnSync(command, args, { cwd: directory }).status, 0);
    run("tar", "-czf", "app.tar.gz", "Example.app");
    run("tar", "-cJf", "app.tar.xz", "Example.app");
    run(sevenZip, "a", "inner.zip", "Example.app");
    run(sevenZip, "a", "outer.zip", "inner.zip");
    for (const name of ["app.tar.gz", "app.tar.xz", "outer.zip"]) {
      const app = unpackApp(join(directory, name), join(directory, `out-${name}`));
      assert.deepEqual(analyseApp(app), expected, name);
    }
  });
});

test("prefers the app with the name from the data file", { skip: !sevenZip && "7-Zip is not installed" }, () => {
  inTemporaryDirectory((directory) => {
    for (const name of ["My App", "Tool"]) {
      mkdirSync(join(directory, `${name}.app/Contents`), { recursive: true });
      writeFileSync(join(directory, `${name}.app/Contents/Info.plist`), "");
    }
    spawnSync(sevenZip, ["a", "app.zip", "My App.app", "Tool.app"], { cwd: directory });
    const unpacked = (name) => unpackApp(join(directory, "app.zip"), join(directory, "out"), name);
    assert.equal(unpacked("MyApp"), join(directory, "out/My App.app"));
    assert.equal(unpacked("Other"), join(directory, "out/Tool.app"));

    renameSync(join(directory, "Tool.app"), join(directory, "Tool Installer.app"));
    spawnSync(sevenZip, ["a", "installer.zip", "Tool Installer.app"], { cwd: directory });
    assert.equal(unpackApp(join(directory, "installer.zip"), join(directory, "out"), "Tool"), null);

    const inside = "Tool Installer.app/Contents/Resources/Tool.app";
    mkdirSync(join(directory, inside, "Contents"), { recursive: true });
    writeFileSync(join(directory, inside, "Contents/Info.plist"), "");
    spawnSync(sevenZip, ["a", "nested.zip", "Tool Installer.app"], { cwd: directory });
    assert.equal(unpackApp(join(directory, "nested.zip"), join(directory, "out"), "Tool"), join(directory, "out", inside));
  });
});
