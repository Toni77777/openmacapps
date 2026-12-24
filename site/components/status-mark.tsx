import styles from "./status-mark.module.css";

/** Decorative: always shown next to the name of the status. */
export function StatusMark({ status }: { status: string }) {
  return <span className={styles.mark} data-status={status} aria-hidden="true" />;
}
