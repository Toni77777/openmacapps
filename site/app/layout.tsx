import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import { METHODOLOGY_URL, REPOSITORY_URL, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";
import styles from "./layout.module.css";

const archivo = localFont({
  src: "../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: open source Mac apps`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, type: "website" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a href="#content" className={styles.skip}>
          Skip to content
        </a>
        <header className={styles.header}>
          <Link href="/" className={styles.wordmark}>
            {SITE_NAME}
          </Link>
          <nav className={styles.nav} aria-label="Project">
            <a href={METHODOLOGY_URL}>Methodology</a>
            <a href={REPOSITORY_URL}>GitHub</a>
          </nav>
        </header>
        <main id="content" className={styles.main}>
          {children}
        </main>
        <footer className={styles.footer}>
          <p>
            Something missing or wrong?{" "}
            <a href={`${REPOSITORY_URL}/issues/new/choose`}>Open an issue</a> or edit the data
            on <a href={`${REPOSITORY_URL}/tree/main/data/apps`}>GitHub</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
