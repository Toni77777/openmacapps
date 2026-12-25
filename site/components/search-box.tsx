"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { ALL_APPS_PATH, isSamePath } from "@/lib/routes";
import { Glyph } from "./glyph";
import styles from "./sidebar.module.css";

/** Searches the whole catalogue from any page. The results are on /apps/. */
export function SearchBox() {
  return (
    <form className={styles.search} role="search" onSubmit={(event) => event.preventDefault()}>
      <label htmlFor="search" className="visually-hidden">
        Search apps
      </label>
      <Glyph name="search" />
      {/* A static page does not know its query string until it is in the browser. */}
      <Suspense fallback={<input {...INPUT_PROPS} />}>
        <SearchInput />
      </Suspense>
    </form>
  );
}

const INPUT_PROPS = {
  id: "search",
  name: "q",
  type: "search",
  placeholder: "Search apps",
  autoComplete: "off",
  spellCheck: false,
};

function SearchInput() {
  const router = useRouter();
  const isResultsPage = isSamePath(usePathname(), ALL_APPS_PATH);
  const searchParams = useSearchParams();
  const urlQuery = isResultsPage ? (searchParams.get("q") ?? "") : "";
  const input = useRef<HTMLInputElement>(null);
  // What this field put into the URL. The URL follows with a delay, so older values still arrive.
  const sent = useRef<string[]>([]);

  // Follow changes that did not start here: "Back", a link, or clearing the filters.
  useEffect(() => {
    const field = input.current;
    if (!field) return;
    const position = sent.current.indexOf(urlQuery);
    if (position === -1) {
      field.value = urlQuery;
      sent.current = [];
    } else {
      sent.current = sent.current.slice(position);
    }
  }, [urlQuery]);

  function search(query: string) {
    const params = new URLSearchParams(isResultsPage ? window.location.search : "");
    if (query) params.set("q", query);
    else params.delete("q");
    const isOpeningResults = sent.current.length > 0 && sent.current.at(-1) !== urlQuery;
    sent.current.push(query);

    const queryString = params.size > 0 ? `?${params}` : "";
    if (isResultsPage) {
      window.history.replaceState(null, "", window.location.pathname + queryString);
    } else if (isOpeningResults) {
      // Typed faster than the results page opens: one entry in the history is enough.
      router.replace(ALL_APPS_PATH + queryString);
    } else {
      router.push(ALL_APPS_PATH + queryString);
    }
  }

  return (
    <input
      {...INPUT_PROPS}
      ref={input}
      defaultValue={urlQuery}
      onChange={(event) => search(event.target.value)}
    />
  );
}
