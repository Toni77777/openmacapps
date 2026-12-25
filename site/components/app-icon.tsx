import type { Category } from "@/lib/categories";
import { appGlyph } from "@/lib/glyphs";
import styles from "./app-icon.module.css";
import { Glyph } from "./glyph";

/** Decorative: always shown next to the name of the app. Set --icon-size to resize it. */
export function AppIcon({ id, category }: { id: string; category: Category }) {
  const [glyph, tone] = appGlyph(id, category);
  return (
    <span className={`${styles.icon} ${styles.tone}`} data-tone={tone} aria-hidden="true">
      <Glyph name={glyph} />
    </span>
  );
}
