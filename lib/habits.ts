import { DICT, type Lang } from "./i18n";
import type { Child, CustomHabit, Slot } from "./types";
export interface Habit { key: string; slot: Slot; minMonths: number }

const H = (key: string, slot: Slot, minMonths = 12): Habit => ({ key: `habit:${key}`, slot, minMonths });

const ALL: Habit[] = [
  H("aseo-am", "manana"),
  H("dientes-am", "manana"),
  H("vestirse", "manana", 30),
  H("cama", "manana", 36),
  H("ordenar", "tarde", 18),
  H("mesa", "tarde", 36),
  H("bano", "noche"),
  H("dientes-pm", "noche"),
  H("lectura", "noche"),
];

type Prefs = Pick<Child, "hiddenHabits" | "customHabits">;

/** Todos los hábitos del niño, incluidos los ocultos (para editarlos). */
export function habitOptions(months: number, child: Prefs = {}, lang: Lang = "es"): CustomHabit[] {
  const t = DICT[lang];
  const base = ALL.filter((h) => months >= h.minMonths)
    .map((h) => ({ key: h.key, slot: h.slot, title: (months >= 60 && t.olderHabits[h.key]) || t.habits[h.key] }));
  return [...base, ...(child.customHabits ?? [])];
}

/** Los que salen en la rutina. */
export const habitsFor = (months: number, child: Prefs = {}, lang: Lang = "es") =>
  habitOptions(months, child, lang).filter((h) => !child.hiddenHabits?.includes(h.key));
