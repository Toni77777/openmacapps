"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  countValues,
  type Entry,
  type Facet,
  FACET_LABELS,
  facetOptions,
  filterEntries,
  type Filters,
  NO_FILTERS,
  type Option,
  parseFilters,
  serializeFilters,
} from "@/lib/catalogue";
import type { Subcategory } from "@/lib/subcategories";
import { AppList } from "./app-list";
import styles from "./catalogue.module.css";
import { Glyph } from "./glyph";

interface CatalogueProps {
  entries: Entry[];
  /** The facets that make sense on this page. */
  facets: readonly Facet[];
  /** Splits the list under these headings. Missing: one list. */
  groups?: Subcategory[];
}

/**
 * A list of apps with filters. They live in the URL, which a static page only knows in the
 * browser, so the fallback puts the whole list into the HTML.
 */
export function Catalogue(props: CatalogueProps) {
  return (
    <Suspense fallback={<CatalogueView {...props} filters={NO_FILTERS} />}>
      <FilteredCatalogue {...props} />
    </Suspense>
  );
}

/** Keeps the filters in the URL, so that a filtered list can be shared and survives "Back". */
function FilteredCatalogue({ entries, facets, groups }: CatalogueProps) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() =>
    parseFilters(searchParams.toString(), facetOptions(entries)),
  );
  const ownSearch = useRef<string | null>(null);

  function update(next: Filters) {
    setFilters(next);
    window.history.replaceState(null, "", window.location.pathname + serializeFilters(next));
    ownSearch.current = window.location.search;
  }

  // Follow changes that did not start here: "Back", a link, or the search field.
  // searchParams can lag behind quick changes, so compare with the address bar.
  useEffect(() => {
    const { search } = window.location;
    if (ownSearch.current !== null && ownSearch.current !== search) {
      setFilters(parseFilters(search, facetOptions(entries)));
    }
    ownSearch.current = search;
  }, [searchParams, entries]);

  return (
    <CatalogueView
      entries={entries}
      facets={facets}
      groups={groups}
      filters={filters}
      onChange={update}
    />
  );
}

interface CatalogueViewProps extends CatalogueProps {
  filters: Filters;
  /** Missing in the static HTML, where the filters cannot work yet. */
  onChange?: (filters: Filters) => void;
}

function CatalogueView({ entries, facets, groups, filters, onChange }: CatalogueViewProps) {
  const options = facetOptions(entries);
  const visible = filterEntries(entries, filters);
  const isFiltered = filters.query.trim() !== "" || facets.some((facet) => filters[facet].length > 0);

  return (
    <>
      <div className={styles.bar}>
        {facets.map((facet) => (
          <FacetMenu
            key={facet}
            facet={facet}
            options={options[facet]}
            counts={countValues(entries, filters, facet)}
            selected={filters[facet]}
            onChange={(selected) => onChange?.({ ...filters, [facet]: selected })}
          />
        ))}
        {isFiltered && (
          <button type="button" className={styles.clear} onClick={() => onChange?.(NO_FILTERS)}>
            Clear all
          </button>
        )}
      </div>
      <p role="status" className={styles.status}>
        {isFiltered
          ? `${visible.length} of ${entries.length} apps`
          : `${entries.length} apps, most starred first`}
      </p>
      {visible.length > 0 ? (
        <Groups entries={visible} groups={groups} />
      ) : (
        <p className={styles.empty}>No app matches. Try fewer filters or a shorter search.</p>
      )}
    </>
  );
}

function Groups({ entries, groups }: { entries: Entry[]; groups?: Subcategory[] }) {
  if (!groups) return <AppList entries={entries} />;
  return groups.map(({ id, name }) => {
    const members = entries.filter((entry) => entry.subcategory === id);
    if (members.length === 0) return null;
    return (
      <section key={id} id={id} className={styles.group}>
        <h2>
          {name} <span className={styles.count}>{members.length}</span>
        </h2>
        <AppList entries={members} />
      </section>
    );
  });
}

interface FacetMenuProps {
  facet: Facet;
  options: Option[];
  counts: Map<string, number>;
  selected: string[];
  onChange: (selected: string[]) => void;
}

function FacetMenu({ facet, options, counts, selected, onChange }: FacetMenuProps) {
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

  function closeOnEscape(event: React.KeyboardEvent) {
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
