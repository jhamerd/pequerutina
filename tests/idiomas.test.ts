import { describe, expect, it } from "vitest";
import { ACTIVITIES, MATERIALS } from "../lib/activities";
import { habitOptions } from "../lib/habits";
import { detectLang, localize, materialLabel } from "../lib/i18n";
import { ACTIVITIES_EN } from "../lib/i18n/activities-en";
import { ACTIVITIES_PT } from "../lib/i18n/activities-pt";
import { en } from "../lib/i18n/en";
import { pt } from "../lib/i18n/pt";
import { es } from "../lib/i18n/es";
import { search } from "../lib/search";

const SPANISH = /[áéíóúñ¿¡]/i;

describe("idiomas", () => {
  it("elige el idioma del dispositivo", () => {
    for (const tag of ["es-PE", "es-MX", "es-AR", "es-419", "es"]) expect(detectLang([tag])).toBe("es");
    expect(detectLang(["en-GB"])).toBe("en");
    expect(detectLang(["pt-BR", "es-PE"])).toBe("pt");
    expect(detectLang(["fr-FR", "es-PE"])).toBe("es"); // respeta el siguiente preferido
    expect(detectLang(["fr-FR"])).toBe("en");
    expect(detectLang([])).toBe("es");
  });

  // Letras propias del español que no usa cada idioma
  const OTHERS = { en: { dict: en, texts: ACTIVITIES_EN, foreign: SPANISH }, pt: { dict: pt, texts: ACTIVITIES_PT, foreign: /[ñ¿¡]/i } };

  for (const [lang, { dict, texts, foreign }] of Object.entries(OTHERS) as [("en" | "pt"), (typeof OTHERS)["en"]][]) {
    it(`${lang}: cada dinámica está traducida, con los mismos pasos y avisos`, () => {
      expect(Object.keys(texts).sort()).toEqual(ACTIVITIES.map((a) => a.id).sort());
      for (const a of ACTIVITIES) {
        const t = texts[a.id];
        expect(t.steps.length, a.id).toBe(a.steps.length);
        expect(!!t.safety, a.id).toBe(!!a.safety);
        expect([t.title, t.goal, ...t.steps, t.safety ?? ""].join(" "), a.id).not.toMatch(foreign);
      }
    });

    it(`${lang}: traduce materiales y hábitos sin cambiar lo que se guarda`, () => {
      expect(Object.keys(dict.materials).sort()).toEqual([...MATERIALS].sort());
      expect(Object.keys(dict.habits).sort()).toEqual(Object.keys(es.habits).sort());
      expect(Object.keys(dict.olderHabits).sort()).toEqual(Object.keys(es.olderHabits).sort());
      expect(habitOptions(72, {}, lang).map((h) => h.key)).toEqual(habitOptions(72).map((h) => h.key));
      expect(localize(ACTIVITIES, lang).map((a) => [a.id, a.materials])).toEqual(ACTIVITIES.map((a) => [a.id, a.materials]));
    });
  }

  it("el español no se toca", () => expect(localize(ACTIVITIES, "es")).toBe(ACTIVITIES));

  it("busca en el idioma que se ve", () => {
    const found = search(localize(ACTIVITIES, "en"), "socks", null, null, (m) => materialLabel("en", m));
    expect(found.map((a) => a.id)).toContain("medias-pares");
  });

  it("escribe la edad en cada idioma", () => {
    expect([es.age(1), es.age(30), en.age(12), en.age(30)]).toEqual(["1 mes", "2 años y 6 meses", "1 year", "2 years and 6 months"]);
  });
});
