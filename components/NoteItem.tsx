"use client";
import { useI18n } from "./LangProvider";
import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Note } from "@/lib/types";
import { useApp } from "./AppProvider";

export function NoteItem({ note, label }: { note: Note; label?: string }) {
  const { editNote, deleteNote } = useApp();
  const { t } = useI18n();
  const [draft, setDraft] = useState<string | null>(null);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!draft?.trim()) return;
    editNote(note, draft.trim());
    setDraft(null);
  };

  return (
    <li className="rounded-2xl border border-line bg-card p-3 text-sm">
      {draft === null ? (
        <div className="flex items-start gap-3">
          {label && <span className="shrink-0 font-bold">{label}</span>}
          <span className="flex-1 break-words">📝 {note.text}</span>
          <button type="button" aria-label={t.editNote} className="-my-2 p-2" onClick={() => setDraft(note.text)}><Pencil size={16} aria-hidden /></button>
          <button type="button" aria-label={t.deleteNote} className="-my-2 p-2 text-danger" onClick={() => confirm(t.confirmDeleteNote) && deleteNote(note.id)}><Trash2 size={16} aria-hidden /></button>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-2">
          <textarea aria-label={t.noteText} rows={2} maxLength={500} autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full rounded-xl border border-line bg-cream p-2" />
          <div className="flex gap-4 font-bold">
            <button disabled={!draft.trim()} className="min-h-10 rounded-full bg-sage text-on-primary px-4 disabled:opacity-50">{t.save}</button>
            <button type="button" className="underline" onClick={() => setDraft(null)}>{t.cancel}</button>
          </div>
        </form>
      )}
    </li>
  );
}
