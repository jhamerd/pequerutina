import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Chip({ active, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return <button type="button" aria-pressed={active}
    className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold transition ${active ? "border-sage bg-sage text-on-primary" : "border-line bg-card text-ink"} ${className}`} {...p} />;
}

export const PageTitle = ({ title, sub }: { title: string; sub?: ReactNode }) => (
  <header className="mb-4">
    <h1 className="text-2xl font-extrabold">{title}</h1>
    {sub && <p className="text-muted">{sub}</p>}
  </header>
);
