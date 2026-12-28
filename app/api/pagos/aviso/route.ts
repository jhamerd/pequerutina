import { config, sync, validSignature } from "@/lib/pagos/servidor";

/** Webhook de Mercado Pago (evento "Planes y suscripciones"). */
export async function POST(req: Request) {
  const c = config(), secret = process.env.MP_WEBHOOK_SECRET;
  if (!c || !secret) return Response.json({ error: "payments_off" }, { status: 503 });
  const query = new URL(req.url).searchParams;
  const body = await req.json().catch(() => ({}));
  const id = query.get("data.id") ?? "";
  if (!id || !validSignature(secret, req.headers.get("x-signature"), req.headers.get("x-request-id"), id))
    return Response.json({ error: "bad_signature" }, { status: 401 });
  if ((query.get("type") ?? body.type) !== "subscription_preapproval") return Response.json({ ok: true });
  try {
    await sync(c, id);
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "retry" }, { status: 500 }); // Mercado Pago reintenta
  }
}
