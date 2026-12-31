"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { useI18n } from "@/components/LangProvider";
import { PageTitle } from "@/components/ui";
import { payApi } from "@/lib/pagos/cliente";
import { isGifted, PLANS, TRIAL_DAYS, type PlanId } from "@/lib/planes";
import { supabase } from "@/lib/store/supabase";

export default function Premium() {
  const { premium, subscription: s, giftUntil, email, reload } = useApp();
  const { t, locale } = useI18n();
  const [plan, setPlan] = useState<PlanId>("anual");
  const [payer, setPayer] = useState(email ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const active = s?.status === "authorized";

  const refresh = async () => {
    await payApi("sincronizar").catch(() => {});
    reload();
  };
  // Al volver de Mercado Pago se relee el estado sin esperar el aviso automático
  useEffect(() => { if (supabase && s?.status === "pending") void refresh(); }, []);

  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    const res = await payApi("crear", { plan, email: payer.trim() }).catch(() => null);
    if (res?.data.url) { window.location.assign(res.data.url); return; }
    setBusy(false);
    setMsg(res?.status === 503 ? t.pay.unavailable : t.pay.error);
  };
  const cancel = async () => {
    if (!confirm(t.pay.confirmCancel)) return;
    setBusy(true); setMsg("");
    const res = await payApi("cancelar").catch(() => null);
    setBusy(false);
    if (res?.status === 200) reload();
    else setMsg(t.pay.error);
  };
  const price = (p: PlanId) => `S/ ${PLANS[p].amount.toFixed(2)}`;
  const until = s?.paidUntil ? new Date(s.paidUntil).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) : "";

  return (
    <>
      <PageTitle title={t.pay.title} />
      <section aria-labelledby="compare-heading" className="mb-5 overflow-hidden rounded-3xl border border-line bg-card shadow-sm">
        <h2 id="compare-heading" className="border-b border-line bg-cream px-4 py-2.5 text-sm font-extrabold">{t.pay.compareTitle}</h2>
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-line text-xs font-extrabold uppercase tracking-wide text-muted">
              <th scope="col" className="px-3 py-2 text-left" />
              <th scope="col" className="w-18 px-2 py-2 text-center">{t.pay.freeCol}</th>
              <th scope="col" className="w-22 bg-sun/35 px-2 py-2 text-center text-night">{t.pay.premiumCol}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {t.pay.rows.map(([label, freeVal, premVal]) => (
              <tr key={label}>
                <th scope="row" className="px-3 py-2.5 text-left font-bold leading-snug">{label}</th>
                <td className="px-2 py-2.5 text-center text-muted">{freeVal}</td>
                <td className="bg-sun/20 px-2 py-2.5 text-center font-extrabold text-night">{premVal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <ul className="mb-3 space-y-1">
        {t.pay.benefits.map((b) => <li key={b} className="flex items-center gap-2"><Check size={18} className="shrink-0 text-sage" aria-hidden />{b}</li>)}
      </ul>
      <p className="mb-4 text-sm text-muted">{t.pay.free}</p>
      {isGifted(giftUntil) && <p role="status" className="mb-3 rounded-2xl bg-sun p-3 font-bold text-night">{t.invite.until(new Date(giftUntil!).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }))}</p>}
      {!supabase ? <p>{t.pay.demo}</p> : active ? (
        <div className="space-y-3">
          <p role="status" className="rounded-2xl bg-sage/30 p-3 font-bold">{t.pay.active}</p>
          <button type="button" disabled={busy} onClick={cancel} className="font-bold text-danger underline">{t.pay.cancel}</button>
        </div>
      ) : (
        <form onSubmit={subscribe} className="space-y-3">
          {premium && until && <p role="status" className="rounded-2xl bg-sage/30 p-3">{t.pay.until(until)}</p>}
          {(["anual", "mensual"] as const).map((p) => (
            <label key={p} className={`flex min-h-20 cursor-pointer transition items-center gap-3 rounded-2xl border-2 bg-card px-4 ${plan === p ? "border-sun" : "border-line"}`}>
              <input type="radio" name="plan" checked={plan === p} onChange={() => setPlan(p)} className="accent-sage" />
              <span className="flex-1 font-bold">{p === "anual" ? t.pay.yearly : t.pay.monthly}</span>
              <span><strong>{price(p)}</strong> <span className="text-sm text-muted">{p === "anual" ? t.pay.perYear : t.pay.perMonth}</span></span>
            </label>
          ))}
          {!s?.paidUntil && <p className="text-sm">{t.pay.trial(TRIAL_DAYS)}</p>}
          <label className="block text-sm font-bold">{t.pay.email}
            <input type="email" required value={payer} onChange={(e) => setPayer(e.target.value)} className="mt-1 block min-h-12 w-full rounded-2xl border border-line bg-card px-4 font-normal" />
          </label>
          <button disabled={busy} className="min-h-12 w-full rounded-full bg-sun text-night font-extrabold disabled:opacity-50">{busy ? t.pay.redirecting : t.pay.subscribe}</button>
          {s?.status === "pending" && <p className="text-center text-sm">{t.pay.pending} <button type="button" className="font-bold underline" onClick={refresh}>{t.pay.refresh}</button></p>}
        </form>
      )}
      {msg && <p role="alert" className="mt-3 text-sm text-danger">{msg}</p>}
      <p className="mt-6 flex gap-4 text-xs text-muted"><Link className="underline" href="/terminos">{t.terms}</Link><Link className="underline" href="/privacidad">{t.privacy}</Link></p>
    </>
  );
}
