import type { Metadata } from "next";
import { Catalogue } from "@/components/catalogue";
import { PageHeading } from "@/components/page-heading";
import { FACETS } from "@/lib/catalogue";
import { getEntries } from "@/lib/entries";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "All apps",
  description: "Search and filter every open source Mac app in the catalogue.",
  path: "/apps/",
});

export default function AppsPage() {
  return (
    <>
      <PageHeading title="All apps" />
      <Catalogue entries={getEntries()} facets={FACETS} />
    </>
  );
}
