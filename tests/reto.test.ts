import { describe, expect, it } from "vitest";
import { CHALLENGE_DAYS, challengeDays } from "../lib/reto";
import type { RoutineEntry } from "../lib/types";

const entry = (overrides: Partial<RoutineEntry> = {}): RoutineEntry => ({
  childId: "c1",
  date: "2026-12-31",
  itemKey: "act:torre-vasos",
  slot: "manana",
  activityId: "torre-vasos",
  completed: true,
  ...overrides,
});

describe("reto 7 días", () => {
  it("devuelve 0 si el reto no ha empezado", () => {
    expect(challengeDays([entry()], "c1", null)).toBe(0);
  });

  it("cuenta 1 día por fecha aunque complete varias dinámicas el mismo día", () => {
    const routines = [
      entry({ date: "2026-12-31", itemKey: "act:torre-vasos", activityId: "torre-vasos" }),
      entry({ date: "2026-12-31", itemKey: "act:manitos", activityId: "manitos" }),
      entry({ date: "2026-12-31", itemKey: "act:mural", activityId: "mural" }),
    ];
    expect(challengeDays(routines, "c1", "2026-12-31")).toBe(1);
  });

  it("ignora hábitos (activityId null), pendientes y fechas anteriores al inicio", () => {
    const routines = [
      entry({ date: "2026-12-30", activityId: "torre-vasos" }), // antes del inicio
      entry({ date: "2026-12-31", itemKey: "habit:dientes-am", activityId: null }), // hábito
      entry({ date: "2027-01-01", completed: false }), // no completada
      entry({ date: "2027-01-02", activityId: "manitos" }), // válida
    ];
    expect(challengeDays(routines, "c1", "2026-12-31")).toBe(1);
  });

  it("no pierde avance si falta uno o varios días entre medio", () => {
    const routines = [
      entry({ date: "2026-12-31" }),
      entry({ date: "2027-01-03" }), // faltó 1 y 2 de enero
      entry({ date: "2027-01-07" }), // faltó 4, 5 y 6 de enero
    ];
    expect(challengeDays(routines, "c1", "2026-12-31")).toBe(3);
  });

  it("separa el avance por cada hijo", () => {
    const routines = [
      entry({ childId: "c1", date: "2026-12-31" }),
      entry({ childId: "c1", date: "2027-01-01" }),
      entry({ childId: "c2", date: "2026-12-31" }),
    ];
    expect(challengeDays(routines, "c1", "2026-12-31")).toBe(2);
    expect(challengeDays(routines, "c2", "2026-12-31")).toBe(1);
  });

  it("tiene tope en 7 días aunque haya completado más fechas", () => {
    const dates = ["2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"];
    const routines = dates.map((date) => entry({ date }));
    expect(challengeDays(routines, "c1", "2026-12-25")).toBe(CHALLENGE_DAYS);
  });
});
