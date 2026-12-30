"use client";
import { useI18n } from "./LangProvider";
import { useState } from "react";
import { Check, ChevronDown, Clock, Play } from "lucide-react";
import { slotByHour } from "@/lib/routine";
import type { Activity, Slot } from "@/lib/types";
import { ActivityDetails, guideImage, RatingButtons } from "./ActivityDetails";
import { useApp } from "./AppProvider";
import { PlayMode } from "./PlayMode";
import { Chip } from "./ui";

const TINT: Record<Activity["skill"], string> = {
  motricidad_fina: "bg-sun", motricidad_gruesa: "bg-coral", lenguaje: "bg-lila", autonomia: "bg-sky", creatividad: "bg-mint",
};
export function ActivityCard({ activity: a }: { activity: Activity }) {
  const { isDone, toggle, picks, routine, plan, unplan } = useApp();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const key = `act:${a.id}`;
  const done = isDone(key);
  const slot = routine.get(a.id);
  const [playing, setPlaying] = useState(false);
  const mark = () => toggle(key, slot ?? slotByHour(new Date().getHours()), a.id);
  const photo = guideImage(a.id);
  const thumb = !open && photo?.endsWith(".jpg") ? photo : null;

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-card shadow-sm">
      <div className={`flex items-center text-night ${thumb ? "gap-2 pr-3 sm:gap-3 sm:pr-4" : "gap-3 pr-4"} ${TINT[a.skill]}`}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex min-w-0 flex-1 items-start text-left ${thumb ? "gap-2.5 py-3.5 pl-3.5 pr-1 sm:gap-3 sm:p-4" : "gap-3 p-4"}`}>
          {thumb && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 self-center rounded-2xl object-cover ring-1 ring-black/10" />
          )}
          <span className="min-w-0 flex-1">
            <span className="text-xs font-extrabold uppercase tracking-wide">{t.skills[a.skill]}</span>
            <span className="block font-display text-xl font-extrabold leading-tight">{a.title}</span>
            <span className="block text-sm">{a.goal}</span>
            <span className="mt-1 flex items-center gap-1 text-sm font-bold"><Clock size={14} className="shrink-0" aria-hidden /><span className="truncate">{a.duration} min · {t.energy[a.energy]}{slot && ` · ${t.inRoutine(t.slots[slot])}`}</span></span>
          </span>
          <ChevronDown aria-hidden className={`mt-1 shrink-0 transition ${open ? "rotate-180" : ""}`} />
        </button>
        <button type="button" aria-pressed={done} aria-label={`${done ? t.completed : t.markDone}: ${a.title}`} onClick={mark}
          className={`grid size-13 shrink-0 place-items-center rounded-full border-3 border-night transition active:scale-90 ${done ? "pop bg-night text-sun" : "bg-white text-transparent"}`}>
          <Check size={26} strokeWidth={3.5} aria-hidden />
        </button>
      </div>
      {open && (
        <div className="space-y-4 p-4">
          <button type="button" onClick={() => setPlaying(true)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sage font-extrabold text-on-primary">
            <Play size={18} fill="currentColor" aria-hidden />{t.play.start}
          </button>
          <ActivityDetails activity={a} />
          <button type="button" aria-pressed={done} onClick={mark}
            className={`min-h-12 w-full rounded-full font-extrabold ${done ? "bg-sage text-on-primary pop" : "bg-sun text-night"}`}>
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
      {playing && <PlayMode activity={a} onFinish={() => { if (!done) mark(); }} onClose={() => setPlaying(false)} />}
    </article>
  );
}
