"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Activity } from "@/lib/types";
import { RatingButtons, guideImage } from "./ActivityDetails";
import { useI18n } from "./LangProvider";

/** Juego paso a paso a pantalla completa: un paso grande a la vez. */
export function PlayMode({ activity: a, onFinish, onClose }: { activity: Activity; onFinish: () => void; onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const end = step === a.steps.length;
  const stepNum = Math.min(step + 1, a.steps.length);
  const image = guideImage(`${a.id}-${stepNum}`) ?? guideImage(a.id);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const next = () => {
    if (end) return onClose();
    if (step === a.steps.length - 1) onFinish();
    setStep(step + 1);
  };
  return (
    <dialog ref={ref} onClose={onClose} aria-label={a.title}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-sun p-0 text-night">
      <div className="mx-auto flex min-h-full max-w-md flex-col">
        <div className="space-y-3 p-5">
          <button type="button" onClick={onClose} className="flex min-h-11 items-center gap-1 font-extrabold"><X size={20} aria-hidden />{t.play.close}</button>
          <h2 className="text-3xl font-extrabold leading-none">{a.title}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="aspect-[4/3] w-full rounded-3xl bg-cream object-cover" />}
        </div>
        <div className="flex flex-1 flex-col gap-4 rounded-t-4xl bg-cream p-5">
          <div aria-hidden className="flex gap-2">
            {a.steps.map((s, i) => <span key={s} className={`h-2.5 flex-1 rounded-full transition ${i <= step ? "bg-sage" : "bg-line"}`} />)}
          </div>
          <div aria-live="polite">
            <p className="text-sm font-extrabold">{end ? t.play.done : t.play.stepOf(step + 1, a.steps.length)}</p>
            <p className="mt-2 font-display text-2xl font-bold leading-tight">{end ? t.howWasIt : a.steps[step]}</p>
          </div>
          {!end && a.safety && step === 0 && <p className="rounded-2xl bg-sun/30 p-3 text-sm">{a.safety}</p>}
          {end && <RatingButtons activityId={a.id} />}
          <div className="mt-auto flex gap-3">
            {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="min-h-14 rounded-full border-3 border-night px-6 font-extrabold">{t.play.back}</button>}
            <button type="button" onClick={next} className="min-h-14 flex-1 rounded-full bg-sage text-lg font-extrabold text-on-primary">
              {end ? t.ready : step === a.steps.length - 1 ? t.play.finish : t.play.next}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
