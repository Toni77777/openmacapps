import { valueLabel } from "@/lib/facets";
import { formatAge, formatDate } from "@/lib/format";
import { explainStatus } from "@/lib/status";
import type { GitHubFacts } from "@/lib/types";
import styles from "./project-status.module.css";
import { StatusMark } from "./status-mark";

/** Whether the project is still alive, and the dates that say so. */
export function ProjectStatus({ github }: { github: GitHubFacts }) {
  const { status, checked_at, last_commit_at, last_release } = github;
  return (
    <section className={styles.panel}>
      <div className={styles.verdict}>
        <h2>Is the project alive?</h2>
        <p className={styles.status}>
          <StatusMark status={status} />
          {valueLabel("status", status)}
        </p>
        <p>{explainStatus(github)}</p>
      </div>
      <dl className={styles.dates}>
        <div>
          <dt>Last commit</dt>
          <dd>
            {formatAge(last_commit_at, checked_at)}
            <small>{formatDate(last_commit_at)}</small>
          </dd>
        </div>
        <div>
          <dt>Last release</dt>
          <dd>
            {last_release ? formatAge(last_release.published_at, checked_at) : "None on GitHub"}
            {last_release && (
              <small>
                {formatDate(last_release.published_at)}, {last_release.tag}
              </small>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
