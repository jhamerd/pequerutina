import type { Activity, Child, Data, Note, RatingLog, RoutineEntry } from "../types";

/** Todo lo que la interfaz necesita persistir. Dos implementaciones: demo (navegador) y Supabase. */
export interface Repo {
  load(): Promise<Data & { activities: Activity[] }>;
  saveChild(c: Child): Promise<void>;
  deleteChild(id: string): Promise<void>;
  saveRoutine(e: RoutineEntry): Promise<void>;
  saveRating(r: RatingLog): Promise<void>;
  saveNote(n: Note): Promise<void>; // crea o edita
  deleteNote(id: string): Promise<void>;
}
