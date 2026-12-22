import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { favorites, search } from "@/lib/search";
import { weekSummary } from "@/lib/summary";
import type { RoutineEntry } from "@/lib/types";

const ids = (l: typeof ACTIVITIES) => l.map((a) => a.id);

describe("búsqueda", () => {
  it("ignora tildes y mayúsculas, y busca en materiales", () => {
    expect(ids(search(ACTIVITIES, "TÍTERES", null, null))).toContain("titeres-media");
    expect(ids(search(ACTIVITIES, "titeres", null, null))).toContain("titeres-media");
    expect(search(ACTIVITIES, "cojines", null, null).length).toBeGreaterThan(0);
  });
  it("combina área y favoritas", () => {
    const fav = favorites([
      { childId: "c1", date: "2026-12-01", activityId: "mural", rating: "encanto" },
      { childId: "c1", date: "2026-12-01", activityId: "mimica", rating: "encanto" },
      { childId: "c1", date: "2026-12-05", activityId: "mimica", rating: "normal" },
    ], "c1");
    expect(ids(search(ACTIVITIES, "", "creatividad", fav))).toEqual(["mural"]);
    expect(fav.has("mimica")).toBe(false);
  });
});

it("el resumen cuenta solo los últimos 7 días del niño", () => {
  const e = (date: string, activityId: string | null, childId = "c1", completed = true): RoutineEntry =>
    ({ childId, date, itemKey: activityId ?? "habit:x", slot: "tarde", activityId, completed });
  const r = weekSummary([e("2026-12-22", "mural"), e("2026-12-16", null), e("2026-12-15", "mural"),
    e("2026-12-22", null, "c2"), e("2026-12-21", "mural", "c1", false)], ACTIVITIES, "c1", "2026-12-22");
  expect([r.days, r.games, r.habits, r.skills.creatividad]).toEqual([2, 1, 1, 1]);
});
