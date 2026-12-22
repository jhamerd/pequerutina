"use client";
import { LangSelect, useI18n } from "./LangProvider";
import { useState, type FormEvent } from "react";
import { authError } from "@/lib/auth-errors";
import { supabase } from "@/lib/store/supabase";
import { LEGAL_VERSION } from "@/lib/i18n/legal";
import { LegalLinks } from "./LegalLinks";

export function AuthForm() {
  const { t, lang } = useI18n();
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ code?: string; message: string } | "confirm" | "reset" | "needEmail" | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(null);
    const res = signUp
      ? await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.origin, data: { accepted_terms: LEGAL_VERSION, accepted_at: new Date().toISOString() } } })
      : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) setProblem(res.error);
    else if (!res.data.session) setProblem("confirm");
  };
  const reset = async () => {
    if (!email.includes("@")) return setProblem("needEmail");
    const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nueva-clave` });
    setProblem(error ?? "reset");
  };
  const texts = { confirm: t.checkEmail, reset: t.resetSent, needEmail: t.needEmail };
  const msg = typeof problem === "string" ? texts[problem] : problem && authError(problem, lang);
  const input = "block min-h-12 w-full rounded-2xl border border-line bg-white px-4";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-3xl font-extrabold">PequeRutina</h1>
      <p className="text-muted">{t.tagline}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" required autoComplete="email" aria-label={t.email} placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={8} autoComplete={signUp ? "new-password" : "current-password"} aria-label={t.password} placeholder={t.passwordHint} value={password} onChange={(e) => setPassword(e.target.value)} />
        {signUp && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 size-5 shrink-0 accent-sage" />
            <span>{t.accept} <a className="underline" href="/terminos" target="_blank">{t.terms}</a> {t.and} <a className="underline" href="/privacidad" target="_blank">{t.privacy}</a>.</span>
          </label>
        )}
        <button disabled={busy} className="min-h-12 w-full rounded-full bg-sage font-extrabold disabled:opacity-50">{signUp ? t.createAccount : t.logIn}</button>
      </form>
      {msg && <p role="alert" className="text-sm">{msg}</p>}
      {!signUp && <button type="button" className="block text-sm underline" onClick={reset}>{t.forgot}</button>}
      <button type="button" className="font-bold underline" onClick={() => { setProblem(null); setSignUp(!signUp); }}>{signUp ? t.haveAccount : t.wantAccount}</button>
      <LangSelect />
      <LegalLinks />
    </main>
  );
}
