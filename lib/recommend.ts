import { daysBetween } from "./dates";
import { INTERESTS } from "./labels";
import type { Activity, Child, Filters, RatingLog, RoutineEntry } from "./types";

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

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function latestDirectRating(activityId: string, childId: string, date: string, ratings: RatingLog[]): RatingLog | null {
  let latest: RatingLog | null = null;
  for (const r of ratings) {
    if (r.childId !== childId || r.activityId !== activityId || r.date >= date) continue;
    if (!latest || r.date > latest.date) latest = r;
  }
  return latest;
}

/** Motivo breve y entendible de por qué se sugiere una dinámica hoy. */
export function reasonFor(a: Activity, child: Child, date: string, ratings: RatingLog[]): string | null {
  const latest = latestDirectRating(a.id, child.id, date, ratings);
  if (latest) {
    const days = daysBetween(latest.date, date);
    if (latest.rating === "repetir" && days >= 1 && days <= 7) return "Pediste repetirla";
    if (latest.rating === "encanto" && days >= 4 && days <= 60) return "Le encantó antes";
  }
  const matched = a.interests.filter((i) => child.interests.includes(i));
  if (matched.length) return `Porque le gusta ${matched.map((i) => INTERESTS[i]).join(" y ")}`;
  return null;
}

/**
 * Puntaje determinista. Solo usa historial de días ANTERIORES, así la lista
 * no se reordena cuando el padre califica o completa algo hoy.
 */
export function score(
  a: Activity,
  child: Child,
  date: string,
  all: Activity[],
  ratings: RatingLog[],
  routines: RoutineEntry[],
  byId = new Map(all.map((x) => [x.id, x])),
): number {
  let s = a.interests.filter((i) => child.interests.includes(i)).length * 3;
  let latestDirect: RatingLog | null = null;
  let skillBias = 0;

  for (const r of ratings) {
    if (r.childId !== child.id || r.date >= date) continue;
    const rated = byId.get(r.activityId);
    if (!rated) continue;
    const days = daysBetween(r.date, date);
    if (r.activityId === a.id) {
      if (!latestDirect || r.date > latestDirect.date) latestDirect = r;
    } else if (rated.skill === a.skill && days >= 1 && days <= 30) {
      skillBias += r.rating === "encanto" ? 0.5 : r.rating === "normal" ? -0.25 : 0;
    }
  }

  let wantRepeat = false;
  if (latestDirect) {
    const days = daysBetween(latestDirect.date, date);
    if (latestDirect.rating === "repetir" && days >= 1 && days <= 7) {
      s += 8;
      wantRepeat = true;
    } else if (latestDirect.rating === "encanto" && days >= 4 && days <= 60) {
      s += 2;
    } else if (latestDirect.rating === "normal" && days <= 30) {
      s -= 2;
    }
  }

  s += clamp(skillBias, -2, 2);

  // Variedad: baja lo hecho hace poco (salvo que hayan pedido repetirlo)
  const recent = routines.some((e) => e.childId === child.id && e.activityId === a.id && e.completed &&
    e.date < date && daysBetween(e.date, date) <= 3);
  if (recent && !wantRepeat) s -= 6;

  return s + hash(`${child.id}|${date}|${a.id}`) * 4;
}

/** Hasta 3 dinámicas, evitando repetir área de desarrollo cuando hay alternativas. */
export function recommend(
  all: Activity[],
  child: Child,
  months: number,
  date: string,
  f: Filters,
  ratings: RatingLog[],
  routines: RoutineEntry[],
  n = 3,
  excludeIds: string[] = [],
): Activity[] {
  const excluded = excludeIds.length ? new Set(excludeIds) : null;
  const byId = new Map(all.map((x) => [x.id, x]));
  const pool = excluded ? eligible(all, months, f).filter((a) => !excluded.has(a.id)) : eligible(all, months, f);
  const ranked = pool
    .map((a) => ({ a, s: score(a, child, date, all, ratings, routines, byId) }))
    .sort((x, y) => y.s - x.s || x.a.id.localeCompare(y.a.id))
    .map((x) => x.a);
  const picked: Activity[] = [];
  for (const a of ranked) if (picked.length < n && !picked.some((p) => p.skill === a.skill)) picked.push(a);
  for (const a of ranked) if (picked.length < n && !picked.includes(a)) picked.push(a);
  return picked;
}
