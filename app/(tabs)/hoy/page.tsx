"use client";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { FilterBar } from "@/components/Filters";
import { NoteBox } from "@/components/NoteBox";
import { PageTitle } from "@/components/ui";
import { ageLabel } from "@/lib/dates";
import { reasonFor } from "@/lib/recommend";

export default function Hoy() {
  const { child, months, date, data, picks, setFilters, canSwap, dismissedCount, swapPick, resetSwaps } = useApp();
  return (
    <>
      <PageTitle title={`Hoy con ${child.name}`} sub={ageLabel(months)} />
      <FilterBar />
      <div className="space-y-3">
        {picks.map((a) => (
          <ActivityCard
            key={a.id}
            activity={a}
            reason={reasonFor(a, child, date, data.ratings)}
            onSwap={canSwap ? () => swapPick(a.id) : undefined}
          />
        ))}
      </div>
      {dismissedCount > 0 && picks.length === 3 && (
        <div className="mt-3 text-center">
          <button type="button" onClick={resetSwaps} className="text-xs font-bold text-muted underline">
            Restaurar {dismissedCount === 1 ? "1 sugerencia cambiada" : `${dismissedCount} sugerencias cambiadas`}
          </button>
        </div>
      )}
      {picks.length < 3 && (
        <div className="mt-3 rounded-3xl border border-dashed border-line p-4 text-center text-sm">
          <p>{months < 12 || months > 95 ? "Todavía no tenemos dinámicas para esta edad (cubrimos de 1 a 7 años)." : "Con estos filtros hay pocas opciones."}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-4">
            <button type="button" className="font-bold underline" onClick={() => setFilters({ time: null, energy: null, materials: null })}>Quitar filtros</button>
            {dismissedCount > 0 && (
              <button type="button" className="font-bold underline" onClick={resetSwaps}>Restaurar sugerencias</button>
            )}
          </div>
        </div>
      )}
      <NoteBox />
    </>
  );
}
