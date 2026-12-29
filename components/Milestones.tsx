"use client";
import { Check, Trophy } from "lucide-react";
import { milestoneText, milestonesFor, ageSet, type Area } from "@/lib/milestones";
import { ageLabel } from "@/lib/dates";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";

const TINT: Record<Area, string> = { social: "bg-coral", lenguaje: "bg-lila", cognitivo: "bg-sun", movimiento: "bg-mint" };
const SOURCE = "https://www.cdc.gov/act-early/es/milestones/index.html";

export function Milestones() {
  const { child, months, date, data, achievedOn, toggleMilestone } = useApp();
  const { t, lang } = useI18n();
  const age = ageSet(months);
  if (age === null) return null;
  const list = milestonesFor(months);
  const done = list.filter((m) => achievedOn(m.id)).length;
  const month = date.slice(0, 7);
  const thisMonth = (data.milestones ?? []).filter((m) => m.childId === child.id && m.date.startsWith(month)).length;
  const games = data.routines.filter((r) => r.childId === child.id && r.completed && r.activityId && r.date.startsWith(month)).length;

  return (
    <section className="rounded-3xl border border-line bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-extrabold"><Trophy size={20} aria-hidden />{t.logros.title}</h2>
      <p className="text-sm text-muted">{t.logros.atAge(ageLabel(age, lang))}</p>
      <p className="mt-2 rounded-2xl bg-cream px-3 py-2 text-sm font-bold">{t.logros.month(thisMonth, games)}</p>
      <div role="progressbar" aria-label={t.logros.title} aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={done} className="mt-3 h-3 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-mint transition-all" style={{ width: `${(done / list.length) * 100}%` }} />
      </div>
      <p className="mt-1 text-right text-sm font-bold">{t.logros.count(done, list.length)}</p>
      {(Object.keys(TINT) as Area[]).map((area) => (
        <div key={area} className="mt-3">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold"><span aria-hidden className={`size-3 rounded-full ${TINT[area]}`} />{t.logros.areas[area]}</h3>
          <ul className="space-y-2">
            {list.filter((m) => m.area === area).map((m) => {
              const on = !!achievedOn(m.id);
              return (
                <li key={m.id}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => toggleMilestone(m.id)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border p-3 text-left text-sm transition active:scale-[0.98] ${on ? "border-mint bg-mint/25 font-bold" : "border-line"}`}>
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-night ${on ? "pop bg-night text-sun" : "bg-white"}`}>{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>
                    {milestoneText(m, lang)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="mt-4 text-xs text-muted">{t.logros.disclaimer} <a className="underline" href={SOURCE} target="_blank" rel="noreferrer">cdc.gov/act-early</a></p>
    </section>
  );
}
