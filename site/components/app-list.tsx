import Link from "next/link";
import { type Entry, NO_BUILD, UNCHECKED, valueLabel } from "@/lib/catalogue";
import { formatSize } from "@/lib/format";
import { AppIcon } from "./app-icon";
import styles from "./app-list.module.css";
import { StatusMark } from "./status-mark";

export function AppList({ entries }: { entries: Entry[] }) {
  return (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <li key={entry.id} className={styles.row}>
          <AppIcon id={entry.id} category={entry.category} />
          <div className={styles.about}>
            <div className={styles.title}>
              <h3>
                <Link href={`/apps/${entry.id}/`} prefetch={false}>
                  {entry.name}
                </Link>
              </h3>
              {entry.sizeBytes !== null && (
                <span className={styles.size}>{formatSize(entry.sizeBytes)}</span>
              )}
            </div>
            <p>{entry.description}</p>
            <Facts entry={entry} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** What it is built with, and a warning when the project has slowed down or stopped. */
function Facts({ entry }: { entry: Entry }) {
  const isChecked = entry.runtime !== UNCHECKED && entry.runtime !== NO_BUILD;
  const builtWith =
    entry.runtime === "native" || !isChecked
      ? valueLabel("runtime", entry.runtime)
      : (entry.framework ?? valueLabel("runtime", entry.runtime));
  const warning = entry.status === "slow" || entry.status === "abandoned";

  return (
    <p className={styles.facts}>
      <span data-runtime={entry.runtime}>{builtWith}</span>
      {warning && (
        <span>
          <StatusMark status={entry.status} />
          {valueLabel("status", entry.status)}
        </span>
      )}
    </p>
  );
}
