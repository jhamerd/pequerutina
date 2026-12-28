import { config, currentRow, mp, sync, userFrom } from "@/lib/pagos/servidor";

export async function POST(req: Request) {
  const c = config();
  if (!c) return Response.json({ error: "payments_off" }, { status: 503 });
  const user = await userFrom(req, c);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const row = await currentRow(c, user.id);
    if (row && row.status !== "cancelled") {
      await mp(c.token, `/preapproval/${row.mp_preapproval_id}`, "PUT", { status: "cancelled" });
      await sync(c, row.mp_preapproval_id);
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "payment_provider" }, { status: 502 });
  }
}
