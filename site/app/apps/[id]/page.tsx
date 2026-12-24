import type { Metadata } from "next";
import Link from "next/link";
import { AppFacts } from "@/components/app-facts";
import { AppIcon } from "@/components/app-icon";
import { AppList } from "@/components/app-list";
import { CopyButton } from "@/components/copy-button";
import { getApp, getAppIds } from "@/lib/apps";
import { type Entry, valueLabel } from "@/lib/catalogue";
import { getEntries } from "@/lib/entries";
import { REPOSITORY_URL } from "@/lib/site";
import type { InstallMethod } from "@/lib/types";
import styles from "./page.module.css";

const RELATED_APPS = 6;

export const dynamicParams = false;

export function generateStaticParams() {
  return getAppIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/apps/[id]">): Promise<Metadata> {
  const app = getApp((await params).id);
  return {
    title: app.name,
    description: app.description,
    openGraph: { title: app.name, description: app.description },
  };
}

export default async function AppPage({ params }: PageProps<"/apps/[id]">) {
  const app = getApp((await params).id);
  const category = valueLabel("category", app.category);
  const categoryUrl = `/categories/${app.category}/`;
  const others = getEntries().filter(
    (entry) => entry.category === app.category && entry.id !== app.id,
  );
  // Closest first: the same subcategory, then the rest of the category.
  const isClose = (entry: Entry) => entry.subcategory === app.subcategory;
  const related = [...others.filter(isClose), ...others.filter((entry) => !isClose(entry))].slice(
    0,
    RELATED_APPS,
  );

  return (
    <article>
      <Link href={categoryUrl} className={styles.back}>
        Back to {category}
      </Link>

      <div className={styles.header}>
        <AppIcon id={app.id} category={app.category} />
        <div>
          <h1>{app.name}</h1>
          <p>{app.description}</p>
          <MainLink install={app.install} repository={app.repository} />
        </div>
      </div>

      <AppFacts app={app} />

      <div className={styles.columns}>
        <section>
          <h2>Install</h2>
          <ul className={styles.install}>
            {app.install.map((method) => (
              <li key={method.method}>
                <Install method={method} repository={app.repository} />
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Source</h2>
          <p>
            <a href={app.repository}>{app.repository.replace("https://", "")}</a>
          </p>
          <p>
            <a href={`${REPOSITORY_URL}/blob/main/data/apps/${app.id}.yaml`}>
              Correct the data on this page
            </a>
          </p>
          {app.alternative_to && (
            <>
              <h2>Alternative to</h2>
              <p>{new Intl.ListFormat("en").format(app.alternative_to)}</p>
            </>
          )}
        </section>
      </div>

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

function Install({ method, repository }: { method: InstallMethod; repository: string }) {
  switch (method.method) {
    case "homebrew": {
      const command = `brew install --cask ${method.cask}`;
      return (
        <>
          <h3>Homebrew</h3>
          <div className={styles.command}>
            <code>{command}</code>
            <CopyButton text={command} />
          </div>
        </>
      );
    }
    case "download":
      return (
        <>
          <h3>Download</h3>
          <a href={method.url}>Get the latest build from {new URL(method.url).hostname}</a>
        </>
      );
    case "source":
      return (
        <>
          <h3>Build from source</h3>
          <a href={repository}>Follow the instructions in the repository</a>
        </>
      );
  }
}
