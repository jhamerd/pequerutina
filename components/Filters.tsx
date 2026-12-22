"use client";
import { useI18n } from "./LangProvider";
import { materialLabel } from "@/lib/i18n";
import { useState } from "react";
import { Zap, Leaf, Home } from "lucide-react";
import { NO_FILTERS, toggleMaterial } from "@/lib/filters";
import type { Energy } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Chip } from "./ui";

export function FilterBar() {
  const { filters: f, setFilters, activities } = useApp();
  const { t, lang, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const all = [...new Set(activities.flatMap((a) => a.materials))].sort((a, b) => materialLabel(lang, a).localeCompare(materialLabel(lang, b), locale));
  const energy = (e: Energy) => setFilters({ ...f, energy: f.energy === e ? null : e });
  const material = (m: string) => setFilters({ ...f, materials: toggleMaterial(f.materials, m) });
  const none = f.materials?.length === 0;
  const count = f.materials?.length ?? 0;
  return (
    <section aria-label={t.filters} className="mb-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        {([10, 20, 30] as const).map((min) => (
          <Chip key={min} active={f.time === min} onClick={() => setFilters({ ...f, time: f.time === min ? null : min })}>{t.upTo(min)}</Chip>
        ))}
        <Chip active={f.energy === "activa"} onClick={() => energy("activa")}><Zap size={14} className="mr-1 inline" aria-hidden />{t.energy.activa}</Chip>
        <Chip active={f.energy === "tranquila"} onClick={() => energy("tranquila")}><Leaf size={14} className="mr-1 inline" aria-hidden />{t.energy.tranquila}</Chip>
        <Chip active={none} onClick={() => { setFilters({ ...f, materials: none ? NO_FILTERS.materials : [] }); setOpen(false); }}>{t.noMaterials}</Chip>
        <Chip active={count > 0} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Home size={14} className="mr-1 inline" aria-hidden />{t.atHome}{count ? ` (${count})` : ""}
        </Chip>
      </div>
      {open && (
        <div className="rounded-3xl border border-line bg-white p-3">
          <p className="mb-2 text-sm text-muted">{t.atHomeHelp}</p>
          <div className="flex flex-wrap gap-2">
            {all.map((m) => <Chip key={m} active={!!f.materials?.includes(m)} onClick={() => material(m)}>{materialLabel(lang, m)}</Chip>)}
          </div>
          <div className="mt-3 flex justify-between text-sm font-bold">
            <button type="button" className="underline" onClick={() => { setFilters({ ...f, materials: null }); setOpen(false); }}>{t.clearFilter}</button>
            <button type="button" className="underline" onClick={() => setOpen(false)}>{t.ready}</button>
          </div>
        </div>
      )}
    </section>
  );
}
