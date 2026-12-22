// Ejecuta schema.sql y seed.sql en Postgres (PGlite) simulando auth de Supabase.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import { ACTIVITIES } from "@/lib/activities";

const db = new PGlite();
const sql = (f: string) => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8");
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b";
const as = async (uid: string) => db.exec(`reset role; set request.uid = '${uid}'; set role authenticated;`);

beforeAll(async () => {
  await db.exec(`create role authenticated; create role anon; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql as $$ select current_setting('request.uid')::uuid $$;
    grant usage on schema auth, public to authenticated;`);
  await db.exec(sql("schema.sql"));
  await db.exec(sql("seed.sql"));
  await db.exec(`insert into auth.users values ('${A}','{}'), ('${B}','{}')`);
}, 30_000);

it("RLS: una familia no ve ni modifica datos de otra", async () => {
  await as(A);
  const { rows } = await db.query<{ id: string }>(
    `insert into children (user_id,name,birth_date,gender) values ('${A}','Lía','2023-01-15','nina') returning id`);
  const kid = rows[0].id;
  await db.exec(`insert into activity_logs (child_id,log_date,note) values ('${kid}','2026-12-21','primer salto')`);
  await as(B);
  expect((await db.query("select * from children")).rows).toHaveLength(0);
  expect((await db.query("select * from activity_logs")).rows).toHaveLength(0);
  await expect(db.exec(`insert into activity_logs (child_id,log_date,note) values ('${kid}','2026-12-21','x')`)).rejects.toThrow(/row-level/);
  await expect(db.exec(`insert into children (user_id,name,birth_date,gender) values ('${A}','x','2023-01-01','nino')`)).rejects.toThrow(/row-level/);
  expect((await db.query("select * from activities")).rows).toHaveLength(ACTIVITIES.length);
});

it("la migración de la etapa 2 se puede ejecutar sin romper nada", async () => {
  await db.exec("reset role");
  await db.exec(sql("migracion-etapa2.sql"));
  await db.exec("alter table public.daily_routines drop column planned");
  await db.exec(sql("migracion-etapa2.sql"));
  expect((await db.query("select planned from daily_routines")).rows).toEqual([]);
});

it("la migración de la etapa 3 se puede repetir", async () => {
  await db.exec("reset role");
  await db.exec("alter table public.daily_routines drop column skip_order");
  await db.exec(sql("migracion-etapa3.sql"));
  await db.exec(sql("migracion-etapa3.sql"));
  expect((await db.query("select skip_order from daily_routines")).rows).toEqual([]);
});

it("la migración de la etapa 5 se puede repetir", async () => {
  await db.exec("reset role");
  await db.exec("alter table public.children drop column hidden_habits, drop column custom_habits");
  await db.exec(sql("migracion-etapa5.sql"));
  await db.exec(sql("migracion-etapa5.sql"));
  expect((await db.query("select hidden_habits, custom_habits from children")).rows[0]).toEqual({ hidden_habits: [], custom_habits: [] });
});

it("eliminar la cuenta borra solo la propia, con todos sus datos", async () => {
  await db.exec("reset role");
  await db.exec(`insert into children (user_id,name,birth_date,gender) values ('${B}','Teo','2023-01-01','nino')`);
  await db.exec(sql("migracion-etapa10.sql"));
  await db.exec("set role anon");
  await expect(db.exec("select public.delete_my_account()")).rejects.toThrow(/permission denied/);
  await as(A);
  await db.exec("select public.delete_my_account()");
  await db.exec("reset role");
  expect((await db.query("select id from auth.users")).rows).toEqual([{ id: B }]);
  expect((await db.query("select name from children")).rows).toEqual([{ name: "Teo" }]);
  expect((await db.query("select * from activity_logs")).rows).toHaveLength(0);
});

it("instalar.sql deja un proyecto nuevo completo", async () => {
  const fresh = new PGlite();
  await fresh.exec(`create role authenticated; create role anon; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;`);
  await fresh.exec(sql("instalar.sql"));
  expect((await fresh.query("select id from public.activities")).rows).toHaveLength(ACTIVITIES.length);
}, 30_000);
