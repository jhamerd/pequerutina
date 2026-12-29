"use client";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { LangSelect, useI18n } from "@/components/LangProvider";
import { COMPANY } from "@/lib/empresa";
import { BOOK } from "@/lib/i18n/libro";
import { MAX, type Complaint } from "@/lib/reclamos";

const EMPTY: Complaint = { name: "", docType: "DNI", docNumber: "", address: "", phone: "", email: "", guardian: "", goodType: "servicio", amount: "", description: "", kind: "reclamo", detail: "", request: "", lang: "es" };
const input = "block min-h-12 w-full rounded-2xl border border-line bg-card px-4 py-2";

export default function Libro() {
  const { t, lang } = useI18n();
  const b = BOOK[lang];
  const [f, setF] = useState<Complaint>(EMPTY);
  const [sent, setSent] = useState<{ code: string; date: string; dueDate: string; emailed: boolean } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/reclamos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, lang }) });
      const body = await res.json();
      if (res.ok) setSent(body);
      else setError(res.status === 429 ? `${b.errTooMany} ${COMPANY.email}` : res.status === 400 ? b.errInvalid : `${b.errSend} ${COMPANY.email}`);
    } catch {
      setError(`${b.errSend} ${COMPANY.email}`);
    }
    setBusy(false);
  };

  const field = (k: keyof typeof MAX, label: string, extra: { type?: string; optional?: boolean; area?: boolean; inputMode?: "decimal" | "tel" } = {}) => {
    const props = { className: input, required: !extra.optional, maxLength: MAX[k], value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) };
    return (
      <label className="block text-sm font-bold">{label}
        {extra.area ? <textarea rows={4} {...props} /> : <input type={extra.type ?? "text"} inputMode={extra.inputMode} {...props} />}
      </label>
    );
  };
  const radio = <K extends "goodType" | "kind">(k: K, v: Complaint[K], label: string, help?: string) => (
    <label className="flex items-start gap-2 text-sm">
      <input type="radio" name={k} checked={f[k] === v} onChange={() => setF({ ...f, [k]: v })} className="mt-1 size-5 shrink-0 accent-sage" />
      <span><b>{label}</b>{help && <span className="block text-muted">{help}</span>}</span>
    </label>
  );
  const row = (label: string, value: ReactNode) => <p className="whitespace-pre-wrap break-words"><b>{label}:</b> {value}</p>;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-extrabold">{b.title}</h1>
      <p className="text-sm">{[COMPANY.name, `RUC ${COMPANY.ruc}`, COMPANY.address, COMPANY.email].filter(Boolean).join(" · ")}</p>
      {sent ? (
        <article className="space-y-1 rounded-2xl border border-line bg-card p-4 text-sm">
          <p role="status" className="font-extrabold print:hidden">{b.done} {sent.emailed ? b.emailed : b.notEmailed}</p>
          <h2 className="text-lg font-extrabold">{b.sheet} {b.number} {sent.code}</h2>
          {row(b.date, sent.date)}
          <h3 className="pt-2 font-extrabold">{b.s1}</h3>
          {row(b.name, f.name)}{row(f.docType === "OTRO" ? b.other : f.docType, f.docNumber)}{row(b.address, f.address)}{row(b.phone, f.phone)}{row(b.email, f.email)}
          {f.guardian && row(b.guardian, f.guardian)}
          <h3 className="pt-2 font-extrabold">{b.s2}</h3>
          {row(f.goodType === "producto" ? b.product : b.service, f.description)}{f.amount && row(b.amount, f.amount)}
          <h3 className="pt-2 font-extrabold">{b.s3}</h3>
          <p className="font-bold">{f.kind === "reclamo" ? b.claim : b.complaint}</p>
          {row(b.detail, f.detail)}{row(b.request, f.request)}
          <h3 className="pt-2 font-extrabold">{b.s4}</h3>
          <p>{b.pending} {sent.dueDate}</p>
          <p className="pt-2 text-xs">{b.legal} {b.deadline}</p>
          <button type="button" onClick={() => window.print()} className="mt-3 min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold print:hidden">{b.print}</button>
        </article>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm">{b.intro}</p>
          <h2 className="font-extrabold">{b.s1}</h2>
          {field("name", b.name)}
          <label className="block text-sm font-bold">{b.docType}
            <select className={input} value={f.docType} onChange={(e) => setF({ ...f, docType: e.target.value as Complaint["docType"] })}>
              <option value="DNI">DNI</option><option value="CE">CE</option><option value="OTRO">{b.other}</option>
            </select>
          </label>
          {field("docNumber", b.docNumber)}{field("address", b.address)}{field("phone", b.phone, { type: "tel" })}{field("email", b.email, { type: "email" })}{field("guardian", b.guardian, { optional: true })}
          <h2 className="font-extrabold">{b.s2}</h2>
          <div className="flex gap-6">{radio("goodType", "servicio", b.service)}{radio("goodType", "producto", b.product)}</div>
          {field("description", b.description)}{field("amount", b.amount, { optional: true, inputMode: "decimal" })}
          <h2 className="font-extrabold">{b.s3}</h2>
          {radio("kind", "reclamo", b.claim, b.claimHelp)}{radio("kind", "queja", b.complaint, b.complaintHelp)}
          {field("detail", b.detail, { area: true })}{field("request", b.request, { area: true })}
          <p className="text-xs text-muted">{b.legal} {b.deadline}</p>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button disabled={busy} className="min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold disabled:opacity-50">{busy ? b.sending : b.send}</button>
        </form>
      )}
      <div className="space-y-4 print:hidden"><LangSelect /><Link className="inline-block font-bold underline" href="/hoy">{t.backToApp}</Link></div>
    </main>
  );
}
