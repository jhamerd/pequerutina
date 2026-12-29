"use client";
import { useEffect, useState } from "react";
import { referralLink } from "@/lib/invitacion";
import { share } from "@/lib/compartir";
import { supabase } from "@/lib/store/supabase";
import { useI18n } from "./LangProvider";

export interface Referral { code: string; days: number; joined: number; rewarded: number }
export function useReferral() {
  const [info, setInfo] = useState<Referral | null>(null);
  useEffect(() => { supabase?.rpc("my_referral").then(({ data }) => setInfo(data as Referral | null)); }, []);
  return info;
}

export function InviteFamily() {
  const { t } = useI18n();
  const info = useReferral();
  const [msg, setMsg] = useState("");
  if (!info || !info.days) return null;
  const send = async () => {
    const result = await share(t.referral.message(referralLink(info.code)));
    setMsg(result === "copied" ? t.share.copied : result === "failed" ? referralLink(info.code) : "");
  };
  return (
    <section className="mb-5 space-y-2 rounded-3xl border border-line bg-card p-4">
      <h2 className="text-lg font-extrabold">{t.referral.title}</h2>
      <p className="text-sm">{t.referral.intro(info.days)}</p>
      <button type="button" onClick={send} className="min-h-12 w-full rounded-full bg-night font-extrabold text-white">{t.referral.button}</button>
      {info.joined > 0 && <p className="text-sm font-bold">{t.referral.status(info.joined, info.rewarded)}</p>}
      {msg && <p role="status" className="break-all text-sm">{msg}</p>}
    </section>
  );
}
