"use client";
import { useState, type FormEvent } from "react";
import { ageInMonths, ageLabel, today } from "@/lib/dates";
import { INTERESTS } from "@/lib/labels";
import type { Child, Gender, Interest } from "@/lib/types";
import { Chip } from "./ui";

export function ChildForm({ initial, onSave }: { initial?: Child; onSave: (c: Child) => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [birth, setBirth] = useState(initial?.birthDate ?? "");
  const [gender, setGender] = useState<Gender>(initial?.gender ?? "sin_especificar");
  const [interests, setInterests] = useState<Interest[]>(initial?.interests ?? []);
  const months = birth && birth <= today() ? ageInMonths(birth) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || months === null) return;
    onSave({ id: initial?.id ?? crypto.randomUUID(), name: name.trim(), birthDate: birth, gender, interests });
  };
  const input = "mt-1 block min-h-12 w-full rounded-2xl border border-line bg-white px-4 font-normal";

  return (
    <form onSubmit={submit} className="space-y-4">
      {!initial && <header><h1 className="text-3xl font-extrabold">Hola 👋</h1><p className="text-muted">Cuéntanos sobre tu peque para sugerirle juegos sin pantallas.</p></header>}
      <label className="block font-bold">Nombre<input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
      <label className="block font-bold">Fecha de nacimiento
        <input required type="date" max={today()} value={birth} onChange={(e) => setBirth(e.target.value)} className={input} />
      </label>
      {months !== null && (
        <p className="text-sm font-bold">{ageLabel(months)}{(months < 12 || months > 95) && " · Por ahora las dinámicas cubren de 1 a 7 años."}</p>
      )}
      <fieldset><legend className="mb-2 font-bold">Género</legend>
        <div className="flex flex-wrap gap-2">
          {([["nina", "Niña"], ["nino", "Niño"], ["sin_especificar", "Prefiero no decir"]] as const).map(([v, l]) => (
            <Chip key={v} active={gender === v} onClick={() => setGender(v)}>{l}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset><legend className="mb-2 font-bold">¿Qué le gusta?</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(INTERESTS) as Interest[]).map((i) => (
            <Chip key={i} active={interests.includes(i)} onClick={() => setInterests(interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i])}>{INTERESTS[i]}</Chip>
          ))}
        </div>
      </fieldset>
      <button className="min-h-12 w-full rounded-full bg-sage font-extrabold">{initial ? "Guardar cambios" : "Empezar"}</button>
    </form>
  );
}
