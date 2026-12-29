"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, LoaderCircle, Megaphone, Save, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { emptyBoth, linkHint, type Field } from "@/lib/structured";
import { StructuredFields } from "./structured-fields";
import { formErrors, showErrors, useUnsavedWarning } from "./structured-form";
import { ErrorState, Loading } from "./ui";
import { useToast } from "./shell";

type Alert = { enabled: boolean; titleEn: string; titleAr: string; messageEn: string; messageAr: string; buttonEn: string | null; buttonAr: string | null; buttonUrl: string | null };
type Both = { en: string; ar: string };
type Values = { enabled: boolean; title: Both; message: Both; button: Both; buttonUrl: string };

const messageFields: Field[] = [
  { type: "both", key: "title", label: "Title", max: 150 },
  { type: "both", key: "message", label: "Message", long: true, max: 2000 },
];
const buttonFields: Field[] = [
  { type: "both", key: "button", label: "Button label", optional: true, max: 60 },
  { type: "text", key: "buttonUrl", label: "Button link", optional: true, max: 2048, placeholder: "/events/", hint: linkHint },
];
const toValues = (alert: Alert | null): Values => alert
  ? { enabled: alert.enabled, title: { en: alert.titleEn, ar: alert.titleAr }, message: { en: alert.messageEn, ar: alert.messageAr }, button: { en: alert.buttonEn ?? "", ar: alert.buttonAr ?? "" }, buttonUrl: alert.buttonUrl ?? "" }
  : { enabled: false, title: emptyBoth(), message: emptyBoth(), button: emptyBoth(), buttonUrl: "" };

export function AlertForm() {
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState<Values | null>(null);
  const [values, setValues] = useState<Values>(toValues(null));
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState(0);
  const dirty = saved !== null && JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning(dirty && !busy);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    api<{ alert: Alert | null }>("/api/site-alert", { signal: controller.signal })
      .then(({ alert }) => { setSaved(toValues(alert)); setValues(toValues(alert)); })
      .catch(reason => { if (!controller.signal.aborted) setLoadError(reason.message); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (Object.keys(errors).length) showErrors(form.current);
  }, [errors]);

  async function save() {
    setBusy(true); setError(""); setErrors({});
    try {
      const { enabled, title, message, button, buttonUrl } = values;
      const { alert } = await api<{ alert: Alert }>("/api/site-alert", { method: "PUT", body: JSON.stringify({ enabled, titleEn: title.en, titleAr: title.ar, messageEn: message.en, messageAr: message.ar, buttonEn: button.en, buttonAr: button.ar, buttonUrl }) });
      setSaved(toValues(alert)); setValues(toValues(alert));
      toast(alert.enabled ? "Alert saved. It is on the website now" : "Alert saved. It is off");
    } catch (reason) {
      setError((reason as Error).message);
      if (reason instanceof ApiError) setErrors(formErrors(reason.fields));
    } finally { setBusy(false); }
  }

  const fields = (list: Field[]) => <StructuredFields fields={list} value={values} errors={errors} disabled={busy} onChange={next => setValues(next as Values)}/>;
  const sample = lang === "en" ? ["Your title", "Your message"] : ["العنوان", "نص الرسالة"];
  return (
    <>
      <div className="page-heading compact">
        <div>
          <p className="eyebrow">Website</p>
          <h1>Alert message<span className="amber-text">.</span></h1>
          <p className="page-description">One message that opens in a pop-up 20 seconds after a visitor opens the website. Each visitor sees it once per visit; saving it again shows it again.</p>
        </div>
      </div>
      {loadError ? <ErrorState message={loadError} retry={() => setAttempt(value => value + 1)}/> : !saved ? <Loading label="Loading alert…"/> : (
        <form ref={form} className="record-form alert-layout" noValidate onSubmit={event => { event.preventDefault(); void save(); }}>
          <div className="form-main">
            <section className="form-section"><div className="form-section-heading"><h2>Message</h2><p>Plain text, in both languages. New lines are kept.</p></div><div className="form-fields">{fields(messageFields)}</div></section>
            <section className="form-section"><div className="form-section-heading"><h2>Button</h2><p>Fill in both labels and the link, or leave all three empty for no button.</p></div><div className="form-fields">{fields(buttonFields)}</div></section>
          </div>
          <aside className="form-side sticky-side">
            <section className="save-panel">
              <label className="switch"><input type="checkbox" checked={values.enabled} disabled={busy} onChange={event => setValues({ ...values, enabled: event.target.checked })}/><span aria-hidden="true"/>Show on the website</label>
              <p>{dirty ? "You have unsaved changes." : saved.enabled ? "Visitors see this alert now." : "Visitors do not see an alert now."}</p>
              {error && <p className="field-error" role="alert">{error}</p>}
              <button className="button primary full-width" disabled={busy || !dirty}>{busy ? <LoaderCircle size={17} className="spin"/> : <Save size={17}/>}{busy ? "Saving…" : "Save alert"}</button>
            </section>
            <section className="alert-preview-panel">
              <div className="alert-preview-heading"><h2>Preview</h2><div role="group" aria-label="Preview language">{(["en", "ar"] as const).map(code => <button type="button" key={code} aria-pressed={lang === code} onClick={() => setLang(code)}>{code === "en" ? "English" : "العربية"}</button>)}</div></div>
              <div className="alert-preview" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
                <div className="alert-preview-top"><span className="alert-preview-close" aria-hidden="true"><X size={12}/></span><span className="alert-preview-icon"><Megaphone size={18}/></span><strong>{values.title[lang] || sample[0]}</strong></div>
                <div className="alert-preview-body"><p>{values.message[lang] || sample[1]}</p>{values.button[lang] && <span className="alert-preview-button">{values.button[lang]}<ArrowRight size={12}/></span>}</div>
              </div>
            </section>
          </aside>
        </form>
      )}
    </>
  );
}
