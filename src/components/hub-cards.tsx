"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { ListResponse, RecordData } from "@/lib/resources";
import { cardKinds, cardPage, previewUrl, websiteUrl, type CardKind } from "@/lib/structured";
import { useToast } from "./shell";
import { ErrorState, Loading } from "./ui";

/** The image cards of one hub. Each card is its own record, so changes here are saved at once. */
export function HubCards({ hubSlug, unsaved }: { hubSlug: string; unsaved: boolean }) {
  const toast = useToast();
  const [cards, setCards] = useState<RecordData[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<RecordData | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const kinds = (Object.keys(cardKinds) as CardKind[]).filter(kind => cardKinds[kind].hub === hubSlug);

  const load = useCallback((signal?: AbortSignal) => api<ListResponse>("/api/hub-programs?pageSize=100&sortBy=position&order=asc", { signal })
    .then(({ data }) => { setCards(data); setError(""); })
    .catch(reason => { if (!signal?.aborted) setError(reason.message); }), []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (deleting) dialog.current?.showModal();
    else dialog.current?.close();
  }, [deleting]);

  async function move(list: RecordData[], from: number, to: number) {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    setBusy(true);
    try {
      await Promise.all(next.map((card, index) => card.position === index + 1 ? null : api(`/api/hub-programs/${card.id}`, { method: "PATCH", body: JSON.stringify({ position: index + 1 }) })));
      toast("Order saved");
    } catch (reason) { toast((reason as Error).message); }
    await load();
    setBusy(false);
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true); setDeleteError("");
    try {
      await api(`/api/hub-programs/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      toast("Card deleted");
      await load();
    } catch (reason) { setDeleteError((reason as Error).message); }
    finally { setBusy(false); }
  }

  const leave = (event: React.MouseEvent) => { if (unsaved && !window.confirm("Your text changes on this page are not saved. Leave without saving them?")) event.preventDefault(); };

  return (
    <>
      {kinds.map(kind => {
        const { plural, singular, hint } = cardKinds[kind];
        const list = cards?.filter(card => card.kind === kind) ?? [];
        return (
          <section className="form-section" key={kind} aria-labelledby={`cards-${kind}`}>
            <div className="form-section-heading cards-heading">
              <div><h2 id={`cards-${kind}`}>{plural}{cards && <span className="record-count">{list.length}</span>}</h2><p>{hint}</p></div>
              <Link className="button secondary" href={`/hub-programs/new?kind=${kind}`} onClick={leave}><Plus size={15}/>Add {singular}</Link>
            </div>
            <div className="form-fields">
              {error ? <ErrorState message={error} retry={() => void load()}/> : !cards ? <Loading label="Loading cards…"/> : !list.length ? <p className="cards-empty">Nothing here yet. The section stays hidden on the website until you add the first {singular}.</p> : (
                <ul className="hub-cards">
                  {list.map((card, index) => {
                    const meta = [card.content?.badge?.en, card.content?.date?.en].filter(Boolean).join(" · ");
                    const page = cardPage(kind, card.slug!, card.content?.link);
                    return (
                      <li className="hub-card" key={card.id}>
                        <Link href={`/hub-programs/${card.id}/edit`} onClick={leave} className="hub-card-link">
                          <CardImage src={card.content?.images?.[0]?.src ?? ""}/>
                          <span className="hub-card-text">
                            {meta && <small>{meta}</small>}
                            <strong>{card.titleEn}</strong>
                            <span dir="rtl" lang="ar">{card.titleAr}</span>
                          </span>
                        </Link>
                        <div className="hub-card-actions">
                          <Link className="button secondary" href={`/hub-programs/${card.id}/edit`} onClick={leave} aria-label={`Edit ${card.titleEn}`}><Pencil size={13}/>Edit</Link>
                          <span className="item-actions">
                            <button type="button" className="icon-button" disabled={busy || index === 0} onClick={() => void move(list, index, index - 1)} aria-label={`Move ${card.titleEn} earlier`} title="Move earlier"><ArrowUp size={15}/></button>
                            <button type="button" className="icon-button" disabled={busy || index === list.length - 1} onClick={() => void move(list, index, index + 1)} aria-label={`Move ${card.titleEn} later`} title="Move later"><ArrowDown size={15}/></button>
                            <a className="icon-button" href={page.startsWith("/") ? websiteUrl + page : page} target="_blank" rel="noopener noreferrer" aria-label={`View the page of ${card.titleEn}`} title="View page"><ArrowUpRight size={15}/></a>
                            <button type="button" className="icon-button danger" disabled={busy} onClick={() => { setDeleteError(""); setDeleting(card); }} aria-label={`Delete ${card.titleEn}`} title="Delete"><Trash2 size={15}/></button>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        );
      })}
      <dialog ref={dialog} className="confirm-dialog" aria-labelledby="delete-card-title" onCancel={event => { if (busy) event.preventDefault(); }} onClose={() => { if (!busy) setDeleting(null); }}>
        <div className="delete-icon"><Trash2 size={25}/></div>
        <h2 id="delete-card-title">Delete this card?</h2>
        <p>“{deleting?.titleEn}” and its page will be permanently removed from the website.</p>
        {deleteError && <p className="field-error" role="alert">{deleteError}</p>}
        <div className="dialog-actions">
          <button type="button" autoFocus className="button secondary" disabled={busy} onClick={() => setDeleting(null)}>Cancel</button>
          <button type="button" className="button destructive" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete card"}</button>
        </div>
      </dialog>
    </>
  );
}

function CardImage({ src }: { src: string }) {
  const [failed, setFailed] = useState("");
  return <span className="hub-card-image">{src && failed !== src ? <img src={previewUrl(src)} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)}/> : <ImageIcon size={26}/>}</span>;
}
