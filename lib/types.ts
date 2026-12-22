export type Interest = "arte" | "movimiento" | "musica" | "cuentos" | "bloques";
export type Gender = "nina" | "nino" | "sin_especificar";
export type Skill = "motricidad_fina" | "motricidad_gruesa" | "lenguaje" | "autonomia" | "creatividad";
export type Energy = "activa" | "tranquila";
export type Slot = "manana" | "tarde" | "noche";
export type Rating = "encanto" | "normal" | "repetir";

export interface Child { id: string; name: string; birthDate: string; gender: Gender; interests: Interest[] }

export interface Activity {
  id: string; title: string; skill: Skill; goal: string; interests: Interest[];
  minMonths: number; maxMonths: number; duration: 10 | 20 | 30; energy: Energy;
  materials: string[]; steps: string[]; safety?: string; custom?: boolean;
}

export interface RoutineEntry { childId: string; date: string; itemKey: string; slot: Slot; activityId: string | null; completed: boolean }
export interface RatingLog { childId: string; date: string; activityId: string; rating: Rating }
export interface Note { id: string; childId: string; date: string; text: string }

export interface Data { children: Child[]; routines: RoutineEntry[]; ratings: RatingLog[]; notes: Note[] }
export interface Filters { time: 10 | 20 | 30 | null; energy: Energy | null; materials: string[] | null }
export interface CustomHabit { id: string; slot: Slot; title: string }
export interface HabitPrefs { hidden: string[]; custom: CustomHabit[] }
