import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { ageInMonths, ageLabel, daysAgo, today } from "@/lib/dates";
import { habitsFor } from "@/lib/habits";
import { eligible, reasonFor, recommend, score } from "@/lib/recommend";
import { assignPickSlots, resolveActivitySlot } from "@/lib/routine";
import { weeklyStats } from "@/lib/stats";
import type { Child, Filters, RatingLog } from "@/lib/types";

const child: Child = { id: "c1", name: "Lía", birthDate: "2023-01-15", gender: "nina", interests: ["arte"] };
const none: Filters = { time: null, energy: null, materials: null };

describe("edad", () => {
  it("cuenta meses cumplidos", () => {
    expect(ageInMonths("2023-01-15", "2026-01-14")).toBe(35);
    expect(ageInMonths("2023-01-15", "2026-01-15")).toBe(36);
    expect(ageInMonths("2025-01-31", "2025-02-28")).toBe(1);
  });
  it("etiqueta", () => { expect(ageLabel(47)).toBe("3 años y 11 meses"); expect(ageLabel(12)).toBe("1 año"); });
  it("usa la fecha local y calcula días atrás", () => {
    const ref = new Date(2026, 11, 21, 22, 0);
    expect(today(ref)).toBe("2026-12-21");
    expect(daysAgo(30, ref)).toBe("2026-11-21");
  });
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
  it("'repetir luego' no sufre penalización por haberse completado ayer", () => {
    const a = ACTIVITIES.find((x) => x.id === "mural")!;
    const completedYesterday = [{ childId: "c1", date: "2026-12-21", itemKey: `act:${a.id}`, slot: "tarde" as const, activityId: a.id, completed: true }];
    const base = score(a, child, "2026-12-22", ACTIVITIES, [], []);
    const withRepeat = score(a, child, "2026-12-22", ACTIVITIES, [{ childId: "c1", date: "2026-12-21", activityId: a.id, rating: "repetir" }], completedYesterday);
    expect(withRepeat - base).toBeCloseTo(8, 5);
  });
  it("calificación 'normal' caduca pasados 30 días y afinidad de habilidad tiene tope", () => {
    const a = ACTIVITIES.find((x) => x.id === "mural")!;
    const base = score(a, child, "2026-12-22", ACTIVITIES, [], []);
    const oldNormal = score(a, child, "2026-12-22", ACTIVITIES, [{ childId: "c1", date: "2026-11-01", activityId: a.id, rating: "normal" }], []);
    expect(oldNormal).toBeCloseTo(base, 5);

    const otherCreative = ACTIVITIES.find((x) => x.skill === a.skill && x.id !== a.id)!;
    const manyLoved: RatingLog[] = Array.from({ length: 12 }, (_, i) => ({
      childId: "c1",
      date: `2026-12-${String(10 + i).padStart(2, "0")}`,
      activityId: otherCreative.id,
      rating: "encanto",
    }));
    const capped = score(a, child, "2026-12-22", ACTIVITIES, manyLoved, []);
    expect(capped - base).toBeCloseTo(2, 5);
  });
  it("permite excluir sugerencias descartadas y explica el motivo", () => {
    const initial = recommend(ACTIVITIES, child, 47, "2026-12-21", none, [], []);
    const swapped = recommend(ACTIVITIES, child, 47, "2026-12-21", none, [], [], 3, [initial[0].id]);
    expect(swapped).toHaveLength(3);
    expect(swapped.some((a) => a.id === initial[0].id)).toBe(false);

    const mural = ACTIVITIES.find((x) => x.id === "mural")!;
    expect(reasonFor(mural, child, "2026-12-22", [])).toBe("Porque le gusta Arte");
    expect(reasonFor(mural, child, "2026-12-22", [{ childId: "c1", date: "2026-12-21", activityId: mural.id, rating: "repetir" }])).toBe("Pediste repetirla");
    expect(reasonFor(mural, child, "2026-12-22", [{ childId: "c1", date: "2026-12-10", activityId: mural.id, rating: "encanto" }])).toBe("Le encantó antes");
  });
  it("ids únicos, 3 pasos o más y cobertura equilibrada desde 12 meses", () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
    for (const a of ACTIVITIES) expect(a.steps.length).toBeGreaterThanOrEqual(3);
    for (let m = 12; m <= 95; m += 6) {
      const pool = eligible(ACTIVITIES, m, none);
      expect(new Set(pool.map((a) => a.skill)).size).toBe(5);
      expect(pool.filter((a) => a.materials.length === 0).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("hábitos", () => {
  it("adapta el texto de los hábitos según la edad manteniendo la clave", () => {
    const young = habitsFor(24).find((h) => h.key === "habit:dientes-am")!;
    const older = habitsFor(60).find((h) => h.key === "habit:dientes-am")!;
    expect(young.title).toContain("ayuda");
    expect(older.title).toContain("supervisión");
  });
  it("permite ocultar hábitos sugeridos y agregar hábitos propios", () => {
    const list = habitsFor(36, {
      hidden: ["habit:cama"],
      custom: [{ id: "agua", slot: "tarde", title: "Tomar agua" }],
    });
    expect(list.some((h) => h.key === "habit:cama")).toBe(false);
    expect(list.some((h) => h.key === "habit:custom:agua" && h.slot === "tarde")).toBe(true);
  });
});

describe("resumen semanal", () => {
  it("calcula racha, días activos y balance por áreas en los últimos 7 días", () => {
    const routines = [
      { childId: "c1", date: "2026-12-19", itemKey: "habit:aseo-am", slot: "manana" as const, activityId: null, completed: true },
      { childId: "c1", date: "2026-12-20", itemKey: "act:mural", slot: "tarde" as const, activityId: "mural", completed: true },
      { childId: "c1", date: "2026-12-21", itemKey: "act:torre-vasos", slot: "manana" as const, activityId: "torre-vasos", completed: true },
      { childId: "c1", date: "2026-12-21", itemKey: "act:baile-pausa", slot: "tarde" as const, activityId: "baile-pausa", completed: false },
      { childId: "c1", date: "2026-12-01", itemKey: "act:mural", slot: "tarde" as const, activityId: "mural", completed: true },
    ];
    const stats = weeklyStats("c1", "2026-12-21", routines, ACTIVITIES);
    expect(stats.days).toHaveLength(7);
    expect(stats.activeDays).toBe(3);
    expect(stats.streak).toBe(3);
    expect(stats.totalActivities).toBe(2);
    expect(stats.totalHabits).toBe(1);
    expect(stats.bySkill.creatividad).toBe(1);
    expect(stats.bySkill.motricidad_fina).toBe(1);
    expect(stats.bySkill.motricidad_gruesa).toBe(0);
  });
});

describe("franjas de rutina", () => {
  it("conserva la franja nocturna de la dinámica tranquila aunque se marque en la mañana", () => {
    const picks = [
      ACTIVITIES.find((a) => a.id === "baile-pausa")!, // activa
      ACTIVITIES.find((a) => a.id === "mural")!,       // tranquila
      ACTIVITIES.find((a) => a.id === "yoga-animales")!, // última tranquila -> noche
    ];
    const slots = assignPickSlots(picks);
    expect(slots.get("baile-pausa")).toBe("manana");
    expect(slots.get("mural")).toBe("tarde");
    expect(slots.get("yoga-animales")).toBe("noche");

    const morning = new Date(2026, 11, 21, 9, 30);
    expect(resolveActivitySlot("yoga-animales", picks, [], morning)).toBe("noche");
    expect(resolveActivitySlot("torre-vasos", picks, [], morning)).toBe("manana");
    expect(resolveActivitySlot("torre-vasos", picks, [{ childId: "c1", date: "2026-12-21", itemKey: "act:torre-vasos", slot: "tarde", activityId: "torre-vasos", completed: true }], morning)).toBe("tarde");
  });
});
