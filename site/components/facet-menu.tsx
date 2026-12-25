import { type KeyboardEvent, useEffect, useRef } from "react";
import { type Facet, FACET_LABELS, type Option } from "@/lib/facets";
import styles from "./facet-menu.module.css";
import { Glyph } from "./glyph";

interface FacetMenuProps {
  facet: Facet;
  options: Option[];
  /** How many apps each choice would show. */
  counts: Map<string, number>;
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** A button that opens a list of choices. It closes on a click elsewhere and on Escape. */
export function FacetMenu({ facet, options, counts, selected, onChange }: FacetMenuProps) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeFromOutside(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) {
        menu.current?.removeAttribute("open");
      }
    }
    document.addEventListener("pointerdown", closeFromOutside);
    return () => document.removeEventListener("pointerdown", closeFromOutside);
  }, []);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !menu.current?.open) return;
    menu.current.removeAttribute("open");
    menu.current.querySelector("summary")?.focus();
  }

  const only = selected.length === 1 && options.find(({ value }) => value === selected[0]);
  const choice = only ? only.label : selected.length > 0 ? `${selected.length} selected` : null;

  return (
    <details ref={menu} name="filters" className={styles.menu} onKeyDown={closeOnEscape}>
      <summary data-active={selected.length > 0}>
        {FACET_LABELS[facet]}
        {choice && `: ${choice}`}
        <Glyph name="chevron-down" />
      </summary>
      <fieldset className={styles.options}>
        <legend className="visually-hidden">{FACET_LABELS[facet]}</legend>
        {options.map(({ value, label }) => {
          const count = counts.get(value) ?? 0;
          const checked = selected.includes(value);
          return (
            <label key={value} className={styles.option}>
              <input
                type="checkbox"
                checked={checked}
                disabled={count === 0 && !checked}
                onChange={() =>
                  onChange(
                    checked ? selected.filter((other) => other !== value) : [...selected, value],
                  )
                }
              />
              <span>{label}</span>
              <span className={styles.count}>{count}</span>
            </label>
          );
        })}
      </fieldset>
    </details>
  );
}
