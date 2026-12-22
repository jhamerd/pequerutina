type Page<T> = { data: T[] | null; error: { message: string } | null };

/** Supabase corta cada respuesta (1000 filas por defecto): pide páginas hasta que venga una vacía. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Page<T>>, size = 1000): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const { data, error } = await page(all.length, all.length + size - 1);
    if (error) throw new Error(error.message);
    if (!data?.length) return all;
    all.push(...data);
  }
}
