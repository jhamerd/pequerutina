"use client";
import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/store/supabase";

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (m.includes("email not confirmed")) return "Aún falta confirmar tu correo. Revisa tu bandeja de entrada.";
  if (m.includes("user already registered") || m.includes("already been registered")) return "Ya existe una cuenta con este correo. Prueba iniciando sesión.";
  if (m.includes("password should be at least") || m.includes("weak password")) return "La contraseña debe tener al menos 8 caracteres.";
  if (m.includes("unable to validate email") || m.includes("invalid format")) return "Ingresa un correo electrónico válido.";
  if (m.includes("rate limit") || m.includes("too many requests") || m.includes("for security purposes")) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Sin conexión. Revisa tu internet e inténtalo de nuevo.";
  return message;
}

export function AuthForm() {
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    const res = signUp
      ? await supabase!.auth.signUp({ email, password })
      : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) setMsg(translateAuthError(res.error.message));
    else if (!res.data.session) setMsg("Revisa tu correo para confirmar la cuenta y luego ingresa.");
  };
  const input = "block min-h-12 w-full rounded-2xl border border-line bg-white px-4";

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-3xl font-extrabold">PequeRutina</h1>
      <p className="text-muted">Juegos y rutinas sin pantallas para tu peque.</p>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" required autoComplete="email" aria-label="Correo" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={8} autoComplete={signUp ? "new-password" : "current-password"} aria-label="Contraseña" placeholder="Contraseña (8 o más)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="min-h-12 w-full rounded-full bg-sage font-extrabold disabled:opacity-50">{signUp ? "Crear cuenta" : "Ingresar"}</button>
      </form>
      {msg && <p role="alert" className="text-sm">{msg}</p>}
      <button type="button" className="font-bold underline" onClick={() => { setSignUp(!signUp); setMsg(""); }}>{signUp ? "Ya tengo cuenta" : "Quiero registrarme"}</button>
    </main>
  );
}
