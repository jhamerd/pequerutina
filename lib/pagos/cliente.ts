import { supabase } from "../store/supabase";

/** Llama a una ruta de cobro con la sesión de la familia. */
export async function payApi(path: "crear" | "cancelar" | "sincronizar", body: object = {}) {
  const token = (await supabase!.auth.getSession()).data.session?.access_token;
  const res = await fetch(`/api/pagos/${path}`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json().catch(() => ({}))) as { url?: string } };
}

/** true si no queda ningún cobro activo. */
export async function cancelSubscription(): Promise<boolean> {
  const { data, error } = await supabase!.from("subscriptions").select("status").maybeSingle();
  if (error) return false;
  if (!data || data.status === "cancelled") return true;
  return (await payApi("cancelar").catch(() => null))?.status === 200;
}
