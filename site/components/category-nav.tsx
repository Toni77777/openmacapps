"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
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
  const list = useRef<HTMLUListElement>(null);

  // On phones the categories are a row that scrolls sideways, so bring the open one into view.
  useEffect(() => {
    const row = list.current;
    const current = row?.querySelector('[aria-current="page"]');
    if (!row || !current) return;
    const { left, width } = current.getBoundingClientRect();
    row.scrollLeft += left + width / 2 - window.innerWidth / 2;
  }, [pathname]);

  return (
    <nav aria-label="Catalogue">
      <ul ref={list} className={styles.items}>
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
