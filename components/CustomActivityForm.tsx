"use client";
import { useState, type FormEvent } from "react";
import { INTERESTS, SKILLS } from "@/lib/labels";
import type { Activity, Energy, Interest, Skill } from "@/lib/types";
import { Chip } from "./ui";

export function CustomActivityForm({
  initial,
  childMonths,
  onSave,
  onCancel,
}: {
  initial?: Activity;
  childMonths: number;
  onSave: (a: Activity) => void;
  onCancel: () => void;
}) {
  const defaultFrom = Math.max(1, Math.min(7, Math.floor(childMonths / 12) || 1));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [goal, setGoal] = useState(initial?.goal ?? "");
  const [skill, setSkill] = useState<Skill>(initial?.skill ?? "creatividad");
  const [duration, setDuration] = useState<10 | 20 | 30>(initial?.duration ?? 10);
  const [energy, setEnergy] = useState<Energy>(initial?.energy ?? "tranquila");
  const [interests, setInterests] = useState<Interest[]>(initial?.interests ?? []);
  const [fromYears, setFromYears] = useState(initial ? Math.max(1, Math.floor(initial.minMonths / 12)) : defaultFrom);
  const [toYears, setToYears] = useState(initial ? Math.max(1, Math.min(7, Math.floor(initial.maxMonths / 12))) : 7);
  const [materialsText, setMaterialsText] = useState(initial?.materials.join(", ") ?? "");
  const [stepsText, setStepsText] = useState(initial?.steps.join("\n") ?? "");
  const [safety, setSafety] = useState(initial?.safety ?? "");

  const steps = stepsText.split("\n").map((s) => s.trim()).filter(Boolean);
  const valid = !!title.trim() && !!goal.trim() && steps.length >= 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const minY = Math.min(fromYears, toYears);
    const maxY = Math.max(fromYears, toYears);
    const materials = [...new Set(materialsText.split(",").map((m) => m.trim().toLowerCase()).filter(Boolean))];
    const cleanSafety = safety.trim();
    onSave({
      id: initial?.id ?? `custom:${crypto.randomUUID()}`,
      title: title.trim(),
      goal: goal.trim(),
      skill,
      interests,
      minMonths: minY * 12,
      maxMonths: maxY * 12 + 11,
      duration,
      energy,
      materials,
      steps,
      ...(cleanSafety ? { safety: cleanSafety } : {}),
      custom: true,
    });
  };

  const input = "mt-1 block min-h-11 w-full rounded-2xl border border-line bg-cream px-3 text-sm font-normal";

  return (
    <form onSubmit={submit} className="mb-5 space-y-4 rounded-3xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">{initial ? "Editar dinámica" : "Nueva dinámica de casa"}</h2>
        <button type="button" onClick={onCancel} className="text-xs font-bold text-muted underline">Cancelar</button>
      </div>

      <label className="block text-sm font-bold">Nombre del juego
        <input required maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Carrera de barcos en tina" className={input} />
      </label>

      <label className="block text-sm font-bold">¿Qué trabaja?
        <input required maxLength={120} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ej.: Soplar suave, coordinación y juego libre" className={input} />
      </label>

      <fieldset>
        <legend className="mb-1.5 text-sm font-bold">Área de desarrollo</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SKILLS) as Skill[]).map((s) => (
            <Chip key={s} active={skill === s} onClick={() => setSkill(s)} className="min-h-9 px-3 text-xs">{SKILLS[s]}</Chip>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">Duración</legend>
          <div className="flex flex-wrap gap-1.5">
            {([10, 20, 30] as const).map((d) => (
              <Chip key={d} active={duration === d} onClick={() => setDuration(d)} className="min-h-9 px-3 text-xs">{d} min</Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">Energía</legend>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={energy === "tranquila"} onClick={() => setEnergy("tranquila")} className="min-h-9 px-3 text-xs">Tranquila</Chip>
            <Chip active={energy === "activa"} onClick={() => setEnergy("activa")} className="min-h-9 px-3 text-xs">Activa</Chip>
          </div>
        </fieldset>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-bold">Desde (años)
          <input type="number" min={1} max={7} value={fromYears} onChange={(e) => setFromYears(Math.max(1, Math.min(7, Number(e.target.value) || 1)))} className={input} />
        </label>
        <label className="block text-sm font-bold">Hasta (años)
          <input type="number" min={1} max={7} value={toYears} onChange={(e) => setToYears(Math.max(1, Math.min(7, Number(e.target.value) || 7)))} className={input} />
        </label>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-bold">Intereses (opcional)</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(INTERESTS) as Interest[]).map((i) => (
            <Chip key={i} active={interests.includes(i)} onClick={() => setInterests(interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i])} className="min-h-9 px-3 text-xs">
              {INTERESTS[i]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <label className="block text-sm font-bold">Materiales (separados por coma, opcional)
        <input maxLength={160} value={materialsText} onChange={(e) => setMaterialsText(e.target.value)} placeholder="Ej.: plastilina, palitos (vacío = sin materiales)" className={input} />
      </label>

      <label className="block text-sm font-bold">Paso a paso (un paso por línea)
        <textarea required rows={3} maxLength={800} value={stepsText} onChange={(e) => setStepsText(e.target.value)} placeholder={"Preparen los materiales.\nMuestra el primer paso.\nJueguen juntos por turnos."} className="mt-1 block w-full rounded-2xl border border-line bg-cream p-3 text-sm font-normal" />
      </label>

      <label className="block text-sm font-bold">Aviso de seguridad (opcional)
        <input maxLength={180} value={safety} onChange={(e) => setSafety(e.target.value)} placeholder="Ej.: Supervisar todo el tiempo cerca del agua" className={input} />
      </label>

      <button disabled={!valid} className="min-h-12 w-full rounded-full bg-sage font-extrabold disabled:opacity-50">
        {initial ? "Guardar cambios" : "Guardar dinámica"}
      </button>
    </form>
  );
}
