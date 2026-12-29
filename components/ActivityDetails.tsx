"use client";
import { useI18n } from "./LangProvider";
import { materialLabel } from "@/lib/i18n";
import { Heart, Meh, RotateCcw, ShieldAlert } from "lucide-react";
import { FREE_IDS } from "@/lib/planes";
import type { Activity, Rating } from "@/lib/types";
import { useApp } from "./AppProvider";

const PHOTOS = (process.env.GUIDE_PHOTOS ?? "").split(",");
const VIDEOS = (process.env.GUIDE_VIDEOS ?? "").split(",");
const ICONS = { encanto: Heart, normal: Meh, repetir: RotateCcw } as const;

export const guideImage = (id: string) =>
  FREE_IDS.includes(id) || PHOTOS.includes(id) ? `/guias/${id}.${PHOTOS.includes(id) ? "jpg" : "svg"}` : undefined;

export function ActivityDetails({ activity: a }: { activity: Activity }) {
  const { t, lang } = useI18n();
  const image = guideImage(a.id);
  return (
    <>
      {VIDEOS.includes(a.id) ? (
        // preload="none": el video solo se descarga cuando la familia toca reproducir.
        <video key={a.id} src={`/guias/${a.id}.mp4`} poster={image} controls playsInline preload="none" aria-label={a.title} className="aspect-[4/3] w-full rounded-2xl bg-cream object-contain" />
      ) : image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={a.title} width={400} height={290} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
      )}
      <div>
        <h3 className="mb-1 font-extrabold">{t.materialsTitle}</h3>
        <ul className="flex flex-wrap gap-2">
          {(a.materials.length ? a.materials.map((m) => materialLabel(lang, m)) : [t.nothingNeeded]).map((m) => <li key={m} className="rounded-full bg-cream px-3 py-1 text-sm">{m}</li>)}
        </ul>
      </div>
      <div>
        <h3 className="mb-1 font-extrabold">{t.stepsTitle}</h3>
        <ol className="space-y-2">
          {a.steps.map((s, i) => (
            <li key={s} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-sage text-on-primary text-sm font-extrabold">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </div>
      {a.safety && <p className="flex gap-2 rounded-2xl bg-peach/25 p-3 text-sm"><ShieldAlert size={18} className="shrink-0" aria-hidden />{a.safety}</p>}
    </>
  );
}

export function RatingButtons({ activityId }: { activityId: string }) {
  const { ratingOf, rate } = useApp();
  const { t } = useI18n();
  return (
    <div>
      <p className="mb-2 text-center text-sm font-bold text-muted">{t.howWasIt}</p>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(t.ratings) as Rating[]).map((r) => {
          const Icon = ICONS[r], on = ratingOf(activityId) === r;
          return (
            <button key={r} type="button" aria-pressed={on} onClick={() => rate(activityId, r)}
              className={`flex flex-col items-center gap-1 rounded-2xl border p-2 text-xs font-bold ${on ? "border-sky bg-sky/30" : "border-line"}`}>
              <Icon size={20} aria-hidden />{t.ratings[r]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
