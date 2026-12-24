import { Suspense } from "react";
import { Catalogue, CatalogueView } from "@/components/catalogue";
import { getApps } from "@/lib/apps";
import { facetOptions, NO_FILTERS, sortEntries, toEntry } from "@/lib/catalogue";
import styles from "./page.module.css";

export default function HomePage() {
  const entries = sortEntries(getApps().map(toEntry));
  const options = facetOptions(entries);

  return (
    <>
      <div className={styles.intro}>
        <h1>Open source Mac apps, with the facts checked</h1>
        <p>
          See whether an app is native or Electron, how large it is, and whether anyone still
          maintains it. The facts come from its latest release and from GitHub.
        </p>
      </div>
      {/* Filters live in the URL, which a static page only knows in the browser.
          The fallback puts the whole catalogue into the HTML. */}
      <Suspense
        fallback={<CatalogueView entries={entries} options={options} filters={NO_FILTERS} />}
      >
        <Catalogue entries={entries} options={options} />
      </Suspense>
    </>
  );
}
