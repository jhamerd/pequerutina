import type { Activity } from "../types";
import { ACTIVITIES_EN } from "./activities-en";
import { en } from "./en";
import { es, type Dict } from "./es";

/** Para sumar un idioma: su diccionario, sus dinámicas y una línea aquí. */
export const LANGS = { es: "Español", en: "English" } as const;
export type Lang = keyof typeof LANGS;
export const DICT: Record<Lang, Dict> = { es, en };

export const isLang = (v: unknown): v is Lang => typeof v === "string" && Object.hasOwn(LANGS, v);

/**
 * Elige por los idiomas del dispositivo, en orden de preferencia ("es-MX" → es).
 * Si ninguno está disponible, inglés. Sin información, español.
 */
export function detectLang(preferred: readonly string[] = []): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  return preferred.length ? "en" : "es";
}

export const materialLabel = (lang: Lang, m: string) => DICT[lang].materials[m] ?? m;

const OVERLAY: Partial<Record<Lang, typeof ACTIVITIES_EN>> = { en: ACTIVITIES_EN };

/** Traduce los textos visibles. Ids y materiales no cambian: son los que se guardan. */
export function localize(list: Activity[], lang: Lang): Activity[] {
  const texts = OVERLAY[lang];
  return texts ? list.map((a) => ({ ...a, ...texts[a.id] })) : list;
}
