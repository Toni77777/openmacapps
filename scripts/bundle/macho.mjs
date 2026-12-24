// Reads the few Mach-O facts that the bundle analysis needs.
// Format reference: <mach-o/loader.h> and <mach-o/fat.h>.

const FAT_MAGIC = 0xcafebabe;
const FAT_MAGIC_64 = 0xcafebabf;
const MH_MAGIC_64 = 0xfeedfacf;
const CPU_NAMES = new Map([
  [0x0100000c, "arm64"],
  [0x01000007, "x86_64"],
]);

const LC_SEGMENT_64 = 0x19;
const LC_VERSION_MIN_MACOSX = 0x24;
const LC_BUILD_VERSION = 0x32;
const PLATFORM_MACOS = 1;
// LC_LOAD_DYLIB, LC_LOAD_WEAK_DYLIB, LC_REEXPORT_DYLIB
const DYLIB_COMMANDS = new Set([0x0c, 0x80000018, 0x8000001f]);

const cString = (buffer) => buffer.toString("latin1").replace(/\0.*$/s, "");

function version(packed) {
  const [major, minor, patch] = [packed >>> 16, (packed >>> 8) & 0xff, packed & 0xff];
  return patch > 0 ? `${major}.${minor}.${patch}` : `${major}.${minor}`;
}

/** Returns null for a slice of another architecture, such as i386 or PowerPC. */
function readSlice(file, offset) {
  if (file.readUInt32LE(offset) !== MH_MAGIC_64) return null;
  const arch = CPU_NAMES.get(file.readUInt32LE(offset + 4));
  if (!arch) return null;

  const slice = { arch, minMacos: null, libraries: [], sections: new Set() };
  let at = offset + 32;
  for (let left = file.readUInt32LE(offset + 16); left > 0; left -= 1) {
    const command = file.readUInt32LE(at);
    const size = file.readUInt32LE(at + 4);
    if (size < 8) throw new Error("malformed Mach-O load command");

    if (DYLIB_COMMANDS.has(command)) {
      slice.libraries.push(cString(file.subarray(at + file.readUInt32LE(at + 8), at + size)));
    } else if (command === LC_SEGMENT_64) {
      const count = file.readUInt32LE(at + 64);
      for (let section = at + 72, i = 0; i < count; i += 1, section += 80) {
        const isEmpty = file.readBigUInt64LE(section + 40) === 0n;
        if (!isEmpty) slice.sections.add(cString(file.subarray(section, section + 16)));
      }
    } else if (command === LC_VERSION_MIN_MACOSX) {
      slice.minMacos = version(file.readUInt32LE(at + 8));
    } else if (command === LC_BUILD_VERSION && file.readUInt32LE(at + 8) === PLATFORM_MACOS) {
      slice.minMacos = version(file.readUInt32LE(at + 12));
    }
    at += size;
  }
  return slice;
}

/** Returns one entry for each arm64 or x86_64 slice. Empty when the file is not Mach-O. */
export function readMachO(file) {
  if (file.length < 32) return [];
  const magic = file.readUInt32BE(0);
  if (magic !== FAT_MAGIC && magic !== FAT_MAGIC_64) {
    return [readSlice(file, 0)].filter(Boolean);
  }
  const is64 = magic === FAT_MAGIC_64;
  const slices = [];
  for (let i = 0; i < file.readUInt32BE(4); i += 1) {
    const entry = 8 + i * (is64 ? 32 : 20);
    const offset = is64 ? Number(file.readBigUInt64BE(entry + 8)) : file.readUInt32BE(entry + 8);
    slices.push(readSlice(file, offset));
  }
  return slices.filter(Boolean);
}
