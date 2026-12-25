import Link from "next/link";
import { CATEGORIES, CATEGORY_IDS } from "@/lib/categories";
import { getEntries } from "@/lib/entries";
import { ALL_APPS_PATH, categoryPath, HOME_PATH } from "@/lib/routes";
import { METHODOLOGY_URL, REPOSITORY_URL, SITE_NAME, SUGGEST_URL } from "@/lib/site";
import { CategoryNav, type NavItem } from "./category-nav";
import { SearchBox } from "./search-box";
import styles from "./sidebar.module.css";

export function Sidebar() {
  const entries = getEntries();
  const items: NavItem[] = [
    { href: HOME_PATH, label: "Home", glyph: "house" },
    { href: ALL_APPS_PATH, label: "All apps", glyph: "layout-grid", count: entries.length },
    ...CATEGORY_IDS.map((id) => ({
      ...CATEGORIES[id],
      href: categoryPath(id),
      count: entries.filter((entry) => entry.category === id).length,
    })).filter(({ count }) => count > 0),
  ];

  return (
    <header className={styles.sidebar}>
      <Link href={HOME_PATH} className={styles.wordmark}>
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
