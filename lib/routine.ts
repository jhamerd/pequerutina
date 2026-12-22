import type { Activity, RoutineEntry, Slot } from "./types";

export function currentSlot(d = new Date()): Slot {
  const h = d.getHours();
  return h < 12 ? "manana" : h < 18 ? "tarde" : "noche";
}

/** De noche va la última dinámica tranquila; el resto se reparte entre mañana y tarde. */
export function assignPickSlots(picks: Activity[]): Map<string, Slot> {
  const night = [...picks].reverse().find((a) => a.energy === "tranquila");
  let turn = 0;
  const slots = new Map<string, Slot>();
  for (const a of picks) {
    slots.set(a.id, a === night ? "noche" : turn++ % 2 ? "tarde" : "manana");
  }
  return slots;
}

/** Conserva la franja guardada hoy; si no existe, usa la asignada en Rutina o la hora actual. */
export function resolveActivitySlot(activityId: string, picks: Activity[], savedToday: RoutineEntry[], now = new Date()): Slot {
  const existing = savedToday.find((r) => r.activityId === activityId);
  if (existing) return existing.slot;
  return assignPickSlots(picks).get(activityId) ?? currentSlot(now);
}
