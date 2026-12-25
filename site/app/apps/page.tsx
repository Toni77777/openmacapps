import type { Metadata } from "next";
import { Catalogue } from "@/components/catalogue";
import { PageHeading } from "@/components/page-heading";
import { getEntries } from "@/lib/entries";
import { FACETS } from "@/lib/facets";
import { pageMetadata } from "@/lib/metadata";
import { ALL_APPS_PATH } from "@/lib/routes";

export const metadata: Metadata = pageMetadata({
  title: "All apps",
  description: "Search and filter every open source Mac app in the catalogue.",
  path: ALL_APPS_PATH,
});

export default function AppsPage() {
  return (
    <>
      <PageHeading title="All apps" />
      <Catalogue entries={getEntries()} facets={FACETS} />
    </>
  );
}
