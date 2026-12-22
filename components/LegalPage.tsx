"use client";
import Link from "next/link";
import { LEGAL } from "@/lib/i18n/legal";
import { LangSelect, useI18n } from "./LangProvider";

export function LegalPage({ doc }: { doc: "privacy" | "terms" }) {
  const { t, lang } = useI18n();
  const { draft, title, sections } = LEGAL[lang][doc];
  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="rounded-2xl bg-peach/25 p-3 text-sm">{draft}</p>
      {sections.map(([heading, text]) => (
        <section key={heading}>
          <h2 className="font-extrabold">{heading}</h2>
          <p className="text-sm">{text}</p>
        </section>
      ))}
      <LangSelect />
      <Link className="inline-block font-bold underline" href="/hoy">{t.backToApp}</Link>
    </main>
  );
}
