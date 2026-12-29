"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, LoaderCircle, Save } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { resources, type ListResponse, type RecordData } from "@/lib/resources";
import { blankProgram, hubSections, programSections, websiteUrl } from "@/lib/structured";
import { StructuredFields } from "./structured-fields";
import { ErrorState, Loading } from "./ui";
import { useToast } from "./shell";

type Values = Record<string, any>;
const recordKeys = ["kind", "slug", "position"];

/** The record as one flat object: its own columns next to everything in `content`. */
const toValues = (record: RecordData): Values => ({ ...record.content, kind: record.kind, slug: record.slug, position: record.position, title: { en: record.titleEn ?? "", ar: record.titleAr ?? "" } });

function toPayload(values: Values, isHub: boolean, isNew: boolean) {
  const { title, kind, slug, position, ...content } = values;
  return { titleEn: title.en, titleAr: title.ar, position: position ?? 0, content, ...(!isHub && isNew ? { kind, slug } : {}) };
}

/** API error names ("content.form.title.en", "titleEn") as form field names. */
export function formErrors(fields: Record<string, string>) {
  return Object.fromEntries(Object.entries(fields).map(([key, message]) => [key.replace(/^content\./, "").replace(/^(title|message|button)(En|Ar)$/, (_, name, lang) => `${name}.${lang.toLowerCase()}`), message]));
}

/** Warns before leaving the page while there are unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

/** Unfolds every section with an error and moves to the first one. */
export function showErrors(form: HTMLElement | null) {
  const found = form?.querySelectorAll<HTMLElement>(".form-main .field-error") ?? [];
  for (const element of found) for (let parent = element.closest("details"); parent; parent = parent.parentElement?.closest("details") ?? null) parent.open = true;
  found[0]?.scrollIntoView({ block: "center" });
}

const slugify = (title: string) => title.normalize("NFKD").replace(/[\u0300-\u036f’'"]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");

export function StructuredForm({ slug, id }: { slug: "hubs" | "hub-programs"; id?: string }) {
  const resource = resources.find(item => item.slug === slug)!;
  const [initial, setInitial] = useState<Values | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(""); setInitial(null);
    const load = id
      ? api<RecordData>(`/api/${slug}/${id}`, { signal: controller.signal }).then(toValues)
      : api<ListResponse>(`/api/${slug}?pageSize=1&sortBy=position&order=desc`, { signal: controller.signal }).then(({ data }) => ({ ...blankProgram(), position: (data[0]?.position ?? 0) + 1 }));
    load.then(setInitial).catch(reason => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [slug, id, attempt]);

  return (
    <>
      <Link className="back-link" href={`/${slug}`}><ArrowLeft size={16}/>Back to {resource.title.toLowerCase()}</Link>
      {error ? <ErrorState message={error} retry={() => setAttempt(value => value + 1)}/> : !initial ? <Loading label="Loading record…"/> : <Editor slug={slug} id={id} initial={initial}/>}
    </>
  );
}

function Editor({ slug, id, initial }: { slug: "hubs" | "hub-programs"; id?: string; initial: Values }) {
  const isHub = slug === "hubs";
  const resource = resources.find(item => item.slug === slug)!;
  const router = useRouter();
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Lists keep their own order state, so undoing starts them afresh.
  const [version, setVersion] = useState(0);
  const [slugEdited, setSlugEdited] = useState(false);
  const [sections] = useState(() => isHub ? hubSections(initial.slug, initial.texts) : programSections(!id));
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning(dirty && !busy);

  useEffect(() => {
    if (Object.keys(errors).length) showErrors(form.current);
  }, [errors]);

  function change(next: Values) {
    if (!id && next.slug !== values.slug) setSlugEdited(true);
    else if (!id && !slugEdited && next.title.en !== values.title.en) next = { ...next, slug: slugify(next.title.en) };
    setValues(next);
  }

  async function save() {
    setBusy(true); setError(""); setErrors({});
    try {
      const record = await api<RecordData>(`/api/${slug}${id ? `/${id}` : ""}`, { method: id ? "PATCH" : "POST", body: JSON.stringify(toPayload(values, isHub, !id)) });
      toast(id ? "Changes saved" : "Record created");
      if (!id) { setSaved(values); router.push(`/${slug}/${record.id}/edit`); return; }
      const stored = toValues(record);
      setSaved(stored); setValues(stored);
    } catch (reason) {
      setError((reason as Error).message);
      if (reason instanceof ApiError) setErrors(formErrors(reason.fields));
    } finally { setBusy(false); }
  }

  const page = isHub ? `/${values.slug}/` : `/educational-hub/${values.kind}/${values.slug}/`;
  return (
    <>
      <div className="page-heading compact">
        <div>
          <p className="eyebrow">{resource.title}</p>
          <h1 className="record-title">{id ? saved.title.en : `Create ${resource.singular}`}{!id && <span className="amber-text">.</span>}</h1>
          <p className="page-description">{isHub ? "Everything on this hub’s page, in English and Arabic." : "Its card in the Educational Hub and its own page, in English and Arabic."}</p>
        </div>
      </div>
      <form ref={form} className="record-form" noValidate onSubmit={event => { event.preventDefault(); void save(); }}>
        <div className="form-main">
          {sections.map(section => {
            const names = section.fields.map(field => field.key);
            const count = Object.keys(errors).filter(key => names.includes(key.split(".")[0])).length;
            return (
              <details className="form-section fold" key={section.title} open={section.open}>
                <summary className="form-section-heading"><div><h2>{section.title}{count > 0 && <span className="error-count">{count} to fix</span>}</h2><p>{section.description}</p></div><ChevronDown size={18}/></summary>
                <div className="form-fields"><StructuredFields key={version} fields={section.fields} value={values} errors={errors} disabled={busy} onChange={change}/></div>
              </details>
            );
          })}
        </div>
        <aside className="form-side sticky-side">
          <section className="save-panel">
            <h3>{dirty ? "Unsaved changes" : id ? "Everything is saved" : "Ready to add it?"}</h3>
            <p>{id ? "Visitors see your changes as soon as they are saved." : "Fields marked with an asterisk are required, in both languages."}</p>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="button primary full-width" disabled={busy || (!!id && !dirty)}>{busy ? <LoaderCircle size={17} className="spin"/> : <Save size={17}/>}{busy ? "Saving…" : id ? "Save changes" : `Create ${resource.singular}`}</button>
            {id && dirty && <button type="button" className="button secondary full-width" disabled={busy} onClick={() => { setValues(saved); setErrors({}); setError(""); setVersion(version + 1); }}>Undo changes</button>}
            {id && <a className="cancel-link" href={websiteUrl + page} target="_blank" rel="noopener noreferrer">View on the website <ArrowUpRight size={12}/></a>}
          </section>
        </aside>
      </form>
    </>
  );
}
