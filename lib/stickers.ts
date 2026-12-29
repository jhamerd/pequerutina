import type { RoutineEntry } from "./types";

export const STICKERS = 24;
/** Un sticker por cada juego completado; se calcula del historial, sin guardar nada aparte. */
export const gamesDone = (routines: RoutineEntry[], childId: string) =>
  routines.filter((r) => r.childId === childId && r.completed && r.activityId).length;
