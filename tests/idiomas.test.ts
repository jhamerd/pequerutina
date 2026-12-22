import { describe, expect, it } from "vitest";
import { ACTIVITIES, MATERIALS } from "../lib/activities";
import { habitOptions } from "../lib/habits";
import { detectLang, localize, materialLabel } from "../lib/i18n";
import { ACTIVITIES_EN } from "../lib/i18n/activities-en";
import { en } from "../lib/i18n/en";
import { es } from "../lib/i18n/es";
import { search } from "../lib/search";

const SPANISH = /[áéíóúñ¿¡]/i;

describe("idiomas", () => {
  it("elige el idioma del dispositivo", () => {
    for (const tag of ["es-PE", "es-MX", "es-AR", "es-419", "es"]) expect(detectLang([tag])).toBe("es");
    expect(detectLang(["en-GB"])).toBe("en");
    expect(detectLang(["pt-BR", "es-PE"])).toBe("es"); // respeta el siguiente preferido
    expect(detectLang(["fr-FR"])).toBe("en");
    expect(detectLang([])).toBe("es");
  });

  it("cada dinámica tiene inglés, con los mismos pasos y avisos", () => {
    expect(Object.keys(ACTIVITIES_EN).sort()).toEqual(ACTIVITIES.map((a) => a.id).sort());
    for (const a of ACTIVITIES) {
      const t = ACTIVITIES_EN[a.id];
      expect(t.steps.length, a.id).toBe(a.steps.length);
      expect(!!t.safety, a.id).toBe(!!a.safety);
      expect([t.title, t.goal, ...t.steps, t.safety ?? ""].join(" "), a.id).not.toMatch(SPANISH);
    }
  });

  it("traduce materiales y hábitos sin cambiar lo que se guarda", () => {
    for (const m of MATERIALS) expect(materialLabel("en", m), m).not.toBe(m);
    expect(Object.keys(en.habits).sort()).toEqual(Object.keys(es.habits).sort());
    expect(Object.keys(en.olderHabits).sort()).toEqual(Object.keys(es.olderHabits).sort());
    expect(habitOptions(72, {}, "en").map((h) => h.key)).toEqual(habitOptions(72).map((h) => h.key));
    const list = localize(ACTIVITIES, "en");
    expect(list.map((a) => [a.id, a.materials])).toEqual(ACTIVITIES.map((a) => [a.id, a.materials]));
    expect(localize(ACTIVITIES, "es")).toBe(ACTIVITIES);
  });

  it("busca en el idioma que se ve", () => {
    const found = search(localize(ACTIVITIES, "en"), "socks", null, null, (m) => materialLabel("en", m));
    expect(found.map((a) => a.id)).toContain("medias-pares");
  });

  it("escribe la edad en cada idioma", () => {
    expect([es.age(1), es.age(30), en.age(12), en.age(30)]).toEqual(["1 mes", "2 años y 6 meses", "1 year", "2 years and 6 months"]);
  });
});
