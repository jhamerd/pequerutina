import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";
import { journalText, makeBackup, parseBackup } from "@/lib/backup";
import type { Data } from "@/lib/types";

const id = "11111111-1111-4111-8111-111111111111";
const data: Data = {
  children: [{ id, name: "Sol", birthDate: "2023-05-10", gender: "nina", interests: ["arte"], hiddenHabits: ["habit:lectura"], customHabits: [{ key: "habit:custom-1", title: "Orar", slot: "noche" }] }],
  routines: [{ childId: id, date: "2026-12-22", itemKey: "act:mural", slot: "tarde", activityId: "mural", completed: true, planned: true, skipped: null }],
  ratings: [{ childId: id, date: "2026-12-22", activityId: "mural", rating: "encanto" }],
  notes: [{ id: "22222222-2222-4222-8222-222222222222", childId: id, date: "2026-12-21", text: "Saltó\ncon dos pies" }],
};

describe("respaldo", () => {
  it("se descarga y se recupera igual", () => expect(parseBackup(makeBackup(data), ACTIVITIES)).toEqual(data));
  it("rechaza archivos ajenos o alterados", () => {
    for (const bad of ["hola", "{}", "null", makeBackup({ ...data, children: [] }),
      makeBackup({ ...data, children: [{ ...data.children[0], gender: "x" as never }] }),
      makeBackup({ ...data, notes: [null as never] })])
      expect(() => parseBackup(bad, ACTIVITIES)).toThrow(/respaldo/);
  });
  it("omite dinámicas que ya no existen", () => {
    const d = parseBackup(makeBackup({ ...data, ratings: [{ ...data.ratings[0], activityId: "no-existe" }] }), ACTIVITIES);
    expect(d.ratings).toEqual([]);
  });
  it("arma la bitácora en orden", () => {
    expect(journalText(data, data.children[0], ACTIVITIES)).toBe("Bitácora de Sol\n\n2026-12-21  Saltó con dos pies\n2026-12-22  Mural gigante: Le encantó\n");
  });
});
