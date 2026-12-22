"use client";
import { useMemo, useState } from "react";
import { Zap, Leaf, Home, Sparkles } from "lucide-react";
import type { Energy } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Chip } from "./ui";

export function FilterBar() {
  const { filters: f, setFilters, activities } = useApp();
  const [open, setOpen] = useState(false);
  const all = useMemo(
    () => [...new Set(activities.flatMap((a) => a.materials))].sort((a, b) => a.localeCompare(b, "es")),
    [activities],
  );
  const noMaterials = f.materials !== null && f.materials.length === 0;
  const selectedCount = f.materials?.length ?? 0;

  const energy = (e: Energy) => setFilters({ ...f, energy: f.energy === e ? null : e });
  const toggleNoMaterials = () => {
    setOpen(false);
    setFilters({ ...f, materials: noMaterials ? null : [] });
  };
  const material = (m: string) => {
    const cur = f.materials ?? [];
    const next = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m];
    setFilters({ ...f, materials: next.length ? next : null });
  };

  return (
    <section aria-label="Filtros" className="mb-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        {([10, 20, 30] as const).map((t) => (
          <Chip key={t} active={f.time === t} onClick={() => setFilters({ ...f, time: f.time === t ? null : t })}>≤ {t} min</Chip>
        ))}
        <Chip active={f.energy === "activa"} onClick={() => energy("activa")}><Zap size={14} className="mr-1 inline" aria-hidden />Activa</Chip>
        <Chip active={f.energy === "tranquila"} onClick={() => energy("tranquila")}><Leaf size={14} className="mr-1 inline" aria-hidden />Tranquila</Chip>
        <Chip active={noMaterials} onClick={toggleNoMaterials}><Sparkles size={14} className="mr-1 inline" aria-hidden />Sin materiales</Chip>
        <Chip active={selectedCount > 0} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Home size={14} className="mr-1 inline" aria-hidden />En casa{selectedCount ? ` (${selectedCount})` : ""}
        </Chip>
      </div>
      {open && (
        <div className="rounded-3xl border border-line bg-white p-3">
          <p className="mb-2 text-sm text-muted">Marca los materiales que tienes a mano. Verás juegos que usen solo esos (o ninguno).</p>
          <div className="flex flex-wrap gap-2">
            {all.map((m) => <Chip key={m} active={!!f.materials?.includes(m)} onClick={() => material(m)}>{m}</Chip>)}
          </div>
          <div className="mt-3 flex justify-between text-sm font-bold">
            <button type="button" className="underline" onClick={() => { setFilters({ ...f, materials: null }); setOpen(false); }}>Quitar filtro</button>
            <button type="button" className="underline" onClick={() => setOpen(false)}>Listo</button>
          </div>
        </div>
      )}
    </section>
  );
}
