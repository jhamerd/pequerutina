"use client";
import { useState, type FormEvent } from "react";
import { Check, ChevronDown, Moon, Plus, SlidersHorizontal, Sun, Sunrise, Trash2 } from "lucide-react";
import { defaultHabitsFor, habitsFor } from "@/lib/habits";
import { SLOTS } from "@/lib/labels";
import { assignPickSlots } from "@/lib/routine";
import type { Activity, Slot } from "@/lib/types";
import { ActivityDetails } from "./ActivityCard";
import { useApp } from "./AppProvider";
import { Chip, PageTitle } from "./ui";

const ICON = { manana: Sunrise, tarde: Sun, noche: Moon } as const;
interface Item { key: string; slot: Slot; title: string; activity: Activity | null; detail?: string }

export function Timeline() {
  const { child, months, date, picks, data, activities, isDone, toggle, habitPrefs, toggleHabitVisible, addCustomHabit, deleteCustomHabit } = useApp();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [editingHabits, setEditingHabits] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitSlot, setNewHabitSlot] = useState<Slot>("manana");

  const saved = data.routines.filter((r) => r.childId === child.id && r.date === date && r.activityId);
  const pickSlots = assignPickSlots(picks);

  const slotted = picks.map((a) => ({ a, slot: pickSlots.get(a.id)! }));
  const extras = saved.filter((r) => !picks.some((p) => p.id === r.activityId))
    .flatMap((r) => activities.filter((a) => a.id === r.activityId).map((a) => ({ a, slot: r.slot })));

  const items: Item[] = [
    ...habitsFor(months, habitPrefs).map((h) => ({ key: h.key, slot: h.slot, title: h.title, activity: null })),
    ...[...slotted, ...extras].map(({ a, slot }) => ({
      key: `act:${a.id}`, activity: a, title: a.title, detail: `Dinámica · ${a.duration} min`,
      slot: saved.find((r) => r.activityId === a.id)?.slot ?? slot,
    })),
  ];
  const done = items.filter((i) => isDone(i.key)).length;
  const pct = items.length ? (done / items.length) * 100 : 0;
  const defaults = defaultHabitsFor(months);

  const handleAddHabit = (e: FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    addCustomHabit(newHabitSlot, newHabitTitle);
    setNewHabitTitle("");
  };

  return (
    <>
      <div className="mb-1 flex items-start justify-between gap-2">
        <PageTitle title="Rutina de hoy" sub={items.length ? `${done} de ${items.length} completadas` : "Sin actividades activas"} />
        <button
          type="button"
          aria-expanded={editingHabits}
          onClick={() => setEditingHabits(!editingHabits)}
          className={`mt-1 inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition ${editingHabits ? "border-sage bg-sage text-ink" : "border-line bg-white text-muted"}`}
        >
          <SlidersHorizontal size={14} aria-hidden />Hábitos
        </button>
      </div>

      <div role="progressbar" aria-label="Avance del día" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} className="mb-5 h-3 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-sage transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      {editingHabits && (
        <section aria-label="Personalizar hábitos" className="mb-5 space-y-4 rounded-3xl border border-line bg-white p-4">
          <div>
            <h2 className="font-extrabold">Personalizar hábitos de {child.name}</h2>
            <p className="text-xs text-muted">Activa o desactiva los hábitos sugeridos y agrega los propios de casa.</p>
          </div>
          {defaults.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Sugeridos para su edad</p>
              <div className="flex flex-wrap gap-2">
                {defaults.map((h) => {
                  const visible = !habitPrefs.hidden.includes(h.key);
                  return (
                    <Chip key={h.key} active={visible} onClick={() => toggleHabitVisible(h.key)} className="text-xs">
                      {SLOTS[h.slot]}: {h.title}
                    </Chip>
                  );
                })}
              </div>
            </div>
          )}
          <div className="space-y-2 border-t border-line pt-3">
            <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Hábitos propios</p>
            {habitPrefs.custom.length > 0 && (
              <ul className="space-y-1.5">
                {habitPrefs.custom.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 rounded-2xl bg-cream px-3 py-2 text-sm">
                    <span><strong className="text-xs text-muted">{SLOTS[h.slot]} · </strong>{h.title}</span>
                    <button type="button" aria-label={`Quitar hábito ${h.title}`} onClick={() => deleteCustomHabit(h.id)}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-danger hover:bg-white">
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={handleAddHabit} className="space-y-2 pt-1">
              <input
                type="text"
                maxLength={60}
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                aria-label="Nuevo hábito"
                placeholder="Ej.: Tomar agua o preparar la lonchera"
                className="min-h-11 w-full rounded-2xl border border-line bg-cream px-3 text-sm"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(Object.keys(SLOTS) as Slot[]).map((s) => (
                    <Chip key={s} active={newHabitSlot === s} onClick={() => setNewHabitSlot(s)} className="min-h-9 px-3 text-xs">{SLOTS[s]}</Chip>
                  ))}
                </div>
                <button disabled={!newHabitTitle.trim()} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-sky px-4 text-xs font-extrabold disabled:opacity-50">
                  <Plus size={14} aria-hidden />Agregar
                </button>
              </div>
            </form>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setEditingHabits(false)} className="text-sm font-bold underline">Listo</button>
          </div>
        </section>
      )}

      {!items.length ? (
        <p className="rounded-3xl border border-dashed border-line p-5 text-center text-sm text-muted">
          No hay ítems activos hoy. Puedes activar hábitos arriba o agregar dinámicas desde la pestaña Dinámicas.
        </p>
      ) : (Object.keys(SLOTS) as Slot[]).map((slot) => {
        const Icon = ICON[slot];
        const slotItems = items.filter((i) => i.slot === slot);
        if (!slotItems.length) return null;
        return (
          <section key={slot} className="mb-5">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold"><Icon size={20} aria-hidden />{SLOTS[slot]}</h2>
            <ul className="ml-2 space-y-2 border-l-2 border-line pl-4">
              {slotItems.map((i) => {
                const on = isDone(i.key);
                if (!i.activity) {
                  return (
                    <li key={i.key}>
                      <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i.key, i.slot, null)}
                        className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${on ? "border-sage bg-sage/20" : "border-line bg-white"}`}>
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-sage ${on ? "pop bg-sage" : "bg-white"}`}>{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>
                        <span className={`block font-bold ${on ? "line-through opacity-60" : ""}`}>{i.title}</span>
                      </button>
                    </li>
                  );
                }
                const expanded = openKey === i.key;
                const activity = i.activity;
                return (
                  <li key={i.key}>
                    <div className={`overflow-hidden rounded-2xl border transition ${on ? "border-sage bg-sage/20" : "border-sky bg-sky/15"}`}>
                      <div className="flex items-center gap-1 p-2">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          aria-label={on ? `Desmarcar ${i.title}` : `Marcar ${i.title} como completada`}
                          onClick={() => toggle(i.key, i.slot, activity.id)}
                          className="grid size-11 shrink-0 place-items-center rounded-xl"
                        >
                          <span className={`grid size-7 place-items-center rounded-full border-2 border-sage ${on ? "pop bg-sage" : "bg-white"}`}>{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>
                        </button>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpenKey(expanded ? null : i.key)}
                          className="flex min-h-11 flex-1 items-center justify-between gap-2 pr-2 text-left"
                        >
                          <span>
                            <span className={`block font-bold ${on ? "line-through opacity-60" : ""}`}>{i.title}</span>
                            <span className="block text-xs text-muted">{i.detail} · {expanded ? "Ocultar pasos" : "Ver pasos"}</span>
                          </span>
                          <ChevronDown size={18} aria-hidden className={`shrink-0 text-muted transition ${expanded ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {expanded && (
                        <div className="border-t border-line bg-white">
                          <ActivityDetails activity={activity} showCompleteButton={false} />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
