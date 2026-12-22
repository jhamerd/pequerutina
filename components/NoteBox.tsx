"use client";
import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useApp } from "./AppProvider";

export function NoteBox() {
  const { child, date, data, addNote, updateNote, deleteNote } = useApp();
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const todayNotes = data.notes.filter((n) => n.childId === child.id && n.date === date);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) { addNote(text.trim()); setText(""); }
  };

  const saveEdit = (e: FormEvent, id: string) => {
    e.preventDefault();
    if (!draft.trim()) return;
    updateNote(id, draft.trim());
    setEditingId(null);
  };

  return (
    <section className="mt-5 rounded-3xl border border-line bg-white p-4">
      <form onSubmit={submit}>
        <label className="font-extrabold" htmlFor="nota">Hito o nota de hoy</label>
        <textarea id="nota" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej.: se puso los zapatos solito" className="mt-2 w-full rounded-2xl border border-line bg-cream p-3" />
        <button disabled={!text.trim()} className="min-h-10 rounded-full bg-sky px-5 font-bold disabled:opacity-50">Guardar nota</button>
      </form>
      {todayNotes.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-line pt-3">
          {todayNotes.map((n) => (
            <li key={n.id} className="rounded-2xl bg-cream p-3 text-sm">
              {editingId === n.id ? (
                <form onSubmit={(e) => saveEdit(e, n.id)} className="space-y-2">
                  <textarea rows={2} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Editar nota" className="w-full rounded-xl border border-line bg-white p-2" />
                  <div className="flex gap-2">
                    <button disabled={!draft.trim()} className="min-h-9 rounded-full bg-sage px-4 text-xs font-bold disabled:opacity-50">Guardar</button>
                    <button type="button" onClick={() => setEditingId(null)} className="min-h-9 rounded-full border border-line bg-white px-4 text-xs font-bold">Cancelar</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <p className="flex-1 whitespace-pre-wrap">📝 {n.text}</p>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label="Editar nota" onClick={() => { setEditingId(n.id); setDraft(n.text); }}
                      className="grid size-8 place-items-center rounded-full text-muted hover:bg-white">
                      <Pencil size={15} aria-hidden />
                    </button>
                    <button type="button" aria-label="Borrar nota" onClick={() => deleteNote(n.id)}
                      className="grid size-8 place-items-center rounded-full text-danger hover:bg-white">
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
