import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { ageInMonths, ageLabel, today } from "@/lib/dates";
import { eligible, recommend, score } from "@/lib/recommend";
import type { Child, Filters } from "@/lib/types";

const child: Child = { id: "c1", name: "Lía", birthDate: "2023-01-15", gender: "nina", interests: ["arte"] };
const none: Filters = { time: null, energy: null, materials: null };

describe("edad", () => {
  it("cuenta meses cumplidos", () => {
    expect(ageInMonths("2023-01-15", "2026-01-14")).toBe(35);
    expect(ageInMonths("2023-01-15", "2026-01-15")).toBe(36);
    expect(ageInMonths("2025-01-31", "2025-02-28")).toBe(1);
  });
  it("etiqueta", () => { expect(ageLabel(47)).toBe("3 años y 11 meses"); expect(ageLabel(12)).toBe("1 año"); });
  it("usa la fecha local", () => expect(today(new Date(2026, 11, 21, 22, 0))).toBe("2026-12-21"));
});

describe("motor", () => {
  it("respeta todos los filtros", () => {
    const r = eligible(ACTIVITIES, 40, { time: 10, energy: "activa", materials: [] });
    expect(r.length).toBeGreaterThan(0);
    for (const a of r) { expect(a.duration).toBeLessThanOrEqual(10); expect(a.energy).toBe("activa"); expect(a.materials).toEqual([]); }
  });
  it("siempre hay 3 dinámicas de 12 a 95 meses sin filtros", () => {
    for (let m = 12; m <= 95; m++) expect(recommend(ACTIVITIES, child, m, "2026-12-21", none, [], [])).toHaveLength(3);
  });
  it("es estable aunque se califique hoy", () => {
    const a = recommend(ACTIVITIES, child, 47, "2026-12-21", none, [], []);
    const b = recommend(ACTIVITIES, child, 47, "2026-12-21", none, [{ childId: "c1", date: "2026-12-21", activityId: a[0].id, rating: "normal" }], []);
    expect(b).toEqual(a);
  });
  it("'repetir luego' sube y 'normal' baja al día siguiente", () => {
    const a = ACTIVITIES.find((x) => x.id === "mural")!;
    const s = (rating: "repetir" | "normal" | null) => score(a, child, "2026-12-22", ACTIVITIES,
      rating ? [{ childId: "c1", date: "2026-12-21", activityId: a.id, rating }] : [], []);
    expect(s("repetir")).toBeGreaterThan(s(null));
    expect(s("normal")).toBeLessThan(s(null));
  });
  it("ids únicos y 3 pasos o más", () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
    for (const a of ACTIVITIES) expect(a.steps.length).toBeGreaterThanOrEqual(3);
  });
});
