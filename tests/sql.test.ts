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
  await db.exec(`create role authenticated; create schema auth;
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
  const noteRes = await db.query<{ id: string }>(`insert into activity_logs (child_id,log_date,note) values ('${kid}','2026-12-21','primer salto') returning id`);
  const noteId = noteRes.rows[0].id;
  await db.exec(`insert into daily_routines (child_id,routine_date,item_key,slot,activity_id,completed) values ('${kid}','2026-12-21','act:mural','tarde','mural',false)`);
  await as(B);
  expect((await db.query("select * from children")).rows).toHaveLength(0);
  expect((await db.query("select * from activity_logs")).rows).toHaveLength(0);
  expect((await db.query("select * from daily_routines")).rows).toHaveLength(0);
  await db.exec(`delete from daily_routines where child_id = '${kid}'`);
  await db.exec(`update activity_logs set note = 'hack' where id = '${noteId}'`);
  await db.exec(`delete from activity_logs where id = '${noteId}'`);
  await expect(db.exec(`insert into activity_logs (child_id,log_date,note) values ('${kid}','2026-12-21','x')`)).rejects.toThrow(/row-level/);
  await expect(db.exec(`insert into children (user_id,name,birth_date,gender) values ('${A}','x','2023-01-01','nino')`)).rejects.toThrow(/row-level/);
  expect((await db.query("select * from activities")).rows).toHaveLength(ACTIVITIES.length);
  await as(A);
  expect((await db.query<{ note: string }>(`select note from activity_logs where id = '${noteId}'`)).rows[0].note).toBe("primer salto");
  await db.exec(`update activity_logs set note = 'primer salto alto' where id = '${noteId}'`);
  expect((await db.query<{ note: string }>(`select note from activity_logs where id = '${noteId}'`)).rows[0].note).toBe("primer salto alto");
  await db.exec(`delete from activity_logs where id = '${noteId}'`);
  expect((await db.query("select * from activity_logs")).rows).toHaveLength(0);
  expect((await db.query("select * from daily_routines")).rows).toHaveLength(1);
  await db.exec(`delete from daily_routines where child_id = '${kid}' and routine_date = '2026-12-21' and item_key = 'act:mural'`);
  expect((await db.query("select * from daily_routines")).rows).toHaveLength(0);

  // Actividades propias (owner_id): solo el dueño las ve, edita y borra
  await db.exec(`insert into activities (id,owner_id,title,skill,goal,interests,min_months,max_months,duration,energy,materials,steps)
    values ('custom:barcos','${A}','Barcos en tina','creatividad','Soplar y explorar',array['arte'],24,71,10,'tranquila','{}',array['Llenar tina','Soplar barco'])`);
  expect((await db.query("select * from activities")).rows).toHaveLength(ACTIVITIES.length + 1);
  await as(B);
  expect((await db.query("select * from activities")).rows).toHaveLength(ACTIVITIES.length);
  await db.exec(`update activities set title = 'hack' where id = 'custom:barcos'`);
  await db.exec(`delete from activities where id = 'custom:barcos'`);
  await expect(db.exec(`insert into activities (id,owner_id,title,skill,goal,interests,min_months,max_months,duration,energy,materials,steps)
    values ('custom:spoof',null,'Catálogo falso','creatividad','x','{}',12,35,10,'tranquila','{}',array['a'])`)).rejects.toThrow(/row-level/);
  await as(A);
  expect((await db.query<{ title: string }>("select title from activities where id = 'custom:barcos'")).rows[0].title).toBe("Barcos en tina");
  await db.exec(`update activities set title = 'Barcos veloces' where id = 'custom:barcos'`);
  expect((await db.query<{ title: string }>("select title from activities where id = 'custom:barcos'")).rows[0].title).toBe("Barcos veloces");
  await db.exec(`delete from activities where id = 'custom:barcos'`);
  expect((await db.query("select * from activities")).rows).toHaveLength(ACTIVITIES.length);
});
