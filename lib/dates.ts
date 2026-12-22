import { DICT, type Lang } from "./i18n";

/** Fecha local YYYY-MM-DD (toISOString daría el día siguiente en Perú después de las 7 p. m.). */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ageInMonths(birth: string, on = today()): number {
  const [by, bm, bd] = birth.split("-").map(Number);
  const [y, m, d] = on.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate(); // nacidos el 31 cumplen mes el último día
  return (y - by) * 12 + (m - bm) - (d < Math.min(bd, lastDay) ? 1 : 0);
}

export const ageLabel = (months: number, lang: Lang = "es") => DICT[lang].age(months);

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
