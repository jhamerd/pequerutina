"use client";
import Link from "next/link";
import { useI18n } from "./LangProvider";

export function LegalLinks() {
  const { t } = useI18n();
  return (
    <p className="flex justify-center gap-4 text-xs text-muted">
      <Link className="underline" href="/terminos">{t.terms}</Link>
      <Link className="underline" href="/privacidad">{t.privacy}</Link>
    </p>
  );
}
