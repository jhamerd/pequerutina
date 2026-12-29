/** Cuándo toca avisar. Funciones puras: se prueban sin red ni base de datos. */
export interface Sub {
  endpoint: string; user_id: string; p256dh: string; auth: string; lang: string; tz: string;
  routine_hour: number | null; game_hour: number | null;
  last_routine: string | null; last_game: string | null; seen_at: string;
}
export type Kind = "routine" | "game" | "summary";

/** Horas permitidas: de noche no se avisa. */
export const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7:00 a 21:00
/** Si un aviso no pudo salir a su hora, se intenta hasta 2 horas después; más tarde ya no. */
const WINDOW = 2;
/** Tras estos días sin abrir la app, solo llega el resumen del domingo. */
const QUIET_DAYS = 7;

export function localNow(now: Date, tz: string) {
  const parts = (zone: string) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short",
  }).formatToParts(now).map((p) => [p.type, p.value]));
  let p;
  try { p = parts(tz); } catch { p = parts("America/Lima"); }
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), sunday: p.weekday === "Sun" };
}

/** Qué avisos tocan ahora para un dispositivo. Como máximo uno de rutina y uno de juego por día. */
export function due(s: Sub, now: Date): { kind: Kind; date: string }[] {
  const { date, hour, sunday } = localNow(now, s.tz);
  const inTime = (h: number | null) => h !== null && hour >= h && hour < h + WINDOW && hour <= 22;
  const quiet = now.getTime() - Date.parse(s.seen_at) > QUIET_DAYS * 86_400_000;
  const out: { kind: Kind; date: string }[] = [];
  if (quiet) {
    if (sunday && inTime(s.game_hour ?? s.routine_hour) && s.last_game !== date) out.push({ kind: "summary", date });
    return out;
  }
  if (inTime(s.routine_hour) && s.last_routine !== date) out.push({ kind: "routine", date });
  if (inTime(s.game_hour) && s.last_game !== date) out.push({ kind: sunday ? "summary" : "game", date });
  return out;
}

/** Solo servicios de avisos conocidos: el servidor no debe llamar a cualquier dirección que alguien guarde. */
export function isPushEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && ["fcm.googleapis.com", ".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"]
      .some((h) => (h.startsWith(".") ? u.hostname.endsWith(h) : u.hostname === h));
  } catch { return false; }
}
