-- Etapa 12: Libro de Reclamaciones. Se puede ejecutar más de una vez.

-- Sin relación con users: las hojas se conservan aunque se elimine la cuenta.
create table if not exists public.complaints (
  id                bigint generated always as identity primary key,
  code              text not null unique,
  created_at        timestamptz not null default now(),
  due_date          date not null,
  name              text not null check (length(name) between 1 and 120),
  doc_type          text not null check (doc_type in ('DNI','CE','OTRO')),
  doc_number        text not null check (length(doc_number) between 1 and 20),
  address           text not null check (length(address) between 1 and 200),
  phone             text not null check (length(phone) between 1 and 30),
  email             text not null check (length(email) between 3 and 200),
  guardian          text not null default '' check (length(guardian) <= 120),
  good_type         text not null check (good_type in ('producto','servicio')),
  amount            numeric(10,2) check (amount >= 0),
  description       text not null check (length(description) between 1 and 500),
  kind              text not null check (kind in ('reclamo','queja')),
  detail            text not null check (length(detail) between 1 and 3000),
  request           text not null check (length(request) between 1 and 1000),
  lang              text not null default 'es',
  -- La empresa completa estos dos al responder (Table Editor de Supabase)
  provider_response text,
  responded_at      timestamptz
);
create table if not exists public.complaint_counter (year int primary key, last int not null);

-- Nadie lee ni escribe las tablas desde la app: solo el panel de Supabase.
alter table public.complaints enable row level security;
alter table public.complaint_counter enable row level security;
revoke all on public.complaints, public.complaint_counter from anon, authenticated;
grant select, update on public.complaints to service_role;

create or replace function public.register_complaint(d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Lima')::date;
  y int := extract(year from today);
  n int;
  due date := today;
  business int := 0;
  new_code text;
begin
  -- Freno contra envíos masivos
  if (select count(*) from public.complaints where lower(email) = lower(d->>'email') and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.complaints where created_at > now() - interval '1 day') >= 100 then
    raise exception 'too_many';
  end if;
  -- 15 días hábiles (sin descontar feriados: así la fecha límite nunca queda más tarde de lo legal)
  while business < 15 loop
    due := due + 1;
    if extract(isodow from due) < 6 then business := business + 1; end if;
  end loop;
  -- Numeración correlativa: si la hoja falla, el número no se consume
  insert into public.complaint_counter as c (year, last) values (y, 1)
    on conflict (year) do update set last = c.last + 1 returning last into n;
  new_code := y || '-' || lpad(n::text, 6, '0');
  insert into public.complaints (code, due_date, name, doc_type, doc_number, address, phone, email, guardian, good_type, amount, description, kind, detail, request, lang)
  values (new_code, due, d->>'name', d->>'docType', d->>'docNumber', d->>'address', d->>'phone', d->>'email', coalesce(d->>'guardian',''),
    d->>'goodType', nullif(d->>'amount','')::numeric, d->>'description', d->>'kind', d->>'detail', d->>'request', coalesce(d->>'lang','es'));
  return jsonb_build_object('code', new_code, 'date', today, 'dueDate', due);
end $$;
revoke execute on function public.register_complaint(jsonb) from public;
grant execute on function public.register_complaint(jsonb) to anon, authenticated;
