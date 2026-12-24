import { GLYPHS_URL } from "@/lib/site";

/** A decorative line icon in the colour of the text. Its size comes from the surrounding style. */
export function Glyph({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <use href={`${GLYPHS_URL}#${name}`} />
    </svg>
  );
}
