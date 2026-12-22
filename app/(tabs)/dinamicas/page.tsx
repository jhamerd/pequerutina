"use client";
import { useI18n } from "@/components/LangProvider";
import { materialLabel } from "@/lib/i18n";
import { useState } from "react";
import { Heart } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { useApp } from "@/components/AppProvider";
import { FilterBar } from "@/components/Filters";
import { Chip, PageTitle } from "@/components/ui";
import { eligible } from "@/lib/recommend";
import { favorites, search } from "@/lib/search";
import type { Skill } from "@/lib/types";

export default function Dinamicas() {
  const { activities, months, filters, child, data, setFilters } = useApp();
  const { t, lang } = useI18n();
  const [text, setText] = useState("");
  const [skill, setSkill] = useState<Skill | null>(null);
  const [onlyFav, setOnlyFav] = useState(false);
  const list = search(eligible(activities, months, filters), text, skill, onlyFav ? favorites(data.ratings, child.id) : null, (m) => materialLabel(lang, m));
  const clear = () => { setText(""); setSkill(null); setOnlyFav(false); setFilters({ time: null, energy: null, materials: null }); };
  return (
    <>
      <PageTitle title={t.nav.games} sub={t.gamesFor(list.length, child.name)} />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label={t.searchLabel} placeholder={t.searchPlaceholder}
        className="mb-3 min-h-11 w-full rounded-full border border-line bg-white px-4" />
      <FilterBar />
      <div role="group" aria-label={t.skillArea} className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Chip active={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Heart size={14} className="mr-1 inline" aria-hidden />{t.ratings.encanto}</Chip>
        {(Object.keys(t.skills) as Skill[]).map((s) => <Chip key={s} active={skill === s} onClick={() => setSkill(skill === s ? null : s)}>{t.skills[s]}</Chip>)}
      </div>
      <div className="space-y-3">{list.map((a) => <ActivityCard key={a.id} activity={a} />)}</div>
      {!list.length && (
        <p className="text-center text-muted">{t.nothingFound} <button type="button" className="font-bold underline" onClick={clear}>{t.clearFilters}</button></p>
      )}
    </>
  );
}
