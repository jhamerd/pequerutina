import { supabase } from "../store/supabase";

export interface Prefs { routine_hour: number | null; game_hour: number | null }
export type Support = "ok" | "install" | "no";

/** En iPhone los avisos solo funcionan con la app agregada a la pantalla de inicio. */
export function support(): Support {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  if (ios && !installed) return "install";
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window ? "ok" : "no";
}

const registration = async () => (await navigator.serviceWorker.getRegistration()) ?? null;
export async function currentSubscription() {
  return (await (await registration())?.pushManager.getSubscription()) ?? null;
}

/** Preferencias guardadas de este dispositivo; null si no tiene avisos activos. */
export async function readPrefs(): Promise<Prefs | null> {
  const sub = await currentSubscription();
  if (!sub) return null;
  const { data, error } = await supabase!.from("push_subscriptions").select("routine_hour,game_hour").eq("endpoint", sub.endpoint).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

const keyBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function enable(userId: string, lang: string, prefs: Prefs): Promise<"ok" | "denied"> {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const reg = await registration();
  if (!reg) throw new Error("sw");
  // Siempre una suscripción nueva: la anterior pudo quedar a nombre de otra cuenta en este celular
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const res = await fetch("/api/avisos/clave");
  if (!res.ok) throw new Error("key");
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes((await res.json()).key) });
  await save(userId, lang, prefs, sub);
  return "ok";
}

export async function save(userId: string, lang: string, prefs: Prefs, known?: PushSubscription) {
  const sub = known ?? (await currentSubscription());
  if (!sub) throw new Error("sub");
  const { keys } = sub.toJSON();
  const { error } = await supabase!.from("push_subscriptions").upsert({
    endpoint: sub.endpoint, user_id: userId, p256dh: keys!.p256dh, auth: keys!.auth, lang,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima", seen_at: new Date().toISOString(), ...prefs,
  });
  if (error) throw new Error(error.message);
}

export async function disable() {
  const sub = await currentSubscription();
  if (!sub) return;
  await supabase!.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}

/** Al abrir la app: así los avisos no se apagan por falta de uso. */
export async function touch() {
  const sub = await currentSubscription();
  if (sub) await supabase!.from("push_subscriptions").update({ seen_at: new Date().toISOString() }).eq("endpoint", sub.endpoint);
}

export async function sendTest(): Promise<number> {
  const token = (await supabase!.auth.getSession()).data.session?.access_token;
  const res = await fetch("/api/avisos/prueba", { method: "POST", headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("test");
  return (await res.json()).sent;
}
