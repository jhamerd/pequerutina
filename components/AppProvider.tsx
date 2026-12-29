"use client";
import * as avisos from "@/lib/avisos/cliente";
import { LangSelect, useI18n } from "./LangProvider";
import { localize } from "@/lib/i18n";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { withoutChild } from "@/lib/data";
import { ageInMonths, today } from "@/lib/dates";
import { newDayFilters, NO_FILTERS } from "@/lib/filters";
import { newId } from "@/lib/id";
import { isGifted, isPremium, type Subscription } from "@/lib/planes";
import { gamesDone, STICKERS } from "@/lib/stickers";
import { clearInvite, clearReferral, isInviteCode, pendingInvite, pendingReferral } from "@/lib/invitacion";
import { eligible, recommend } from "@/lib/recommend";
import { dayPlan } from "@/lib/routine";
import { localRepo } from "@/lib/store/local";
import { supabase, supabaseRepo } from "@/lib/store/supabase";
import * as fotos from "@/lib/fotos";
import type { Activity, Child, Data, Filters, Note, Rating, Slot } from "@/lib/types";
import { AuthForm } from "./AuthForm";
import { AccountSection } from "./AccountSection";
import { RestoreButton } from "./Backup";
import { ChildForm } from "./ChildForm";
import { BottomNav } from "./BottomNav";
import { LegalLinks } from "./LegalLinks";
import { Chip } from "./ui";

type State = Data & { activities: Activity[]; subscription?: Subscription | null; giftUntil?: string | null };

interface App {
  premium: boolean; subscription: Subscription | null; giftUntil: string | null; isAdmin: boolean; reload: () => void;
  photos: Record<string, string>; setPhoto: (key: string, file: File) => Promise<void>; removePhoto: (key: string) => Promise<void>;
  date: string; child: Child; months: number; children: Child[]; activities: Activity[];
  data: State; filters: Filters; setFilters: (f: Filters) => void; picks: Activity[];
  selectChild: (id: string) => void; saveChild: (c: Child) => void; deleteChild: (id: string) => void;
  routine: Map<string, Slot>; plan: (activityId: string, slot: Slot) => void; unplan: (activityId: string) => void;
  restore: (d: Data) => Promise<void>;
  canSwap: boolean; swapped: number; swap: (activityId: string) => void; undoSwaps: () => void;
  isDone: (itemKey: string) => boolean; toggle: (itemKey: string, slot: Slot, activityId: string | null) => void;
  ratingOf: (activityId: string) => Rating | undefined; rate: (activityId: string, r: Rating) => void;
  achievedOn: (milestoneId: string) => string | undefined; toggleMilestone: (milestoneId: string) => void;
  addNote: (text: string) => void; editNote: (n: Note, text: string) => void; deleteNote: (id: string) => void; signOut?: () => void; email?: string;
}

const Ctx = createContext<App | null>(null);
export const useApp = () => useContext(Ctx)!;

export function AppProvider({ children: page }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);
  const { t, lang } = useI18n();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [date, setDate] = useState(today);
  const [childId, setChildId] = useState("");
  const [filters, setFiltersState] = useState<Filters>(NO_FILTERS);

  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Al cerrar sesión no deben quedar preferencias de una familia para la siguiente
      if (event === "SIGNED_OUT") {
        try { localStorage.removeItem("pequerutina:child"); localStorage.removeItem("pequerutina:filters"); } catch {}
        setChildId(""); setFiltersState(NO_FILTERS); setError(""); setLoadError("");
      }
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const path = usePathname();
  const userId = session?.user.id;
  const repo = useMemo(() => (supabase ? (userId ? supabaseRepo(supabase, userId) : null) : localRepo), [userId]);

  const reload = useCallback(() => {
    repo?.load().then(setData).catch((e) => setLoadError(e.message));
  }, [repo]);

  useEffect(() => { setData(null); reload(); }, [reload]);

  const [photos, setPhotos] = useState<Record<string, string>>({});
  const childKeys = data?.children.map((c) => c.id).join(",") ?? "";
  useEffect(() => {
    setPhotos({});
    let alive = true;
    // Las fotos son un extra: si no se pueden cargar, la app sigue igual
    fotos.loadPhotos(userId, childKeys.split(",").filter(Boolean)).then((p) => { if (alive) setPhotos(p); }).catch(() => {});
    return () => { alive = false; };
  }, [userId, childKeys]);

  useEffect(() => {
    try {
      setChildId(localStorage.getItem("pequerutina:child") ?? "");
      const f = JSON.parse(localStorage.getItem("pequerutina:filters") ?? "null");
      if (f) setFiltersState(f.date === today() ? { time: f.time, energy: f.energy, materials: f.materials } : newDayFilters({ ...NO_FILTERS, materials: f.materials }));
    } catch { /* preferencias opcionales */ }
    // Si la app quedó abierta de un día para otro, refresca la fecha
    const onVisible = () => setDate(today());
    const clock = setInterval(onVisible, 60_000); // también si queda en pantalla a medianoche
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(clock); document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  // Nuevo día: se reinician tiempo y energía
  const [filtersDate, setFiltersDate] = useState(date);
  if (filtersDate !== date) {
    setFiltersDate(date);
    setFiltersState(newDayFilters(filters));
  }

  useEffect(() => {
    if (userId && supabase && navigator.serviceWorker) avisos.touch().catch(() => {});
  }, [userId]);

  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    setIsAdmin(false);
    if (userId && supabase) supabase.rpc("is_admin").then(({ data }) => setIsAdmin(data === true));
  }, [userId]);

  // Enlace de invitación: se canjea cuando ya hay una cuenta
  useEffect(() => { if (supabase) { pendingInvite(); pendingReferral(); } }, []);
  const [inviteNotice, setInviteNotice] = useState("");
  const metaInvite: unknown = session?.user.user_metadata?.invite;
  useEffect(() => {
    if (!userId || !supabase || !repo) return;
    const fromLink = pendingInvite();
    // Si confirmó el correo en otro navegador, el código viene guardado en su cuenta
    const code = fromLink ?? (isInviteCode(metaInvite) ? metaInvite : null);
    if (!code) return;
    supabase.rpc("redeem_invite", { p_code: code }).then(({ data, error }) => {
      if (error) return; // sin conexión: se intenta la próxima vez
      clearInvite();
      const status = (data as { status: string }).status;
      if (status === "ok") { setInviteNotice(t.invite.ok); reload(); }
      else if (fromLink && status !== "already") setInviteNotice(status === "full" ? t.invite.full : t.invite.closed);
    });
  }, [userId, repo, metaInvite, reload, t]);

  // Invitación de otra familia: primero se anota; el premio llega al jugar por primera vez
  const metaRef: unknown = session?.user.user_metadata?.ref;
  const played = !!data?.routines.some((r) => r.completed && r.activityId);
  useEffect(() => {
    if (!userId || !supabase) return;
    const db = supabase;
    let alive = true;
    // Se espera un momento para que el juego recién marcado ya esté guardado
    const timer = setTimeout(async () => {
      const code = pendingReferral() ?? (isInviteCode(metaRef) ? metaRef : null);
      if (code) {
        const { error } = await db.rpc("accept_referral", { p_code: code });
        if (!error) clearReferral();
      }
      if (!played) return;
      const { data } = await db.rpc("claim_referral");
      const r = data as { status: string; days: number } | null;
      if (alive && r?.status === "ok") { setInviteNotice(t.referral.won(r.days)); reload(); }
    }, 2500);
    return () => { alive = false; clearTimeout(timer); };
  }, [userId, metaRef, played, reload, t]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const activities = useMemo(() => localize(data?.activities ?? [], lang), [data?.activities, lang]);
  const child = data?.children.find((c) => c.id === childId) ?? data?.children[0];
  const months = child ? ageInMonths(child.birthDate, date) : 0;
  const skippedKey = (data?.routines ?? [])
    .filter((r) => r.childId === child?.id && r.date === date && r.skipped && r.activityId)
    .sort((x, y) => x.skipped! - y.skipped!).map((r) => r.activityId).join(",");
  const picks = useMemo(
    () => (data && child ? recommend(activities, child, months, date, filters, data.ratings, data.routines, 3, skippedKey.split(",").filter(Boolean)) : []),
    [data, activities, child, months, date, filters, skippedKey]);

  // Actualización optimista: la UI responde al instante; si falla el guardado, recarga y avisa.
  const commit = (next: (d: State) => State, save: () => Promise<void>) => {
    setError("");
    setData((d) => (d ? next(d) : d));
    save().catch((e) => { setError(t.saveError(e.message)); reload(); });
  };

  if (supabase && session === null) return <AuthForm />;
  // Al salir, este dispositivo deja de recibir los avisos de la cuenta
  const signOut = supabase ? () => void avisos.disable().catch(() => {}).finally(() => supabase!.auth.signOut()) : undefined;
  if (!data || !repo) {
    if (!loadError) return <p className="p-10 text-center text-muted">{t.loading}</p>;
    return (
      <main className="mx-auto max-w-md space-y-4 p-8 text-center">
        <p role="alert" className="text-danger">{t.loadError(loadError)}</p>
        <button type="button" className="min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold" onClick={() => { setLoadError(""); reload(); }}>{t.retry}</button>
        {signOut && <button type="button" className="font-bold underline" onClick={signOut}>{t.signOut}</button>}
      </main>
    );
  }

  const selectChild = (id: string) => { setChildId(id); try { localStorage.setItem("pequerutina:child", id); } catch {} };
  const saveChild = (c: Child) => {
    commit((d) => ({ ...d, children: d.children.some((x) => x.id === c.id) ? d.children.map((x) => (x.id === c.id ? c : x)) : [...d.children, c] }), () => repo.saveChild(c));
    selectChild(c.id);
  };

  // Perfiles primero: las demás filas dependen de ellos. Al final se relee lo guardado.
  const restore = async (d: Data) => {
    try {
      for (const c of d.children) await repo.saveChild(c);
      for (const r of d.routines) await repo.saveRoutine(r);
      for (const r of d.ratings) await repo.saveRating(r);
      for (const n of d.notes) await repo.saveNote(n);
      for (const m of d.milestones ?? []) await repo.setMilestone(m, true);
    } catch {
      throw new Error(t.restoreError);
    } finally {
      reload();
    }
  };

  if (!child) return <main className="mx-auto max-w-md space-y-4 p-5"><ChildForm onSave={saveChild} /><LangSelect /><RestoreButton activities={activities} onRestore={restore} /><AccountSection signOut={signOut} />{error && <p role="alert" className="mt-3 text-danger">{error}</p>}</main>;

  const isToday = (r: State["routines"][number]) => r.childId === child.id && r.date === date;
  const todayEntry = (itemKey: string) => data.routines.find((r) => isToday(r) && r.itemKey === itemKey);
  const saveEntry = (entry: State["routines"][number]) =>
    commit((d) => ({ ...d, routines: [...d.routines.filter((r) => !(isToday(r) && r.itemKey === entry.itemKey)), entry] }), () => repo.saveRoutine(entry));
  const routine = dayPlan(picks, data.routines.filter(isToday));

  const skippedIds = skippedKey.split(",").filter(Boolean);
  const canSwap = eligible(activities, months, filters).some((a) => !skippedIds.includes(a.id) && !picks.some((p) => p.id === a.id));

  // Sin cuentas (modo demo) no hay planes: todo está disponible
  const premium = !supabase || isPremium(data.subscription) || isGifted(data.giftUntil);

  const value: App = {
    premium, subscription: data.subscription ?? null, giftUntil: data.giftUntil ?? null, isAdmin, reload,
    restore,
    photos,
    setPhoto: async (key, file) => {
      setError("");
      try { const url = await fotos.savePhoto(userId, key, file); setPhotos((p) => ({ ...p, [key]: url })); }
      catch { setError(t.photo.error); }
    },
    removePhoto: async (key) => {
      setError("");
      try { await fotos.removePhoto(userId, key); setPhotos((p) => { const next = { ...p }; delete next[key]; return next; }); }
      catch { setError(t.photo.error); }
    },
    date, child, months, data: { ...data, activities }, filters, picks, selectChild, saveChild,
    children: data.children, activities,
    setFilters: (f) => { setFiltersState(f); try { localStorage.setItem("pequerutina:filters", JSON.stringify({ ...f, date })); } catch {} },
    deleteChild: (id) => {
      if (photos[id]) fotos.removePhoto(userId, id).catch(() => setError(t.photo.error));
      commit((d) => withoutChild(d, id), () => repo.deleteChild(id));
    },
    routine, canSwap, swapped: skippedIds.length,
    swap: (activityId) => {
      const itemKey = `act:${activityId}`;
      const order = 1 + Math.max(0, ...data.routines.filter(isToday).map((r) => r.skipped ?? 0));
      saveEntry({ childId: child.id, date, itemKey, slot: todayEntry(itemKey)?.slot ?? "tarde", activityId, completed: false, planned: false, skipped: order });
    },
    undoSwaps: () => data.routines.filter((r) => isToday(r) && r.skipped).forEach((r) => saveEntry({ ...r, skipped: null })),
    plan: (activityId, slot) => {
      const itemKey = `act:${activityId}`;
      saveEntry({ childId: child.id, date, itemKey, slot, activityId, completed: !!todayEntry(itemKey)?.completed, planned: true, skipped: todayEntry(itemKey)?.skipped });
      setToast(t.toast.planned(t.slots[slot]));
    },
    unplan: (activityId) => {
      const prev = todayEntry(`act:${activityId}`);
      if (prev) saveEntry({ ...prev, planned: false, completed: false });
      setToast(t.toast.removed);
    },
    isDone: (key) => !!todayEntry(key)?.completed,
    toggle: (itemKey, slot, activityId) => {
      const prev = todayEntry(itemKey);
      const completed = !prev?.completed;
      // Una dinámica que no era sugerencia se queda en la rutina aunque se desmarque
      const planned = !!prev?.planned || (!!activityId && !picks.some((p) => p.id === activityId));
      saveEntry({ childId: child.id, date, itemKey, slot, activityId, completed, planned, skipped: prev?.skipped });
      if (completed) setToast(activityId && gamesDone(data.routines, child.id) < STICKERS ? t.album.won : t.toast.done);
    },
    ratingOf: (id) => data.ratings.find((r) => r.childId === child.id && r.date === date && r.activityId === id)?.rating,
    rate: (activityId, rating) => {
      const entry = { childId: child.id, date, activityId, rating };
      commit((d) => ({ ...d, ratings: [...d.ratings.filter((r) => !(r.childId === child.id && r.date === date && r.activityId === activityId)), entry] }), () => repo.saveRating(entry));
      setToast(t.toast.rated);
    },
    achievedOn: (id) => data.milestones?.find((m) => m.childId === child.id && m.milestoneId === id)?.date,
    toggleMilestone: (milestoneId) => {
      const achieved = !data.milestones?.some((m) => m.childId === child.id && m.milestoneId === milestoneId);
      const entry = { childId: child.id, milestoneId, date };
      commit((d) => {
        const rest = (d.milestones ?? []).filter((m) => !(m.childId === child.id && m.milestoneId === milestoneId));
        return { ...d, milestones: achieved ? [...rest, entry] : rest };
      }, () => repo.setMilestone(entry, achieved));
      if (achieved) setToast(t.logros.celebrate(child.name));
    },
    addNote: (text) => {
      const note: Note = { id: newId(), childId: child.id, date, text };
      commit((d) => ({ ...d, notes: [note, ...d.notes] }), () => repo.saveNote(note));
      setToast(t.toast.noteSaved);
    },
    editNote: (n, text) => {
      const note = { ...n, text };
      commit((d) => ({ ...d, notes: d.notes.map((x) => (x.id === n.id ? note : x)) }), () => repo.saveNote(note));
      setToast(t.toast.noteUpdated);
    },
    deleteNote: (id) => commit((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== id) }), () => repo.deleteNote(id)),
    signOut, email: session?.user.email,
  };

  return (
    <Ctx.Provider value={value}>
      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        {error && <p role="alert" className="mb-3 rounded-2xl bg-card p-3 text-sm text-danger">{error}</p>}
        {path === "/perfil" || path === "/premium" ? page : (
          <>
            {data.children.length > 1 && path !== "/hoy" && (
              <nav aria-label={t.chooseChild} className="mb-3 flex gap-2 overflow-x-auto pb-1">
                {data.children.map((c) => <Chip key={c.id} active={c.id === child.id} onClick={() => selectChild(c.id)}>{c.name}</Chip>)}
              </nav>
            )}
            {/* La clave reinicia tarjetas abiertas y notas a medio escribir al cambiar de peque */}
            <div key={child.id}>{inviteNotice && (
          <p role="status" className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-sun p-3 font-bold text-night">
            {inviteNotice}<button type="button" aria-label={t.play.close} className="shrink-0 px-2" onClick={() => setInviteNotice("")}>✕</button>
          </p>
        )}
        {page}</div>
          </>
        )}
        {path === "/hoy" && <div className="mt-8"><LegalLinks /></div>}
      </main>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 flex justify-center">
        {toast && <span className="pop rounded-full border border-white/20 bg-night px-4 py-2 text-sm font-bold text-white shadow-lg">{toast}</span>}
      </div>
      <BottomNav />
    </Ctx.Provider>
  );
}
