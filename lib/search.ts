import type { Activity, RatingLog, Skill } from "./types";

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Ids cuya calificación más reciente es "Le encantó". */
export function favorites(ratings: RatingLog[], childId: string): Set<string> {
  const latest = new Map<string, RatingLog>();
  for (const r of ratings) if (r.childId === childId && r.date >= (latest.get(r.activityId)?.date ?? "")) latest.set(r.activityId, r);
  return new Set([...latest.values()].filter((r) => r.rating === "encanto").map((r) => r.activityId));
}

/** Busca sin distinguir tildes ni mayúsculas en título, objetivo y materiales. */
export function search(list: Activity[], text: string, skill: Skill | null, only: Set<string> | null, material: (m: string) => string = (m) => m): Activity[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return list.filter((a) => {
    const hay = plain([a.title, a.goal, ...a.materials.map(material)].join(" "));
    return (!skill || a.skill === skill) && (!only || only.has(a.id)) && words.every((w) => hay.includes(w));
  });
}
