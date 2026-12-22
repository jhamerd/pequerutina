import type { Activity, RoutineEntry, Slot } from "./types";

/** Franja planificada de cada sugerencia. La usan Hoy y Rutina, así siempre coinciden. */
export function planDay(picks: Activity[]): Map<string, Slot> {
  // De noche solo va una dinámica tranquila; el resto se reparte entre mañana y tarde.
  const night = [...picks].reverse().find((a) => a.energy === "tranquila");
  let turn = 0;
  return new Map(picks.map((a) => [a.id, a === night ? "noche" : turn++ % 2 ? "tarde" : "manana"]));
}

/** Para dinámicas fuera del plan: la franja en la que de verdad se hicieron. */
export const slotByHour = (hour: number): Slot => (hour < 12 ? "manana" : hour < 18 ? "tarde" : "noche");

export const percent = (done: number, total: number) => (total ? (done / total) * 100 : 0);

/**
 * Dinámicas de la rutina de hoy y su franja: las sugeridas, más las que el padre
 * agregó o ya completó. Lo que él decidió manda sobre la sugerencia.
 */
export function dayPlan(picks: Activity[], today: RoutineEntry[]): Map<string, Slot> {
  const plan = planDay(picks);
  for (const e of today) if (e.activityId && (e.planned || e.completed)) plan.set(e.activityId, e.slot);
  return plan;
}
