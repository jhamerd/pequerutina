import { ACTIVITIES } from "../activities";
import { withoutChild } from "../data";
import type { Data } from "../types";
import type { Repo } from "./repo";

const KEY = "pequerutina:v1";
const empty: Data = { children: [], routines: [], ratings: [], notes: [] };

function read(): Data {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return empty; }
}
function write(fn: (d: Data) => Data) { localStorage.setItem(KEY, JSON.stringify(fn(read()))); }

export const localRepo: Repo = {
  async load() { return { ...read(), activities: ACTIVITIES }; },
  async saveChild(c) { write((d) => ({ ...d, children: [...d.children.filter((x) => x.id !== c.id), c] })); },
  async deleteChild(id) { write((d) => withoutChild(d, id)); },
  async saveRoutine(e) {
    write((d) => ({ ...d, routines: [...d.routines.filter((x) => !(x.childId === e.childId && x.date === e.date && x.itemKey === e.itemKey)), e] }));
  },
  async saveRating(r) {
    write((d) => ({ ...d, ratings: [...d.ratings.filter((x) => !(x.childId === r.childId && x.date === r.date && x.activityId === r.activityId)), r] }));
  },
  async saveNote(n) {
    write((d) => ({ ...d, notes: d.notes.some((x) => x.id === n.id) ? d.notes.map((x) => (x.id === n.id ? n : x)) : [n, ...d.notes] }));
  },
  async deleteNote(id) { write((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== id) })); },
  async setMilestone(a, achieved) {
    write((d) => {
      const rest = (d.milestones ?? []).filter((x) => !(x.childId === a.childId && x.milestoneId === a.milestoneId));
      return { ...d, milestones: achieved ? [...rest, a] : rest };
    });
  },
};
