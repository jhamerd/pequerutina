import { createClient } from "@supabase/supabase-js";
import { sendCopy } from "@/lib/correo";
import { COMPANY } from "@/lib/empresa";
import { BOOK } from "@/lib/i18n/libro";
import { parseComplaint } from "@/lib/reclamos";

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return Response.json({ error: "off" }, { status: 503 });
  const c = parseComplaint(await req.json().catch(() => null));
  if (!c) return Response.json({ error: "invalid" }, { status: 400 });
  const { data, error } = await createClient(url, key, { auth: { persistSession: false } }).rpc("register_complaint", { d: c });
  if (error) {
    if (error.message.includes("too_many")) return Response.json({ error: "too_many" }, { status: 429 });
    console.error(error.message);
    return Response.json({ error: "failed" }, { status: 502 });
  }
  const { code, date, dueDate } = data as { code: string; date: string; dueDate: string };
  const t = BOOK[c.lang as keyof typeof BOOK];
  const lines = [
    `${t.sheet} ${t.number} ${code}`, `${t.date}: ${date}`,
    [COMPANY.name, `RUC ${COMPANY.ruc}`, COMPANY.address].filter(Boolean).join(" · "), "",
    t.s1, `${t.name}: ${c.name}`, `${c.docType}: ${c.docNumber}`, `${t.address}: ${c.address}`, `${t.phone}: ${c.phone}`, `${t.email}: ${c.email}`,
    ...(c.guardian ? [`${t.guardian}: ${c.guardian}`] : []), "",
    t.s2, `${c.goodType === "producto" ? t.product : t.service}: ${c.description}`, ...(c.amount ? [`${t.amount}: ${c.amount}`] : []), "",
    t.s3, c.kind === "reclamo" ? t.claim : t.complaint, `${t.detail}: ${c.detail}`, `${t.request}: ${c.request}`, "",
    t.s4, `${t.pending} ${dueDate}`, "", t.legal, t.deadline,
  ];
  const emailed = await sendCopy(c.email, `${t.title} ${code} · PequeRutina`, lines.join("\n"));
  return Response.json({ code, date, dueDate, emailed });
}
