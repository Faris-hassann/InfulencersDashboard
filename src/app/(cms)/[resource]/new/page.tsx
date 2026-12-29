import { notFound } from "next/navigation";
import { canCreate, getResource, isWebsiteSlug } from "@/lib/resources";
import { RecordForm } from "@/components/record-form";
import { StructuredForm } from "@/components/structured-form";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams?: Promise<{ category?: string }>;
}) {
  const { resource } = await params;
  const sp = (await searchParams) ?? {};
  if (!getResource(resource) || !canCreate(resource)) notFound();
  if (isWebsiteSlug(resource)) return <StructuredForm slug={resource}/>;
  return <RecordForm slug={resource} defaultCategoryId={sp.category}/>;
}
