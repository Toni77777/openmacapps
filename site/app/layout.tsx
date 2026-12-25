import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";
import {
  METHODOLOGY_URL,
  REPOSITORY_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SUGGEST_URL,
} from "@/lib/site";
import "./globals.css";
import styles from "./layout.module.css";

const onest = localFont({
  src: "../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-onest",
});

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: open source Mac apps`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={onest.variable}>
      <body className={styles.shell}>
        <a href="#content" className={styles.skip}>
          Skip to content
        </a>
        <Sidebar />
        <div className={styles.page}>
          <main id="content" className={styles.main}>
            {children}
          </main>
          <footer className={styles.footer}>
            <p>
              Something missing or wrong? <a href={SUGGEST_URL}>Open an issue</a> or{" "}
              <a href={`${REPOSITORY_URL}/tree/main/data/apps`}>edit the data</a>. See{" "}
              <a href={METHODOLOGY_URL}>how we check</a>.
            </p>
            <p>
              App icons are shown only to identify the apps. Some come from the apps’ own
              repositories and keep their license, the others are drawn for this catalogue.
            </p>
            <p>
              Product names and trademarks belong to their owners and are used here only to identify
              the products. {SITE_NAME} is an independent project. It is not affiliated with,
              sponsored by or endorsed by Apple Inc. or any other company whose products it names.
              Mac and macOS are trademarks of Apple Inc., registered in the U.S. and other countries
              and regions.
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
