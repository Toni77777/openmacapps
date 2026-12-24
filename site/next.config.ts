import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // GitHub Pages serves /apps/stats/ from apps/stats/index.html.
  trailingSlash: true,
  // GitHub Pages serves a project site under /<repository>. The deploy workflow sets this.
  basePath: process.env.BASE_PATH ?? "",
  // The repository root has its own lockfile, so Next.js cannot guess which root is meant.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
