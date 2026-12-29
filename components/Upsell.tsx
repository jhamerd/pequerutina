"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import { useI18n } from "./LangProvider";

export function Upsell() {
  const { t } = useI18n();
  return (
    <Link href="/premium" className="my-3 flex items-center gap-3 rounded-3xl bg-night p-4 text-sm font-bold text-white transition active:scale-95">
      <Star size={26} fill="currentColor" aria-hidden className="shrink-0 text-sun" />
      <span className="flex-1">{t.pay.teaser}</span>
      <span className="shrink-0 rounded-full bg-sun px-3 py-2 font-extrabold text-night">{t.pay.see}</span>
    </Link>
  );
}
