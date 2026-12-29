"use client";
import { Star } from "lucide-react";
import Link from "next/link";
import { ageLabel, daysBetween } from "@/lib/dates";
import { PARENT } from "@/lib/fotos";
import { useApp } from "./AppProvider";
import { Avatar } from "./Avatar";
import { useI18n } from "./LangProvider";

/** Lunes a domingo de la semana de la fecha dada. */
export function weekDays(date: string): string[] {
  const d = new Date(`${date}T12:00:00Z`);
  const monday = d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86_400_000).toISOString().slice(0, 10));
}

export function HoyHeader() {
  const { child, months, picks, date, data, isDone, premium, photos } = useApp();
  const { t, lang, locale } = useI18n();
  const done = picks.filter((a) => isDone(`act:${a.id}`)).length;
  const active = new Set(data.routines.filter((r) => r.childId === child.id && r.completed && daysBetween(r.date, date) >= 0).map((r) => r.date));
  const days = weekDays(date);
  const letter = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });

  return (
    <header className="mb-4 space-y-4">
      <div className={premium ? "" : "-mx-4 -mt-5 rounded-b-4xl bg-sage p-5 text-on-primary"}>
        <div className="flex items-center gap-3">
          <Link href="/perfil" className="relative shrink-0">
            <Avatar id={child.id} name={child.name} className="size-14 ring-3 ring-sun" />
            {photos[PARENT] && <Avatar id={PARENT} name={t.photo.parentShort} className="absolute -right-2 -bottom-1 size-7 ring-2 ring-sun" />}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{t.todayWith(child.name)} · {ageLabel(months, lang)}</p>
            <h1 className="text-2xl font-extrabold leading-tight">{premium ? t.worldOf(child.name) : t.playToday}</h1>
          </div>
          <Link href="/premium" className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold text-night ${premium ? "bg-sun" : "bg-white"}`}>{premium ? "Premium" : t.freePlan}</Link>
        </div>
        {picks.length > 0 && (
          <div className="mt-4">
            <p className="mb-1 text-sm font-bold">{t.todayGames(done, picks.length)}</p>
            <div role="progressbar" aria-label={t.dayProgress} aria-valuemin={0} aria-valuemax={picks.length} aria-valuenow={done} className="h-3 overflow-hidden rounded-full bg-black/25">
              <div className="h-full rounded-full bg-sun transition-all duration-500" style={{ width: `${(done / picks.length) * 100}%` }} />
            </div>
          </div>
        )}
      </div>
      {premium && (
        <section className="rounded-3xl bg-card p-4">
          <div className="mb-2 flex justify-between text-sm font-extrabold"><h2>{t.weekStars}</h2><span className="text-sage">{days.filter((d) => active.has(d)).length}/7</span></div>
          <ul className="grid grid-cols-7 gap-1 text-center text-xs font-bold">
            {days.map((d) => (
              <li key={d} className="flex flex-col items-center gap-1">
                <span className={`grid size-9 place-items-center rounded-full ${active.has(d) ? "pop bg-sun text-night" : "bg-cream text-muted"} ${d === date ? "ring-2 ring-white" : ""}`}>
                  <Star size={18} fill="currentColor" aria-label={active.has(d) ? t.completed : undefined} aria-hidden={!active.has(d)} />
                </span>
                {letter.format(new Date(`${d}T12:00:00Z`))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </header>
  );
}
