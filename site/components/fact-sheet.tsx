import type { ReactNode } from "react";
import { valueLabel } from "@/lib/facets";
import { formatDate, formatInteger, formatSize } from "@/lib/format";
import type { App, BundleFacts, GitHubFacts } from "@/lib/types";
import styles from "./fact-sheet.module.css";
import { Glyph } from "./glyph";
import { StatusMark } from "./status-mark";

/** Everything that was checked about an app, with the date and the source. */
export function FactSheet({ app }: { app: App }) {
  const { bundle, github, repository } = app;
  return (
    <section aria-label="Facts">
      {bundle ? (
        <BundleGroup bundle={bundle} />
      ) : (
        <p className={styles.missing}>
          {bundle === null
            ? "The project publishes no ready-made build, so there is nothing to inspect."
            : "What the app is built with and its size are not checked yet."}
        </p>
      )}
      {github ? (
        <GitHubGroup app={app} github={github} />
      ) : (
        <p className={styles.missing}>GitHub data is not checked yet.</p>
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
        Idle memory is not measured yet.
      </p>
    </section>
  );
}

function BundleGroup({ bundle }: { bundle: BundleFacts }) {
  const runtime = valueLabel("runtime", bundle.runtime);
  return (
    <dl className={styles.tiles}>
      <Fact name="Built with" glyph="app-window-mac">
        {runtime}
        <Detail>{bundle.framework !== runtime && bundle.framework}</Detail>
      </Fact>
      <Fact name="Size" glyph="hard-drive">
        {formatSize(bundle.size_bytes)}
        <Detail>on disk</Detail>
      </Fact>
      <Fact name="Runs on" glyph="laptop">
        {bundle.min_macos ? `macOS ${bundle.min_macos.replace(/(\.0)+$/, "")}` : "macOS"}
        <Detail>{bundle.min_macos ? "or later" : "version not declared"}</Detail>
      </Fact>
      <Fact name="Processor" glyph="cpu">
        {bundle.architectures.includes("arm64") ? "Apple Silicon" : "Intel only"}
        <Detail>{processorDetail(bundle.architectures)}</Detail>
      </Fact>
    </dl>
  );
}

function processorDetail(architectures: BundleFacts["architectures"]) {
  if (!architectures.includes("arm64")) return null;
  return architectures.includes("x86_64") ? "and Intel" : "only";
}

function GitHubGroup({ app, github }: { app: App; github: GitHubFacts }) {
  const release = github.last_release;
  return (
    <dl className={styles.more}>
      <Fact name="Activity">
        <StatusMark status={github.status} />
        {valueLabel("status", github.status)}
        <Detail>
          {github.archived ? "archived by its owner" : `commit ${formatDate(github.last_commit_at)}`}
        </Detail>
      </Fact>
      <Fact name="Last release">
        {release ? release.tag : "None"}
        <Detail>{release && formatDate(release.published_at)}</Detail>
      </Fact>
      <Fact name="License">
        {app.license ? (
          <a href={app.license_url}>{app.license}</a>
        ) : (
          (github.license ?? "Unknown to GitHub")
        )}
      </Fact>
      <Fact name="Stars">
        <Glyph name="star" className={styles.star} />
        {formatInteger(github.stars)}
      </Fact>
      <Fact name="Main language">{github.language ?? "None reported"}</Fact>
    </dl>
  );
}

/** With a glyph, the icon replaces the name on screen. Screen readers still get the name. */
function Fact({ name, glyph, children }: { name: string; glyph?: string; children: ReactNode }) {
  return (
    <div>
      <dt>
        {glyph ? (
          <>
            <Glyph name={glyph} />
            <span className="visually-hidden">{name}</span>
          </>
        ) : (
          name
        )}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function Detail({ children }: { children: ReactNode }) {
  return children ? <small>{children}</small> : null;
}
