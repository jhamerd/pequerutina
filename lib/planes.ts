/** Oferta aprobada. El servidor cobra SIEMPRE con estos valores, nunca con lo que mande el navegador. */
export const PLANS = {
  mensual: { amount: 14.9, months: 1 },
  anual: { amount: 99, months: 12 },
} as const;
export type PlanId = keyof typeof PLANS;
export const CURRENCY = "PEN";
export const TRIAL_DAYS = 7;
export const isPlan = (v: unknown): v is PlanId => typeof v === "string" && Object.hasOwn(PLANS, v);

/** Dinámicas del plan gratis: alcanzan para cada edad de 1 a 7 años. El resto es Premium. */
export const FREE_IDS = [
  "animales-sonidos", "baile-pausa", "camino-cinta", "cancion-nueva", "cuento-senala", "instrumentos-cocina",
  "manitos", "meter-sacar", "mural", "pelota-medias", "titeres-media", "torre-vasos",
];

/** Premium de regalo (invitación o administrador). */
export const isGifted = (until: string | null | undefined, now = Date.now()) => !!until && Date.parse(until) > now;

export interface Subscription { plan: PlanId; status: string; paidUntil: string | null }

/** Igual que la función is_premium de la base de datos, que es la que manda. */
export const isPremium = (s: Subscription | null | undefined, now = Date.now()) =>
  !!s && (s.status === "authorized" || (!!s.paidUntil && Date.parse(s.paidUntil) > now));
