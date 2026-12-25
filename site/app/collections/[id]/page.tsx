import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppList } from "@/components/app-list";
import { PageHeading } from "@/components/page-heading";
import { getEntries } from "@/lib/entries";
import { pageMetadata } from "@/lib/metadata";
import { COLLECTIONS } from "@/lib/picks";
import { collectionPath } from "@/lib/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return COLLECTIONS.map(({ id }) => ({ id }));
}

const findCollection = (id: string) => COLLECTIONS.find((collection) => collection.id === id);

export async function generateMetadata({
  params,
}: PageProps<"/collections/[id]">): Promise<Metadata> {
  const collection = findCollection((await params).id);
  if (!collection) return {};
  const { id, title, description } = collection;
  return pageMetadata({ title, description, path: collectionPath(id) });
}

export default async function CollectionPage({ params }: PageProps<"/collections/[id]">) {
  const collection = findCollection((await params).id);
  if (!collection) notFound();

  return (
    <>
      <PageHeading title={collection.title}>{collection.description}</PageHeading>
      <AppList entries={getEntries().filter(collection.includes)} />
    </>
  );
}
