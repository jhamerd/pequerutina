"use client";
import { Check } from "lucide-react";
import { useI18n } from "./LangProvider";
import { eligible } from "@/lib/recommend";
import { slotByHour } from "@/lib/routine";
import { lastDays, streak, weekSummary } from "@/lib/summary";
import type { Skill } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Milestones } from "./Milestones";

const BAR: Record<Skill, string> = {
  motricidad_gruesa: "bg-coral", lenguaje: "bg-[#8e72ec]", motricidad_fina: "bg-sun", autonomia: "bg-[#2f9fd0]", creatividad: "bg-[#22a98a]",
};
const DOTS = ["bg-coral", "bg-sun", "bg-mint", "bg-lila", "bg-sky"];

export function WeekSummary() {
  const { child, months, date, data, activities, routine, plan } = useApp();
  const { t, locale } = useI18n();
  const w = weekSummary(data.routines, activities, child.id, date);
  const run = streak(data.routines, child.id, date);
  const max = Math.max(1, ...Object.values(w.skills));
  const active = new Set(data.routines.filter((r) => r.childId === child.id && r.completed).map((r) => r.date));
  const letter = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });

  // Para lo que viene: el área menos practicada y un juego de su edad que aún no está en la rutina de hoy
  const free = eligible(activities, months, { time: null, energy: null, materials: null }).filter((a) => !routine.has(a.id));
  const next = [...free].sort((a, b) => w.skills[a.skill] - w.skills[b.skill])[0];

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-night p-4 text-white">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-extrabold">{t.last7}</h2>
          <span className="text-2xl font-extrabold text-sun">{w.days}/7</span>
        </div>
        <ul className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-bold">
          {lastDays(date).map((d, i) => (
            <li key={d} className="flex flex-col items-center gap-1">
              <span className={`grid size-9 place-items-center rounded-full ${active.has(d) ? `${DOTS[i % DOTS.length]} text-night` : "bg-white/15"} ${d === date ? "ring-2 ring-white" : ""}`}>
                {active.has(d) && <Check size={18} strokeWidth={3.5} aria-label={t.completed} />}
              </span>
              {letter.format(new Date(`${d}T12:00:00Z`))}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">{t.week(w.days, w.games, w.habits)}</p>
        {run > 1 && <p className="mt-1 font-extrabold text-sun">🔥 {t.logros.streak(run)}</p>}
      </section>

      <Milestones />

      <section className="rounded-3xl border border-line bg-card p-4">
        <h2 className="text-lg font-extrabold">{t.byArea}</h2>
        <ul className="mt-3 space-y-3">
          {(Object.keys(BAR) as Skill[]).map((s) => (
            <li key={s}>
              <div className="flex justify-between text-sm font-bold"><span>{t.skills[s]}</span><span>{w.skills[s]}</span></div>
              <span aria-hidden className="mt-1 block h-3 overflow-hidden rounded-full bg-line"><span className={`block h-full rounded-full ${BAR[s]}`} style={{ width: `${(w.skills[s] / max) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      </section>

      {next && (
        <section className="rounded-3xl bg-lila p-4 text-night">
          <p className="text-xs font-extrabold uppercase tracking-wide">{t.stats.next} · {t.skills[next.skill]}</p>
          <h2 className="mt-1 text-xl font-extrabold leading-tight">{next.title}</h2>
          <p className="text-sm">{next.goal}</p>
          <button type="button" onClick={() => plan(next.id, slotByHour(new Date().getHours()))} className="mt-3 min-h-12 w-full rounded-full bg-night font-extrabold text-white transition active:scale-95">{t.stats.add}</button>
        </section>
      )}
    </div>
  );
}
