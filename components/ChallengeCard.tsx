"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Share2, Sparkles } from "lucide-react";
import { share } from "@/lib/compartir";
import { CHALLENGE_DAYS, challengeDays, readChallengeStart, saveChallengeStart } from "@/lib/reto";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";

export function ChallengeCard() {
  const { child, data, date, premium } = useApp();
  const { t } = useI18n();
  const [startDate, setStartDate] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setStartDate(readChallengeStart(child.id));
    setMsg("");
  }, [child.id]);

  const done = challengeDays(data.routines, child.id, startDate);
  const completed = done >= CHALLENGE_DAYS;

  const start = () => {
    saveChallengeStart(child.id, date);
    setStartDate(date);
  };

  const onShare = async () => {
    const link = window.location.origin;
    const result = await share(t.challenge.shareMessage(link));
    setMsg(result === "copied" ? t.share.copied : result === "failed" ? link : "");
  };

  return (
    <section
      aria-labelledby="challenge-heading"
      className={`my-3 space-y-3 rounded-3xl border p-4 shadow-sm ${completed ? "border-sun bg-sun/25" : "border-line bg-card"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id="challenge-heading" className="min-w-0 font-display text-lg font-extrabold leading-snug">
          {t.challenge.title}
        </h2>
        {startDate && (
          <span className="shrink-0 rounded-full bg-sun px-2.5 py-1 text-xs font-extrabold text-night">
            {t.challenge.dayOf(done, CHALLENGE_DAYS)}
          </span>
        )}
      </div>

      {!startDate ? (
        <>
          <p className="text-sm text-muted">{t.challenge.intro}</p>
          <button
            type="button"
            onClick={start}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sun font-extrabold text-night"
          >
            <Sparkles size={18} aria-hidden />
            {t.challenge.start}
          </button>
        </>
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1.5" role="list" aria-label={t.challenge.dayOf(done, CHALLENGE_DAYS)}>
            {Array.from({ length: CHALLENGE_DAYS }, (_, i) => {
              const checked = i < done;
              return (
                <div
                  key={i}
                  role="listitem"
                  aria-label={t.challenge.box(i + 1, checked)}
                  className={`grid aspect-square place-items-center rounded-2xl border-2 text-xs font-extrabold transition ${
                    checked ? "border-sage bg-sage text-on-primary" : "border-line bg-cream text-muted"
                  }`}
                >
                  {checked ? <Check size={16} strokeWidth={3} aria-hidden /> : i + 1}
                </div>
              );
            })}
          </div>

          {completed && (
            <div className="space-y-2.5 pt-1">
              <p role="status" className="text-sm font-extrabold text-night">
                {t.challenge.congrats(child.name)}
              </p>
              <button
                type="button"
                onClick={onShare}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sage font-extrabold text-on-primary"
              >
                <Share2 size={18} aria-hidden />
                {t.share.button}
              </button>
              {msg && <p role="status" className="break-all text-xs text-night">{msg}</p>}
              {!premium && (
                <div className="rounded-2xl border border-line bg-card p-3 text-center">
                  <p className="mb-2 text-xs text-muted">{t.challenge.upsell}</p>
                  <Link
                    href="/premium"
                    className="inline-flex min-h-10 items-center justify-center rounded-full bg-sun px-5 text-sm font-extrabold text-night"
                  >
                    {t.pay.see}
                  </Link>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
