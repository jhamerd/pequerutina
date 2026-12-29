import { supabase } from "./store/supabase";

/** Fotos privadas de la familia: cada cuenta solo puede ver y cambiar las suyas. */
export const BUCKET = "fotos";
export const PARENT = "cuenta";
const PREFIX = "pequerutina:foto:";

/** Recorta al centro y reduce a 512 px. Al redibujar se descartan la ubicación y demás metadatos. */
export async function squarePhoto(file: File, size = 512): Promise<Blob> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(size, side);
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("canvas"))), "image/jpeg", 0.85));
}

const dataUrl = (b: Blob) => new Promise<string>((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result as string);
  r.onerror = () => fail(r.error);
  r.readAsDataURL(b);
});

/** Devuelve { clave: url } de las fotos guardadas. La clave es el id del peque o PARENT. */
export async function loadPhotos(userId: string | undefined, keys: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (!supabase) {
    for (const k of [PARENT, ...keys]) { const v = localStorage.getItem(PREFIX + k); if (v) out[k] = v; }
    return out;
  }
  if (!userId) return out;
  const bucket = supabase.storage.from(BUCKET);
  const { data } = await bucket.list(userId);
  await Promise.all((data ?? []).map(async (f) => {
    const { data: blob } = await bucket.download(`${userId}/${f.name}`);
    if (blob) out[f.name.replace(/\.jpg$/, "")] = await dataUrl(blob);
  }));
  return out;
}

export async function savePhoto(userId: string | undefined, key: string, file: File): Promise<string> {
  const blob = await squarePhoto(file);
  const url = await dataUrl(blob);
  if (!supabase) localStorage.setItem(PREFIX + key, url);
  else {
    const { error } = await supabase.storage.from(BUCKET).upload(`${userId}/${key}.jpg`, blob, { upsert: true, contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
  }
  return url;
}

export async function removePhoto(userId: string | undefined, key: string): Promise<void> {
  if (!supabase) return localStorage.removeItem(PREFIX + key);
  const { error } = await supabase.storage.from(BUCKET).remove([`${userId}/${key}.jpg`]);
  if (error) throw new Error(error.message);
}

/** Antes de eliminar la cuenta: la base de datos no borra los archivos por sí sola. */
export async function removeAllPhotos(): Promise<boolean> {
  const { data: auth } = await supabase!.auth.getUser();
  if (!auth.user) return false;
  const bucket = supabase!.storage.from(BUCKET);
  const { data, error } = await bucket.list(auth.user.id);
  // Si el almacén aún no está creado, no hay fotos que borrar
  if (error) return /not found/i.test(error.message);
  if (!data.length) return true;
  return !(await bucket.remove(data.map((f) => `${auth.user!.id}/${f.name}`))).error;
}
