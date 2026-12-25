"use client";

import { Suspense } from "react";
import type { Entry } from "@/lib/entry";
import { type Facet, facetOptions } from "@/lib/facets";
import { countValues, filterEntries, type Filters, LIGHT_BYTES, NO_FILTERS } from "@/lib/filters";
import { formatSize } from "@/lib/format";
import type { Subcategory } from "@/lib/subcategories";
import { AppList } from "./app-list";
import styles from "./catalogue.module.css";
import { FacetMenu } from "./facet-menu";
import { useUrlFilters } from "./use-url-filters";

interface CatalogueProps {
  entries: readonly Entry[];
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

function FilteredCatalogue(props: CatalogueProps) {
  const [filters, setFilters] = useUrlFilters(props.entries, props.facets);
  return <CatalogueView {...props} filters={filters} onChange={setFilters} />;
}

interface CatalogueViewProps extends CatalogueProps {
  filters: Filters;
  /** Missing in the static HTML, where the filters cannot work yet. */
  onChange?: (filters: Filters) => void;
}

function CatalogueView({ entries, facets, groups, filters, onChange }: CatalogueViewProps) {
  const options = facetOptions(entries);
  const visible = filterEntries(entries, filters);
  const lightCount = filterEntries(entries, { ...filters, light: true }).length;
  const isFiltered =
    filters.query.trim() !== "" ||
    filters.light ||
    facets.some((facet) => filters[facet].length > 0);

  return (
    <>
      <div className={styles.bar}>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={filters.light}
          disabled={lightCount === 0 && !filters.light}
          onClick={() => onChange?.({ ...filters, light: !filters.light })}
        >
          Native and light, under {formatSize(LIGHT_BYTES)}
          <span className={styles.count}>{lightCount}</span>
        </button>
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

function Groups({ entries, groups }: { entries: readonly Entry[]; groups?: Subcategory[] }) {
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
