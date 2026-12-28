"use client";
import { useI18n } from "@/components/LangProvider";
import { RefreshCw } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { FilterBar } from "@/components/Filters";
import { NoteBox } from "@/components/NoteBox";
import { Upsell } from "@/components/Upsell";
import { PageTitle } from "@/components/ui";
import { ageLabel } from "@/lib/dates";
import { reason } from "@/lib/recommend";

export default function Hoy() {
  const { child, months, picks, setFilters, date, data, canSwap, swapped, swap, undoSwaps, isDone, premium } = useApp();
  const { t, lang } = useI18n();
  return (
    <>
      <PageTitle title={t.todayWith(child.name)} sub={ageLabel(months, lang)} />
      <FilterBar />
      <div className="space-y-4">
        {picks.map((a) => {
          const why = reason(a, child, date, data.ratings, data.routines, lang);
          return (
            <div key={a.id}>
              <ActivityCard activity={a} />
              <div className="flex min-h-10 items-center justify-between gap-2 px-2">
                <span className="text-xs text-muted">{why}</span>
                {premium && canSwap && !isDone(`act:${a.id}`) && (
                  <button type="button" onClick={() => swap(a.id)} aria-label={t.changeSuggestion(a.title)}
                    className="flex min-h-10 shrink-0 items-center gap-1 text-sm font-bold underline">
                    <RefreshCw size={14} aria-hidden />{t.change}
                  </button>
                )}
              </div>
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
      {!premium && <Upsell />}
      <NoteBox />
    </>
  );
}
