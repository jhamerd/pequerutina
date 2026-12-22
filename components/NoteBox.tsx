"use client";
import { useI18n } from "./LangProvider";
import { useState, type FormEvent } from "react";
import { useApp } from "./AppProvider";
import { NoteItem } from "./NoteItem";

export function NoteBox() {
  const { addNote, data, child, date } = useApp();
  const { t } = useI18n();
  const todays = data.notes.filter((n) => n.childId === child.id && n.date === date);
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim()) { addNote(text.trim()); setText(""); } };
  return (
    <>
    <form onSubmit={submit} className="mt-5 rounded-3xl border border-line bg-white p-4">
      <label className="font-extrabold" htmlFor="nota">{t.todayNote}</label>
      <textarea id="nota" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.noteExample} className="mt-2 w-full rounded-2xl border border-line bg-cream p-3" />
      <button disabled={!text.trim()} className="min-h-10 rounded-full bg-sky px-5 font-bold disabled:opacity-50">{t.saveNote}</button>
    </form>
    {todays.length > 0 && <ul aria-label={t.todayNotes} className="mt-2 space-y-2">{todays.map((n) => <NoteItem key={n.id} note={n} />)}</ul>}
    </>
  );
}
