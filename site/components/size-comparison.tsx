import Link from "next/link";
import { formatSize } from "@/lib/format";
import { appPath } from "@/lib/routes";
import type { SizedApp } from "@/lib/sizes";
import styles from "./size-comparison.module.css";

/** Bars that show how large an app is next to similar ones. */
export function SizeComparison({ id, apps }: { id: string; apps: SizedApp[] }) {
  const largest = Math.max(...apps.map(({ bytes }) => bytes));
  return (
    <section className={styles.comparison}>
      <h2>Size next to similar apps</h2>
      <ul>
        {apps.map((app) => (
          <li key={app.id} className={app.id === id ? styles.current : undefined}>
            {app.id === id ? (
              <span>{app.name}</span>
            ) : (
              <Link href={appPath(app.id)} prefetch={false}>
                {app.name}
              </Link>
            )}
            <span className={styles.track} aria-hidden="true">
              <span style={{ width: `${(app.bytes / largest) * 100}%` }} />
            </span>
            <span className={styles.size}>{formatSize(app.bytes)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
