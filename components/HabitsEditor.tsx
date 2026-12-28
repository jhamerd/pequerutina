"use client";
import { useI18n } from "./LangProvider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { habitOptions } from "@/lib/habits";
import { newId } from "@/lib/id";
import type { Slot } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Chip } from "./ui";
import { Upsell } from "./Upsell";

export function HabitsEditor() {
  const { child, months, saveChild, premium } = useApp();
  const { t, lang } = useI18n();
  const [title, setTitle] = useState("");
  const [slot, setSlot] = useState<Slot>("manana");
  const ref = useRef<HTMLElement>(null);
  const hidden = child.hiddenHabits ?? [];
  const custom = child.customHabits ?? [];
  const all = habitOptions(months, child, lang);

  useEffect(() => { if (location.hash === "#habitos") ref.current?.scrollIntoView(); }, []);

  const setVisible = (key: string, visible: boolean) =>
    saveChild({ ...child, hiddenHabits: visible ? hidden.filter((k) => k !== key) : [...hidden, key] });
  const remove = (key: string) =>
    saveChild({ ...child, customHabits: custom.filter((h) => h.key !== key), hiddenHabits: hidden.filter((k) => k !== key) });
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveChild({ ...child, customHabits: [...custom, { key: `habit:custom-${newId()}`, title: title.trim(), slot }] });
    setTitle("");
  };

  return (
    <section ref={ref} id="habitos" className="mt-6">
      <h2 className="text-lg font-extrabold">{t.habitsOf(child.name)}</h2>
      <p className="mb-2 text-sm text-muted">{t.habitsHelp}</p>
      {(Object.keys(t.slots) as Slot[]).map((s) => (
        <div key={s} className="mb-3">
          <h3 className="mb-1 font-bold">{t.slots[s]}</h3>
          <ul className="space-y-1">
            {all.filter((h) => h.slot === s).map((h) => (
              <li key={h.key} className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3">
                <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
                  <input type="checkbox" className="size-5 accent-sage" checked={!hidden.includes(h.key)} onChange={(e) => setVisible(h.key, e.target.checked)} />
                  {h.title}
                </label>
                {custom.some((c) => c.key === h.key) && (
                  <button type="button" aria-label={t.deleteHabit(h.title)} className="min-h-10 text-sm font-bold text-danger underline" onClick={() => remove(h.key)}>{t.delete}</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!premium ? <Upsell /> : <form onSubmit={add} className="space-y-2 rounded-3xl border border-line bg-white p-3">
        <label className="block font-bold" htmlFor="habito">{t.addFamilyHabit}</label>
        <input id="habito" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.habitExample} className="min-h-11 w-full rounded-2xl border border-line bg-cream px-3" />
        <div className="flex gap-2">
          {(Object.keys(t.slots) as Slot[]).map((s) => <Chip key={s} active={slot === s} onClick={() => setSlot(s)}>{t.slots[s]}</Chip>)}
        </div>
        <button disabled={!title.trim()} className="min-h-11 w-full rounded-full bg-sky font-bold disabled:opacity-50">{t.addHabit}</button>
      </form>}
    </section>
  );
}
