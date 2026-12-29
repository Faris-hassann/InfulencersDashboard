import { notFound } from "next/navigation";
import { canCreate, getResource, isWebsiteSlug } from "@/lib/resources";
import { RecordForm } from "@/components/record-form";
import { StructuredForm } from "@/components/structured-form";
import { isCardKind } from "@/lib/structured";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams?: Promise<{ category?: string; kind?: string }>;
}) {
  const { resource } = await params;
  const sp = (await searchParams) ?? {};
  if (!getResource(resource) || !canCreate(resource)) notFound();
  if (isWebsiteSlug(resource)) return <StructuredForm slug={resource} kind={isCardKind(sp.kind) ? sp.kind : undefined}/>;
  return <RecordForm slug={resource} defaultCategoryId={sp.category}/>;
}
