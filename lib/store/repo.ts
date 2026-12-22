import type { Activity, Child, Data, Note, RatingLog, RoutineEntry } from "../types";

/** Todo lo que la interfaz necesita persistir. Dos implementaciones: demo (navegador) y Supabase. */
export interface Repo {
  load(): Promise<Data & { activities: Activity[] }>;
  saveChild(c: Child): Promise<void>;
  deleteChild(id: string): Promise<void>;
  saveActivity(a: Activity): Promise<void>;
  deleteActivity(id: string): Promise<void>;
  saveRoutine(e: RoutineEntry): Promise<void>;
  deleteRoutine(childId: string, date: string, itemKey: string): Promise<void>;
  saveRating(r: RatingLog): Promise<void>;
  addNote(n: Note): Promise<void>;
  updateNote(id: string, text: string): Promise<void>;
  deleteNote(id: string): Promise<void>;
}
