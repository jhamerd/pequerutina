"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { ageInMonths, today } from "@/lib/dates";
import { SLOTS } from "@/lib/labels";
import { eligible, recommend } from "@/lib/recommend";
import { assignPickSlots, resolveActivitySlot } from "@/lib/routine";
import { localRepo } from "@/lib/store/local";
import { supabase, supabaseRepo } from "@/lib/store/supabase";
import type { Activity, Child, Data, Filters, HabitPrefs, Note, Rating, Slot } from "@/lib/types";
import { AuthForm } from "./AuthForm";
import { ChildForm } from "./ChildForm";
import { BottomNav } from "./BottomNav";
import { ChildSwitcher } from "./ChildSwitcher";

type State = Data & { activities: Activity[] };

interface App {
  date: string; child: Child; months: number; children: Child[]; activities: Activity[];
  data: State; filters: Filters; setFilters: (f: Filters) => void; picks: Activity[];
  selectChild: (id: string) => void; saveChild: (c: Child) => void; deleteChild: (id: string) => void;
  saveActivity: (a: Activity) => void; deleteActivity: (id: string) => void;
  slotFor: (activityId: string) => Slot;
  routineSlotOf: (activityId: string) => Slot | null;
  isPick: (activityId: string) => boolean;
  planActivity: (activityId: string, slot: Slot) => void;
  removeFromRoutine: (activityId: string) => void;
  canSwap: boolean; dismissedCount: number; swapPick: (activityId: string) => void; resetSwaps: () => void;
  isDone: (itemKey: string) => boolean; toggle: (itemKey: string, slot: Slot, activityId: string | null) => void;
  ratingOf: (activityId: string) => Rating | undefined; rate: (activityId: string, r: Rating) => void;
  addNote: (text: string) => void; updateNote: (id: string, text: string) => void; deleteNote: (id: string) => void;
  habitPrefs: HabitPrefs; toggleHabitVisible: (habitKey: string) => void;
  addCustomHabit: (slot: Slot, title: string) => void; deleteCustomHabit: (id: string) => void;
  signOut?: () => void; userEmail?: string;
}

const Ctx = createContext<App | null>(null);
export const useApp = () => useContext(Ctx)!;

const NO_FILTERS: Filters = { time: null, energy: null, materials: null };
const EMPTY_HABITS: HabitPrefs = { hidden: [], custom: [] };
const keysFor = (scope: string) => ({
  child: `pequerutina:${scope}:child`,
  filters: `pequerutina:${scope}:filters`,
  dismissed: `pequerutina:${scope}:dismissed`,
  habits: `pequerutina:${scope}:habits`,
});

export function AppProvider({ children: page }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [date, setDate] = useState(today);
  const [childId, setChildId] = useState("");
  const [filters, setFiltersState] = useState<Filters>(NO_FILTERS);
  const [dismissedByChild, setDismissedByChild] = useState<Record<string, string[]>>({});
  const [habitsByChild, setHabitsByChild] = useState<Record<string, HabitPrefs>>({});

  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const scope = userId ?? "demo";
  const repo = useMemo(() => (supabase ? (userId ? supabaseRepo(supabase, userId) : null) : localRepo), [userId]);

  const reload = useCallback(() => {
    if (!repo) return;
    setError("");
    repo.load().then(setData).catch((e) => setError(`No se pudo cargar: ${e.message}`));
  }, [repo]);

  useEffect(() => { setData(null); reload(); }, [reload]);

  useEffect(() => {
    if (supabase && !userId) {
      setChildId("");
      setFiltersState(NO_FILTERS);
      setDismissedByChild({});
      setHabitsByChild({});
      return;
    }
    const keys = keysFor(scope);
    const now = today();
    try {
      const storedChild = localStorage.getItem(keys.child) ?? (scope === "demo" ? localStorage.getItem("pequerutina:child") : null);
      setChildId(storedChild ?? "");
      const rawFilters = localStorage.getItem(keys.filters) ?? (scope === "demo" ? localStorage.getItem("pequerutina:filters") : null);
      const f = JSON.parse(rawFilters ?? "null");
      if (f) setFiltersState({ ...NO_FILTERS, materials: f.materials ?? null, ...(f.date === now ? { time: f.time ?? null, energy: f.energy ?? null } : {}) });
      else setFiltersState(NO_FILTERS);
      const d = JSON.parse(localStorage.getItem(keys.dismissed) ?? "null");
      setDismissedByChild(d?.date === now && d.byChild ? d.byChild : {});
      const h = JSON.parse(localStorage.getItem(keys.habits) ?? "null");
      setHabitsByChild(h && typeof h === "object" ? h : {});
    } catch {
      setChildId("");
      setFiltersState(NO_FILTERS);
      setDismissedByChild({});
      setHabitsByChild({});
    }
  }, [scope, userId]);

  useEffect(() => {
    // Si la app quedó abierta de un día para otro, refresca fecha y reinicia filtros diarios y descartes
    const syncDate = () => {
      if (document.visibilityState === "hidden") return;
      const now = today();
      setDate((prev) => {
        if (prev === now) return prev;
        setFiltersState((cur) => {
          const next: Filters = { ...NO_FILTERS, materials: cur.materials };
          try { localStorage.setItem(keysFor(scope).filters, JSON.stringify({ ...next, date: now })); } catch {}
          return next;
        });
        setDismissedByChild({});
        try { localStorage.removeItem(keysFor(scope).dismissed); } catch {}
        return now;
      });
    };
    document.addEventListener("visibilitychange", syncDate);
    window.addEventListener("focus", syncDate);
    return () => {
      document.removeEventListener("visibilitychange", syncDate);
      window.removeEventListener("focus", syncDate);
    };
  }, [scope]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const child = data?.children.find((c) => c.id === childId) ?? data?.children[0];
  const months = child ? ageInMonths(child.birthDate, date) : 0;
  const dismissedIds = useMemo(() => (child ? dismissedByChild[child.id] ?? [] : []), [child, dismissedByChild]);

  const picks = useMemo(
    () => (data && child ? recommend(data.activities, child, months, date, filters, data.ratings, data.routines, 3, dismissedIds) : []),
    [data, child, months, date, filters, dismissedIds]);

  const canSwap = useMemo(() => {
    if (!data || !child) return false;
    const used = new Set([...picks.map((p) => p.id), ...dismissedIds]);
    return eligible(data.activities, months, filters).some((a) => !used.has(a.id));
  }, [data, child, months, filters, picks, dismissedIds]);

  // Actualización optimista: la UI responde al instante; si falla el guardado, recarga y avisa.
  const commit = (next: (d: State) => State, save: () => Promise<void>) => {
    setError("");
    setData((d) => (d ? next(d) : d));
    save().catch((e) => { setError(`No se pudo guardar: ${e.message}`); reload(); });
  };

  const handleSignOut = supabase ? () => {
    const keys = keysFor(scope);
    try { localStorage.removeItem(keys.child); localStorage.removeItem(keys.filters); localStorage.removeItem(keys.dismissed); localStorage.removeItem(keys.habits); } catch {}
    setChildId("");
    setFiltersState(NO_FILTERS);
    setDismissedByChild({});
    setHabitsByChild({});
    void supabase!.auth.signOut();
  } : undefined;

  if (supabase && session === null) return <AuthForm />;
  if (!data || !repo) {
    if (error) {
      return (
        <main className="mx-auto max-w-md space-y-4 p-8 text-center">
          <p role="alert" className="rounded-2xl bg-white p-4 text-sm font-bold text-danger">{error}</p>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={reload} className="min-h-12 w-full rounded-full bg-sage font-extrabold">Reintentar</button>
            {handleSignOut && <button type="button" onClick={handleSignOut} className="min-h-10 text-sm font-bold underline">Cerrar sesión</button>}
          </div>
        </main>
      );
    }
    return <p className="p-10 text-center text-muted">Cargando…</p>;
  }

  const selectChild = (id: string) => { setChildId(id); try { localStorage.setItem(keysFor(scope).child, id); } catch {} };
  const saveChild = (c: Child) => {
    commit((d) => ({ ...d, children: d.children.some((x) => x.id === c.id) ? d.children.map((x) => (x.id === c.id ? c : x)) : [...d.children, c] }), () => repo.saveChild(c));
    selectChild(c.id);
  };

  if (!child) return <main className="mx-auto max-w-md p-5"><ChildForm onSave={saveChild} />{error && <p role="alert" className="mt-3 text-danger">{error}</p>}</main>;

  const savedToday = data.routines.filter((r) => r.childId === child.id && r.date === date && r.activityId);
  const pickSlots = assignPickSlots(picks);

  const persistDismissed = (next: Record<string, string[]>) => {
    setDismissedByChild(next);
    try { localStorage.setItem(keysFor(scope).dismissed, JSON.stringify({ date, byChild: next })); } catch {}
  };
  const persistHabits = (next: Record<string, HabitPrefs>) => {
    setHabitsByChild(next);
    try { localStorage.setItem(keysFor(scope).habits, JSON.stringify(next)); } catch {}
  };
  const habitPrefs = habitsByChild[child.id] ?? EMPTY_HABITS;

  const value: App = {
    date, child, months, data, filters, picks, selectChild, saveChild,
    children: data.children, activities: data.activities,
    userEmail: session?.user.email,
    canSwap,
    dismissedCount: dismissedIds.length,
    swapPick: (activityId) => {
      if (dismissedIds.includes(activityId)) return;
      persistDismissed({ ...dismissedByChild, [child.id]: [...dismissedIds, activityId] });
      setToast("Sugerencia cambiada");
    },
    resetSwaps: () => {
      const next = { ...dismissedByChild };
      delete next[child.id];
      persistDismissed(next);
      setToast("Sugerencias restauradas");
    },
    setFilters: (f) => { setFiltersState(f); try { localStorage.setItem(keysFor(scope).filters, JSON.stringify({ ...f, date })); } catch {} },
    deleteChild: (id) => {
      if (dismissedByChild[id]) {
        const next = { ...dismissedByChild };
        delete next[id];
        persistDismissed(next);
      }
      if (habitsByChild[id]) {
        const next = { ...habitsByChild };
        delete next[id];
        persistHabits(next);
      }
      commit((d) => ({
        ...d,
        children: d.children.filter((c) => c.id !== id),
        routines: d.routines.filter((r) => r.childId !== id),
        ratings: d.ratings.filter((r) => r.childId !== id),
        notes: d.notes.filter((n) => n.childId !== id),
      }), () => repo.deleteChild(id));
    },
    saveActivity: (a) => {
      const next: Activity = { ...a, custom: true };
      const exists = data.activities.some((x) => x.id === a.id);
      commit(
        (d) => ({ ...d, activities: exists ? d.activities.map((x) => (x.id === a.id ? next : x)) : [next, ...d.activities] }),
        () => repo.saveActivity(next),
      );
      setToast(exists ? "Dinámica actualizada" : "Dinámica guardada ✨");
    },
    deleteActivity: (id) => {
      commit((d) => ({
        ...d,
        activities: d.activities.filter((a) => a.id !== id),
        routines: d.routines.filter((r) => r.activityId !== id),
        ratings: d.ratings.filter((r) => r.activityId !== id),
      }), () => repo.deleteActivity(id));
      setToast("Dinámica borrada");
    },
    slotFor: (activityId) => resolveActivitySlot(activityId, picks, savedToday),
    routineSlotOf: (activityId) => savedToday.find((r) => r.activityId === activityId)?.slot ?? pickSlots.get(activityId) ?? null,
    isPick: (activityId) => pickSlots.has(activityId),
    planActivity: (activityId, slot) => {
      const itemKey = `act:${activityId}`;
      const same = (r: State["routines"][number]) => r.childId === child.id && r.date === date && r.itemKey === itemKey;
      const existing = data.routines.find(same);
      const alreadyInRoutine = !!existing || pickSlots.has(activityId);
      const entry = { childId: child.id, date, itemKey, slot, activityId, completed: existing?.completed ?? false };
      commit((d) => ({ ...d, routines: [...d.routines.filter((r) => !same(r)), entry] }), () => repo.saveRoutine(entry));
      setToast(alreadyInRoutine ? `Movida a ${SLOTS[slot].toLowerCase()}` : `Agregada a tu rutina (${SLOTS[slot].toLowerCase()})`);
    },
    removeFromRoutine: (activityId) => {
      const itemKey = `act:${activityId}`;
      const same = (r: State["routines"][number]) => r.childId === child.id && r.date === date && r.itemKey === itemKey;
      commit((d) => ({ ...d, routines: d.routines.filter((r) => !same(r)) }), () => repo.deleteRoutine(child.id, date, itemKey));
      setToast("Quitada de la rutina");
    },
    isDone: (key) => data.routines.some((r) => r.childId === child.id && r.date === date && r.itemKey === key && r.completed),
    toggle: (itemKey, slot, activityId) => {
      const same = (r: State["routines"][number]) => r.childId === child.id && r.date === date && r.itemKey === itemKey;
      const completed = !data.routines.find(same)?.completed;
      const entry = { childId: child.id, date, itemKey, slot, activityId, completed };
      commit((d) => ({ ...d, routines: [...d.routines.filter((r) => !same(r)), entry] }), () => repo.saveRoutine(entry));
      if (completed) setToast("¡Muy bien! Un logro más 🌟");
    },
    ratingOf: (id) => data.ratings.find((r) => r.childId === child.id && r.date === date && r.activityId === id)?.rating,
    rate: (activityId, rating) => {
      const entry = { childId: child.id, date, activityId, rating };
      commit((d) => ({ ...d, ratings: [...d.ratings.filter((r) => !(r.childId === child.id && r.date === date && r.activityId === activityId)), entry] }), () => repo.saveRating(entry));
      setToast("Anotado para las próximas sugerencias");
    },
    addNote: (text) => {
      const note: Note = { id: crypto.randomUUID(), childId: child.id, date, text };
      commit((d) => ({ ...d, notes: [note, ...d.notes] }), () => repo.addNote(note));
      setToast("Nota guardada 📝");
    },
    updateNote: (id, text) => {
      commit((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, text } : n)) }), () => repo.updateNote(id, text));
      setToast("Nota actualizada");
    },
    deleteNote: (id) => {
      commit((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }), () => repo.deleteNote(id));
      setToast("Nota borrada");
    },
    habitPrefs,
    toggleHabitVisible: (habitKey) => {
      const hidden = habitPrefs.hidden.includes(habitKey)
        ? habitPrefs.hidden.filter((k) => k !== habitKey)
        : [...habitPrefs.hidden, habitKey];
      persistHabits({ ...habitsByChild, [child.id]: { ...habitPrefs, hidden } });
    },
    addCustomHabit: (slot, title) => {
      const clean = title.trim();
      if (!clean) return;
      const custom = [...habitPrefs.custom, { id: crypto.randomUUID(), slot, title: clean }];
      persistHabits({ ...habitsByChild, [child.id]: { ...habitPrefs, custom } });
      setToast("Hábito agregado");
    },
    deleteCustomHabit: (id) => {
      const custom = habitPrefs.custom.filter((h) => h.id !== id);
      persistHabits({ ...habitsByChild, [child.id]: { ...habitPrefs, custom } });
      const itemKey = `habit:custom:${id}`;
      const same = (r: State["routines"][number]) => r.childId === child.id && r.date === date && r.itemKey === itemKey;
      if (data.routines.some(same)) {
        commit((d) => ({ ...d, routines: d.routines.filter((r) => !same(r)) }), () => repo.deleteRoutine(child.id, date, itemKey));
      }
      setToast("Hábito quitado");
    },
    signOut: handleSignOut,
  };

  return (
    <Ctx.Provider value={value}>
      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        <ChildSwitcher />
        {error && <p role="alert" className="mb-3 rounded-2xl bg-white p-3 text-sm text-danger">{error}</p>}
        {supabase && data.activities.length === 0 && (
          <p role="alert" className="mb-3 rounded-2xl bg-peach/25 p-3 text-sm">
            El catálogo de dinámicas está vacío. Ejecuta <code>supabase/seed.sql</code> en tu proyecto de Supabase.
          </p>
        )}
        {page}
      </main>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 flex justify-center">
        {toast && <span className="pop rounded-full bg-ink px-4 py-2 text-sm font-bold text-white shadow-lg">{toast}</span>}
      </div>
      <BottomNav />
    </Ctx.Provider>
  );
}
