import Link from "next/link";
import { getApps } from "@/lib/apps";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/categories";
import { METHODOLOGY_URL, REPOSITORY_URL, SITE_NAME, SUGGEST_URL } from "@/lib/site";
import { CategoryNav, type NavItem } from "./category-nav";
import { SearchBox } from "./search-box";
import styles from "./sidebar.module.css";

export function Sidebar() {
  const apps = getApps();
  const items: NavItem[] = [
    { href: "/", label: "Home", glyph: "house" },
    { href: "/apps/", label: "All apps", glyph: "layout-grid", count: apps.length },
    ...CATEGORY_IDS.map((id) => ({
      ...CATEGORIES[id],
      href: `/categories/${id}/`,
      count: apps.filter((app) => app.category === id).length,
    })).filter(({ count }) => count > 0),
  ];

  return (
    <header className={styles.sidebar}>
      <Link href="/" className={styles.wordmark}>
        {SITE_NAME}
      </Link>
      <SearchBox />
      <CategoryNav items={items} />
      <ul className={styles.links}>
        <li>
          <a href={METHODOLOGY_URL}>How we check</a>
        </li>
        <li>
          <a href={SUGGEST_URL}>Suggest an app</a>
        </li>
        <li>
          <a href={REPOSITORY_URL}>GitHub</a>
        </li>
      </ul>
    </header>
  );
}
