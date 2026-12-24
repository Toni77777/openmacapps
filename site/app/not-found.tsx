import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageHeading title="There is no page at this address">
      The app may have been renamed or removed. <Link href="/apps/">See all apps</Link>
    </PageHeading>
  );
}
