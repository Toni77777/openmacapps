import Image from "next/image";
import type { Entry } from "@/lib/catalogue";
import { appGlyph } from "@/lib/glyphs";
import { isDarkIcon } from "@/lib/icons";
import { ICONS_URL } from "@/lib/site";
import styles from "./app-icon.module.css";
import { Glyph } from "./glyph";

/** Pixels of the copies that scripts/icons/add.mjs makes. A small original stays smaller. */
const SIZES = { small: 224, large: 512 };

interface Props {
  app: Pick<Entry, "id" | "category" | "hasIcon">;
  /** The copy to load. "small" is sharp up to 6 rem. */
  copy?: keyof typeof SIZES;
}

/**
 * The app's own icon, or a drawn one when the catalogue has no right to show it.
 * Decorative: always shown next to the name of the app. Set --icon-size to resize it.
 */
export function AppIcon({ app: { id, category, hasIcon }, copy = "small" }: Props) {
  if (hasIcon) {
    return (
      <span className={styles.icon} data-dark={isDarkIcon(id) || undefined}>
        <Image
          src={`${ICONS_URL}/${id}/${copy}.webp`}
          width={SIZES[copy]}
          height={SIZES[copy]}
          alt=""
          // A static site has no server that could resize images.
          unoptimized
        />
      </span>
    );
  }
  const [glyph, tone] = appGlyph(id, category);
  return (
    <span
      className={`${styles.icon} ${styles.drawn} ${styles.tone}`}
      data-tone={tone}
      aria-hidden="true"
    >
      <Glyph name={glyph} />
    </span>
  );
}
