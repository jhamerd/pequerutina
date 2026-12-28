"use client";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { BOOK } from "@/lib/i18n/libro";
import { useI18n } from "./LangProvider";

export function LegalLinks() {
  const { t, lang } = useI18n();
  return (
    <p className="flex flex-wrap justify-center gap-4 text-xs text-muted">
      <Link className="underline" href="/terminos">{t.terms}</Link>
      <Link className="underline" href="/privacidad">{t.privacy}</Link>
      <Link className="flex items-center gap-1 font-bold underline" href="/libro-de-reclamaciones"><BookOpen size={14} aria-hidden />{BOOK[lang].title}</Link>
    </p>
  );
}
