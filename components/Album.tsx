"use client";
import { gamesDone, STICKERS } from "@/lib/stickers";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";

const COLORS = ["#8fd3f4", "#f2b93b", "#ff7a5c", "#5ed3b4", "#c3b1f7", "#ffb3c7"];
const BODIES = [
  "M32 8c14 0 24 11 24 26S46 56 32 56 8 49 8 34 18 8 32 8Z",
  "M14 14c8-8 28-8 36 0s8 28 0 36-28 8-36 0-8-28 0-36Z",
  "M32 6c5 0 8 9 13 13s13 7 13 13-8 9-13 14-8 12-13 12-8-8-13-12S6 39 6 32s8-9 13-13S27 6 32 6Z",
  "M10 56V30C10 16 20 8 32 8s22 8 22 22v26l-7-6-8 6-7-6-7 6-8-6Z",
];

/** Personajes propios: cuatro formas, seis colores y un detalle distinto en cada vuelta. */
function Critter({ n }: { n: number }) {
  const extra = Math.floor(n / 6) % 4;
  return (
    <svg viewBox="0 0 64 64" className="w-full" aria-hidden>
      <path d={BODIES[(n + Math.floor(n / 4)) % 4]} fill={COLORS[n % 6]} stroke="#0b2c4a" strokeWidth="2.5" strokeLinejoin="round" />
      <g fill="#0b2c4a"><circle cx="24" cy="30" r="3.5" /><circle cx="40" cy="30" r="3.5" /></g>
      <path d={n % 3 === 2 ? "M26 39h12q-1 9-6 9t-6-9Z" : "M25 40q7 7 14 0"} fill={n % 3 === 2 ? "#0b2c4a" : "none"} stroke="#0b2c4a" strokeWidth="2.5" strokeLinecap="round" />
      {extra === 1 && <path d="M32 9V2M32 2h.1" stroke="#0b2c4a" strokeWidth="4" strokeLinecap="round" />}
      {extra === 2 && <g fill="#fff" opacity=".8"><circle cx="18" cy="40" r="3" /><circle cx="46" cy="40" r="3" /></g>}
      {extra === 3 && <path d="m22 14 4-9 6 7 6-7 4 9Z" fill="#f2b93b" stroke="#0b2c4a" strokeWidth="2" strokeLinejoin="round" />}
    </svg>
  );
}

export function Album() {
  const { child, data } = useApp();
  const { t } = useI18n();
  const got = Math.min(gamesDone(data.routines, child.id), STICKERS);
  return (
    <section className="mb-5 rounded-3xl border border-line bg-card p-4">
      <h2 className="text-lg font-extrabold">{t.album.title(child.name)}</h2>
      <p className="mb-3 text-sm text-muted">{got >= STICKERS ? t.album.full : t.album.count(got, STICKERS)}</p>
      <ul className="grid grid-cols-6 gap-2">
        {Array.from({ length: STICKERS }, (_, i) => (
          <li key={i} aria-label={t.album.item(i + 1, i < got)} className="aspect-square">
            {i < got ? <Critter n={i} /> : <span className="flex h-full items-center justify-center rounded-full border-2 border-dashed border-line text-muted" aria-hidden>?</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
