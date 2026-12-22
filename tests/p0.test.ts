import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { reason, recommend, score } from "@/lib/recommend";
import { dayPlan, percent, planDay, slotByHour } from "@/lib/routine";
import { fetchAll } from "@/lib/store/fetch-all";
import { newId } from "@/lib/id";
import { authError } from "@/lib/auth-errors";
import { withoutChild } from "@/lib/data";
import { newDayFilters, toggleMaterial } from "@/lib/filters";
import type { Child, RatingLog, RoutineEntry } from "@/lib/types";

const child: Child = { id: "c1", name: "Lía", birthDate: "2023-01-15", gender: "nina", interests: [] };
const mural = ACTIVITIES.find((a) => a.id === "mural")!;
const otherArt = ACTIVITIES.filter((a) => a.skill === mural.skill && a.id !== mural.id);
const rating = (date: string, activityId: string, r: RatingLog["rating"]): RatingLog => ({ childId: "c1", date, activityId, rating: r });
const completed = (date: string): RoutineEntry => ({ childId: "c1", date, itemKey: "act:mural", slot: "tarde", activityId: "mural", completed: true });
const s = (ratings: RatingLog[], routines: RoutineEntry[] = [], date = "2026-12-22") => score(mural, child, date, ACTIVITIES, ratings, routines);

describe("sesgo acumulado", () => {
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));
  it("calificar muchas veces la misma dinámica cuenta una sola vez", () => {
    for (const r of ["encanto", "normal"] as const)
      expect(s(days.map((d) => rating(d, "mural", r)))).toBeCloseTo(s([rating(days.at(-1)!, "mural", r)]));
  });
  it("el efecto sobre el área tiene tope", () => {
    for (const r of ["encanto", "normal"] as const)
      expect(Math.abs(s(days.map((d, i) => rating(d, otherArt[i % otherArt.length].id, r))) - s([]))).toBeLessThanOrEqual(2);
  });
  it("manda la calificación más reciente", () => {
    expect(s([rating("2026-12-10", "mural", "encanto"), rating("2026-12-20", "mural", "normal")]))
      .toBeCloseTo(s([rating("2026-12-20", "mural", "normal")]));
  });
});

describe("repetir luego", () => {
  const ask = [rating("2026-12-21", "mural", "repetir")];
  it("no lo castiga por haberse hecho hace poco", () => expect(s(ask, [completed("2026-12-21")]) - s([], [])).toBeCloseTo(8));
  it("deja de empujarlo cuando ya se repitió", () => {
    const again = [completed("2026-12-21"), completed("2026-12-22")];
    expect(s(ask, again, "2026-12-23")).toBeLessThan(s([], [], "2026-12-23"));
  });
});

describe("rutina", () => {
  it("nunca da NaN%", () => { expect(percent(0, 0)).toBe(0); expect(percent(1, 4)).toBe(25); });
  it("asigna franjas estables, y de noche solo una tranquila", () => {
    const picks = [mural, ACTIVITIES.find((a) => a.energy === "activa")!, ACTIVITIES.find((a) => a.id === "rasgado")!];
    const plan = planDay(picks);
    expect(plan.get("rasgado")).toBe("noche");
    expect([plan.get("mural"), plan.get(picks[1].id)]).toEqual(["manana", "tarde"]);
  });
  it("franja por hora", () => expect([slotByHour(8), slotByHour(15), slotByHour(20)]).toEqual(["manana", "tarde", "noche"]));
});

describe("límite de 1000 filas", () => {
  const rows = Array.from({ length: 2345 }, (_, i) => i);
  it.each([1000, 500])("trae todo aunque el servidor corte en %i", async (cap) => {
    const got = await fetchAll(async (from, to) => ({ data: rows.slice(from, Math.min(to + 1, from + cap)), error: null }));
    expect(got).toEqual(rows);
  });
  it("propaga errores", async () => {
    await expect(fetchAll(async () => ({ data: null, error: { message: "boom" } }))).rejects.toThrow("boom");
  });
});

describe("ids sin HTTPS (probar desde el celular en la red de casa)", () => {
  it("genera UUID v4 sin crypto.randomUUID", () => {
    const original = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    try { expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); }
    finally { Object.defineProperty(crypto, "randomUUID", { value: original, configurable: true }); }
  });
});

describe("resto de P0", () => {
  it("las calificaciones de más de 60 días ya no influyen", () => {
    expect(s([rating("2026-09-01", "mural", "normal"), rating("2026-09-01", otherArt[0].id, "encanto")])).toBeCloseTo(s([]));
  });
  it("desmarcar el último material quita el filtro", () => {
    expect(toggleMaterial(null, "medias")).toEqual(["medias"]);
    expect(toggleMaterial(["medias"], "medias")).toBeNull();
  });
  it("un día nuevo conserva solo los materiales", () => {
    expect(newDayFilters({ time: 10, energy: "activa", materials: ["medias"] })).toEqual({ time: null, energy: null, materials: ["medias"] });
  });
  it("borrar un niño borra su historial", () => {
    const d = { children: [child], routines: [completed("2026-12-21")], ratings: [rating("2026-12-21", "mural", "normal")], notes: [] };
    expect(withoutChild(d, "c1")).toEqual({ children: [], routines: [], ratings: [], notes: [] });
  });
  it("los errores de acceso salen en español", () => {
    expect(authError({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe("Correo o contraseña incorrectos.");
    expect(authError({ message: "Failed to fetch" })).toMatch(/conexión/);
    expect(authError({ message: "Something odd" })).not.toMatch(/odd/);
  });
});

describe("rutina de hoy (etapa 2)", () => {
  const entry = (activityId: string, over: Partial<RoutineEntry>): RoutineEntry =>
    ({ childId: "c1", date: "2026-12-22", itemKey: `act:${activityId}`, slot: "noche", activityId, completed: false, planned: false, ...over });
  it("incluye lo agregado a mano y respeta su franja", () => {
    const plan = dayPlan([mural], [entry("mural", { planned: true }), entry("rasgado", { planned: true, slot: "tarde" })]);
    expect([plan.get("mural"), plan.get("rasgado")]).toEqual(["noche", "tarde"]);
  });
  it("ignora lo quitado o desmarcado", () => expect(dayPlan([], [entry("rasgado", {})]).size).toBe(0));
});

describe("cambiar sugerencia (etapa 3)", () => {
  const none = { time: null, energy: null, materials: null };
  const run = (skipped: string[]) => recommend(ACTIVITIES, child, 43, "2026-12-22", none, [], [], 3, skipped).map((a) => a.id);
  const base = run([]);
  it("reemplaza solo esa tarjeta, en su lugar", () => {
    const next = run([base[1]]);
    expect([next[0], next[2]]).toEqual([base[0], base[2]]);
    expect(base).not.toContain(next[1]);
  });
  it("un segundo cambio no altera el primero y nada descartado vuelve", () => {
    const one = run([base[0]]), two = run([base[0], base[1]]), three = run([base[0], base[1], one[0]]);
    expect(two[0]).toBe(one[0]);
    expect(three[1]).toBe(two[1]);
    expect(three).not.toContain(base[0]);
    expect(three).not.toContain(one[0]);
  });
  it("se queda con menos tarjetas si ya no hay opciones", () => {
    const all = ACTIVITIES.map((a) => a.id);
    expect(run(all)).toEqual([]);
  });
  it("explica por qué se sugiere", () => {
    const fan = { ...child, interests: ["arte" as const] };
    expect(reason(mural, fan, "2026-12-22", [], [])).toBe("Porque le gusta Arte");
    expect(reason(mural, fan, "2026-12-22", [rating("2026-12-21", "mural", "repetir")], [])).toBe("Pediste repetirla");
  });
});
