const valid = (c: unknown): c is string => typeof c === "string" && /^[a-z0-9]{6,40}$/.test(c);

/** El código de un enlace se guarda en el celular para que sobreviva al registro. */
function pendingCode(param: string, key: string): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(param);
    if (valid(fromUrl)) { localStorage.setItem(key, fromUrl); return fromUrl; }
    const saved = localStorage.getItem(key);
    return valid(saved) ? saved : null;
  } catch { return null; }
}
const forget = (key: string) => { try { localStorage.removeItem(key); } catch {} };

/** Invitación del administrador (Premium de regalo). */
export const pendingInvite = () => pendingCode("invitacion", "pequerutina:invite");
export const clearInvite = () => forget("pequerutina:invite");
/** Invitación de otra familia. */
export const pendingReferral = () => pendingCode("amiga", "pequerutina:ref");
export const clearReferral = () => forget("pequerutina:ref");
export const isInviteCode = valid;
export const referralLink = (code: string) => `${window.location.origin}/hoy?amiga=${code}`;
