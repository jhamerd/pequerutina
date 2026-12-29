import { due, type Sub } from "@/lib/avisos/reglas";
import { db, family, message, pushConfig, sameSecret, send } from "@/lib/avisos/servidor";

export const maxDuration = 60;

/** Lo llama el reloj de la base de datos cada 15 minutos (supabase/migracion-etapa15.sql). */
export async function POST(req: Request) {
  const c = db();
  if (!c) return Response.json({ error: "off" }, { status: 503 });
  try {
    const { vapid, cronSecret } = await pushConfig(c);
    if (!sameSecret(req.headers.get("x-cron-secret"), cronSecret)) return Response.json({ error: "unauthorized" }, { status: 401 });

    const now = new Date();
    let sent = 0;
    // Páginas ordenadas: Supabase corta cada respuesta en 1000 filas
    for (let from = 0; ; from += 500) {
      const { data, error } = await c.from("push_subscriptions").select("*").order("endpoint").range(from, from + 499);
      if (error) throw new Error(error.message);
      if (!data?.length) break;
      for (const s of data as Sub[]) {
        for (const { kind, date } of due(s, now)) {
          const column = kind === "routine" ? "last_routine" : "last_game";
          // Primero se marca: si el reloj llama dos veces, el aviso sale una sola
          const { data: mine, error: claim } = await c.from("push_subscriptions").update({ [column]: date })
            .eq("endpoint", s.endpoint).or(`${column}.is.null,${column}.neq.${date}`).select("endpoint");
          if (claim) throw new Error(claim.message);
          if (!mine?.length) continue;
          const f = await family(c, s, now);
          // Si hoy ya jugaron, no se insiste
          if (!f || (kind === "game" && f.playedToday)) continue;
          if (await send(c, s, vapid, message(s.lang, kind, f.name, f.weekGames))) sent++;
        }
      }
    }
    return Response.json({ sent });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "server" }, { status: 500 });
  }
}
