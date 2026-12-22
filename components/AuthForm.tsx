"use client";
import { LangSelect, useI18n } from "./LangProvider";
import { useState, type FormEvent } from "react";
import { authError } from "@/lib/auth-errors";
import { supabase } from "@/lib/store/supabase";

export function AuthForm() {
  const { t, lang } = useI18n();
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ code?: string; message: string } | "confirm" | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(null);
    const res = signUp
      ? await supabase!.auth.signUp({ email, password })
      : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) setProblem(res.error);
    else if (!res.data.session) setProblem("confirm");
  };
  const msg = problem === "confirm" ? t.checkEmail : problem && authError(problem, lang);
  const input = "block min-h-12 w-full rounded-2xl border border-line bg-white px-4";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-3xl font-extrabold">PequeRutina</h1>
      <p className="text-muted">{t.tagline}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" required autoComplete="email" aria-label={t.email} placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={8} autoComplete={signUp ? "new-password" : "current-password"} aria-label={t.password} placeholder={t.passwordHint} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="min-h-12 w-full rounded-full bg-sage font-extrabold disabled:opacity-50">{signUp ? t.createAccount : t.logIn}</button>
      </form>
      {msg && <p role="alert" className="text-sm">{msg}</p>}
      <button type="button" className="font-bold underline" onClick={() => setSignUp(!signUp)}>{signUp ? t.haveAccount : t.wantAccount}</button>
      <LangSelect />
    </main>
  );
}
