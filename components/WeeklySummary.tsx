"use client";
import { useMemo } from "react";
import { Check, Flame } from "lucide-react";
import { SKILLS } from "@/lib/labels";
import { weeklyStats } from "@/lib/stats";
import type { Skill } from "@/lib/types";
import { useApp } from "./AppProvider";

const BAR_COLOR: Record<Skill, string> = {
  motricidad_fina: "bg-peach",
  motricidad_gruesa: "bg-sage",
  lenguaje: "bg-sky",
  autonomia: "bg-peach",
  creatividad: "bg-sky",
};

export function WeeklySummary() {
  const { child, date, data, activities } = useApp();
  const stats = useMemo(
    () => weeklyStats(child.id, date, data.routines, activities),
    [child.id, date, data.routines, activities],
  );
  const maxSkill = Math.max(1, ...Object.values(stats.bySkill));

  return (
    <section aria-label="Resumen de los últimos 7 días" className="mt-6 rounded-3xl border border-line bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold">Últimos 7 días</h2>
          <p className="text-xs text-muted">
            {stats.totalActivities} {stats.totalActivities === 1 ? "dinámica" : "dinámicas"} · {stats.totalHabits} {stats.totalHabits === 1 ? "hábito" : "hábitos"}
          </p>
        </div>
        {stats.streak > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-peach/30 px-3 py-1 text-xs font-extrabold">
            <Flame size={14} aria-hidden />
            {stats.streak} {stats.streak === 1 ? "día" : "días"}
          </span>
        )}
      </div>

      <div className="mb-4 grid grid-cols-7 gap-1.5 text-center">
        {stats.days.map((d) => {
          const isToday = d.date === date;
          const active = d.total > 0;
          return (
            <div key={d.date} className="flex flex-col items-center gap-1">
              <span className={`text-xs font-bold ${isToday ? "text-ink" : "text-muted"}`}>{d.label}</span>
              <span
                title={`${d.date}: ${d.total} completadas`}
                className={`grid size-9 place-items-center rounded-full border text-xs font-extrabold ${
                  active
                    ? "border-sage bg-sage text-ink"
                    : isToday
                      ? "border-sky bg-sky/15 text-ink"
                      : "border-line bg-cream text-muted"
                }`}
              >
                {active ? <Check size={15} strokeWidth={3} aria-hidden /> : "·"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-line pt-3">
        <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Áreas trabajadas</p>
        {(Object.keys(SKILLS) as Skill[]).map((skill) => {
          const count = stats.bySkill[skill];
          const pct = count ? Math.max(12, (count / maxSkill) * 100) : 0;
          return (
            <div key={skill} className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>{SKILLS[skill]}</span>
                <span className="text-muted">{count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-cream">
                <div className={`h-full rounded-full ${BAR_COLOR[skill]} transition-all duration-300`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
