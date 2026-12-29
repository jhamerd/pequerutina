import { timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { DICT, isLang } from "../i18n";
import { isPushEndpoint, localNow, type Kind, type Sub } from "./reglas";

/** Usa las variables que ya existen para el resto del servidor. */
export function db(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SECRET_KEY;
  return url && secret ? createClient(url, secret, { auth: { persistSession: false } }) : null;
}

async function readConfig(c: SupabaseClient) {
  const { data, error } = await c.from("push_config").select("key,value");
  if (error) throw new Error(error.message);
  return Object.fromEntries((data as { key: string; value: string }[]).map((r) => [r.key, r.value]));
}

/**
 * Las claves de envío se crean solas la primera vez y quedan en una tabla que
 * solo puede leer el servidor: no hay que copiarlas a ningún lado.
 */
export async function pushConfig(c: SupabaseClient) {
  let cfg = await readConfig(c);
  if (!cfg.vapid) {
    // Si dos peticiones llegan a la vez, gana la primera y ambas leen la misma clave
    const { error } = await c.from("push_config").upsert({ key: "vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }, { onConflict: "key", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    cfg = await readConfig(c);
  }
  return { vapid: JSON.parse(cfg.vapid) as { publicKey: string; privateKey: string }, cronSecret: cfg.cron_secret ?? "" };
}

export function sameSecret(given: string | null, expected: string): boolean {
  const a = Buffer.from(given ?? ""), b = Buffer.from(expected);
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/** Texto de cada aviso, en el idioma del dispositivo y con el nombre del peque. */
export function message(lang: string, kind: Kind | "test", name: string, games = 0) {
  const t = DICT[isLang(lang) ? lang : "es"].avisos.push;
  const body = kind === "summary" ? t.summary(name, games) : t[kind](name);
  return { title: "PequeRutina", body, url: kind === "routine" ? "/rutina" : kind === "summary" ? "/avance" : "/hoy", tag: kind };
}

/** Envía un aviso. Si el dispositivo ya no existe, borra su registro. */
export async function send(c: SupabaseClient, s: Sub, vapid: { publicKey: string; privateKey: string }, payload: object): Promise<boolean> {
  if (!isPushEndpoint(s.endpoint)) return false;
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
      TTL: 3600, timeout: 8000, vapidDetails: { subject: "mailto:pequerutina@gmail.com", ...vapid },
    });
    return true;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) await c.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
    else console.error("aviso", status ?? (e as Error).message);
    return false;
  }
}

/** Nombre del primer peque de la cuenta y lo que jugaron. */
export async function family(c: SupabaseClient, s: Sub, now: Date) {
  const { data: kids, error } = await c.from("children").select("id,name").eq("user_id", s.user_id).order("created_at");
  if (error) throw new Error(error.message);
  if (!kids?.length) return null;
  const today = localNow(now, s.tz).date;
  const from = new Date(Date.parse(`${today}T12:00:00Z`) - 6 * 86_400_000).toISOString().slice(0, 10);
  const { data: done, error: e2 } = await c.from("daily_routines").select("routine_date,activity_id")
    .in("child_id", kids.map((k) => k.id)).eq("completed", true).gte("routine_date", from).not("activity_id", "is", null);
  if (e2) throw new Error(e2.message);
  return { name: kids[0].name as string, weekGames: done?.length ?? 0, playedToday: !!done?.some((d) => d.routine_date === today) };
}
