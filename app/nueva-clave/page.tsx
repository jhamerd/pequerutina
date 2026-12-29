"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/LangProvider";
import { authError } from "@/lib/auth-errors";
import { supabase } from "@/lib/store/supabase";

/** Destino del enlace de "olvidé mi contraseña": Supabase abre una sesión temporal. */
export default function NuevaClave() {
  const { t, lang } = useI18n();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ code?: string; message: string } | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabase) { setReady(false); return; }
    // getSession espera a que el cliente termine de leer el enlace
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await supabase!.auth.updateUser({ password });
    setProblem(error);
    setDone(!error);
  };

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-3xl font-extrabold">{t.newPassword}</h1>
      {ready === null && <p>{t.loading}</p>}
      {ready === false && <p role="alert">{t.linkExpired}</p>}
      {ready && !done && (
        <form onSubmit={submit} className="space-y-3">
          <input type="password" required minLength={8} autoComplete="new-password" aria-label={t.newPassword} placeholder={t.passwordHint} value={password} onChange={(e) => setPassword(e.target.value)}
            className="block min-h-12 w-full rounded-2xl border border-line bg-card px-4" />
          <button className="min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold">{t.savePassword}</button>
        </form>
      )}
      {problem && <p role="alert" className="text-sm">{authError(problem, lang)}</p>}
      {done && <p role="status">{t.passwordSaved}</p>}
      <Link className="inline-block font-bold underline" href="/hoy">{t.backToApp}</Link>
    </main>
  );
}
