import { createClient } from "@supabase/supabase-js";

/**
 * Fase 2: generación de dinámicas con IA (OpenAI / Gemini). Aún NO llama a ningún modelo.
 * Exige sesión desde ya para que nadie anónimo consuma tu clave cuando se active.
 * Al implementarlo: validar la respuesta del modelo (edad, materiales, seguridad),
 * limitar peticiones por usuario e insertar en `activities` con owner_id = user.id.
 */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!url || !key || !token) return Response.json({ error: "No autorizado" }, { status: 401 });
  const { data } = await createClient(url, key).auth.getUser(token);
  if (!data.user) return Response.json({ error: "No autorizado" }, { status: 401 });
  return Response.json({ error: "Generación con IA disponible en la Fase 2" }, { status: 501 });
}
