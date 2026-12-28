import { CURRENCY, isPlan, PLANS, TRIAL_DAYS } from "@/lib/planes";
import { config, currentRow, mp, userFrom } from "@/lib/pagos/servidor";

export async function POST(req: Request) {
  const c = config();
  if (!c) return Response.json({ error: "payments_off" }, { status: 503 });
  const user = await userFrom(req, c);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { plan, email } = await req.json().catch(() => ({}));
  if (!isPlan(plan) || typeof email !== "string" || !email.includes("@") || email.length > 200) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const prev = await currentRow(c, user.id);
    if (prev?.status === "authorized") return Response.json({ error: "already_active" }, { status: 409 });
    // Se descarta un intento anterior sin pagar, para que no queden dos cobros
    if (prev?.status === "pending" || prev?.status === "paused") await mp(c.token, `/preapproval/${prev.mp_preapproval_id}`, "PUT", { status: "cancelled" }).catch(() => {});
    const p = await mp(c.token, "/preapproval", "POST", {
      reason: `PequeRutina Premium ${plan}`,
      external_reference: `${user.id}:${plan}`,
      payer_email: email,
      back_url: `${c.appUrl}/premium`,
      status: "pending",
      auto_recurring: {
        frequency: PLANS[plan].months, frequency_type: "months", transaction_amount: PLANS[plan].amount, currency_id: CURRENCY,
        // Prueba gratis solo la primera vez
        ...(prev?.paid_until ? {} : { free_trial: { frequency: TRIAL_DAYS, frequency_type: "days" } }),
      },
    });
    const { error } = await c.db.from("subscriptions").upsert({
      user_id: user.id, mp_preapproval_id: p.id, plan, status: "pending", paid_until: prev?.paid_until ?? null, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return Response.json({ url: p.init_point });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "payment_provider" }, { status: 502 });
  }
}
