"use client";
import { Camera, Trash2 } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { useApp } from "./AppProvider";
import { useI18n } from "./LangProvider";

export function Avatar({ id, name, className = "size-12" }: { id: string; name: string; className?: string }) {
  const { photos } = useApp();
  return photos[id]
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={photos[id]} alt={name} className={`shrink-0 rounded-full object-cover ${className}`} />
    : <span role="img" aria-label={name} className={`grid shrink-0 place-items-center rounded-full bg-mint font-display text-xl font-extrabold text-night ${className}`}>{name.trim().charAt(0).toUpperCase()}</span>;
}

export function PhotoPicker({ id, name, label }: { id: string; name: string; label: string }) {
  const { photos, setPhoto, removePhoto } = useApp();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target, file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    await setPhoto(id, file);
    setBusy(false);
    input.value = "";
  };
  return (
    <div className="flex flex-1 flex-col items-center gap-2 text-center">
      <label className="group relative cursor-pointer">
        <Avatar id={id} name={name} className={`size-24 ring-4 ring-sage transition group-hover:scale-105 ${busy ? "animate-pulse" : ""}`} />
        <span className="absolute -right-1 bottom-0 grid size-9 place-items-center rounded-full bg-sun text-night"><Camera size={18} aria-hidden /></span>
        <input type="file" accept="image/*" disabled={busy} onChange={pick} className="sr-only" aria-label={`${photos[id] ? t.photo.change : t.photo.add}: ${label}`} />
      </label>
      <span className="text-sm font-bold">{label}</span>
      {photos[id] && (
        <button type="button" onClick={() => removePhoto(id)} className="flex min-h-9 items-center gap-1 text-xs text-muted underline"><Trash2 size={13} aria-hidden />{t.photo.remove}</button>
      )}
    </div>
  );
}
