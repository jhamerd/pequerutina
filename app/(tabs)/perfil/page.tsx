"use client";
import { useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ChildForm } from "@/components/ChildForm";
import { WeeklySummary } from "@/components/WeeklySummary";
import { Chip, PageTitle } from "@/components/ui";
import { RATINGS } from "@/lib/labels";

const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-PE", { day: "numeric", month: "short" });

export default function Perfil() {
  const { child, children, selectChild, saveChild, deleteChild, updateNote, deleteNote, data, activities, signOut, userEmail } = useApp();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const history = [
    ...data.notes.filter((n) => n.childId === child.id).map((n) => ({ key: n.id, noteId: n.id, date: n.date, text: n.text })),
    ...data.ratings.filter((r) => r.childId === child.id).map((r) => ({
      key: r.date + r.activityId, noteId: null as string | null, date: r.date,
      text: `${activities.find((a) => a.id === r.activityId)?.title ?? "Dinámica"} · ${RATINGS[r.rating]}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  const saveEdit = (e: FormEvent, id: string) => {
    e.preventDefault();
    if (!draft.trim()) return;
    updateNote(id, draft.trim());
    setEditingId(null);
  };

  return (
    <>
      <PageTitle title="Perfil" />
      <div className="mb-4 flex flex-wrap gap-2">
        {children.map((c) => <Chip key={c.id} active={!adding && c.id === child.id} onClick={() => { setAdding(false); setEditingId(null); selectChild(c.id); }}>{c.name}</Chip>)}
        <Chip active={adding} onClick={() => setAdding(true)}>+ Agregar</Chip>
      </div>
      <ChildForm key={adding ? "new" : child.id} initial={adding ? undefined : child} onSave={(c) => { saveChild(c); setAdding(false); }} />
      {!adding && <WeeklySummary />}
      <h2 className="mt-6 mb-2 text-lg font-extrabold">Bitácora de {child.name}</h2>
      {history.length ? (
        <ul className="space-y-2">
          {history.map((h) => (
            <li key={h.key} className="rounded-2xl border border-line bg-white p-3 text-sm">
              {h.noteId && editingId === h.noteId ? (
                <form onSubmit={(e) => saveEdit(e, h.noteId!)} className="space-y-2">
                  <textarea rows={2} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Editar nota" className="w-full rounded-xl border border-line bg-cream p-2" />
                  <div className="flex gap-2">
                    <button disabled={!draft.trim()} className="min-h-9 rounded-full bg-sage px-4 text-xs font-bold disabled:opacity-50">Guardar</button>
                    <button type="button" onClick={() => setEditingId(null)} className="min-h-9 rounded-full border border-line bg-white px-4 text-xs font-bold">Cancelar</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex gap-3">
                    <span className="shrink-0 font-bold">{fmt(h.date)}</span>
                    <span className="whitespace-pre-wrap">{h.noteId ? `📝 ${h.text}` : h.text}</span>
                  </div>
                  {h.noteId && (
                    <div className="flex shrink-0 gap-1">
                      <button type="button" aria-label="Editar nota" onClick={() => { setEditingId(h.noteId); setDraft(h.text); }}
                        className="grid size-8 place-items-center rounded-full text-muted hover:bg-cream">
                        <Pencil size={15} aria-hidden />
                      </button>
                      <button type="button" aria-label="Borrar nota" onClick={() => deleteNote(h.noteId!)}
                        className="grid size-8 place-items-center rounded-full text-danger hover:bg-cream">
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">Aquí aparecerán tus notas y calificaciones.</p>}
      <div className="mt-6 flex justify-between text-sm font-bold">
        <button type="button" className="text-danger underline" onClick={() => confirm(`¿Borrar el perfil de ${child.name} y todo su historial?`) && deleteChild(child.id)}>Borrar perfil</button>
        {signOut && <button type="button" className="underline" onClick={signOut}>Cerrar sesión</button>}
      </div>
      {signOut && userEmail && <p className="mt-4 text-center text-xs text-muted">Sesión iniciada como {userEmail}</p>}
      {!signOut && <p className="mt-4 text-center text-xs text-muted">Modo demo: los datos quedan solo en este navegador.</p>}
    </>
  );
}
