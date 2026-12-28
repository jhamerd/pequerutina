export interface Complaint {
  name: string; docType: "DNI" | "CE" | "OTRO"; docNumber: string; address: string; phone: string; email: string; guardian: string;
  goodType: "producto" | "servicio"; amount: string; description: string;
  kind: "reclamo" | "queja"; detail: string; request: string; lang: string;
}

/** Largo máximo de cada campo (la base de datos aplica los mismos límites). */
export const MAX = { name: 120, docNumber: 20, address: 200, phone: 30, email: 200, guardian: 120, amount: 12, description: 500, detail: 3000, request: 1000 } as const;

const REQUIRED = ["name", "docNumber", "address", "phone", "email", "description", "detail", "request"] as const;

/** Devuelve la hoja limpia, o null si algo no es válido. */
export function parseComplaint(body: unknown): Complaint | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, max] of Object.entries(MAX)) {
    const v = b[k] ?? "";
    if (typeof v !== "string" || v.trim().length > max) return null;
    out[k] = v.trim();
  }
  if (REQUIRED.some((k) => !out[k])) return null;
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(out.email)) return null;
  out.amount = out.amount.replace(",", ".");
  if (out.amount && !/^\d{1,8}(\.\d{1,2})?$/.test(out.amount)) return null;
  const { docType, goodType, kind, lang } = b;
  if (docType !== "DNI" && docType !== "CE" && docType !== "OTRO") return null;
  if (goodType !== "producto" && goodType !== "servicio") return null;
  if (kind !== "reclamo" && kind !== "queja") return null;
  return { ...(out as unknown as Complaint), docType, goodType, kind, lang: lang === "pt" || lang === "en" ? lang : "es" };
}
