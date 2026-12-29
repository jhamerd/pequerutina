"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { detectLang, DICT, isLang, LANGS, type Lang } from "@/lib/i18n";

const KEY = "pequerutina:lang";
interface I18n { lang: Lang; t: (typeof DICT)["es"]; locale: string; choice: Lang | null; setChoice: (l: Lang | null) => void }

const Ctx = createContext<I18n>({ lang: "es", t: DICT.es, locale: DICT.es.locale, choice: null, setChoice: () => {} });
export const useI18n = () => useContext(Ctx);

export function LangProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<Lang | null>(null);
  const [device, setDevice] = useState<readonly string[]>([]);

  useEffect(() => {
    const read = () => setDevice([...navigator.languages]);
    read();
    try { const saved = localStorage.getItem(KEY); if (isLang(saved)) setChoiceState(saved); } catch {}
    window.addEventListener("languagechange", read);
    return () => window.removeEventListener("languagechange", read);
  }, []);

  const lang = choice ?? detectLang(device);
  // Fechas con el formato del país del dispositivo (es-MX, es-AR, en-GB…)
  const locale = device.find((x) => x.toLowerCase().split("-")[0] === lang) ?? DICT[lang].locale;
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // Solo se guarda lo elegido a mano; en automático sigue al dispositivo.
  const setChoice = (l: Lang | null) => {
    setChoiceState(l);
    try { if (l) localStorage.setItem(KEY, l); else localStorage.removeItem(KEY); } catch {}
  };

  return <Ctx.Provider value={{ lang, t: DICT[lang], locale, choice, setChoice }}>{children}</Ctx.Provider>;
}

export function LangSelect() {
  const { t, choice, setChoice } = useI18n();
  return (
    <label className="flex items-center justify-between gap-3 text-sm font-bold">
      {t.language}
      <select value={choice ?? ""} onChange={(e) => setChoice(isLang(e.target.value) ? e.target.value : null)}
        className="min-h-11 min-w-0 max-w-full rounded-full border border-line bg-card px-3 font-normal">
        <option value="">{t.automatic}</option>
        {Object.entries(LANGS).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}
      </select>
    </label>
  );
}
