import type { Interest, Rating, Skill, Slot } from "./types";
export const INTERESTS: Record<Interest, string> = { arte: "Arte", movimiento: "Movimiento", musica: "Música", cuentos: "Cuentos", bloques: "Bloques" };
export const SKILLS: Record<Skill, string> = { motricidad_fina: "Motricidad fina", motricidad_gruesa: "Motricidad gruesa", lenguaje: "Lenguaje", autonomia: "Autonomía", creatividad: "Creatividad" };
export const SLOTS: Record<Slot, string> = { manana: "Mañana", tarde: "Tarde", noche: "Noche" };
export const RATINGS: Record<Rating, string> = { encanto: "Le encantó", normal: "Normal", repetir: "Repetir luego" };
