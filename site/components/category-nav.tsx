"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Glyph } from "./glyph";
import styles from "./sidebar.module.css";

export interface NavItem {
  href: string;
  label: string;
  glyph: string;
  /** Missing on the home page. */
  count?: number;
}

const withoutSlash = (path: string) => path.replace(/\/$/, "");

export function CategoryNav({ items }: { items: NavItem[] }) {
  const pathname = withoutSlash(usePathname());

  return (
    <nav aria-label="Catalogue">
      <ul className={styles.items}>
        {items.map(({ href, label, glyph, count }) => (
          <li key={href}>
            <Link
              href={href}
              className={styles.item}
              aria-current={withoutSlash(href) === pathname ? "page" : undefined}
            >
              <Glyph name={glyph} />
              <span className={styles.label}>{label}</span>
              {count !== undefined && <span className={styles.count}>{count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
