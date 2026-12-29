import type { Data } from "./types";

/** Quita a un niño junto con todo su historial. */
export const withoutChild = <T extends Data>(d: T, id: string): T => ({
  ...d,
  children: d.children.filter((c) => c.id !== id),
  routines: d.routines.filter((x) => x.childId !== id),
  ratings: d.ratings.filter((x) => x.childId !== id),
  notes: d.notes.filter((x) => x.childId !== id),
  ...(d.milestones && { milestones: d.milestones.filter((x) => x.childId !== id) }),
});
