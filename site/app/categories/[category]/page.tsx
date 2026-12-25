import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Catalogue } from "@/components/catalogue";
import { PageHeading } from "@/components/page-heading";
import { CATEGORY_IDS } from "@/lib/categories";
import { getEntries } from "@/lib/entries";
import { FACETS, valueLabel } from "@/lib/facets";
import { pageMetadata } from "@/lib/metadata";
import { categoryPath } from "@/lib/routes";
import { getSubcategories } from "@/lib/subcategories";

const OTHER_FACETS = FACETS.filter((facet) => facet !== "category");

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORY_IDS.map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: PageProps<"/categories/[category]">): Promise<Metadata> {
  const { category } = await params;
  const label = valueLabel("category", category);
  return pageMetadata({
    title: label,
    description: `Open source Mac apps in the category “${label}”.`,
    path: categoryPath(category),
  });
}

export default async function CategoryPage({ params }: PageProps<"/categories/[category]">) {
  const { category } = await params;
  const entries = getEntries().filter((entry) => entry.category === category);
  if (entries.length === 0) notFound();

  return (
    <>
      <PageHeading title={valueLabel("category", category)} />
      <Catalogue entries={entries} facets={OTHER_FACETS} groups={getSubcategories(category)} />
    </>
  );
}
