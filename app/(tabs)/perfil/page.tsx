"use client";
import { LangSelect, useI18n } from "@/components/LangProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mail } from "lucide-react";
import { COMPANY } from "@/lib/empresa";
import { Upsell } from "@/components/Upsell";
import { PhotoPicker } from "@/components/Avatar";
import { PARENT } from "@/lib/fotos";
import { useApp } from "@/components/AppProvider";
import { AccountSection } from "@/components/AccountSection";
import { BackupSection } from "@/components/Backup";
import { ChildForm } from "@/components/ChildForm";
import { HabitsEditor } from "@/components/HabitsEditor";
import { NoteItem } from "@/components/NoteItem";
import { InviteFamily } from "@/components/Referral";
import { Reminders } from "@/components/Reminders";
import { Chip, PageTitle } from "@/components/ui";

export default function Perfil() {
  const { child, children, selectChild, saveChild, deleteChild, data, activities, signOut, email, premium, isAdmin } = useApp();
  const { t, locale } = useI18n();
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const history = [
    ...data.notes.filter((n) => n.childId === child.id).map((n) => ({ key: n.id, date: n.date, note: n, text: "" })),
    ...data.ratings.filter((r) => r.childId === child.id).map((r) => ({
      key: r.date + r.activityId, date: r.date, note: undefined,
      text: `${activities.find((a) => a.id === r.activityId)?.title ?? t.game} · ${t.ratings[r.rating]}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <>
      <PageTitle title={t.nav.profile} />
      <div className="mb-4 flex flex-wrap gap-2">
        {children.map((c) => <Chip key={c.id} active={!adding && c.id === child.id} onClick={() => { setAdding(false); selectChild(c.id); }}>{c.name}</Chip>)}
        <Chip active={adding} onClick={() => (premium || !children.length ? setAdding(true) : router.push("/premium"))}>{t.add}</Chip>
      </div>
      {!adding && (
        <section aria-label={t.photo.title} className="mb-5 rounded-3xl border border-line bg-card p-4">
          <div className="flex items-start gap-3">
            <PhotoPicker key={child.id} id={child.id} name={child.name} label={child.name} />
            <PhotoPicker id={PARENT} name={t.photo.parentShort} label={t.photo.parent} />
          </div>
          <p className="mt-3 text-center text-xs text-muted">{t.photo.privacy}</p>
        </section>
      )}
      {isAdmin && <Link href="/admin" className="mb-4 flex min-h-12 items-center justify-center rounded-full bg-night font-extrabold text-white">Panel de administrador</Link>}
      {!adding && !premium && <Upsell />}
      {!adding && <Reminders />}
      {!adding && <InviteFamily />}
      {signOut && <Link href="/premium" className="mb-4 block font-bold underline">{t.pay.myPlan}</Link>}
      <ChildForm key={adding ? "new" : child.id} initial={adding ? undefined : child} onSave={(c) => { saveChild(c); setAdding(false); }} />
      {!adding && <HabitsEditor key={`habitos-${child.id}`} />}
      <h2 className="mt-6 mb-2 text-lg font-extrabold">{t.journalOf(child.name)}</h2>
      {history.length ? (
        <ul className="space-y-2">
          {history.map((h) => h.note
            ? <NoteItem key={h.key} note={h.note} label={fmt(h.date)} />
            : <li key={h.key} className="flex gap-3 rounded-2xl border border-line bg-card p-3 text-sm"><span className="shrink-0 font-bold">{fmt(h.date)}</span>{h.text}</li>)}
        </ul>
      ) : <p className="text-muted">{t.journalEmpty}</p>}
      <div className="mt-6"><LangSelect /></div>
      <a
        href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(t.feedback.subject)}`}
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-card font-extrabold text-night"
      >
        <Mail size={18} aria-hidden />
        {t.feedback.button}
      </a>
      <BackupSection />
      <div className="mt-6 flex justify-between text-sm font-bold">
        <button type="button" className="text-danger underline" onClick={() => confirm(t.confirmDeleteProfile(child.name)) && deleteChild(child.id)}>{t.deleteProfile}</button>
      </div>
      <AccountSection signOut={signOut} />
      {email && <p className="mt-4 text-center text-sm text-muted">{t.signedInAs} <strong>{email}</strong></p>}
      {!signOut && <p className="mt-4 text-center text-xs text-muted">{t.demoMode}</p>}
    </>
  );
}
