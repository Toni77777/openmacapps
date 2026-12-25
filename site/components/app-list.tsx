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
 * What it is built with, its size, and a warning when the project has slowed down or stopped.
 * Facts that are not checked yet are left out; the app page says so.
 */
function Facts({ entry }: { entry: Entry }) {
  const isChecked = entry.runtime !== UNCHECKED;
  const warning = entry.status === "slow" || entry.status === "abandoned";
  if (!isChecked && !warning) return null;

  return (
    <p className={styles.facts}>
      {isChecked && <span>{builtWithLabel(entry)}</span>}
      {entry.sizeBytes !== null && <span>{formatSize(entry.sizeBytes)}</span>}
      {warning && (
        <span>
          <StatusMark status={entry.status} />
          {valueLabel("status", entry.status)}
        </span>
      )}
    </p>
  );
}
