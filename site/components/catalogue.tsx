"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  countValues,
  type Entry,
  type Facet,
  FACET_LABELS,
  FACETS,
  filterEntries,
  type Filters,
  NO_FILTERS,
  type Option,
  parseFilters,
  serializeFilters,
  UNCHECKED,
  valueLabel,
} from "@/lib/catalogue";
import { formatCompact, formatInteger, formatSize } from "@/lib/format";
import styles from "./catalogue.module.css";
import { StatusMark } from "./status-mark";

interface CatalogueProps {
  entries: Entry[];
  options: Record<Facet, Option[]>;
}

/** Keeps the filters in the URL, so that a filtered list can be shared and survives "Back". */
export function Catalogue({ entries, options }: CatalogueProps) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() => parseFilters(searchParams.toString(), options));
  const ownSearch = useRef<string | null>(null);

  function update(next: Filters) {
    setFilters(next);
    window.history.replaceState(null, "", window.location.pathname + serializeFilters(next));
    ownSearch.current = window.location.search;
  }

  // Follow navigation that did not start here: "Back", or the link to the home page.
  // searchParams can lag behind fast typing, so compare with the address bar.
  useEffect(() => {
    const { search } = window.location;
    if (ownSearch.current !== null && ownSearch.current !== search) {
      setFilters(parseFilters(search, options));
    }
    ownSearch.current = search;
  }, [searchParams, options]);

  return (
    <CatalogueView entries={entries} options={options} filters={filters} onChange={update} />
  );
}

interface CatalogueViewProps extends CatalogueProps {
  filters: Filters;
  /** Missing in the static HTML, where the filters cannot work yet. */
  onChange?: (filters: Filters) => void;
}

export function CatalogueView({ entries, options, filters, onChange }: CatalogueViewProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const panelId = useId();
  const searchId = useId();
  const visible = filterEntries(entries, filters);
  const selectedCount = FACETS.reduce((sum, facet) => sum + filters[facet].length, 0);
  const isFiltered = selectedCount > 0 || filters.query.trim() !== "";
  const clear = () => onChange?.(NO_FILTERS);

  function toggle(facet: Facet, value: string) {
    const selected = filters[facet];
    onChange?.({
      ...filters,
      [facet]: selected.includes(value)
        ? selected.filter((other) => other !== value)
        : [...selected, value],
    });
  }

  return (
    <div className={styles.layout}>
      <div className={styles.search}>
        <label htmlFor={searchId}>Search apps</label>
        <input
          id={searchId}
          type="search"
          value={filters.query}
          onChange={(event) => onChange?.({ ...filters, query: event.target.value })}
          placeholder="Name, purpose or paid app"
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <button
        type="button"
        className={styles.panelToggle}
        aria-expanded={panelOpen}
        aria-controls={panelId}
        onClick={() => setPanelOpen(!panelOpen)}
      >
        {panelOpen ? "Hide filters" : "Show filters"}
        {selectedCount > 0 && ` (${selectedCount} selected)`}
      </button>

      <div id={panelId} className={styles.panel} data-open={panelOpen}>
        {FACETS.map((facet) => {
          const counts = countValues(entries, filters, facet);
          return (
            <fieldset key={facet} className={styles.facet}>
              <legend>{FACET_LABELS[facet]}</legend>
              {options[facet].map(({ value, label }) => {
                const count = counts.get(value) ?? 0;
                const checked = filters[facet].includes(value);
                return (
                  <label key={value} className={styles.option}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={count === 0 && !checked}
                      onChange={() => toggle(facet, value)}
                    />
                    <span>{label}</span>
                    <span className={styles.count}>{count}</span>
                  </label>
                );
              })}
            </fieldset>
          );
        })}
      </div>

      <section className={styles.results} aria-label="Apps">
        <div className={styles.summary}>
          <p role="status">
            {isFiltered
              ? `${visible.length} of ${entries.length} apps`
              : `${entries.length} apps, most starred first`}
          </p>
          {isFiltered && (
            <button type="button" className={styles.clear} onClick={clear}>
              Clear search and filters
            </button>
          )}
        </div>

        {visible.length > 0 ? (
          <ul className={styles.list}>
            {visible.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>
            No app matches. Try fewer filters or a shorter search.
          </p>
        )}
      </section>
    </div>
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  const runtime = valueLabel("runtime", entry.runtime);
  // "Electron" is both the runtime and the framework.
  const framework = entry.framework === runtime ? null : entry.framework;

  return (
    <li className={styles.row}>
      <div className={styles.about}>
        <h2>
          <Link href={`/apps/${entry.id}/`}>{entry.name}</Link>
        </h2>
        <p>{entry.description}</p>
      </div>
      <dl className={styles.facts}>
        <div data-missing={entry.runtime === UNCHECKED}>
          <dt>Nativeness</dt>
          <dd>
            {runtime}
            {framework && <small>{framework}</small>}
          </dd>
        </div>
        <div data-missing={entry.sizeBytes === null}>
          <dt>Size</dt>
          <dd>{entry.sizeBytes === null ? "No data" : formatSize(entry.sizeBytes)}</dd>
        </div>
        <div data-missing={entry.license === UNCHECKED}>
          <dt>License</dt>
          <dd>{valueLabel("license", entry.license)}</dd>
        </div>
        <div data-missing={entry.status === UNCHECKED}>
          <dt>Activity</dt>
          <dd>
            <StatusMark status={entry.status} />
            {valueLabel("status", entry.status)}
          </dd>
        </div>
        <div data-missing={entry.stars === null}>
          <dt>Stars</dt>
          <dd>
            {entry.stars === null ? (
              "No data"
            ) : (
              <span title={formatInteger(entry.stars)}>{formatCompact(entry.stars)}</span>
            )}
          </dd>
        </div>
      </dl>
    </li>
  );
}
