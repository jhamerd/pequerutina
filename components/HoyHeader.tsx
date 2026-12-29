"use client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ageLabel } from "@/lib/dates";
import { habitsFor } from "@/lib/habits";
import { slotByHour } from "@/lib/routine";
import type { Slot } from "@/lib/types";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";
import { Brand } from "./Logo";
import { PlayMode } from "./PlayMode";

const SLOTS: Slot[] = ["manana", "tarde", "noche"];

export function HoyHeader() {
  const { child, children, selectChild, picks, isDone, toggle, routine, premium } = useApp();
  const { t } = useI18n();
  const next = picks.find((a) => !isDone(`act:${a.id}`));
  const [playing, setPlaying] = useState<string | null>(null);
  const game = picks.find((a) => a.id === playing);

  return (
    <header className="relative -mx-4 -mt-5 overflow-hidden rounded-b-4xl bg-sky px-5 pt-5 pb-6 text-night">
      <svg width="150" height="190" viewBox="0 0 150 190" aria-hidden="true" className="absolute top-14 right-0">
        <circle cx="128" cy="62" r="52" fill="var(--color-sun)" />
        <circle cx="100" cy="132" r="24" fill="var(--color-coral)" />
        <circle cx="142" cy="162" r="18" fill="var(--color-mint)" />
        <circle cx="80" cy="176" r="9" fill="var(--color-lila)" />
      </svg>
      <div className="relative flex items-center justify-between gap-2">
        <Brand />
        <Link href="/premium" className={`rounded-full px-3 py-1.5 text-sm font-bold ${premium ? "bg-night text-sun" : "bg-white"}`}>{premium ? "Premium" : t.freePlan}</Link>
      </div>
      {children.length > 1 && (
        <nav aria-label={t.chooseChild} className="relative mt-3 flex gap-2 overflow-x-auto pb-1">
          {children.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === child.id} onClick={() => selectChild(c.id)}
              className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-bold ${c.id === child.id ? "bg-night text-white" : "bg-white"}`}>{c.name}</button>
          ))}
        </nav>
      )}
      <h1 className="relative mt-4 max-w-[17rem] text-4xl leading-[1.05] font-extrabold tracking-tight">
        {next ? t.home.headline(next.duration, child.name) : picks.length ? t.home.allDone : t.playToday}
      </h1>
      {next && (
        <div className="relative mt-4 flex items-center gap-3">
          <button type="button" onClick={() => setPlaying(next.id)} className="min-h-13 shrink-0 rounded-full bg-night px-7 text-lg font-extrabold text-white transition active:scale-95">{t.home.start}</button>
          <span className="max-w-36 font-bold leading-tight">{next.title}</span>
        </div>
      )}
      {game && (
        <PlayMode activity={game} onClose={() => setPlaying(null)}
          onFinish={() => { const key = `act:${game.id}`; if (!isDone(key)) toggle(key, routine.get(game.id) ?? slotByHour(new Date().getHours()), game.id); }} />
      )}
    </header>
  );
}

/** Lo que toca ahora en la rutina y lo que sigue. */
export function NowBar() {
  const { child, months, activities, routine, isDone } = useApp();
  const { t, lang } = useI18n();
  const habits = habitsFor(months, child, lang);
  const items = SLOTS.flatMap((slot) => [
    ...habits.filter((h) => h.slot === slot).map((h) => ({ key: h.key, slot, title: h.title })),
    ...activities.filter((a) => routine.get(a.id) === slot).map((a) => ({ key: `act:${a.id}`, slot, title: a.title })),
  ]);
  if (!items.length) return null;
  const from = SLOTS.indexOf(slotByHour(new Date().getHours()));
  // Solo desde la franja actual: lo de la mañana no se propone de noche
  const [now, later] = items.filter((i) => SLOTS.indexOf(i.slot) >= from && !isDone(i.key));

  return (
    <Link href="/rutina" className="flex items-center gap-3 rounded-2xl bg-night px-4 py-3 text-white transition active:scale-[0.98]">
      {now ? (
        <>
          <span className="text-sm font-extrabold uppercase text-sun">{t.home.now}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold leading-tight">{now.title}</span>
            {later && <span className="block truncate text-sm opacity-80">{t.home.later(later.title)}</span>}
          </span>
        </>
      ) : <span className="flex-1 font-bold">{items.every((i) => isDone(i.key)) ? t.home.routineDone : t.nav.routine}</span>}
      <ChevronRight size={20} aria-hidden className="shrink-0" />
    </Link>
  );
}

/** "Plan de hoy · 3 años" */
export function PlanTitle() {
  const { months } = useApp();
  const { t, lang } = useI18n();
  return <h2 className="text-xl font-extrabold">{t.home.plan(ageLabel(months, lang))}</h2>;
}
