import { daysBetween } from "./dates";
import type { Activity, RoutineEntry, Skill } from "./types";

/** Las fechas de los últimos 7 días, de la más antigua a hoy. */
export function lastDays(date: string): string[] {
  const today = new Date(`${date}T12:00:00Z`).getTime();
  return Array.from({ length: 7 }, (_, i) => new Date(today - (6 - i) * 86_400_000).toISOString().slice(0, 10));
}

/** Días seguidos con algo completado. Hoy sin marcar todavía no rompe la racha. */
export function streak(routines: RoutineEntry[], childId: string, date: string): number {
  const ago = new Set(routines.filter((r) => r.childId === childId && r.completed).map((r) => daysBetween(r.date, date)));
  let day = ago.has(0) ? 0 : 1, n = 0;
  while (ago.has(day)) { n++; day++; }
  return n;
}

/** Lo completado en los últimos 7 días, contando hoy. */
export function weekSummary(routines: RoutineEntry[], activities: Activity[], childId: string, date: string) {
  const done = routines.filter((r) => {
    const d = daysBetween(r.date, date);
    return r.childId === childId && r.completed && d >= 0 && d < 7;
  });
  const skills: Record<Skill, number> = { motricidad_fina: 0, motricidad_gruesa: 0, lenguaje: 0, autonomia: 0, creatividad: 0 };
  const byId = new Map(activities.map((a) => [a.id, a]));
  for (const r of done) {
    const a = r.activityId ? byId.get(r.activityId) : undefined;
    if (a) skills[a.skill]++;
  }
  return {
    days: new Set(done.map((r) => r.date)).size,
    games: done.filter((r) => r.activityId).length,
    habits: done.filter((r) => !r.activityId).length,
    skills,
  };
}
