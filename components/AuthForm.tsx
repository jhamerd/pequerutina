"use client";
import { LangSelect, useI18n } from "./LangProvider";
import { useEffect, useState, type FormEvent } from "react";
import { pendingInvite, pendingReferral } from "@/lib/invitacion";
import { authError } from "@/lib/auth-errors";
import { supabase } from "@/lib/store/supabase";
import { LEGAL_VERSION } from "@/lib/i18n/legal";
import { LegalLinks } from "./LegalLinks";
import { Brand } from "./Logo";

export function AuthForm() {
  const { t, lang } = useI18n();
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ code?: string; message: string } | "confirm" | "reset" | "needEmail" | "acceptFirst" | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const [invite, setInvite] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  useEffect(() => { setInvite(pendingInvite()); setRef(pendingReferral()); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(null);
    const res = signUp
      ? await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.origin, data: { accepted_terms: LEGAL_VERSION, accepted_at: new Date().toISOString(), ...(invite ? { invite } : {}), ...(ref ? { ref } : {}) } } })
      : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) setProblem(res.error);
    else if (!res.data.session) setProblem("confirm");
  };
  const signInWithGoogle = async () => {
    if (signUp && !accepted) return setProblem("acceptFirst");
    setBusy(true); setProblem(null);
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin },
    });
    if (error) { setBusy(false); setProblem(error); }
  };
  const reset = async () => {
    if (!email.includes("@")) return setProblem("needEmail");
    const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nueva-clave` });
    setProblem(error ?? "reset");
  };
  const texts = { confirm: t.checkEmail, reset: t.resetSent, needEmail: t.needEmail, acceptFirst: t.acceptFirst };
  const msg = typeof problem === "string" ? texts[problem] : problem && authError(problem, lang);
  const input = "block min-h-12 w-full rounded-2xl border border-line bg-card px-4";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1><Brand className="text-3xl" logo="size-14" /></h1>
      <p className="text-muted">{t.tagline}</p>
      {invite && <p role="status" className="rounded-2xl bg-sun p-3 font-bold text-night">{t.invite.pending}</p>}
      {ref && !invite && <p role="status" className="rounded-2xl bg-sun p-3 font-bold text-night">{t.referral.pending}</p>}
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" required autoComplete="email" aria-label={t.email} placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={8} autoComplete={signUp ? "new-password" : "current-password"} aria-label={t.password} placeholder={t.passwordHint} value={password} onChange={(e) => setPassword(e.target.value)} />
        {signUp && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 size-5 shrink-0 accent-sage" />
            <span>{t.accept} <a className="underline" href="/terminos" target="_blank">{t.terms}</a> {t.and} <a className="underline" href="/privacidad" target="_blank">{t.privacy}</a>.</span>
          </label>
        )}
        <button disabled={busy} className="min-h-12 w-full rounded-full bg-sage text-on-primary font-extrabold disabled:opacity-50">{signUp ? t.createAccount : t.logIn}</button>
      </form>
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        <span>{t.or}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={signInWithGoogle}
        className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-card font-bold disabled:opacity-50"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        <span>{t.continueWithGoogle}</span>
      </button>
      {!signUp && <p className="text-center text-xs text-muted">{t.googleConsent}</p>}
      {msg && <p role="alert" className="text-sm">{msg}</p>}
      {!signUp && <button type="button" className="block text-sm underline" onClick={reset}>{t.forgot}</button>}
      <button type="button" className="font-bold underline" onClick={() => { setProblem(null); setSignUp(!signUp); }}>{signUp ? t.haveAccount : t.wantAccount}</button>
      <LangSelect />
      <LegalLinks />
    </main>
  );
}
