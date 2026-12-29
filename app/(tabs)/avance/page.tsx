"use client";
import { Album } from "@/components/Album";
import { useApp } from "@/components/AppProvider";
import { useI18n } from "@/components/LangProvider";
import { PageTitle } from "@/components/ui";
import { Upsell } from "@/components/Upsell";
import { WeekCard } from "@/components/WeekCard";
import { WeekSummary } from "@/components/WeekSummary";

export default function Avance() {
  const { child, premium } = useApp();
  const { t } = useI18n();
  return (
    <>
      <PageTitle title={t.stats.title(child.name)} />
      <Album />
      {premium ? <WeekSummary /> : <Upsell />}
      <WeekCard key={child.id} />
    </>
  );
}
