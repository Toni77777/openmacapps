import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { Hills } from "@/components/hills";
import { getApp, getAppIds } from "@/lib/apps";
import { toEntry, UNCHECKED, UNKNOWN } from "@/lib/entry";
import { builtWithLabel } from "@/lib/facets";
import { formatSize } from "@/lib/format";
import { PREVIEW_SIZE, SITE_NAME } from "@/lib/site";

// The pictures that messengers and social networks show next to a shared link:
// home.png for the site and <app id>.png for every app page.

export const dynamic = "force-static";
export const dynamicParams = false;

const HOME = "home.png";

// The image renderer reads neither woff2 nor variable fonts, unlike the pages.
const font = (weight: 400 | 600) => ({
  name: "Onest",
  weight,
  data: readFileSync(
    join(process.cwd(), `node_modules/@fontsource/onest/files/onest-latin-${weight}-normal.woff`),
  ),
});
const options = { ...PREVIEW_SIZE, fonts: [font(400), font(600)] };

export function generateStaticParams() {
  return [HOME, ...getAppIds().map((id) => `${id}.png`)].map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: RouteContext<"/previews/[file]">) {
  const { file } = await params;
  return new ImageResponse(
    file === HOME ? <HomePreview /> : <AppPreview id={file.slice(0, -".png".length)} />,
    options,
  );
}

function HomePreview() {
  return (
    <Frame background="#fbe3d6">
      <Hills width={1200} height={417} style={{ position: "absolute", left: 0, bottom: -57 }} />
      <div style={{ fontSize: 40, fontWeight: 600, color: "#3b34b8" }}>{SITE_NAME}</div>
      <div
        style={{
          maxWidth: 800,
          marginTop: 16,
          fontSize: 88,
          fontWeight: 600,
          letterSpacing: -2,
          lineHeight: 1.1,
        }}
      >
        Open source apps for your Mac
      </div>
    </Frame>
  );
}

function AppPreview({ id }: { id: string }) {
  const entry = toEntry(getApp(id));
  const facts = [
    entry.runtime !== UNCHECKED && builtWithLabel(entry),
    entry.sizeBytes !== null && formatSize(entry.sizeBytes),
    entry.license !== UNCHECKED && entry.license !== UNKNOWN && entry.license,
  ].filter((fact) => fact !== false);
  return (
    <Frame background="#eceefb">
      <div style={{ fontSize: 96, fontWeight: 600, letterSpacing: -3, lineHeight: 1.1 }}>
        {entry.name}
      </div>
      <div style={{ marginTop: 24, fontSize: 42, lineHeight: 1.35, color: "#5a5e7e" }}>
        {entry.description}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: "auto" }}>
        {facts.map((fact) => (
          <div
            key={fact}
            style={{ padding: "12px 28px", borderRadius: 40, background: "#fff", fontSize: 32 }}
          >
            {fact}
          </div>
        ))}
        <div style={{ marginLeft: "auto", fontSize: 34, fontWeight: 600, color: "#3b34b8" }}>
          {SITE_NAME}
        </div>
      </div>
    </Frame>
  );
}

function Frame({ background, children }: { background: string; children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: 72,
        background,
        color: "#1b1c38",
        fontFamily: "Onest",
      }}
    >
      {children}
    </div>
  );
}
