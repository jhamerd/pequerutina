import type { HabitPrefs, Slot } from "./types";
export interface Habit { key: string; slot: Slot; title: string; minMonths: number; custom?: boolean }

interface HabitDef { key: string; slot: Slot; title: string; olderTitle?: string; olderFrom?: number; minMonths: number }

const H = (key: string, slot: Slot, title: string, minMonths = 12, olderTitle?: string, olderFrom = 60): HabitDef =>
  ({ key: `habit:${key}`, slot, title, minMonths, olderTitle, olderFrom });

const ALL: HabitDef[] = [
  H("aseo-am", "manana", "Lavarse cara y manos"),
  H("dientes-am", "manana", "Cepillarse los dientes (con ayuda)", 12, "Cepillarse los dientes (con supervisión)"),
  H("vestirse", "manana", "Vestirse solo, con la ayuda justa", 30, "Vestirse solo y elegir su ropa"),
  H("cama", "manana", "Acomodar la almohada y la cama", 36),
  H("ordenar", "tarde", "Guardar los juguetes juntos", 18, "Guardar sus juguetes y materiales"),
  H("mesa", "tarde", "Ayudar a poner la mesa", 36),
  H("bano", "noche", "Baño o aseo antes de dormir"),
  H("dientes-pm", "noche", "Cepillarse los dientes (con ayuda)", 12, "Cepillarse los dientes (con supervisión)"),
  H("lectura", "noche", "Cuento o lectura antes de dormir"),
];

export const defaultHabitsFor = (months: number): Habit[] =>
  ALL.filter((h) => months >= h.minMonths).map((h) => ({
    key: h.key,
    slot: h.slot,
    minMonths: h.minMonths,
    title: h.olderTitle && months >= (h.olderFrom ?? 60) ? h.olderTitle : h.title,
  }));

export function habitsFor(months: number, prefs?: HabitPrefs): Habit[] {
  const hidden = new Set(prefs?.hidden ?? []);
  const defaults = defaultHabitsFor(months).filter((h) => !hidden.has(h.key));
  const custom = (prefs?.custom ?? []).map((h) => ({
    key: `habit:custom:${h.id}`,
    slot: h.slot,
    title: h.title,
    minMonths: 0,
    custom: true,
  }));
  return [...defaults, ...custom];
}
