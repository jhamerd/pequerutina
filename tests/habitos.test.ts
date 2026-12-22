import { describe, expect, it } from "vitest";
import { habitOptions, habitsFor } from "@/lib/habits";

const titles = (m: number, extra = {}) => habitsFor(m, extra).map((h) => h.title);

describe("hábitos", () => {
  it("el texto crece con el niño, sin quitar la supervisión del cepillado", () => {
    expect(titles(36)).toContain("Cepillarse los dientes (con ayuda)");
    expect(titles(60)).toContain("Cepillarse los dientes (con supervisión)");
    expect(titles(60)).toContain("Vestirse solo");
  });
  it("oculta los desactivados y suma los de la familia", () => {
    const child = { hiddenHabits: ["habit:lectura"], customHabits: [{ key: "habit:custom-1", title: "Orar en familia", slot: "noche" as const }] };
    expect(titles(36, child)).not.toContain("Cuento o lectura antes de dormir");
    expect(titles(36, child)).toContain("Orar en familia");
    expect(habitOptions(36, child).some((h) => h.key === "habit:lectura")).toBe(true);
  });
});
