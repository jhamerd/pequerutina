"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/LangProvider";
import { PageTitle } from "@/components/ui";
import { supabase } from "@/lib/store/supabase";

/** Panel del dueño de la app. La base de datos es la que decide quién puede entrar. */
interface Overview {
  stats: { accounts: number; active_week: number; gifted: number; paying: number };
  users: { id: string; email: string; gift_until: string | null; subscribed: boolean }[];
  invites: { code: string; label: string; days: number | null; premium_until: string | null; max_uses: number; uses: number; active: boolean }[];
}
interface PilotRow {
  id: string;
  email: string;
  registered_at: string;
  w1: number;
  w2: number;
  w3: number;
  w4: number;
  last_played: string | null;
}
interface PilotData {
  total_accounts: number;
  week4_families: number;
  accounts: PilotRow[];
}
const PILOT_GOAL = 10;
type Duration = { days: number | null; until: string };

const day = (iso: string) => new Date(iso).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Lima" });
/** La fecha elegida vale hasta el final de ese día en Perú. */
const params = (d: Duration) => ({ p_days: d.days, p_until: d.days ? null : `${d.until}T23:59:59-05:00` });
const link = (code: string) => `${window.location.origin}/hoy?invitacion=${code}`;
const invitation = (code: string) =>
  `Hola 😊 Te invito a PequeRutina: juegos sin pantallas para hacer con tu peque. Con este enlace tienes Premium de regalo: ${link(code)}`;

const input = "block min-h-12 w-full rounded-2xl border border-line bg-card px-4 font-normal";
const card = "mb-5 space-y-3 rounded-3xl border border-line bg-card p-4";
const primary = "min-h-12 w-full rounded-full bg-night font-extrabold text-white disabled:opacity-50";

function DurationField({ value, onChange }: { value: Duration; onChange: (d: Duration) => void }) {
  return (
    <>
      <label className="block text-sm font-bold">Tiempo de Premium
        <select className={input} value={value.days ?? ""} onChange={(e) => onChange({ ...value, days: e.target.value ? Number(e.target.value) : null })}>
          <option value="7">7 días</option><option value="30">1 mes</option><option value="90">3 meses</option>
          <option value="180">6 meses</option><option value="365">1 año</option><option value="">Hasta una fecha…</option>
        </select>
      </label>
      {!value.days && (
        <label className="block text-sm font-bold">Premium hasta
          <input type="date" required className={input} value={value.until} onChange={(e) => onChange({ ...value, until: e.target.value })} />
        </label>
      )}
    </>
  );
}

export default function Admin() {
  const { t, locale } = useI18n();
  const [info, setInfo] = useState<Overview | null>(null);
  const [pilot, setPilot] = useState<PilotData | null>(null);
  const [pilotUnavailable, setPilotUnavailable] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [gift, setGift] = useState<Duration>({ days: 30, until: "" });
  const [label, setLabel] = useState("");
  const [max, setMax] = useState(1);
  const [offer, setOffer] = useState<Duration>({ days: 30, until: "" });
  const [search, setSearch] = useState("");
  const [referral, setReferral] = useState<{ days: number; joined: number; rewarded: number } | null>(null);
  const [days, setDays] = useState(30);

  const fmtDate = (iso: string) => new Date(iso.includes("T") ? iso : `${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  const load = useCallback(async () => {
    if (!supabase) return setMsg("El panel necesita la app conectada a Supabase.");
    const { data, error } = await supabase.rpc("admin_overview");
    if (error) setMsg(error.message.includes("not_admin") ? "Tu cuenta no es administradora." : `No se pudo cargar: ${error.message}`);
    else {
      setInfo(data);
      const [r, p] = await Promise.all([supabase.rpc("admin_referrals"), supabase.rpc("admin_pilot")]);
      if (r.data) { setReferral(r.data); setDays(r.data.days); }
      if (p.data) { setPilot(p.data); setPilotUnavailable(false); }
      else if (p.error) { setPilot(null); setPilotUnavailable(true); }
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const run = async (fn: string, args: object, ok: string) => {
    setBusy(true); setMsg("");
    const { error } = await supabase!.rpc(fn, args);
    if (error) {
      setMsg(error.message.includes("no_such_user") ? "No hay ninguna cuenta con ese correo. Envíale un enlace de invitación."
        : error.message.includes("bad_date") ? "Elige una fecha futura." : `No se pudo: ${error.message}`);
    } else { setMsg(ok); await load(); }
    setBusy(false);
    return !error;
  };
  const grant = async (e: FormEvent) => {
    e.preventDefault();
    if (await run("admin_grant", { p_email: email, ...params(gift) }, `Premium activado para ${email.trim()}.`)) setEmail("");
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (await run("admin_create_invite", { p_label: label, p_max: max, ...params(offer) }, "Enlace creado. Está abajo para copiarlo.")) setLabel("");
  };
  const copy = async (code: string) => {
    try { await navigator.clipboard.writeText(invitation(code)); setMsg("Mensaje con enlace copiado."); }
    catch { setMsg(link(code)); }
  };

  return (
    <>
      <PageTitle title="Administrador" />
      {msg && <p role="status" className="sticky top-2 z-10 mb-3 break-words rounded-2xl bg-sun p-3 text-sm font-bold text-night">{msg}</p>}
      {info && (
        <>
          <dl className="mb-5 grid grid-cols-2 gap-2">
            {([["Cuentas", info.stats.accounts], ["Juegan 2+ días (semana)", info.stats.active_week], ["Premium regalado", info.stats.gifted], ["Pagando", info.stats.paying]] as const).map(([name, n]) => (
              <div key={name} className="rounded-2xl border border-line bg-card p-3"><dt className="text-xs text-muted">{name}</dt><dd className="text-2xl font-extrabold">{n}</dd></div>
            ))}
          </dl>

          <section aria-labelledby="pilot-heading" className={card}>
            <h2 id="pilot-heading" className="text-lg font-extrabold">{t.pilot.title}</h2>
            {pilotUnavailable ? (
              <p className="text-sm text-muted">{t.pilot.pendingSql}</p>
            ) : pilot ? (
              <>
                <div className="rounded-2xl bg-sun/30 p-3 text-night">
                  <p className="text-xs font-bold uppercase tracking-wide">{t.pilot.goalLabel(PILOT_GOAL)}</p>
                  <p className="mt-0.5 text-lg font-extrabold">{t.pilot.week4Goal(pilot.week4_families, PILOT_GOAL)}</p>
                  <p className="mt-1 text-xs font-bold text-muted">{t.pilot.totalAccounts}: {pilot.total_accounts}</p>
                </div>
                {pilot.accounts.length ? (
                  <ul className="space-y-2">
                    {pilot.accounts.map((u) => (
                      <li key={u.id} className="space-y-2 rounded-2xl border border-line bg-cream/60 p-3 text-sm">
                        <p className="break-all font-bold">{u.email}</p>
                        <p className="text-xs text-muted">
                          {t.pilot.registered}: {fmtDate(u.registered_at)} · {t.pilot.lastPlayed}: {u.last_played ? fmtDate(u.last_played) : t.pilot.never}
                        </p>
                        <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                          {([u.w1, u.w2, u.w3, u.w4] as const).map((w, idx) => (
                            <div key={idx} className={`rounded-xl border px-1 py-1.5 ${w > 0 ? "border-sage bg-sage/15 font-extrabold text-night" : "border-line bg-card text-muted"}`}>
                              <span className="block text-[11px]">{t.pilot.weekShort(idx + 1)}</span>
                              <span className="text-sm font-extrabold">{w}</span>
                            </div>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">{t.pilot.empty}</p>
                )}
              </>
            ) : null}
          </section>

          <form onSubmit={create} className={card}>
            <h2 className="text-lg font-extrabold">Crear enlace de invitación</h2>
            <label className="block text-sm font-bold">Nombre para reconocerlo
              <input required maxLength={80} className={input} placeholder="Ej. Piloto nido Los Álamos" value={label} onChange={(e) => setLabel(e.target.value)} />
            </label>
            <DurationField value={offer} onChange={setOffer} />
            <label className="block text-sm font-bold">¿Cuántas familias pueden usarlo?
              <input type="number" required min={1} max={1000} className={input} value={max || ""} onChange={(e) => setMax(Number(e.target.value))} />
            </label>
            <button disabled={busy} className={primary}>Crear enlace</button>
          </form>

          {info.invites.length > 0 && (
            <ul className="mb-5 space-y-2">
              {info.invites.map((i) => (
                <li key={i.code} className="space-y-2 rounded-2xl border border-line bg-card p-3 text-sm">
                  <p className="font-bold">{i.label}{!i.active && " · desactivado"}</p>
                  <p className="text-muted">{i.days ? `${i.days} días de Premium` : `Premium hasta el ${day(i.premium_until!)}`} · usado {i.uses} de {i.max_uses}</p>
                  <div className="flex flex-wrap gap-4 font-bold">
                    {i.active && <><button type="button" className="underline" onClick={() => copy(i.code)}>Copiar</button>
                      <a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(invitation(i.code))}`}>WhatsApp</a></>}
                    <button type="button" disabled={busy} className="underline" onClick={() => run("admin_set_invite", { p_code: i.code, p_active: !i.active }, i.active ? "Enlace desactivado." : "Enlace activado.")}>{i.active ? "Desactivar" : "Activar"}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={grant} className={card}>
            <h2 className="text-lg font-extrabold">Dar Premium a una cuenta</h2>
            <label className="block text-sm font-bold">Correo de la cuenta
              <input type="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <DurationField value={gift} onChange={setGift} />
            <button disabled={busy} className={primary}>Dar Premium</button>
          </form>

          {referral && (
            <form onSubmit={(e) => { e.preventDefault(); void run("admin_set_referral", { p_days: days }, days ? `Ahora se regalan ${days} días por invitación.` : "Invitaciones entre familias apagadas."); }} className={card}>
              <h2 className="text-lg font-extrabold">Invitaciones entre familias</h2>
              <p className="text-sm text-muted">{referral.joined} familias llegaron invitadas · {referral.rewarded} ya jugaron y recibieron su premio. Cada familia puede ganar hasta 6 premios.</p>
              <label className="block text-sm font-bold">Días de Premium para cada una (0 = apagado)
                <input type="number" required min={0} max={365} className={input} value={days} onChange={(e) => setDays(Number(e.target.value))} />
              </label>
              <button disabled={busy} className={primary}>Guardar</button>
            </form>
          )}

          <h2 className="mb-2 text-lg font-extrabold">Cuentas</h2>
          <input type="search" aria-label="Buscar correo" placeholder="Buscar correo" className={`${input} mb-2`} value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul className="space-y-2">
            {info.users.filter((u) => u.email?.toLowerCase().includes(search.trim().toLowerCase())).map((u) => (
              <li key={u.id} className="rounded-2xl border border-line bg-card p-3 text-sm">
                <p className="break-all font-bold">{u.email}</p>
                <p className="text-muted">{[u.subscribed && "Suscripción", u.gift_until && `Regalo hasta el ${day(u.gift_until)}`].filter(Boolean).join(" · ") || "Gratis"}</p>
                <div className="flex gap-4 font-bold">
                  <button type="button" className="min-h-9 underline" onClick={() => { setEmail(u.email); window.scrollTo({ top: 0 }); setMsg("Correo puesto en «Dar Premium»."); }}>Dar Premium</button>
                  {u.gift_until && <button type="button" disabled={busy} className="text-danger underline" onClick={() => confirm(`¿Quitar el Premium de regalo a ${u.email}?`) && run("admin_revoke", { p_user: u.id }, "Regalo quitado.")}>Quitar regalo</button>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
