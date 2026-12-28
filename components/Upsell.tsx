"use client";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useI18n } from "./LangProvider";

export function Upsell() {
  const { t } = useI18n();
  return (
    <p className="my-3 flex items-center gap-2 rounded-2xl border border-dashed border-peach p-3 text-sm">
      <Lock size={16} aria-hidden className="shrink-0" />
      <span className="flex-1">{t.pay.teaser}</span>
      <Link href="/premium" className="font-bold underline">{t.pay.see}</Link>
    </p>
  );
}
