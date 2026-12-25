import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppIcon } from "@/components/app-icon";
import { AppList } from "@/components/app-list";
import { Hills } from "@/components/hills";
import { getEntries } from "@/lib/entries";
import type { Entry } from "@/lib/entry";
import { pageMetadata } from "@/lib/metadata";
import { type Alternative, findAlternatives, findPopular, SMALL_MENU_BAR_APPS } from "@/lib/picks";
import {
  ALL_APPS_PATH,
  appPath,
  categoryPath,
  collectionPath,
  HOME_PATH,
  searchPath,
} from "@/lib/routes";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";
import styles from "./page.module.css";

const LISTED_APPS = 6;
const LISTED_ALTERNATIVES = 8;

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: HOME_PATH }),
  title: { absolute: SITE_TITLE },
};

export default function HomePage() {
  const entries = getEntries();
  const inspected = entries.filter(({ sizeBytes }) => sizeBytes !== null).length;
  const featured = SMALL_MENU_BAR_APPS;
  const featuredEntries = entries.filter(featured.includes);
  const screenshots = entries.filter(
    (entry) => entry.category === "screenshots" && entry.subcategory === "screenshots",
  );

  return (
    <>
      <div className={styles.intro}>
        <h1>Open source apps for your Mac</h1>
        <p>
          See which ones are still maintained, what they are built with and how big they are. We
          have looked inside {inspected} of {entries.length} so far.
        </p>
      </div>

      <div className={styles.panels}>
        <Panel
          href={collectionPath(featured.id)}
          title={featured.title}
          note={`${featuredEntries.length} native apps, each under 10 MB`}
          icons={featuredEntries.slice(0, 5)}
          className={styles.dusk}
        >
          <Hills className={styles.hills} />
        </Panel>
        <Panel
          href={`${categoryPath("screenshots")}#screenshots`}
          title="Better screenshots"
          note={`${screenshots.length} apps to pick from`}
          icons={screenshots.slice(0, 4)}
          className={styles.coral}
        />
      </div>

      <section className={styles.section}>
        <h2>Open source alternatives</h2>
        <p>These apps do a similar job. Their features can differ.</p>
        <ul className={styles.alternatives}>
          {findAlternatives(entries)
            .slice(0, LISTED_ALTERNATIVES)
            .map((alternative) => (
              <AlternativeCard key={alternative.product} alternative={alternative} />
            ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Popular apps</h2>
        <AppList entries={findPopular(entries, LISTED_APPS)} />
        <Link href={ALL_APPS_PATH} className={styles.all}>
          See all {entries.length} apps
        </Link>
      </section>
    </>
  );
}

interface PanelProps {
  href: string;
  title: string;
  note: string;
  icons: Entry[];
  /** Sets the colours. */
  className: string | undefined;
  /** The background. */
  children?: ReactNode;
}

function Panel({ href, title, note, icons, className, children }: PanelProps) {
  return (
    <Link href={href} className={`${styles.panel} ${className}`}>
      {children}
      <div className={styles.text}>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      <div className={styles.icons}>
        {icons.map((entry) => (
          <AppIcon key={entry.id} app={entry} />
        ))}
      </div>
    </Link>
  );
}

function AlternativeCard({ alternative: { product, first, others } }: { alternative: Alternative }) {
  const href = others.length === 0 ? appPath(first.id) : searchPath(product);

  return (
    <li>
      <Link href={href} className={styles.alternative}>
        <h3>
          <span>Alternative to</span> {product}
        </h3>
        <p>
          <AppIcon app={first} />
          <span>
            {first.name}
            {others.length > 0 && <small>and {others.length} more</small>}
          </span>
        </p>
      </Link>
    </li>
  );
}
