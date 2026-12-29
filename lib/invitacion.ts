const KEY = "pequerutina:invite";
const valid = (c: unknown): c is string => typeof c === "string" && /^[a-z0-9]{6,40}$/.test(c);

/** El código del enlace se guarda en el celular para que sobreviva al registro. */
export function pendingInvite(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("invitacion");
    if (valid(fromUrl)) { localStorage.setItem(KEY, fromUrl); return fromUrl; }
    const saved = localStorage.getItem(KEY);
    return valid(saved) ? saved : null;
  } catch { return null; }
}
export function clearInvite() { try { localStorage.removeItem(KEY); } catch {} }
export const isInviteCode = valid;
