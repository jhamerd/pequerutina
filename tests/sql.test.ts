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
  await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to authenticated;`);
  await db.exec(sql("schema.sql"));
  await db.exec(sql("seed.sql"));
  await db.exec(`insert into auth.users (id, raw_user_meta_data, email) values ('${A}','{}','jhamerdlc@gmail.com'), ('${B}','{}','b@b.pe')`);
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

it("los logros son privados de cada familia y la migración se puede repetir", async () => {
  await db.exec("reset role");
  await db.exec(sql("migracion-etapa14.sql"));
  await db.exec(sql("migracion-etapa14.sql"));
  await as(A);
  const { rows } = await db.query<{ id: string }>("select id from children limit 1");
  const kid = rows[0].id;
  await db.exec(`insert into child_milestones values ('${kid}','36-lenguaje-0','2026-12-29')`);
  await as(B);
  expect((await db.query("select * from child_milestones")).rows).toHaveLength(0);
  await expect(db.exec(`insert into child_milestones values ('${kid}','36-lenguaje-1','2026-12-29')`)).rejects.toThrow(/row-level/);
});

it("cada familia ve solo sus avisos y nadie lee las claves", async () => {
  await db.exec("reset role");
  await db.exec(sql("migracion-etapa15.sql"));
  await db.exec(sql("migracion-etapa15.sql"));
  await as(A);
  await db.exec(`insert into push_subscriptions (endpoint,user_id,p256dh,auth,routine_hour) values ('https://fcm.googleapis.com/a','${A}','p','a',8)`);
  await expect(db.query("select * from push_config")).rejects.toThrow(/permission/);
  await expect(db.exec(`update push_subscriptions set game_hour = 23`)).rejects.toThrow(/check/);
  await as(B);
  expect((await db.query("select * from push_subscriptions")).rows).toHaveLength(0);
});

it("solo el administrador da Premium y las invitaciones respetan sus cupos", async () => {
  await db.exec("reset role");
  await db.exec(sql("migracion-etapa11.sql"));
  await db.exec(sql("migracion-etapa16.sql"));
  await db.exec(sql("migracion-etapa16.sql"));
  const one = async (q: string) => Object.values((await db.query<Record<string, unknown>>(q)).rows[0])[0];

  await as(B);
  expect(await one("select is_admin()")).toBe(false);
  for (const q of ["select admin_overview()", "select admin_grant('b@b.pe', 30, null)", "select admin_create_invite('x', 30, null, 5)", `select admin_revoke('${B}')`])
    await expect(db.query(q)).rejects.toThrow(/not_admin/);
  await expect(db.query("select * from invites")).rejects.toThrow(/permission/);
  await expect(db.exec(`insert into premium_grants (user_id, until) values ('${B}', now() + interval '1 day')`)).rejects.toThrow(/permission/);
  expect(await one("select is_premium()")).toBe(false);

  await as(A);
  expect(await one("select is_admin()")).toBe(true);
  const code = await one("select admin_create_invite('piloto', 30, null, 1)") as string;

  await as(B);
  expect(await one(`select redeem_invite('${code}')->>'status'`)).toBe("ok");
  expect(await one(`select redeem_invite('${code}')->>'status'`)).toBe("already");
  expect(await one("select is_premium()")).toBe(true);
  expect(await one("select redeem_invite('noexiste')->>'status'")).toBe("invalid");

  await as(A);
  expect(await one(`select redeem_invite('${code}')->>'status'`)).toBe("full");
  await db.query(`select admin_revoke('${B}')`);
  await expect(db.query("select admin_grant('nadie@x.pe', 30, null)")).rejects.toThrow(/no_such_user/);
  await db.query("select admin_grant('B@b.pe ', null, now() + interval '2 days')");
  const info = await one("select admin_overview()") as { stats: { gifted: number }; invites: { uses: number }[] };
  expect(info.stats.gifted).toBe(1);
  expect(info.invites[0].uses).toBe(1);
  await db.query(`select admin_revoke('${B}')`);
  await as(B);
  expect(await one("select is_premium()")).toBe(false);
});

it("invitar a otra familia premia a ambas solo cuando la nueva juega", async () => {
  const N = "00000000-0000-0000-0000-0000000000aa";
  await db.exec("reset role");
  await db.exec(sql("migracion-etapa17.sql"));
  await db.exec(sql("migracion-etapa17.sql"));
  await db.exec(`insert into auth.users (id, raw_user_meta_data, email) values ('${N}','{}','n@n.pe'); delete from premium_grants;`);
  const one = async (q: string) => Object.values((await db.query<Record<string, unknown>>(q)).rows[0])[0];

  await as(A);
  const { code } = await one("select my_referral()") as { code: string };
  expect(await one(`select accept_referral('${code}')`)).toBe("self");
  await expect(db.query("select * from referrals")).rejects.toThrow(/permission/);
  await expect(db.query("select admin_referrals()")).resolves.toBeTruthy();

  await as(N);
  await expect(db.query("select admin_set_referral(365)")).rejects.toThrow(/not_admin/);
  expect(await one("select accept_referral('noexiste')")).toBe("invalid");
  expect(await one(`select accept_referral('${code}')`)).toBe("ok");
  expect(await one(`select accept_referral('${code}')`)).toBe("already");
  expect(await one("select claim_referral()->>'status'")).toBe("waiting");
  const kid = await one(`insert into children (user_id,name,birth_date,gender) values ('${N}','Nil','2023-01-01','nino') returning id`);
  await db.exec(`insert into daily_routines (child_id,routine_date,item_key,slot,activity_id,completed) values ('${kid}',current_date,'act:torre-vasos','tarde','torre-vasos',true)`);
  expect(await one("select claim_referral()->>'status'")).toBe("ok");
  expect(await one("select claim_referral()->>'status'")).toBe("none");
  expect(await one("select is_premium()")).toBe(true);

  await db.exec("reset role");
  expect(await one("select count(*)::int from premium_grants")).toBe(2);
  await db.exec(`delete from auth.users where id = '${N}'; delete from premium_grants;`);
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
  await fresh.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;`);
  await fresh.exec(sql("instalar.sql"));
  expect((await fresh.query("select id from public.activities")).rows).toHaveLength(ACTIVITIES.length);
}, 30_000);

it("planes: gratis ve parte del catálogo y un perfil; Premium, todo", async () => {
  const d = new PGlite();
  const C = "00000000-0000-0000-0000-00000000000c";
  await d.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to authenticated;`);
  await d.exec(sql("instalar.sql"));
  await d.exec(sql("migracion-etapa11.sql")); // se puede repetir
  await d.exec(`insert into auth.users values ('${C}','{}'); set request.uid = '${C}'; set role authenticated;`);
  const count = async () => (await d.query("select id from activities")).rows.length;
  const add = (name: string) => d.exec(`insert into children (user_id,name,birth_date,gender) values ('${C}','${name}','2023-01-01','nino')`);
  expect(await count()).toBe(12);
  await add("uno");
  await expect(add("dos")).rejects.toThrow(/free_plan_limit/);
  await d.exec("insert into children select id, user_id, 'editado', birth_date, gender, interests, hidden_habits, custom_habits, created_at from children on conflict (id) do update set name = excluded.name");
  await expect(d.exec(`insert into subscriptions values ('${C}','x','anual','authorized')`)).rejects.toThrow(/permission denied/);
  await d.exec(`reset role; insert into subscriptions values ('${C}','x','anual','authorized'); set role authenticated;`);
  expect(await count()).toBe(ACTIVITIES.length);
  await add("dos");
  await expect(d.exec("select delete_my_account()")).rejects.toThrow(/active_subscription/);
  await d.exec("reset role; update subscriptions set status='cancelled', paid_until=now() - interval '1 day'; set role authenticated;");
  expect(await count()).toBe(12);
}, 30_000);

it("libro de reclamaciones: numeración correlativa, plazo, sin lectura pública y con freno", async () => {
  await db.exec("reset role;");
  await db.exec(sql("migracion-etapa12.sql"));
  await db.exec(sql("migracion-etapa12.sql"));
  const hoja = (email: string) => JSON.stringify({ name: "Ana", docType: "DNI", docNumber: "1", address: "a", phone: "9", email, goodType: "servicio", amount: "", description: "d", kind: "reclamo", detail: "d", request: "r" });
  await db.exec("set role anon;");
  const send = async (email: string) => (await db.query<{ r: { code: string; date: string; dueDate: string } }>("select public.register_complaint($1::jsonb) r", [hoja(email)])).rows[0].r;
  const first = await send("a@x.pe"), second = await send("a@x.pe");
  expect(first.code).toMatch(/^\d{4}-000001$/);
  expect(second.code.endsWith("000002")).toBe(true);
  expect(Date.parse(first.dueDate) - Date.parse(first.date)).toBeGreaterThanOrEqual(19 * 86400000);
  await send("a@x.pe");
  await expect(send("A@x.pe")).rejects.toThrow(/too_many/);
  await expect(db.query("select * from public.complaints")).rejects.toThrow(/permission denied/);
  expect((await send("b@x.pe")).code.endsWith("000004")).toBe(true);
  await db.exec("reset role;");
});

it("piloto (etapa 18): solo el administrador lo ve, cuenta semanas 1-4 y no expone datos de niños", async () => {
  const d = new PGlite();
  const ADM = "00000000-0000-0000-0000-0000000000aa", USR = "00000000-0000-0000-0000-0000000000bb";
  await d.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to authenticated;`);
  await d.exec(sql("instalar.sql"));
  await d.exec(sql("migracion-etapa18.sql"));
  await d.exec(sql("migracion-etapa18.sql")); // idempotente
  await d.exec(`insert into auth.users (id, raw_user_meta_data, email, created_at) values
    ('${ADM}', '{}', 'jhamerdlc@gmail.com', '2026-12-01T15:00:00Z'),
    ('${USR}', '{}', 'familia@ejemplo.pe', '2026-12-01T15:00:00Z');
    insert into public.app_admins (user_id) values ('${ADM}') on conflict do nothing;`);
  const { rows } = await d.query<{ id: string }>(
    `insert into public.children (user_id, name, birth_date, gender) values ('${USR}', 'SecretoNombre', '2023-05-01', 'nina') returning id`);
  const kid = rows[0].id;
  await d.exec(`insert into public.activity_logs (child_id, log_date, note) values ('${kid}', '2026-12-02', 'NotaPrivada');
    insert into public.daily_routines (child_id, routine_date, item_key, slot, activity_id, completed) values
      ('${kid}', '2026-12-01', 'act:torre-vasos', 'manana', 'torre-vasos', true),
      ('${kid}', '2026-12-01', 'act:manitos', 'tarde', 'manitos', true),
      ('${kid}', '2026-12-03', 'act:mural', 'tarde', 'mural', true),
      ('${kid}', '2026-12-04', 'habit:dientes-am', 'manana', null, true),
      ('${kid}', '2026-12-10', 'act:torre-vasos', 'manana', 'torre-vasos', true),
      ('${kid}', '2026-12-23', 'act:manitos', 'tarde', 'manitos', true);`);

  // Usuario no administrador es rechazado por la base de datos
  await d.exec(`set request.uid = '${USR}'; set role authenticated;`);
  await expect(d.query("select public.admin_pilot()")).rejects.toThrow(/not_admin/);

  // Administrador obtiene métricas correctas sin nombres ni notas de niños
  await d.exec(`reset role; set request.uid = '${ADM}'; set role authenticated;`);
  const { rows: res } = await d.query<{ p: { total_accounts: number; week4_families: number; accounts: { email: string; w1: number; w2: number; w3: number; w4: number; last_played: string | null }[] } }>(
    "select public.admin_pilot() p");
  const pilot = res[0].p;
  expect(pilot.total_accounts).toBe(2);
  expect(pilot.week4_families).toBe(1);
  const fam = pilot.accounts.find((a) => a.email === "familia@ejemplo.pe")!;
  expect([fam.w1, fam.w2, fam.w3, fam.w4]).toEqual([2, 1, 0, 1]);
  expect(fam.last_played).toBe("2026-12-23");
  const raw = JSON.stringify(pilot);
  expect(raw).not.toContain("SecretoNombre");
  expect(raw).not.toContain("NotaPrivada");
}, 30_000);
