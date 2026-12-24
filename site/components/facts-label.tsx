import type { ReactNode } from "react";
import { valueLabel } from "@/lib/catalogue";
import { formatDate, formatInteger, formatSize } from "@/lib/format";
import { METHODOLOGY_URL } from "@/lib/site";
import type { App, BundleFacts, GitHubFacts } from "@/lib/types";
import styles from "./facts-label.module.css";
import { StatusMark } from "./status-mark";

/** Everything that was checked about an app, laid out like the label on a food package. */
export function FactsLabel({ app }: { app: App }) {
  return (
    <aside className={styles.label} aria-labelledby="facts-title">
      <h2 id="facts-title" className={styles.title}>
        App facts
      </h2>

      <section className={styles.group}>
        <h3>The app</h3>
        {app.bundle ? (
          <BundleGroup bundle={app.bundle} />
        ) : (
          <p className={styles.missing}>
            {app.bundle === null
              ? "The project publishes no ready-made build, so there is nothing to inspect."
              : "Nativeness, size and compatibility have not been checked yet."}
          </p>
        )}
      </section>

      <section className={styles.group}>
        <h3>The project</h3>
        {app.github ? (
          <GitHubGroup github={app.github} repository={app.repository} />
        ) : (
          <p className={styles.missing}>GitHub data has not been checked yet.</p>
        )}
      </section>

      <p className={styles.method}>
        <a href={METHODOLOGY_URL}>How these facts are checked</a>
      </p>
    </aside>
  );
}

function BundleGroup({ bundle }: { bundle: BundleFacts }) {
  return (
    <>
      <dl>
        <Fact name="Nativeness" value={valueLabel("runtime", bundle.runtime)} strong />
        <Fact name="Framework" value={bundle.framework ?? "Could not be determined"} />
        <Fact name="Size on disk" value={formatSize(bundle.size_bytes)} />
        <Fact
          name="Apple Silicon"
          value={bundle.architectures.includes("arm64") ? "Yes" : "No, Intel only"}
        />
        <Fact
          name="Minimum macOS"
          value={bundle.min_macos ?? "Not declared"}
        />
        <Fact name="Idle memory" value="Not measured yet" />
      </dl>
      <p className={styles.source}>
        Checked {formatDate(bundle.checked_at)} in{" "}
        <a href={bundle.source_url}>release {bundle.release_tag}</a>
      </p>
    </>
  );
}

function GitHubGroup({ github, repository }: { github: GitHubFacts; repository: string }) {
  const release = github.last_release;
  return (
    <>
      <dl>
        <Fact
          name="Activity"
          strong
          value={
            <>
              <StatusMark status={github.status} />
              {valueLabel("status", github.status)}
              {github.archived && ", archived by its owner"}
            </>
          }
        />
        <Fact name="License" value={github.license ?? "Unknown to GitHub"} />
        <Fact name="Last commit" value={formatDate(github.last_commit_at)} />
        <Fact
          name="Last release"
          value={release ? `${release.tag}, ${formatDate(release.published_at)}` : "None"}
        />
        <Fact name="Main language" value={github.language ?? "None reported"} />
        <Fact name="Stars" value={formatInteger(github.stars)} />
      </dl>
      <p className={styles.source}>
        Checked {formatDate(github.checked_at)} on <a href={repository}>GitHub</a>
      </p>
    </>
  );
}

function Fact({ name, value, strong }: { name: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className={styles.fact} data-strong={strong}>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}
