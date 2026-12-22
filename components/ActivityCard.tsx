"use client";
import { useI18n } from "./LangProvider";
import { useState } from "react";
import { Check, ChevronDown, Clock } from "lucide-react";
import { slotByHour } from "@/lib/routine";
import type { Activity, Slot } from "@/lib/types";
import { ActivityDetails, RatingButtons } from "./ActivityDetails";
import { useApp } from "./AppProvider";
import { Chip } from "./ui";

const TINT: Record<Activity["skill"], string> = {
  motricidad_fina: "bg-peach/25", motricidad_gruesa: "bg-sage/30", lenguaje: "bg-sky/25", autonomia: "bg-peach/40", creatividad: "bg-sky/35",
};
export function ActivityCard({ activity: a }: { activity: Activity }) {
  const { isDone, toggle, picks, routine, plan, unplan } = useApp();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const key = `act:${a.id}`;
  const done = isDone(key);
  const slot = routine.get(a.id);

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex w-full items-start gap-3 p-4 text-left ${TINT[a.skill]}`}>
        <span className="flex-1">
          <span className="text-xs font-extrabold uppercase tracking-wide">{t.skills[a.skill]}</span>
          <span className="block text-lg font-extrabold leading-tight">{done && <Check size={18} className="mr-1 inline" aria-label={t.completed} />}{a.title}</span>
          <span className="block text-sm">{a.goal}</span>
          <span className="mt-1 flex items-center gap-1 text-sm font-bold"><Clock size={14} aria-hidden />{a.duration} min · {t.energy[a.energy]}{slot && ` · ${t.inRoutine(t.slots[slot])}`}</span>
        </span>
        <ChevronDown aria-hidden className={`mt-1 shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-4 p-4">
          <ActivityDetails activity={a} />
          <button type="button" aria-pressed={done} onClick={() => toggle(key, slot ?? slotByHour(new Date().getHours()), a.id)}
            className={`min-h-12 w-full rounded-full font-extrabold ${done ? "bg-sage pop" : "bg-peach"}`}>
            {done ? `✓ ${t.completed}` : t.markDone}
          </button>
          <RatingButtons activityId={a.id} />
          <div className="border-t border-line pt-3">
            <p className="mb-2 text-center text-sm font-bold text-muted">{slot ? t.inTodayRoutine : t.addToRoutine}</p>
            <div className="flex justify-center gap-2">
              {(Object.keys(t.slots) as Slot[]).map((x) => <Chip key={x} active={slot === x} onClick={() => plan(a.id, x)}>{t.slots[x]}</Chip>)}
            </div>
            {slot && !picks.some((p) => p.id === a.id) && !done && (
              <button type="button" className="mx-auto mt-2 block text-sm font-bold underline" onClick={() => unplan(a.id)}>{t.removeFromRoutine}</button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
