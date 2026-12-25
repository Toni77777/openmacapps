import Link from "next/link";
import { type Entry, UNCHECKED } from "@/lib/entry";
import { builtWithLabel, valueLabel } from "@/lib/facets";
import { formatSize } from "@/lib/format";
import { appPath } from "@/lib/routes";
import { AppIcon } from "./app-icon";
import styles from "./app-list.module.css";
import { StatusMark } from "./status-mark";

export function AppList({ entries }: { entries: readonly Entry[] }) {
  return (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <li key={entry.id} className={styles.row}>
          <AppIcon app={entry} />
          <div className={styles.about}>
            <h3>
              <Link href={appPath(entry.id)} prefetch={false}>
                {entry.name}
              </Link>
            </h3>
            <p className={styles.description}>{entry.description}</p>
            <Facts entry={entry} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * What it is built with, its size and whether the project is alive.
 * Facts that are not checked yet are left out; the app page says so.
 */
function Facts({ entry }: { entry: Entry }) {
  const hasRuntime = entry.runtime !== UNCHECKED;
  const hasStatus = entry.status !== UNCHECKED;
  if (!hasRuntime && !hasStatus) return null;

  return (
    <p className={styles.facts}>
      {hasRuntime && <span>{builtWithLabel(entry)}</span>}
      {entry.sizeBytes !== null && <span>{formatSize(entry.sizeBytes)}</span>}
      {hasStatus && (
        <span>
          <StatusMark status={entry.status} />
          {valueLabel("status", entry.status)}
        </span>
      )}
    </p>
  );
}
