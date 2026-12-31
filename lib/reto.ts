import type { RoutineEntry } from "./types";

export const CHALLENGE_DAYS = 7;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const storageKey = (childId: string) => `pequerutina:reto:${childId}`;

export function readChallengeStart(childId: string): string | null {
  try {
    const v = localStorage.getItem(storageKey(childId));
    return v && ISO_DATE.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function saveChallengeStart(childId: string, date: string): void {
  try {
    localStorage.setItem(storageKey(childId), date);
  } catch { /* almacenamiento opcional */ }
}

/**
 * Cuenta cuántos días distintos desde startDate el niño completó al menos una dinámica.
 * Máximo 1 día por fecha, sin penalizar días faltados, con tope en CHALLENGE_DAYS.
 */
export function challengeDays(routines: RoutineEntry[], childId: string, startDate: string | null): number {
  if (!startDate) return 0;
  const dates = new Set<string>();
  for (const r of routines) {
    if (r.childId === childId && r.completed && r.activityId && r.date >= startDate) {
      dates.add(r.date);
    }
  }
  return Math.min(dates.size, CHALLENGE_DAYS);
}
