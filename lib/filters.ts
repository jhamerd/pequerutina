import type { Filters } from "./types";

export const NO_FILTERS: Filters = { time: null, energy: null, materials: null };

/** materials: null = sin filtro · [] = solo juegos sin materiales · lista = lo que hay en casa */
export function toggleMaterial(current: string[] | null, m: string): string[] | null {
  const list = current ?? [];
  const next = list.includes(m) ? list.filter((x) => x !== m) : [...list, m];
  return next.length ? next : null; // desmarcar el último quita el filtro
}

/** Al cambiar de día se olvidan tiempo y energía; lo que hay en casa se conserva. */
export const newDayFilters = (f: Filters): Filters => ({ ...NO_FILTERS, materials: f.materials });
