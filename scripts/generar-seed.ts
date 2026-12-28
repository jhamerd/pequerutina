// Genera supabase/seed.sql desde lib/activities.ts (única fuente del catálogo).
import { readFileSync, writeFileSync } from "node:fs";
import { ACTIVITIES } from "../lib/activities";

const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const arr = (a: string[]) => (a.length ? `array[${a.map(q).join(",")}]` : "'{}'");

const rows = ACTIVITIES.map((a) =>
  `(${q(a.id)},${q(a.title)},${q(a.skill)},${q(a.goal)},${arr(a.interests)},${a.minMonths},${a.maxMonths},${a.duration},${q(a.energy)},${arr(a.materials)},${arr(a.steps)},${a.safety ? q(a.safety) : "null"})`);

writeFileSync(new URL("../supabase/seed.sql", import.meta.url),
  `-- Generado con: npm run seed\ninsert into public.activities (id,title,skill,goal,interests,min_months,max_months,duration,energy,materials,steps,safety) values\n${rows.join(",\n")}\non conflict (id) do update set title=excluded.title, skill=excluded.skill, goal=excluded.goal, interests=excluded.interests,\n  min_months=excluded.min_months, max_months=excluded.max_months, duration=excluded.duration, energy=excluded.energy,\n  materials=excluded.materials, steps=excluded.steps, safety=excluded.safety;\n`);
console.log(`${ACTIVITIES.length} dinámicas → supabase/seed.sql`);

// Un solo archivo para un proyecto nuevo: se pega entero en el SQL Editor.
const sql = (f: string) => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8");
writeFileSync(new URL("../supabase/instalar.sql", import.meta.url),
  `-- Generado con: npm run seed · Para un proyecto NUEVO: pegar todo y ejecutar una sola vez.\nbegin;\n\n${sql("schema.sql")}\n${sql("seed.sql")}\n${sql("migracion-etapa11.sql")}\n${sql("migracion-etapa12.sql")}\ncommit;\n`);
console.log("instalación completa → supabase/instalar.sql");
