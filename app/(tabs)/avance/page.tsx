"use client";
import { useApp } from "@/components/AppProvider";
import { useI18n } from "@/components/LangProvider";
import { PageTitle } from "@/components/ui";
import { Upsell } from "@/components/Upsell";
import { WeekSummary } from "@/components/WeekSummary";

export default function Avance() {
  const { child, premium } = useApp();
  const { t } = useI18n();
  return (
    <>
      <PageTitle title={t.stats.title(child.name)} />
      {premium ? <WeekSummary /> : <Upsell />}
    </>
  );
}
