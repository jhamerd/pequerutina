"use client";
import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { CustomActivityForm } from "@/components/CustomActivityForm";
import { FilterBar } from "@/components/Filters";
import { Chip, PageTitle } from "@/components/ui";
import { SKILLS } from "@/lib/labels";
import { eligible } from "@/lib/recommend";
import type { Activity, Skill } from "@/lib/types";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function Dinamicas() {
  const { activities, months, filters, setFilters, child, saveActivity } = useApp();
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState<Skill | null>(null);
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | undefined>(undefined);

  const hasCustom = activities.some((a) => a.custom);

  const list = useMemo(() => {
    const q = norm(query.trim());
    return eligible(activities, months, filters).filter((a) => {
      if (onlyCustom && !a.custom) return false;
      if (skill && a.skill !== skill) return false;
      if (!q) return true;
      const haystack = norm(`${a.title} ${a.goal} ${SKILLS[a.skill]} ${a.materials.join(" ")}`);
      return haystack.includes(q);
    });
  }, [activities, months, filters, query, skill, onlyCustom]);

  const clearAll = () => {
    setQuery("");
    setSkill(null);
    setOnlyCustom(false);
    setFilters({ time: null, energy: null, materials: null });
  };

  const openNew = () => { setEditing(undefined); setFormOpen(true); };
  const openEdit = (a: Activity) => { setEditing(a); setFormOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <>
      <div className="mb-1 flex items-start justify-between gap-2">
        <PageTitle title="Dinámicas" sub={`${list.length} para la edad de ${child.name}`} />
        <button
          type="button"
          onClick={() => (formOpen && !editing ? setFormOpen(false) : openNew())}
          className={`mt-1 inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border px-3.5 text-xs font-extrabold transition ${formOpen && !editing ? "border-sage bg-sage text-ink" : "border-line bg-white text-ink"}`}
        >
          <Plus size={15} aria-hidden />Crear
        </button>
      </div>

      {formOpen && (
        <CustomActivityForm
          key={editing?.id ?? "new"}
          initial={editing}
          childMonths={months}
          onSave={(a) => { saveActivity(a); setFormOpen(false); setEditing(undefined); }}
          onCancel={() => { setFormOpen(false); setEditing(undefined); }}
        />
      )}

      <div className="relative mb-3">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar dinámica"
          placeholder="Buscar dinámica o material…"
          className="min-h-12 w-full rounded-2xl border border-line bg-white pr-10 pl-10 text-sm"
        />
        {query && (
          <button type="button" aria-label="Limpiar búsqueda" onClick={() => setQuery("")}
            className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted">
            <X size={16} aria-hidden />
          </button>
        )}
      </div>

      <div role="group" aria-label="Área de desarrollo" className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <Chip active={skill === null && !onlyCustom} onClick={() => { setSkill(null); setOnlyCustom(false); }}>Todas las áreas</Chip>
        {hasCustom && (
          <Chip active={onlyCustom} onClick={() => setOnlyCustom(!onlyCustom)}>Propias</Chip>
        )}
        {(Object.keys(SKILLS) as Skill[]).map((s) => (
          <Chip key={s} active={skill === s} onClick={() => setSkill(skill === s ? null : s)}>{SKILLS[s]}</Chip>
        ))}
      </div>

      <FilterBar />
      <div className="space-y-3">
        {list.map((a) => (
          <ActivityCard key={a.id} activity={a} onEdit={a.custom ? () => openEdit(a) : undefined} />
        ))}
      </div>
      {!list.length && (
        <div className="mt-3 rounded-3xl border border-dashed border-line p-4 text-center text-sm text-muted">
          <p>Nada con estos filtros. Prueba quitando alguno.</p>
          <button type="button" onClick={clearAll} className="mt-1 font-bold text-ink underline">Limpiar filtros</button>
        </div>
      )}
    </>
  );
}
