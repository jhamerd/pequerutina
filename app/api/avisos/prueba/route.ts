import type { Sub } from "@/lib/avisos/reglas";
import { db, family, message, pushConfig, send } from "@/lib/avisos/servidor";

/** "Enviar un aviso de prueba": solo a los dispositivos de quien lo pide. */
export async function POST(req: Request) {
  const c = db();
  if (!c) return Response.json({ error: "off" }, { status: 503 });
  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    const user = token ? (await c.auth.getUser(token)).data.user : null;
    if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
    const { vapid } = await pushConfig(c);
    const { data, error } = await c.from("push_subscriptions").select("*").eq("user_id", user.id).limit(5);
    if (error) throw new Error(error.message);
    let sent = 0;
    for (const s of (data ?? []) as Sub[]) {
      const f = await family(c, s, new Date());
      if (await send(c, s, vapid, message(s.lang, "test", f?.name ?? ""))) sent++;
    }
    return Response.json({ sent });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "server" }, { status: 500 });
  }
}
