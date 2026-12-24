import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className={styles.intro}>
      <h1>There is no page at this address</h1>
      <p>
        The app may have been renamed or removed. <Link href="/">See all apps</Link>
      </p>
    </div>
  );
}
