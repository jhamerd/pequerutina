import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { CURRENCY, isPlan, PLANS } from "../planes";

export interface Preapproval {
  id: string; status: string; external_reference?: string; next_payment_date?: string; init_point?: string;
  auto_recurring?: { transaction_amount?: number; currency_id?: string };
}
export interface Row { user_id: string; mp_preapproval_id: string; plan: string; status: string; paid_until: string | null }

/** null si falta alguna variable: los cobros quedan desactivados. */
export function config() {
  const { MP_ACCESS_TOKEN: token, SUPABASE_SECRET_KEY: secret, APP_URL: appUrl, NEXT_PUBLIC_SUPABASE_URL: url } = process.env;
  return token && secret && appUrl && url ? { token, appUrl, db: createClient(url, secret, { auth: { persistSession: false } }) } : null;
}
export type Config = NonNullable<ReturnType<typeof config>>;

export async function mp(token: string, path: string, method = "GET", body?: object): Promise<Preapproval> {
  const res = await fetch(`https://api.mercadopago.com${path}`, {
    method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: body && JSON.stringify(body), cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

export async function userFrom(req: Request, c: Config) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  return token ? (await c.db.auth.getUser(token)).data.user : null;
}

export async function currentRow(c: Config, userId: string): Promise<Row | null> {
  const { data, error } = await c.db.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Decide qué guardar a partir de lo que dice Mercado Pago (nunca de lo que diga el navegador).
 * null = no cambiar nada.
 */
export function nextRow(p: Preapproval, prev: Row | null, userId: string, plan: string): Row | null {
  if (!isPlan(plan) || !["pending", "authorized", "paused", "cancelled"].includes(p.status)) return null;
  const same = prev?.mp_preapproval_id === p.id;
  // Un intento viejo o a medias no puede pisar una suscripción activa
  if (prev && !same && prev.status === "authorized" && p.status !== "authorized") return null;
  const paid = p.auto_recurring?.transaction_amount === PLANS[plan].amount && p.auto_recurring?.currency_id === CURRENCY;
  if (p.status === "authorized" && !paid) return null;
  return {
    user_id: userId, mp_preapproval_id: p.id, plan, status: p.status,
    // Solo un cobro autorizado extiende el acceso; al cancelar se respeta lo que ya tenía
    paid_until: p.status === "authorized" && p.next_payment_date ? p.next_payment_date : (prev?.paid_until ?? null),
  };
}

/** Relee la suscripción en Mercado Pago y la guarda. */
export async function sync(c: Config, preapprovalId: string) {
  const p = await mp(c.token, `/preapproval/${encodeURIComponent(preapprovalId)}`);
  const [userId, plan] = (p.external_reference ?? "").split(":");
  if (!userId || !plan) return;
  const row = nextRow(p, await currentRow(c, userId), userId, plan);
  if (!row) return;
  const { error } = await c.db.from("subscriptions").upsert({ ...row, updated_at: new Date().toISOString() });
  // 23503: la cuenta ya no existe; no hay nada que guardar
  if (error && error.code !== "23503") throw new Error(error.message);
}

/** Firma x-signature de Mercado Pago: HMAC de "id:…;request-id:…;ts:…;" */
export function validSignature(secret: string, header: string | null, requestId: string | null, dataId: string): boolean {
  const parts = new Map((header ?? "").split(",").map((x) => x.trim().split("=", 2) as [string, string]));
  const ts = parts.get("ts"), v1 = parts.get("v1");
  if (!ts || !v1) return false;
  const manifest = `id:${dataId.toLowerCase()};${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  return v1.length === expected.length && timingSafeEqual(Buffer.from(v1), Buffer.from(expected));
}
