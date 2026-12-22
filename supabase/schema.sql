-- PequeRutina · esquema para Supabase (ejecutar en SQL Editor, luego seed.sql)

create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  created_at timestamptz not null default now()
);

create table public.children (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  birth_date date not null check (birth_date <= current_date),
  gender     text not null check (gender in ('nina','nino','sin_especificar')),
  interests  text[] not null default '{}'
             check (interests <@ array['arte','movimiento','musica','cuentos','bloques']),
  hidden_habits text[] not null default '{}',
  custom_habits jsonb  not null default '[]',
  created_at timestamptz not null default now()
);
create index children_user_idx on public.children(user_id);

create table public.activities (
  id         text primary key,
  owner_id   uuid references public.users(id) on delete cascade, -- null = catálogo público
  title      text not null,
  skill      text not null check (skill in ('motricidad_fina','motricidad_gruesa','lenguaje','autonomia','creatividad')),
  goal       text not null,
  interests  text[] not null,
  min_months int  not null check (min_months >= 0),
  max_months int  not null,
  duration   int  not null check (duration in (10,20,30)),
  energy     text not null check (energy in ('activa','tranquila')),
  materials  text[] not null default '{}',
  steps      text[] not null,
  safety     text,
  check (max_months >= min_months)
);

create table public.daily_routines (
  id           uuid primary key default gen_random_uuid(),
  child_id     uuid not null references public.children(id) on delete cascade,
  routine_date date not null,
  item_key     text not null,               -- 'habit:dientes-am' | 'act:torre-vasos'
  slot         text not null check (slot in ('manana','tarde','noche')),
  activity_id  text references public.activities(id) on delete cascade,
  completed    boolean not null default false,
  planned      boolean not null default false, -- agregada a mano a la rutina
  skip_order   int,                            -- sugerencia cambiada ese día (1, 2, 3…)
  completed_at timestamptz,
  unique (child_id, routine_date, item_key)
);

create table public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.children(id) on delete cascade,
  log_date    date not null,
  activity_id text references public.activities(id) on delete cascade,
  rating      text check (rating in ('encanto','normal','repetir')),
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  -- o es una calificación (actividad + rating) o es una nota del día
  check ((activity_id is not null and rating is not null and note is null)
      or (activity_id is null and rating is null and note is not null))
);
create unique index one_rating_per_day on public.activity_logs(child_id, log_date, activity_id);
create index logs_child_date_idx on public.activity_logs(child_id, log_date desc);

-- Crea la fila en public.users al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security: cada familia solo ve lo suyo
alter table public.users          enable row level security;
alter table public.children       enable row level security;
alter table public.activities     enable row level security;
alter table public.daily_routines enable row level security;
alter table public.activity_logs  enable row level security;

create policy "perfil propio" on public.users for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "hijos propios" on public.children for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "ver catalogo y propias" on public.activities for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy "crear propias" on public.activities for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "editar propias" on public.activities for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "borrar propias" on public.activities for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "rutina de mis hijos" on public.daily_routines for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())));

create policy "bitacora de mis hijos" on public.activity_logs for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())));

grant select, insert, update, delete on
  public.users, public.children, public.activities, public.daily_routines, public.activity_logs
  to authenticated;

-- Etapa 10: cada persona puede eliminar su cuenta. Se puede ejecutar más de una vez.
-- Borra solo al usuario que hace la llamada; sus datos caen en cascada.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
