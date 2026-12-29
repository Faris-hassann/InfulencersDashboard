"use client";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageIcon, Plus, Trash2 } from "lucide-react";
import { emptyBoth, previewUrl, type Field } from "@/lib/structured";

type Obj = Record<string, any>;
type Props = { fields: Field[]; value: Obj; path?: string; errors: Record<string, string>; disabled?: boolean; onChange: (value: Obj) => void };

/** Renders the fields of one object. `path` matches the field names in API errors. */
export function StructuredFields({ fields, value, path = "", errors, disabled, onChange }: Props) {
  const set = (patch: Obj) => onChange({ ...value, ...patch });
  return <>{fields.map(field => {
    const id = path + field.key;
    const current = value[field.key];
    if (field.type === "both") return <BothField key={id} id={id} label={field.label} long={field.long} optional={field.optional} hint={field.hint} max={field.max} value={current} errors={errors} disabled={disabled} onChange={next => set({ [field.key]: next })}/>;
    if (field.type === "bothList") return <ItemList key={id} id={id} label={field.label} item={field.item} items={current} errors={errors} disabled={disabled} blank={emptyBoth} onChange={next => set({ [field.key]: next })} render={(item, itemId, change) => <BothField id={itemId} label="" long={field.long} value={item} errors={errors} disabled={disabled} onChange={change}/>}/>;
    if (field.type === "list") return <ItemList key={id} id={id} label={field.label} item={field.item} items={current} errors={errors} disabled={disabled} blank={() => structuredClone(field.blank)} name={item => (item.title ?? item.name ?? item.label ?? item.alt)?.en} onChange={next => set({ [field.key]: next })} render={(item, itemId, change) => <StructuredFields fields={field.fields} value={item} path={`${itemId}.`} errors={errors} disabled={disabled} onChange={change}/>}/>;
    if (field.type === "group") return (
      <div key={id} className="field-group">
        {field.toggle && <label className="switch"><input type="checkbox" checked={current !== null} disabled={disabled} onChange={event => set({ [field.key]: event.target.checked ? structuredClone(field.blank) : null })}/><span aria-hidden="true"/>{field.toggle}</label>}
        {current && <StructuredFields fields={field.fields} value={current} path={`${id}.`} errors={errors} disabled={disabled} onChange={next => set({ [field.key]: next })}/>}
      </div>
    );
    const error = errors[id];
    const describedBy = error ? `${id}-error` : field.hint ? `${id}-hint` : undefined;
    const isImage = field.type === "image";
    return (
      <div className="field" key={id}>
        <label htmlFor={id}>{field.label}{"optional" in field && field.optional ? <span className="optional">Optional</span> : <span className="required">*</span>}</label>
        <div className={isImage ? "image-field" : undefined}>
          {isImage && <Preview src={current}/>}
          {field.type === "select" ? (
            <select id={id} value={current} disabled={disabled} aria-describedby={describedBy} onChange={event => set({ [field.key]: event.target.value })}>
              {field.options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
            </select>
          ) : (
            <input
              id={id}
              type={field.type === "text" && (field.input === "date" || field.input === "number") ? field.input : "text"}
              min={field.type === "text" && field.input === "number" ? 0 : undefined}
              value={current ?? ""}
              disabled={disabled}
              maxLength={field.type === "text" ? field.max : 2048}
              placeholder={field.type === "text" ? field.placeholder : "https://"}
              aria-invalid={!!error}
              aria-describedby={describedBy}
              onChange={event => {
                const text = event.target.value;
                if (field.type === "text" && field.input === "number") set({ [field.key]: text === "" ? null : Number(text) });
                // The stored size belongs to the previous photo.
                else set({ [field.key]: text, ...(isImage && "width" in value ? { width: null, height: null } : {}) });
              }}
            />
          )}
        </div>
        {field.hint && <p className="field-hint" id={`${id}-hint`}>{field.hint}</p>}
        {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
      </div>
    );
  })}</>;
}

function BothField({ id, label, long, optional, hint, max, value, errors, disabled, onChange }: { id: string; label: string; long?: boolean; optional?: boolean; hint?: string; max?: number; value: { en: string; ar: string }; errors: Record<string, string>; disabled?: boolean; onChange: (value: { en: string; ar: string }) => void }) {
  return (
    <div className="both-field" role="group" aria-label={label || undefined}>
      {label && <p className="both-label">{label}{optional ? <span className="optional">Optional</span> : <span className="required">*</span>}</p>}
      <div className="field-row">
        {(["en", "ar"] as const).map(lang => {
          const inputId = `${id}.${lang}`;
          // A pair error (one language missing) is reported on the pair itself.
          const error = errors[inputId] ?? (lang === "en" ? errors[id] : undefined);
          const props = { id: inputId, value: value[lang], disabled, maxLength: max ?? 5000, dir: lang === "ar" ? "rtl" : undefined, lang, className: lang === "ar" ? "rtl-input" : undefined, "aria-invalid": !!error, "aria-describedby": error ? `${inputId}-error` : undefined, onChange: (event: { target: { value: string } }) => onChange({ ...value, [lang]: event.target.value }) };
          return (
            <div className="field" key={lang}>
              <label htmlFor={inputId} className="lang-label">{lang === "en" ? "English" : "العربية"}</label>
              {long ? <textarea rows={4} {...props}/> : <input type="text" {...props}/>}
              {error && <p className="field-error" id={`${inputId}-error`}>{error}</p>}
            </div>
          );
        })}
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

function ItemList({ id, label, item, items, errors, disabled, blank, name, render, onChange }: { id: string; label: string; item: string; items: any[]; errors: Record<string, string>; disabled?: boolean; blank: () => any; name?: (item: any) => string | undefined; render: (item: any, id: string, change: (next: any) => void) => React.ReactNode; onChange: (items: any[]) => void }) {
  // Stable keys, so an open item stays open when the list is reordered.
  const nextKey = useRef(items.length);
  const [keys, setKeys] = useState(() => items.map((_, index) => index));
  const [opened, setOpened] = useState<number[]>([]);
  const apply = (change: <T>(list: T[]) => T[]) => { setKeys(change(keys)); onChange(change(items)); };
  const move = (from: number, to: number) => apply(list => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; });
  const remove = (index: number) => apply(list => list.filter((_, position) => position !== index));
  const add = () => { const key = nextKey.current++; setKeys([...keys, key]); setOpened([...opened, key]); onChange([...items, blank()]); };

  return (
    <div className="item-list" role="group" aria-label={label}>
      <p className="both-label">{label}<span className="record-count">{items.length}</span></p>
      {errors[id] && <p className="field-error">{errors[id]}</p>}
      {items.map((entry, index) => {
        const itemId = `${id}.${index}`;
        const title = `${item[0].toUpperCase()}${item.slice(1)} ${index + 1}`;
        const actions = (
          <span className="item-actions">
            <button type="button" className="icon-button" disabled={disabled || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${title} up`} title="Move up"><ArrowUp size={15}/></button>
            <button type="button" className="icon-button" disabled={disabled || index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${title} down`} title="Move down"><ArrowDown size={15}/></button>
            <button type="button" className="icon-button danger" disabled={disabled} onClick={() => remove(index)} aria-label={`Remove ${title}`} title="Remove"><Trash2 size={15}/></button>
          </span>
        );
        const body = render(entry, itemId, next => onChange(items.map((value, position) => position === index ? next : value)));
        // Single lines are always visible; items with several fields fold away.
        if (!name) return <div className="item-line" key={keys[index]}><div className="item-line-heading"><strong>{title}</strong>{actions}</div>{body}</div>;
        return (
          <div className="item-card" key={keys[index]}>
            <details open={opened.includes(keys[index])}>
              <summary><ChevronDown size={15}/><strong>{name(entry) || title}</strong></summary>
              <div className="item-body">{body}</div>
            </details>
            {actions}
          </div>
        );
      })}
      <button type="button" className="button secondary" disabled={disabled} onClick={add}><Plus size={15}/>Add {item}</button>
    </div>
  );
}

function Preview({ src }: { src: string }) {
  const [failed, setFailed] = useState("");
  return <span className="field-preview">{src && failed !== src ? <img src={previewUrl(src)} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)}/> : <ImageIcon size={20}/>}</span>;
}
