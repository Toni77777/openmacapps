import type { Entry } from "@/lib/entry";
import styles from "./status-mark.module.css";

/** Decorative: always shown next to the name of the status. */
export function StatusMark({ status }: Pick<Entry, "status">) {
  return <span className={styles.mark} data-status={status} aria-hidden="true" />;
}
