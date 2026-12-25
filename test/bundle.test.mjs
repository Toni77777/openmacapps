import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, buildBinary } from "plist";
import { analyseApp } from "../scripts/bundle/analyse.mjs";
import { readMachO } from "../scripts/bundle/macho.mjs";
import { fetchCask, fetchLatestRelease, namedArch, rankAssets, unpackApp } from "../scripts/bundle/release.mjs";
import { analyseRelease, writeBundle } from "../scripts/bundle/sync.mjs";
import { checkApp } from "../scripts/validate.mjs";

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
    ...files,
  };
  for (const [path, data] of Object.entries(contents)) {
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
  assert.throws(() => analyse({ info: { CFBundleExecutable: "Missing" } }), /not found/);
  assert.throws(() => analyse({ executable: "#!/bin/sh\n" }), /not a 64-bit Mach-O/);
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
  const text = writeBundle(complete, bundle);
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
  assert.deepEqual(await fetchLatestRelease(repository, "secret"), { tag: "v2", assets: [asset("App.dmg")] });
  assert.equal(mock.mock.calls[0].arguments[0], "https://api.github.com/repos/example/example-app/releases/latest");
  assert.equal(mock.mock.calls[0].arguments[1].headers.authorization, "Bearer secret");
  assert.equal(await fetchLatestRelease(repository), null);
  await assert.rejects(fetchLatestRelease(repository), /403/);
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
  const { tag, files } = await fetchCask("app");
  assert.equal(tag, "3.0");
  assert.deepEqual(files, [asset("App-3.0-arm64.dmg"), { ...asset("App-3.0-intel64.dmg"), arch: "x86_64" }]);
  assert.equal(await fetchCask("missing"), null);
  assert.equal(await fetchCask("someone/tap/app"), null);
  await assert.rejects(fetchCask("app"), /500/);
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
  });
});
