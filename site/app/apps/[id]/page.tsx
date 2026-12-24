import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { FactsLabel } from "@/components/facts-label";
import { getApp, getAppIds } from "@/lib/apps";
import { valueLabel } from "@/lib/catalogue";
import { REPOSITORY_URL } from "@/lib/site";
import type { InstallMethod } from "@/lib/types";
import styles from "./page.module.css";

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

  return (
    <article className={styles.layout}>
      <div className={styles.about}>
        <p className={styles.breadcrumb}>
          <Link href="/">All apps</Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/?category=${app.category}`}>{valueLabel("category", app.category)}</Link>
        </p>
        <h1>{app.name}</h1>
        <p className={styles.description}>{app.description}</p>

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

        {app.replaces && (
          <section>
            <h2>Can replace</h2>
            <p>{new Intl.ListFormat("en").format(app.replaces)}</p>
          </section>
        )}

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
        </section>
      </div>

      <FactsLabel app={app} />
    </article>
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
