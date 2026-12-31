"use client";
import { ChallengeCard } from "@/components/ChallengeCard";
import { RemindersInvite } from "@/components/Reminders";
import { useI18n } from "@/components/LangProvider";
import { useState } from "react";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { FilterBar } from "@/components/Filters";
import { NoteBox } from "@/components/NoteBox";
import { Upsell } from "@/components/Upsell";
import { HoyHeader, NowBar, PlanTitle } from "@/components/HoyHeader";
import { reason } from "@/lib/recommend";

export default function Hoy() {
  const { filters, child, months, picks, setFilters, date, data, canSwap, swapped, swap, undoSwaps, isDone, premium } = useApp();
  const { t, lang } = useI18n();
  const [adjust, setAdjust] = useState(false);
  // Con un filtro puesto se muestran siempre, para que se sepa por qué cambió el plan
  const filtering = Object.values(filters).some((v) => v !== null);
  return (
    <>
      <HoyHeader />
      <div className="mt-3 mb-4 space-y-4">
        <NowBar />
        <PlanTitle />
      </div>
      <div className="space-y-3">
        {picks.map((a) => {
          const why = reason(a, child, date, data.ratings, data.routines, lang);
          return (
            <div key={a.id}>
              <ActivityCard activity={a} />
              {(why || (premium && canSwap && !isDone(`act:${a.id}`))) && <div className="flex min-h-10 items-center justify-between gap-2 px-2">
                <span className="text-xs text-muted">{why}</span>
                {premium && canSwap && !isDone(`act:${a.id}`) && (
                  <button type="button" onClick={() => swap(a.id)} aria-label={t.changeSuggestion(a.title)}
                    className="flex min-h-10 shrink-0 items-center gap-1 text-sm font-bold underline">
                    <RefreshCw size={14} aria-hidden />{t.change}
                  </button>
                )}
              </div>}
            </div>
          );
        })}
      </div>
      {swapped > 0 && (
        <p className="text-center text-sm">
          {!canSwap && <span className="block text-muted">{t.noMoreOptions}</span>}
          <button type="button" className="min-h-10 font-bold underline" onClick={undoSwaps}>{t.undoSwaps}</button>
        </p>
      )}
      {picks.length < 3 && (
        <div className="mt-3 rounded-3xl border border-dashed border-line p-4 text-center text-sm">
          <p>{months < 12 || months > 95 ? t.noAge : t.fewOptions}</p>
          <button type="button" className="mt-1 font-bold underline" onClick={() => setFilters({ time: null, energy: null, materials: null })}>{t.clearFilters}</button>
        </div>
      )}
      <ChallengeCard />
      <RemindersInvite />
      {/* Los filtros quedan a un toque: primero se ve el plan */}
      <button type="button" aria-expanded={adjust || filtering} onClick={() => setAdjust(!adjust)} className="my-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-card font-bold">
        <SlidersHorizontal size={18} aria-hidden />{t.home.adjust}
      </button>
      {(adjust || filtering) && <FilterBar />}
      {!premium && <Upsell />}
      <NoteBox />
    </>
  );
}
