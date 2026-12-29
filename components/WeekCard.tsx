"use client";
import { useEffect, useRef, useState } from "react";
import { share } from "@/lib/compartir";
import { referralLink } from "@/lib/invitacion";
import { streak, weekSummary } from "@/lib/summary";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";
import { useReferral } from "./Referral";

/** Imagen para compartir: solo números, sin nombre ni foto del peque. */
function draw(canvas: HTMLCanvasElement, lines: { brand: string; big: string; label: string; extra: string; foot: string }) {
  const c = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;
  c.fillStyle = "#0b2c4a"; c.fillRect(0, 0, 1080, 1080);
  for (const [x, y, r, color] of [[90, 120, 46, "#f2b93b"], [990, 160, 30, "#ff7a5c"], [130, 900, 30, "#5ed3b4"], [960, 880, 56, "#c3b1f7"], [900, 420, 18, "#8fd3f4"]] as const) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.textAlign = "center";
  const text = (s: string, y: number, size: number, color: string) => { c.fillStyle = color; c.font = `800 ${size}px ${font}`; c.fillText(s, 540, y, 980); };
  text(lines.brand, 190, 64, "#8fd3f4");
  text(lines.big, 600, 360, "#f2b93b");
  text(lines.label, 720, 60, "#ffffff");
  text(lines.extra, 820, 44, "#8fd3f4");
  text(lines.foot, 1000, 38, "#ffffff");
}

export function WeekCard() {
  const { child, data, activities, date } = useApp();
  const { t } = useI18n();
  const info = useReferral();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [msg, setMsg] = useState("");
  const { games, days } = weekSummary(data.routines, activities, child.id, date);
  const run = streak(data.routines, child.id, date);

  useEffect(() => {
    if (!games || !canvas.current) return;
    const lines = { brand: "PequeRutina", big: String(games), label: t.share.label(games), extra: run > 1 ? t.share.streak(run) : t.share.days(days), foot: window.location.host };
    void document.fonts.ready.then(() => canvas.current && draw(canvas.current, lines));
  }, [games, days, run, t]);

  if (!games) return null;
  const send = () => {
    const link = info?.days ? referralLink(info.code) : window.location.origin;
    canvas.current!.toBlob(async (blob) => {
      const file = blob ? new File([blob], "mi-semana.png", { type: "image/png" }) : undefined;
      const result = await share(t.share.message(games, link), file);
      setMsg(result === "copied" ? t.share.copied : result === "failed" ? link : "");
    }, "image/png");
  };
  return (
    <section className="mb-5 space-y-3 rounded-3xl border border-line bg-card p-4">
      <h2 className="text-lg font-extrabold">{t.share.title}</h2>
      <canvas ref={canvas} width={1080} height={1080} className="w-full rounded-2xl" aria-label={t.share.message(games, "")} role="img" />
      <button type="button" onClick={send} className="min-h-12 w-full rounded-full bg-sun font-extrabold text-night">{t.share.button}</button>
      {msg && <p role="status" className="break-all text-sm">{msg}</p>}
    </section>
  );
}
