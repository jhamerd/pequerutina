import { db, pushConfig } from "@/lib/avisos/servidor";

export const dynamic = "force-dynamic";

/** La clave pública que el navegador necesita para suscribirse. */
export async function GET() {
  const c = db();
  if (!c) return Response.json({ error: "off" }, { status: 503 });
  try {
    return Response.json({ key: (await pushConfig(c)).vapid.publicKey });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "off" }, { status: 503 });
  }
}
