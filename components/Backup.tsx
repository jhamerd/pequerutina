"use client";
import { useI18n } from "./LangProvider";
import { useState, type ChangeEvent } from "react";
import { journalText, makeBackup, parseBackup } from "@/lib/backup";
import type { Activity, Data } from "@/lib/types";
import { useApp } from "./AppProvider";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function RestoreButton({ activities, onRestore }: { activities: Activity[]; onRestore: (d: Data) => Promise<void> }) {
  const { t, lang } = useI18n();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target, file = input.files?.[0];
    if (!file) return;
    setMsg("");
    try {
      if (file.size > 5_000_000) throw new Error(t.fileTooBig);
      const data = parseBackup(await file.text(), activities, lang);
      const names = data.children.map((c) => c.name).join(", ");
      if (confirm(t.confirmRestore(names))) {
        setBusy(true);
        await onRestore(data);
        setMsg(t.restored);
      }
    } catch (err) {
      setMsg((err as Error).message);
    }
    setBusy(false);
    input.value = "";
  };
  return (
    <div>
      <label className="block cursor-pointer rounded-full border border-line bg-white py-3 text-center font-bold">
        {busy ? t.restoring : t.restoreBackup}
        <input type="file" accept=".json,application/json" disabled={busy} onChange={pick} className="sr-only" />
      </label>
      {msg && <p role="status" className="mt-1 text-center text-sm">{msg}</p>}
    </div>
  );
}

export function BackupSection() {
  const { data, child, activities, date, restore } = useApp();
  const { t, lang } = useI18n();
  return (
    <section className="mt-6 space-y-2">
      <h2 className="text-lg font-extrabold">{t.backup}</h2>
      <p className="text-sm text-muted">{t.backupHelp}</p>
      <button type="button" className="w-full rounded-full bg-sky py-3 font-bold" onClick={() => download(`${t.backupFile}-${date}.json`, makeBackup(data), "application/json")}>{t.downloadBackup}</button>
      <RestoreButton activities={activities} onRestore={restore} />
      <button type="button" className="w-full py-2 text-sm font-bold underline" onClick={() => download(`${t.journalFile}-${date}.txt`, journalText(data, child, activities, lang), "text/plain;charset=utf-8")}>{t.downloadJournal(child.name)}</button>
    </section>
  );
}
