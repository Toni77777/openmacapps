import type { Metadata } from "next";
import Link from "next/link";
import { AppIcon } from "@/components/app-icon";
import { AppList } from "@/components/app-list";
import { Hills } from "@/components/hills";
import type { Entry } from "@/lib/catalogue";
import { getEntries } from "@/lib/entries";
import { pageMetadata } from "@/lib/metadata";
import { type Alternative, findAlternatives, findPopular, SMALL_MENU_BAR_APPS } from "@/lib/picks";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import styles from "./page.module.css";

const LISTED_APPS = 6;
const LISTED_ALTERNATIVES = 8;

const title = `${SITE_NAME}: open source Mac apps`;

export const metadata: Metadata = {
  ...pageMetadata({ title, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: title },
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
        <Link href={`/collections/${featured.id}/`} className={`${styles.panel} ${styles.dusk}`}>
          <Hills className={styles.hills} />
          <div className={styles.text}>
            <h2>{featured.title}</h2>
            <p>{featuredEntries.length} native apps, each under 10 MB</p>
          </div>
          <Icons entries={featuredEntries.slice(0, 5)} />
        </Link>
        <Link href="/categories/screenshots/#screenshots" className={`${styles.panel} ${styles.coral}`}>
          <div className={styles.text}>
            <h2>Better screenshots</h2>
            <p>{screenshots.length} apps to pick from</p>
          </div>
          <Icons entries={screenshots.slice(0, 4)} />
        </Link>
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
        <Link href="/apps/" className={styles.all}>
          See all {entries.length} apps
        </Link>
      </section>
    </>
  );
}

function Icons({ entries }: { entries: Entry[] }) {
  return (
    <div className={styles.icons}>
      {entries.map((entry) => (
        <AppIcon key={entry.id} id={entry.id} category={entry.category} />
      ))}
    </div>
  );
}

function AlternativeCard({ alternative: { product, first, others } }: { alternative: Alternative }) {
  const href =
    others.length === 0 ? `/apps/${first.id}/` : `/apps/?${new URLSearchParams({ q: product })}`;

  return (
    <li>
      <Link href={href} className={styles.alternative}>
        <h3>
          <span>Alternative to</span> {product}
        </h3>
        <p>
          <AppIcon id={first.id} category={first.category} />
          <span>
            {first.name}
            {others.length > 0 && <small>and {others.length} more</small>}
          </span>
        </p>
      </Link>
    </li>
  );
}
