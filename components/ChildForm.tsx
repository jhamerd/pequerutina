"use client";
import { useI18n } from "./LangProvider";
import { useState, type FormEvent } from "react";
import { ageInMonths, ageLabel, today } from "@/lib/dates";
import { newId } from "@/lib/id";
import type { Child, Gender, Interest } from "@/lib/types";
import { Chip } from "./ui";

export function ChildForm({ initial, onSave }: { initial?: Child; onSave: (c: Child) => void }) {
  const { t, lang } = useI18n();
  const [name, setName] = useState(initial?.name ?? "");
  const [birth, setBirth] = useState(initial?.birthDate ?? "");
  const [gender, setGender] = useState<Gender>(initial?.gender ?? "sin_especificar");
  const [interests, setInterests] = useState<Interest[]>(initial?.interests ?? []);
  const months = birth && birth <= today() ? ageInMonths(birth) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || months === null) return;
    onSave({ ...initial, id: initial?.id ?? newId(), name: name.trim(), birthDate: birth, gender, interests });
  };
  const input = "mt-1 block min-h-12 w-full rounded-2xl border border-line bg-card px-4 font-normal";

  return (
    <form onSubmit={submit} className="space-y-4">
      {!initial && <header><h1 className="text-3xl font-extrabold">{t.hello}</h1><p className="text-muted">{t.onboarding}</p></header>}
      <label className="block font-bold">{t.name}<input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
      <label className="block font-bold">{t.birthDate}
        <input required type="date" max={today()} value={birth} onChange={(e) => setBirth(e.target.value)} className={input} />
      </label>
      {months !== null && (
        <p className="text-sm font-bold">{ageLabel(months, lang)}{(months < 12 || months > 95) && ` · ${t.ageRange}`}</p>
      )}
      <fieldset><legend className="mb-2 font-bold">{t.gender}</legend>
        <div className="flex flex-wrap gap-2">
          {(["nina", "nino", "sin_especificar"] as const).map((v) => (
            <Chip key={v} active={gender === v} onClick={() => setGender(v)}>{t.genders[v]}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset><legend className="mb-2 font-bold">{t.whatLikes}</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(t.interests) as Interest[]).map((i) => (
            <Chip key={i} active={interests.includes(i)} onClick={() => setInterests(interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i])}>{t.interests[i]}</Chip>
          ))}
        </div>
      </fieldset>
      <button className="min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold">{initial ? t.saveChanges : t.start}</button>
    </form>
  );
}
