-- Etapa 15: avisos al celular. Se puede ejecutar más de una vez.
create table if not exists public.push_subscriptions (
  endpoint     text primary key check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  user_id      uuid not null references public.users(id) on delete cascade,
  p256dh       text not null check (char_length(p256dh) <= 200),
  auth         text not null check (char_length(auth) <= 100),
  lang         text not null default 'es' check (lang in ('es','pt','en')),
  tz           text not null default 'America/Lima' check (char_length(tz) <= 60),
  routine_hour int check (routine_hour between 7 and 21),
  game_hour    int check (game_hour between 7 and 21),
  last_routine date,
  last_game    date,
  seen_at      timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "mis avisos" on public.push_subscriptions;
create policy "mis avisos" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;
-- El servidor necesita leer los nombres y lo jugado para escribir el aviso
grant select on public.children, public.daily_routines to service_role;

-- Claves de envío: nadie salvo el servidor puede leerlas.
create table if not exists public.push_config (key text primary key, value text not null);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
grant select, insert, update on public.push_config to service_role;
insert into public.push_config (key, value)
  values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;
