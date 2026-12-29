"use client";
import { useState } from "react";
import { cancelSubscription } from "@/lib/pagos/cliente";
import { removeAllPhotos } from "@/lib/fotos";
import { supabase } from "@/lib/store/supabase";
import { useI18n } from "./LangProvider";
import { LegalLinks } from "./LegalLinks";

/** Cerrar sesión y eliminar la cuenta (solo con cuenta) y enlaces legales. */
export function AccountSection({ signOut }: { signOut?: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = async () => {
    if (!confirm(t.confirmDeleteAccount)) return;
    setBusy(true); setFailed(false);
    // Primero se corta el cobro; si no se puede, la cuenta no se borra
    if (!(await cancelSubscription())) { setBusy(false); setFailed(true); return; }
    if (!(await removeAllPhotos())) { setBusy(false); setFailed(true); return; }
    const { error } = await supabase!.rpc("delete_my_account");
    if (error) { setBusy(false); setFailed(true); return; }
    // La cuenta ya no existe: solo se borra la sesión de este navegador
    await supabase!.auth.signOut({ scope: "local" });
  };

  return (
    <div className="mt-6 space-y-3">
      {signOut && (
        <div className="flex justify-between text-sm font-bold">
          <button type="button" className="underline" onClick={signOut}>{t.signOut}</button>
          <button type="button" disabled={busy} className="text-danger underline disabled:opacity-50" onClick={remove}>{t.deleteAccount}</button>
        </div>
      )}
      {failed && <p role="alert" className="text-sm text-danger">{t.deleteAccountError}</p>}
      <LegalLinks />
    </div>
  );
}
