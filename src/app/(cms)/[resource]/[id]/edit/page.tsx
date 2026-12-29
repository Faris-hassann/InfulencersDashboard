import { notFound } from "next/navigation";
import { getResource, isWebsiteSlug } from "@/lib/resources";
import { RecordForm } from "@/components/record-form";
import { StructuredForm } from "@/components/structured-form";
export default async function Page({ params }: { params: Promise<{ resource: string; id: string }> }) { const { resource, id } = await params; if (!getResource(resource) || resource === "subscribers" || !/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) notFound(); if (isWebsiteSlug(resource)) return <StructuredForm key={id} slug={resource} id={id}/>; return <RecordForm slug={resource} id={id}/>; }
