"use client";
import Link from "next/link";
import { useI18n } from "@/components/LangProvider";
import { localize, materialLabel } from "@/lib/i18n";
import { useState } from "react";
import { Heart, Lock } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { FilterBar } from "@/components/Filters";
import { Chip, PageTitle } from "@/components/ui";
import { ACTIVITIES } from "@/lib/activities";
import { FREE_IDS } from "@/lib/planes";
import { eligible } from "@/lib/recommend";
import { favorites, search } from "@/lib/search";
import type { Skill } from "@/lib/types";

export default function Dinamicas() {
  const { activities, months, filters, child, data, setFilters, premium } = useApp();
  const { t, lang } = useI18n();
  const [text, setText] = useState("");
  const [skill, setSkill] = useState<Skill | null>(null);
  const [onlyFav, setOnlyFav] = useState(false);
  const list = search(eligible(activities, months, filters), text, skill, onlyFav ? favorites(data.ratings, child.id) : null, (m) => materialLabel(lang, m));
  const locked = !premium
    ? localize(ACTIVITIES.filter((a) => !FREE_IDS.includes(a.id) && months >= a.minMonths && months <= a.maxMonths), lang)
    : [];
  const clear = () => { setText(""); setSkill(null); setOnlyFav(false); setFilters({ time: null, energy: null, materials: null }); };
  return (
    <>
      <PageTitle title={t.nav.games} sub={t.gamesFor(list.length, child.name)} />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label={t.searchLabel} placeholder={t.searchPlaceholder}
        className="mb-3 min-h-11 w-full rounded-full border border-line bg-card px-4" />
      <FilterBar />
      <div role="group" aria-label={t.skillArea} className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Chip active={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Heart size={14} className="mr-1 inline" aria-hidden />{t.ratings.encanto}</Chip>
        {(Object.keys(t.skills) as Skill[]).map((s) => <Chip key={s} active={skill === s} onClick={() => setSkill(skill === s ? null : s)}>{t.skills[s]}</Chip>)}
      </div>
      <div className="space-y-3">{list.map((a) => <ActivityCard key={a.id} activity={a} />)}</div>
      {!list.length && (
        <p className="text-center text-muted">{t.nothingFound} <button type="button" className="font-bold underline" onClick={clear}>{t.clearFilters}</button></p>
      )}
      {locked.length > 0 && (
        <section aria-labelledby="con-premium-heading" className="mt-6">
          <h2 id="con-premium-heading" className="mb-3 flex items-center gap-2 font-display text-lg font-extrabold">
            <Lock size={18} className="shrink-0 text-muted" aria-hidden />
            {t.pay.withPremium}
          </h2>
          <ul className="space-y-2">
            {locked.map((a) => (
              <li key={a.id}>
                <Link
                  href="/premium"
                  className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-line bg-card/70 px-4 py-3 text-night transition hover:bg-card"
                >
                  <span className="min-w-0 font-bold leading-snug">{a.title}</span>
                  <Lock size={16} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
