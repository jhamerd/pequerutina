"use client";
import { useI18n } from "./LangProvider";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, Moon, Sun, Sunrise } from "lucide-react";
import { habitsFor } from "@/lib/habits";
import { eligible } from "@/lib/recommend";
import { percent, slotByHour } from "@/lib/routine";
import type { Activity, Slot } from "@/lib/types";
import { ActivityDetails, RatingButtons } from "./ActivityDetails";
import { useApp } from "./AppProvider";
import { Chip, PageTitle } from "./ui";

const ICON = { manana: Sunrise, tarde: Sun, noche: Moon } as const;
interface Item { key: string; slot: Slot; title: string; activity?: Activity }

function Row({ item: i }: { item: Item }) {
  const { isDone, toggle, picks, unplan } = useApp();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const on = isDone(i.key);
  const a = i.activity;
  const check = () => toggle(i.key, i.slot, a?.id ?? null);
  const box = <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-sage ${on ? "pop bg-sage text-on-primary" : "bg-card"}`}>{on && <Check size={16} strokeWidth={3} aria-hidden />}</span>;
  const title = <span className={`block font-bold ${on ? "line-through opacity-60" : ""}`}>{i.title}</span>;
  const frame = `rounded-2xl border transition ${on ? "border-sage bg-sage/20" : a ? "border-sky bg-sky/15" : "border-line bg-card"}`;

  if (!a) {
    return (
      <li>
        <button type="button" role="checkbox" aria-checked={on} onClick={check} className={`flex min-h-14 w-full items-center gap-3 p-3 text-left ${frame}`}>
          {box}<span>{title}</span>
        </button>
      </li>
    );
  }
  // Dinámica: el círculo la marca; el resto de la fila abre las instrucciones
  return (
    <li className={frame}>
      <div className="flex min-h-14 items-stretch">
        <button type="button" role="checkbox" aria-checked={on} aria-label={i.title} onClick={check} className="grid place-items-center px-3">{box}</button>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-2 py-3 pr-3 text-left">
          <span className="flex-1">{title}<span className="block text-xs text-muted">{t.game} · {a.duration} min · {t.instructions(open)}</span></span>
          <ChevronDown size={20} aria-hidden className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && (
        <div className="space-y-4 rounded-b-2xl border-t border-line bg-card p-4">
          <ActivityDetails activity={a} />
          <RatingButtons activityId={a.id} />
          {!picks.some((p) => p.id === a.id) && !on && (
            <button type="button" className="mx-auto block text-sm font-bold underline" onClick={() => unplan(a.id)}>{t.removeFromRoutine}</button>
          )}
        </div>
      )}
    </li>
  );
}

function AddGame() {
  const { activities, months, routine, plan } = useApp();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<Slot>("manana");
  // Todas las dinámicas de su edad que aún no están en la rutina de hoy
  const list = eligible(activities, months, { time: null, energy: null, materials: null }).filter((a) => !routine.has(a.id));

  return (
    <div className="mb-5">
      <button type="button" aria-expanded={open} onClick={() => { setSlot(slotByHour(new Date().getHours())); setOpen(!open); }}
        className="min-h-12 w-full rounded-full bg-sun text-night font-extrabold">{t.addGame}</button>
      {open && (
        <div className="mt-3 rounded-3xl border border-line bg-card p-3">
          <div className="mb-3 flex justify-center gap-2">
            {(Object.keys(t.slots) as Slot[]).map((x) => <Chip key={x} active={slot === x} onClick={() => setSlot(x)}>{t.slots[x]}</Chip>)}
          </div>
          {!list.length && <p className="text-center text-sm text-muted">{t.allAdded}</p>}
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {list.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => { plan(a.id, slot); setOpen(false); }} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border border-sky bg-sky/15 px-3 py-2 text-left">
                  <span className="font-bold">{a.title}</span><span className="shrink-0 text-xs text-muted">{a.duration} min</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Timeline() {
  const { child, months, activities, routine, isDone } = useApp();
  const { t, lang } = useI18n();
  const items: Item[] = [
    ...habitsFor(months, child, lang).map((h) => ({ key: h.key, slot: h.slot, title: h.title })),
    ...[...routine].flatMap(([id, slot]) =>
      activities.filter((a) => a.id === id).map((a) => ({ key: `act:${id}`, slot, title: a.title, activity: a }))),
  ];
  const done = items.filter((i) => isDone(i.key)).length;

  return (
    <>
      <PageTitle title={t.routineTitle} sub={t.progress(done, items.length)} />
      <div role="progressbar" aria-label={t.dayProgress} aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} className="mb-5 h-3 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-sage transition-all duration-500" style={{ width: `${percent(done, items.length)}%` }} />
      </div>
      {months >= 12 && <AddGame key={child.id} />}
      <Link href="/perfil#habitos" className="mb-4 inline-block text-sm font-bold underline">{t.editHabits}</Link>
      {!items.length && <p className="text-center text-muted">{months < 12 ? t.routineFromOne : t.routineEmpty}</p>}
      {items.length > 0 && (Object.keys(t.slots) as Slot[]).map((slot) => {
        const Icon = ICON[slot];
        return (
          <section key={slot} className="mb-5">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold"><Icon size={20} aria-hidden />{t.slots[slot]}</h2>
            <ul className="ml-2 space-y-2 border-l-2 border-line pl-4">
              {items.filter((i) => i.slot === slot).map((i) => <Row key={`${child.id}:${i.key}`} item={i} />)}
            </ul>
          </section>
        );
      })}
    </>
  );
}
