import type { Metadata } from "next";
import Link from "next/link";
import { AppCover } from "@/components/app-cover";
import { AppList } from "@/components/app-list";
import { FactSheet } from "@/components/fact-sheet";
import { SizeComparison } from "@/components/size-comparison";
import { getApp, getAppIds } from "@/lib/apps";
import { getEntries } from "@/lib/entries";
import { valueLabel } from "@/lib/facets";
import { pageMetadata } from "@/lib/metadata";
import { relatedEntries } from "@/lib/related";
import { appPath, categoryPath } from "@/lib/routes";
import { METHODOLOGY_URL, REPOSITORY_URL } from "@/lib/site";
import { compareSizes } from "@/lib/sizes";
import type { InstallMethod } from "@/lib/types";
import styles from "./page.module.css";

const RELATED_APPS = 6;

export const dynamicParams = false;

export function generateStaticParams() {
  return getAppIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/apps/[id]">): Promise<Metadata> {
  const app = getApp((await params).id);
  return pageMetadata({
    title: app.name,
    description: app.description,
    path: appPath(app.id),
    preview: app.id,
  });
}

export default async function AppPage({ params }: PageProps<"/apps/[id]">) {
  const app = getApp((await params).id);
  const category = valueLabel("category", app.category);
  const categoryUrl = categoryPath(app.category);
  const entries = getEntries();
  const sizes = compareSizes(app.id, entries);
  const related = relatedEntries(app, entries, RELATED_APPS);

  return (
    <article>
      <Link href={categoryUrl} className={styles.back}>
        Back to {category}
      </Link>

      <AppCover app={app}>
        <MainLink install={app.install} repository={app.repository} />
      </AppCover>

      <FactSheet app={app} />

      {sizes.length > 0 && <SizeComparison id={app.id} apps={sizes} />}

      {app.alternative_to && (
        <p className={styles.alternatives}>
          Alternative to {new Intl.ListFormat("en").format(app.alternative_to)}
        </p>
      )}
      <ul className={styles.links}>
        <li>
          <a href={app.repository}>{app.repository.replace("https://", "")}</a>
        </li>
        <li>
          <a href={`${REPOSITORY_URL}/blob/main/data/apps/${app.id}.yaml`}>
            Correct the data on this page
          </a>
        </li>
        <li>
          <a href={METHODOLOGY_URL}>How the facts are checked</a>
        </li>
      </ul>

      {related.length > 0 && (
        <section className={styles.related}>
          <h2>
            More in <Link href={categoryUrl}>{category}</Link>
          </h2>
          <AppList entries={related} />
        </section>
      )}
    </article>
  );
}

function MainLink({ install, repository }: { install: InstallMethod[]; repository: string }) {
  const download = install.find((method) => method.method === "download");
  return download ? (
    <a href={download.url} className={styles.main}>
      Download from {new URL(download.url).hostname}
    </a>
  ) : (
    <a href={repository} className={styles.main}>
      Open on GitHub
    </a>
  );
}
