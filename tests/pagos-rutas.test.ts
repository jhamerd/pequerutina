// Las rutas de cobro contra un Supabase y un Mercado Pago simulados.
import { createHmac } from "node:crypto";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { POST as aviso } from "@/app/api/pagos/aviso/route";
import { POST as cancelar } from "@/app/api/pagos/cancelar/route";
import { POST as crear } from "@/app/api/pagos/crear/route";

let row: Record<string, unknown> | null = null;
let pre: Record<string, any> = {};
let sent: any;

vi.stubGlobal("fetch", async (input: any, init?: any) => {
  const url = String(input.url ?? input), method = init?.method ?? "GET";
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  if (url.includes("/auth/v1/user")) return json({ id: "u1", email: "a@b.pe" });
  if (url.includes("/rest/v1/subscriptions")) {
    if (method === "POST") { row = JSON.parse(init.body); return json([], 201); }
    return json(row ? [row] : []);
  }
  if (url.startsWith("https://api.mercadopago.com/preapproval")) {
    if (method === "POST") { sent = JSON.parse(init.body); pre = { ...sent, id: "p1", init_point: "https://mp/pagar" }; }
    if (method === "PUT") pre = { ...pre, ...JSON.parse(init.body) };
    return json(pre);
  }
  throw new Error(`sin simular: ${url}`);
});
const env = { MP_ACCESS_TOKEN: "t", MP_WEBHOOK_SECRET: "w", SUPABASE_SECRET_KEY: "s", APP_URL: "https://app.pe", NEXT_PUBLIC_SUPABASE_URL: "http://sb.test" };
beforeEach(() => Object.entries(env).forEach(([k, v]) => vi.stubEnv(k, v)));
afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const req = (body: object, headers: Record<string, string> = { authorization: "Bearer x" }, url = "http://app/api") =>
  new Request(url, { method: "POST", headers, body: JSON.stringify(body) });
const notify = (secret = "w") => aviso(req({ type: "subscription_preapproval" },
  { "x-request-id": "r", "x-signature": `ts=1,v1=${createHmac("sha256", secret).update("id:p1;request-id:r;ts:1;").digest("hex")}` },
  "http://app/api?data.id=p1&type=subscription_preapproval"));

it("suscribe, activa con el aviso y cancela", async () => {
  // El monto lo pone el servidor aunque el navegador mande otro
  const res = await crear(req({ plan: "anual", email: "pago@b.pe", amount: 1 }));
  expect(await res.json()).toEqual({ url: "https://mp/pagar" });
  expect(sent.auto_recurring).toMatchObject({ transaction_amount: 99, frequency: 12, currency_id: "PEN", free_trial: { frequency: 7 } });
  expect([sent.external_reference, sent.back_url, row!.status]).toEqual(["u1:anual", "https://app.pe/premium", "pending"]);

  pre = { ...pre, status: "authorized", next_payment_date: "2027-01-04T00:00:00Z" };
  expect((await notify("otra")).status).toBe(401);
  expect(row!.status).toBe("pending");
  expect((await notify()).status).toBe(200);
  expect([row!.status, row!.paid_until]).toEqual(["authorized", "2027-01-04T00:00:00Z"]);
  expect((await crear(req({ plan: "mensual", email: "pago@b.pe" }))).status).toBe(409);

  expect((await cancelar(req({}))).status).toBe(200);
  expect([row!.status, row!.paid_until]).toEqual(["cancelled", "2027-01-04T00:00:00Z"]);
  // Quien ya tuvo acceso no repite la prueba gratis
  await crear(req({ plan: "mensual", email: "pago@b.pe" }));
  expect(sent.auto_recurring.free_trial).toBeUndefined();
});

it("rechaza peticiones inválidas y queda apagado sin claves", async () => {
  expect((await crear(req({ plan: "gratis", email: "a@b.pe" }))).status).toBe(400);
  expect((await crear(req({ plan: "anual", email: "a@b.pe" }, {}))).status).toBe(401);
  vi.stubEnv("MP_ACCESS_TOKEN", "");
  expect((await crear(req({ plan: "anual", email: "a@b.pe" }))).status).toBe(503);
});
