import { daysBetween } from "./dates";
import { DICT, type Lang } from "./i18n";
import type { Activity, Child, Filters, RatingLog, RoutineEntry } from "./types";

/** Las calificaciones más antiguas dejan de influir. */
const RATING_WINDOW_DAYS = 60;

/** Filtros estrictos: la edad y lo que el padre pide nunca se relajan. */
export function eligible(all: Activity[], months: number, f: Filters): Activity[] {
  return all.filter((a) =>
    months >= a.minMonths && months <= a.maxMonths &&
    (f.time === null || a.duration <= f.time) &&
    (f.energy === null || a.energy === f.energy) &&
    (f.materials === null || a.materials.every((m) => f.materials!.includes(m))));
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

/**
 * Puntaje determinista. Solo usa historial de días ANTERIORES, así la lista
 * no se reordena cuando el padre califica o completa algo hoy.
 */
export function score(a: Activity, child: Child, date: string, all: Activity[], ratings: RatingLog[], routines: RoutineEntry[]): number {
  let s = a.interests.filter((i) => child.interests.includes(i)).length * 3;
  const byId = new Map(all.map((x) => [x.id, x]));

  // Solo cuenta la calificación más reciente de cada dinámica: repetirla no acumula puntos.
  const latest = new Map<string, RatingLog>();
  for (const r of ratings) {
    if (r.childId !== child.id || r.date >= date || daysBetween(r.date, date) > RATING_WINDOW_DAYS) continue;
    if (r.date > (latest.get(r.activityId)?.date ?? "")) latest.set(r.activityId, r);
  }
  const done = routines.filter((e) => e.childId === child.id && e.activityId === a.id && e.completed && e.date < date);

  let area = 0;
  let repeat = false;
  for (const r of latest.values()) {
    if (r.activityId === a.id) {
      const days = daysBetween(r.date, date);
      // Pedido pendiente: hasta una semana, mientras no se haya vuelto a hacer
      if (r.rating === "repetir") repeat = days <= 7 && !done.some((e) => e.date > r.date);
      if (r.rating === "encanto" && days >= 4) s += 2;
      if (r.rating === "normal") s -= 2;
    } else if (byId.get(r.activityId)?.skill === a.skill) {
      area += r.rating === "encanto" ? 0.5 : r.rating === "normal" ? -0.25 : 0;
    }
  }
  s += Math.max(-2, Math.min(2, area));

  // Variedad: baja lo hecho hace poco, salvo que hayan pedido repetirlo
  if (repeat) s += 8;
  else if (done.some((e) => daysBetween(e.date, date) <= 3)) s -= 6;

  return s + hash(`${child.id}|${date}|${a.id}`) * 4;
}

/**
 * Hasta 3 dinámicas, evitando repetir área de desarrollo cuando hay alternativas.
 * `skipped`: las que el padre cambió hoy, en orden. Cada cambio se reemplaza en su
 * mismo lugar, sin mover las otras tarjetas.
 */
export function recommend(all: Activity[], child: Child, months: number, date: string, f: Filters,
  ratings: RatingLog[], routines: RoutineEntry[], n = 3, skipped: string[] = []): Activity[] {
  const ranked = eligible(all, months, f)
    .map((a) => ({ a, s: score(a, child, date, all, ratings, routines) }))
    .sort((x, y) => y.s - x.s || x.a.id.localeCompare(y.a.id))
    .map((x) => x.a);
  const picked: Activity[] = [];
  for (const a of ranked) if (picked.length < n && !picked.some((p) => p.skill === a.skill)) picked.push(a);
  for (const a of ranked) if (picked.length < n && !picked.includes(a)) picked.push(a);

  const out = new Set<string>();
  for (const id of skipped) {
    out.add(id);
    const i = picked.findIndex((p) => p.id === id);
    if (i < 0) continue;
    const free = ranked.filter((a) => !out.has(a.id) && !picked.includes(a));
    const next = free.find((a) => !picked.some((p, j) => j !== i && p.skill === a.skill)) ?? free[0];
    if (next) picked[i] = next;
    else picked.splice(i, 1);
  }
  return picked;
}

/** Por qué se sugiere, en palabras del padre. */
export function reason(a: Activity, child: Child, date: string, ratings: RatingLog[], routines: RoutineEntry[], lang: Lang = "es"): string | null {
  const t = DICT[lang];
  const last = ratings.filter((r) => r.childId === child.id && r.activityId === a.id && r.date < date)
    .sort((x, y) => y.date.localeCompare(x.date))[0];
  if (last?.rating === "repetir" && daysBetween(last.date, date) <= 7 &&
    !routines.some((e) => e.childId === child.id && e.activityId === a.id && e.completed && e.date > last.date && e.date < date))
    return t.askedRepeat;
  const liked = a.interests.filter((i) => child.interests.includes(i));
  return liked.length ? t.likes(liked.map((i) => t.interests[i])) : null;
}
