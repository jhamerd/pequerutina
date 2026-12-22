import { ACTIVITIES } from "../activities";
import type { Activity, Data } from "../types";
import type { Repo } from "./repo";

const KEY = "pequerutina:v1";
type Stored = Data & { customActivities?: Activity[] };
const empty: Stored = { children: [], routines: [], ratings: [], notes: [], customActivities: [] };

function read(): Stored {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return empty; }
}
function write(fn: (d: Stored) => Stored) { localStorage.setItem(KEY, JSON.stringify(fn(read()))); }

export const localRepo: Repo = {
  async load() {
    const { customActivities = [], ...data } = read();
    return { ...data, activities: [...ACTIVITIES, ...customActivities.map((a) => ({ ...a, custom: true }))] };
  },
  async saveChild(c) { write((d) => ({ ...d, children: [...d.children.filter((x) => x.id !== c.id), c] })); },
  async deleteChild(id) {
    write((d) => ({
      ...d,
      children: d.children.filter((c) => c.id !== id), routines: d.routines.filter((x) => x.childId !== id),
      ratings: d.ratings.filter((x) => x.childId !== id), notes: d.notes.filter((x) => x.childId !== id),
    }));
  },
  async saveActivity(a) {
    const next: Activity = { ...a, custom: true };
    write((d) => ({ ...d, customActivities: [...(d.customActivities ?? []).filter((x) => x.id !== a.id), next] }));
  },
  async deleteActivity(id) {
    write((d) => ({
      ...d,
      customActivities: (d.customActivities ?? []).filter((a) => a.id !== id),
      routines: d.routines.filter((r) => r.activityId !== id),
      ratings: d.ratings.filter((r) => r.activityId !== id),
    }));
  },
  async saveRoutine(e) {
    write((d) => ({ ...d, routines: [...d.routines.filter((x) => !(x.childId === e.childId && x.date === e.date && x.itemKey === e.itemKey)), e] }));
  },
  async deleteRoutine(childId, date, itemKey) {
    write((d) => ({ ...d, routines: d.routines.filter((x) => !(x.childId === childId && x.date === date && x.itemKey === itemKey)) }));
  },
  async saveRating(r) {
    write((d) => ({ ...d, ratings: [...d.ratings.filter((x) => !(x.childId === r.childId && x.date === r.date && x.activityId === r.activityId)), r] }));
  },
  async addNote(n) { write((d) => ({ ...d, notes: [n, ...d.notes] })); },
  async updateNote(id, text) { write((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, text } : n)) })); },
  async deleteNote(id) { write((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })); },
};
