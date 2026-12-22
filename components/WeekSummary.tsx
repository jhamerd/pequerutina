"use client";
import { useI18n } from "./LangProvider";
import { weekSummary } from "@/lib/summary";
import type { Skill } from "@/lib/types";
import { useApp } from "./AppProvider";

export function WeekSummary() {
  const { child, date, data, activities } = useApp();
  const { t } = useI18n();
  const w = weekSummary(data.routines, activities, child.id, date);
  const max = Math.max(1, ...Object.values(w.skills));
  return (
    <section className="mb-5 rounded-3xl border border-line bg-white p-4">
      <h2 className="text-lg font-extrabold">{t.last7}</h2>
      <p className="text-sm">{t.week(w.days, w.games, w.habits)}</p>
      <ul className="mt-3 space-y-2" aria-label={t.byArea}>
        {(Object.keys(t.skills) as Skill[]).map((s) => (
          <li key={s} className="grid grid-cols-[8.5rem_1fr_1.5rem] items-center gap-2 text-sm">
            <span>{t.skills[s]}</span>
            <span aria-hidden className="h-3 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-sage" style={{ width: `${(w.skills[s] / max) * 100}%` }} /></span>
            <span className="text-right font-bold">{w.skills[s]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
