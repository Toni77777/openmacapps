import type { ReactNode } from "react";
import { valueLabel } from "@/lib/catalogue";
import { formatDate, formatInteger, formatSize } from "@/lib/format";
import { METHODOLOGY_URL } from "@/lib/site";
import type { App, BundleFacts, GitHubFacts } from "@/lib/types";
import styles from "./app-facts.module.css";
import { StatusMark } from "./status-mark";

/** Everything that was checked about an app, with the date and the source. */
export function AppFacts({ app: { bundle, github, repository } }: { app: App }) {
  return (
    <section className={styles.facts} aria-label="Facts">
      {bundle ? (
        <BundleGroup bundle={bundle} />
      ) : (
        <p className={styles.missing}>
          {bundle === null
            ? "The project publishes no ready-made build, so there is nothing to inspect."
            : "The latest release has not been inspected yet, so what the app is built with and its size are not known."}
        </p>
      )}
      {github ? (
        <GitHubGroup github={github} />
      ) : (
        <p className={styles.missing}>GitHub data has not been checked yet.</p>
      )}
      <p className={styles.source}>
        {bundle && (
          <>
            Release <a href={bundle.source_url}>{bundle.release_tag}</a> inspected on{" "}
            {formatDate(bundle.checked_at)}.{" "}
          </>
        )}
        {github && (
          <>
            <a href={repository}>GitHub</a> read on {formatDate(github.checked_at)}.{" "}
          </>
        )}
        <a href={METHODOLOGY_URL}>How the facts are checked</a>
      </p>
    </section>
  );
}

function BundleGroup({ bundle }: { bundle: BundleFacts }) {
  const runtime = valueLabel("runtime", bundle.runtime);
  return (
    <dl className={styles.main}>
      <Fact name="Built with" detail={bundle.framework !== runtime && bundle.framework}>
        {runtime}
      </Fact>
      <Fact name="Size on disk">{formatSize(bundle.size_bytes)}</Fact>
      <Fact name="Runs on" detail={bundle.min_macos && "or later"}>
        {bundle.min_macos ? `macOS ${bundle.min_macos.replace(/(\.0)+$/, "")}` : "Not declared"}
      </Fact>
      <Fact name="Processor" detail={processorDetail(bundle.architectures)}>
        {bundle.architectures.includes("arm64") ? "Apple Silicon" : "Intel only"}
      </Fact>
    </dl>
  );
}

function processorDetail(architectures: BundleFacts["architectures"]) {
  if (!architectures.includes("arm64")) return null;
  return architectures.includes("x86_64") ? "and Intel" : "only";
}

function GitHubGroup({ github }: { github: GitHubFacts }) {
  const release = github.last_release;
  return (
    <dl className={styles.more}>
      <Fact name="Activity" detail={github.archived && "Archived by its owner"}>
        <StatusMark status={github.status} />
        {valueLabel("status", github.status)}
      </Fact>
      <Fact name="License">{github.license ?? "Unknown to GitHub"}</Fact>
      <Fact name="Stars">{formatInteger(github.stars)}</Fact>
      <Fact name="Last commit">{formatDate(github.last_commit_at)}</Fact>
      <Fact name="Last release" detail={release?.tag}>
        {release ? formatDate(release.published_at) : "None"}
      </Fact>
      <Fact name="Main language">{github.language ?? "None reported"}</Fact>
      <Fact name="Idle memory">Not measured yet</Fact>
    </dl>
  );
}

function Fact({
  name,
  detail,
  children,
}: {
  name: string;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        {children}
        {detail && <small>{detail}</small>}
      </dd>
    </div>
  );
}
