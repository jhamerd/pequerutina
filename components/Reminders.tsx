"use client";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import * as avisos from "@/lib/avisos/cliente";
import { HOURS } from "@/lib/avisos/reglas";
import { supabase } from "@/lib/store/supabase";
import { useI18n } from "./LangProvider";

const DEFAULTS: avisos.Prefs = { routine_hour: 8, game_hour: 18 };

export function Reminders() {
  const { t, lang, locale } = useI18n();
  const [support, setSupport] = useState<avisos.Support | null>(null);
  const [prefs, setPrefs] = useState<avisos.Prefs | null>(null);
  const [busy, setBusy] = useState(true);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!supabase) return;
    const s = avisos.support();
    setSupport(s);
    if (s !== "ok") return setBusy(false);
    avisos.readPrefs().then(setPrefs).catch(() => setMsg(t.avisos.error)).finally(() => setBusy(false));
  }, [t]);

  if (!supabase || !support) return null;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMsg("");
    try { await fn(); } catch { setMsg(t.avisos.error); }
    setBusy(false);
  };
  const userId = async () => (await supabase!.auth.getSession()).data.session!.user.id;
  const turnOn = () => run(async () => {
    if ((await avisos.enable(await userId(), lang, DEFAULTS)) === "denied") return setMsg(t.avisos.denied);
    setPrefs(DEFAULTS);
  });
  const change = (next: avisos.Prefs) => run(async () => { await avisos.save(await userId(), lang, next); setPrefs(next); setMsg(t.avisos.saved); });
  const time = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const select = (key: keyof avisos.Prefs, label: string) => (
    <label className="flex items-center justify-between gap-3 text-sm font-bold">
      {label}
      <select value={prefs![key] ?? ""} disabled={busy} onChange={(e) => change({ ...prefs!, [key]: e.target.value ? Number(e.target.value) : null })}
        className="min-h-11 min-w-0 rounded-full border border-line bg-card px-3 font-normal">
        <option value="">{t.avisos.none}</option>
        {HOURS.map((h) => <option key={h} value={h}>{time(h)}</option>)}
      </select>
    </label>
  );

  return (
    <section id="avisos" className="mb-5 scroll-mt-4 space-y-3 rounded-3xl border border-line bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-extrabold"><Bell size={20} aria-hidden />{t.avisos.title}</h2>
      {support === "install" ? <p className="text-sm">{t.avisos.install}</p>
        : support === "no" ? <p className="text-sm">{t.avisos.unsupported}</p>
        : !prefs ? (
          <>
            <p className="text-sm">{t.avisos.intro}</p>
            <button type="button" disabled={busy} onClick={turnOn} className="min-h-12 w-full rounded-full bg-night font-extrabold text-white disabled:opacity-50">{t.avisos.enable}</button>
          </>
        ) : (
          <>
            {select("routine_hour", t.avisos.routine)}
            {select("game_hour", t.avisos.game)}
            <p className="text-xs text-muted">{t.avisos.rules}</p>
            <button type="button" disabled={busy} onClick={() => run(async () => setMsg((await avisos.sendTest()) ? t.avisos.tested : t.avisos.error))}
              className="min-h-12 w-full rounded-full bg-sun font-extrabold text-night disabled:opacity-50">{t.avisos.test}</button>
            <button type="button" disabled={busy} onClick={() => run(async () => { await avisos.disable(); setPrefs(null); })} className="block text-sm font-bold underline">{t.avisos.disable}</button>
          </>
        )}
      {msg && <p role="status" className="text-sm font-bold">{msg}</p>}
    </section>
  );
}

/** Invitación en Hoy mientras este dispositivo no tenga avisos. */
export function RemindersInvite() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const s = avisos.support();
    if (s === "install") setShow(true);
    else if (s === "ok") avisos.currentSubscription().then((sub) => setShow(!sub)).catch(() => {});
  }, []);
  if (!show) return null;
  return (
    <Link href="/perfil#avisos" className="my-3 flex min-h-12 items-center justify-center gap-2 rounded-full border border-night bg-card px-4 font-bold">
      <Bell size={18} aria-hidden />{t.avisos.invite}
    </Link>
  );
}
