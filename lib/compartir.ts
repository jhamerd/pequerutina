/** Abre el menú de compartir del celular; si no hay, copia el texto. */
export async function share(text: string, file?: File): Promise<"shared" | "copied" | "failed"> {
  try {
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return "shared"; }
    if (navigator.share) { await navigator.share({ text }); return "shared"; }
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "shared" : "failed"; // cerrar el menú no es un error
  }
}
