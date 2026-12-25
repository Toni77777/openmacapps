import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "@/lib/entry";
import { type Facet, facetOptions } from "@/lib/facets";
import { type Filters, parseFilters, serializeFilters } from "@/lib/filters";

/**
 * Keeps the filters in the URL, so that a filtered list can be shared and survives "Back".
 * Like useState, it returns the filters and a function to change them.
 */
export function useUrlFilters(entries: readonly Entry[], facets: readonly Facet[]) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() =>
    parseFilters(searchParams.toString(), facetOptions(entries), facets),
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
      setFilters(parseFilters(search, facetOptions(entries), facets));
    }
    ownSearch.current = search;
  }, [searchParams, entries, facets]);

  return [filters, update] as const;
}
