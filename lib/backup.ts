import { DICT, type Lang } from "./i18n";
import { RATINGS, SLOTS } from "./labels";
import type { Activity, Child, Data, Rating, Slot } from "./types";

export function makeBackup({ children, routines, ratings, notes, milestones }: Data): string {
  return JSON.stringify({ app: "pequerutina", version: 1, children, routines, ratings, notes, milestones });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const INTERESTS = ["arte", "movimiento", "musica", "cuentos", "bloques"];

type Assert = (cond: unknown) => asserts cond;

/**
 * Valida un respaldo y copia solo los campos conocidos. Un archivo con datos mal
 * formados se rechaza entero; las dinámicas que ya no existen se omiten.
 */
export function parseBackup(text: string, activities: Activity[], lang: Lang = "es"): Data {
  const ok: Assert = (cond) => { if (!cond) throw new Error(DICT[lang].badBackup); };
  let raw: any;
  try { raw = JSON.parse(text); } catch { ok(false); }
  ok(raw?.app === "pequerutina" && raw.version === 1);
  for (const k of ["children", "routines", "ratings", "notes"]) ok(Array.isArray(raw[k]) && raw[k].every((x: unknown) => x && typeof x === "object"));

  const children: Child[] = raw.children.map((c: any) => {
    ok(UUID.test(c.id) && isText(c.name, 40) && isDate(c.birthDate));
    ok(["nina", "nino", "sin_especificar"].includes(c.gender));
    ok(Array.isArray(c.interests) && c.interests.every((i: string) => INTERESTS.includes(i)));
    const hidden = c.hiddenHabits ?? [], custom = c.customHabits ?? [];
    ok(Array.isArray(hidden) && hidden.every((h: unknown) => isText(h, 80)) && Array.isArray(custom));
    return {
      id: c.id, name: c.name, birthDate: c.birthDate, gender: c.gender, interests: c.interests, hiddenHabits: hidden,
      customHabits: custom.map((h: any) => { ok(h && isText(h.key, 80) && isText(h.title, 60) && h.slot in SLOTS); return { key: h.key, title: h.title, slot: h.slot as Slot }; }),
    };
  });
  const kids = new Set(children.map((c) => c.id));
  const known = new Set(activities.map((a) => a.id));
  const owned = (r: any) => { ok(kids.has(r.childId) && isDate(r.date)); };

  return {
    children,
    routines: raw.routines.filter((r: any) => !r.activityId || known.has(r.activityId)).map((r: any) => {
      owned(r); ok(isText(r.itemKey, 100) && r.slot in SLOTS);
      return { childId: r.childId, date: r.date, itemKey: r.itemKey, slot: r.slot, activityId: r.activityId || null,
        completed: !!r.completed, planned: !!r.planned, skipped: Number.isInteger(r.skipped) ? r.skipped : null };
    }),
    ratings: raw.ratings.filter((r: any) => known.has(r.activityId)).map((r: any) => {
      owned(r); ok(r.rating in RATINGS);
      return { childId: r.childId, date: r.date, activityId: r.activityId, rating: r.rating as Rating };
    }),
    // Los respaldos anteriores no traen logros
    ...(Array.isArray(raw.milestones) && { milestones: raw.milestones.map((m: any) => {
      ok(m && typeof m === "object"); owned(m); ok(isText(m.milestoneId, 40));
      return { childId: m.childId, milestoneId: m.milestoneId, date: m.date };
    }) }),
    notes: raw.notes.map((n: any) => { owned(n); ok(UUID.test(n.id) && isText(n.text, 500)); return { id: n.id, childId: n.childId, date: n.date, text: n.text }; }),
  };
}

/** Bitácora legible para guardar como recuerdo. */
export function journalText(data: Data, child: Child, activities: Activity[], lang: Lang = "es"): string {
  const t = DICT[lang];
  const title = new Map(activities.map((a) => [a.id, a.title]));
  const lines = [
    ...data.notes.filter((n) => n.childId === child.id).map((n) => [n.date, n.text.replace(/\s*\n\s*/g, " ")]),
    ...data.ratings.filter((r) => r.childId === child.id).map((r) => [r.date, `${title.get(r.activityId) ?? t.game}: ${t.ratings[r.rating]}`]),
  ].sort(([a], [b]) => a.localeCompare(b));
  return [t.journalOf(child.name), "", ...lines.map(([d, t]) => `${d}  ${t}`)].join("\n") + "\n";
}
