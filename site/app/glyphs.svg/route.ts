import { readFileSync } from "node:fs";
import { join } from "node:path";
import { glyphNames } from "@/lib/glyphs";

// One file with every icon, so that a page of 300 apps does not repeat the drawings.
export const dynamic = "force-static";

const ICONS = join(process.cwd(), "node_modules/lucide-static/icons");

function symbol(name: string): string {
  const svg = readFileSync(join(ICONS, `${name}.svg`), "utf8");
  const drawing = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg)?.[1];
  if (!drawing) throw new Error(`Cannot read the icon "${name}"`);
  return `<symbol id="${name}" viewBox="0 0 24 24">${drawing.replace(/\s*\n\s*/g, "")}</symbol>`;
}

export function GET() {
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg"><!-- Icons: Lucide, https://lucide.dev/license -->${glyphNames().map(symbol).join("")}</svg>`;
  return new Response(sprite, { headers: { "Content-Type": "image/svg+xml" } });
}
