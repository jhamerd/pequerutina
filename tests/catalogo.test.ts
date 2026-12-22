import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { eligible } from "@/lib/recommend";

const at = (m: number) => eligible(ACTIVITIES, m, { time: null, energy: null, materials: null });
const months = Array.from({ length: 84 }, (_, i) => i + 12);

describe("cobertura del catálogo", () => {
  it.each([
    ["en total", 15, () => true],
    ["sin materiales", 5, (a: (typeof ACTIVITIES)[number]) => a.materials.length === 0],
    ["de autonomía", 3, (a: (typeof ACTIVITIES)[number]) => a.skill === "autonomia"],
    ["activas", 5, (a: (typeof ACTIVITIES)[number]) => a.energy === "activa"],
  ])("cada mes de 12 a 95 tiene dinámicas %s (mínimo %i)", (_n, min, test) => {
    expect(months.filter((m) => at(m).filter(test).length < min)).toEqual([]);
  });
});

describe("seguridad", () => {
  it("antes de los 3 años no se usan materiales con piezas pequeñas", () => {
    const risky = ["pinzas de ropa", "goma en barra"];
    expect(ACTIVITIES.filter((a) => a.minMonths < 36 && a.materials.some((m) => risky.includes(m))).map((a) => a.id)).toEqual([]);
  });
  it("agua, comida y envases siempre llevan aviso", () => {
    const need = ["recipiente con agua", "pan y fruta", "envases vacíos"];
    expect(ACTIVITIES.filter((a) => a.materials.some((m) => need.includes(m)) && !a.safety).map((a) => a.id)).toEqual([]);
  });
});
