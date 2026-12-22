"use client";
import { useState } from "react";
import { CalendarCheck, CalendarPlus, Check, ChevronDown, Clock, Heart, Meh, Moon, Pencil, RefreshCw, RotateCcw, ShieldAlert, Sun, Sunrise, Trash2 } from "lucide-react";
import { RATINGS, SKILLS, SLOTS } from "@/lib/labels";
import type { Activity, Rating, Slot } from "@/lib/types";
import { useApp } from "./AppProvider";

const TINT: Record<Activity["skill"], string> = {
  motricidad_fina: "bg-peach/25", motricidad_gruesa: "bg-sage/30", lenguaje: "bg-sky/25", autonomia: "bg-peach/40", creatividad: "bg-sky/35",
};
const RATING_ICONS = { encanto: Heart, normal: Meh, repetir: RotateCcw } as const;
const SLOT_ICONS = { manana: Sunrise, tarde: Sun, noche: Moon } as const;

export function ActivityDetails({ activity: a, showCompleteButton = true, onEdit }: { activity: Activity; showCompleteButton?: boolean; onEdit?: () => void }) {
  const { isDone, toggle, ratingOf, rate, slotFor, routineSlotOf, isPick, planActivity, removeFromRoutine, deleteActivity } = useApp();
  const key = `act:${a.id}`;
  const done = isDone(key);
  const plannedSlot = routineSlotOf(a.id);
  const canRemove = plannedSlot !== null && !isPick(a.id);

  return (
    <div className="space-y-4 p-4">
      <div>
        <h3 className="mb-1 font-extrabold">Materiales</h3>
        <ul className="flex flex-wrap gap-2">
          {(a.materials.length ? a.materials : ["Nada, solo ustedes"]).map((m) => <li key={m} className="rounded-full bg-cream px-3 py-1 text-sm">{m}</li>)}
        </ul>
      </div>
      <div>
        <h3 className="mb-1 font-extrabold">Paso a paso</h3>
        <ol className="space-y-2">
          {a.steps.map((s, i) => (
            <li key={s} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-sage text-sm font-extrabold">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </div>
      {a.safety && <p className="flex gap-2 rounded-2xl bg-peach/25 p-3 text-sm"><ShieldAlert size={18} className="shrink-0" aria-hidden />{a.safety}</p>}
      <div className="rounded-2xl border border-line bg-cream/60 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
            {plannedSlot ? <CalendarCheck size={16} aria-hidden /> : <CalendarPlus size={16} aria-hidden />}
            {plannedSlot ? "En la rutina de hoy" : "Agregar a la rutina de hoy"}
          </span>
          {canRemove && (
            <button type="button" onClick={() => removeFromRoutine(a.id)} className="text-xs font-bold text-danger underline">
              Quitar
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(SLOTS) as Slot[]).map((s) => {
            const Icon = SLOT_ICONS[s];
            const active = plannedSlot === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => !active && planActivity(a.id, s)}
                className={`flex min-h-10 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-bold transition ${active ? "border-sky bg-sky/30 text-ink" : "border-line bg-white text-muted"}`}
              >
                <Icon size={14} aria-hidden />{SLOTS[s]}
              </button>
            );
          })}
        </div>
      </div>
      {showCompleteButton && (
        <button type="button" aria-pressed={done} onClick={() => toggle(key, slotFor(a.id), a.id)}
          className={`min-h-12 w-full rounded-full font-extrabold ${done ? "bg-sage pop" : "bg-peach"}`}>
          {done ? "✓ Completada" : "Marcar como completada"}
        </button>
      )}
      <div>
        <p className="mb-2 text-center text-sm font-bold text-muted">¿Cómo les fue?</p>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(RATINGS) as Rating[]).map((r) => {
            const Icon = RATING_ICONS[r], on = ratingOf(a.id) === r;
            return (
              <button key={r} type="button" aria-pressed={on} onClick={() => rate(a.id, r)}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-2 text-xs font-bold ${on ? "border-sky bg-sky/30" : "border-line"}`}>
                <Icon size={20} aria-hidden />{RATINGS[r]}
              </button>
            );
          })}
        </div>
      </div>
      {a.custom && (
        <div className="flex items-center justify-between border-t border-line pt-3 text-xs font-bold">
          {onEdit ? (
            <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 underline">
              <Pencil size={13} aria-hidden />Editar dinámica
            </button>
          ) : <span className="text-muted">Dinámica propia</span>}
          <button type="button" onClick={() => confirm(`¿Borrar la dinámica "${a.title}"?`) && deleteActivity(a.id)} className="inline-flex items-center gap-1 text-danger underline">
            <Trash2 size={13} aria-hidden />Borrar
          </button>
        </div>
      )}
    </div>
  );
}

export function ActivityCard({ activity: a, reason, onSwap, onEdit }: { activity: Activity; reason?: string | null; onSwap?: () => void; onEdit?: () => void }) {
  const { isDone, routineSlotOf } = useApp();
  const [open, setOpen] = useState(false);
  const done = isDone(`act:${a.id}`);
  const plannedSlot = routineSlotOf(a.id);

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
      <div className={TINT[a.skill]}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-start gap-3 p-4 text-left">
          <span className="flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-xs font-extrabold uppercase tracking-wide">{SKILLS[a.skill]}</span>
              {a.custom && <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold">Propia</span>}
              {reason && <span className="rounded-full bg-white/75 px-2 py-0.5 text-[11px] font-bold">{reason}</span>}
            </span>
            <span className="mt-0.5 block text-lg font-extrabold leading-tight">{done && <Check size={18} className="mr-1 inline" aria-label="Completada" />}{a.title}</span>
            <span className="block text-sm">{a.goal}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold">
              <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden />{a.duration} min · {a.energy === "activa" ? "Activa" : "Tranquila"}</span>
              {plannedSlot && <span className="inline-flex items-center gap-1 text-xs text-ink/80"><CalendarCheck size={13} aria-hidden />{SLOTS[plannedSlot]}</span>}
            </span>
          </span>
          <ChevronDown aria-hidden className={`mt-1 shrink-0 transition ${open ? "rotate-180" : ""}`} />
        </button>
        {onSwap && (
          <div className="flex justify-end border-t border-black/5 px-3 py-1">
            <button type="button" onClick={onSwap} className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold text-ink/80 transition hover:bg-white/60">
              <RefreshCw size={13} aria-hidden />Cambiar sugerencia
            </button>
          </div>
        )}
      </div>
      {open && <ActivityDetails activity={a} onEdit={onEdit} />}
    </article>
  );
}
