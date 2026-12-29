-- Etapa 17: invita a otra familia. Se puede ejecutar más de una vez.
create table if not exists public.app_settings (key text primary key, value int not null);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings values ('referral_days', 30) on conflict do nothing;

create table if not exists public.referral_codes (
  user_id uuid primary key references public.users(id) on delete cascade,
  code    text not null unique
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;

create table if not exists public.referrals (
  invitee     uuid primary key references public.users(id) on delete cascade,
  referrer    uuid not null references public.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  rewarded_at timestamptz,
  check (invitee <> referrer)
);
alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;

-- Mi enlace y cómo van mis invitaciones
create or replace function public.my_referral() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.referral_codes values (auth.uid(), substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    on conflict (user_id) do nothing;
  select code into c from public.referral_codes where user_id = auth.uid();
  return jsonb_build_object('code', c,
    'days', (select value from public.app_settings where key = 'referral_days'),
    'joined', (select count(*) from public.referrals where referrer = auth.uid()),
    'rewarded', (select count(*) from public.referrals where referrer = auth.uid() and rewarded_at is not null));
end $$;

-- Solo cuentas nuevas, una sola vez
create or replace function public.accept_referral(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if coalesce((select value from public.app_settings where key = 'referral_days'), 0) = 0 then return 'off'; end if;
  select user_id into who from public.referral_codes where code = p_code;
  if who is null then return 'invalid'; end if;
  if who = auth.uid() then return 'self'; end if;
  if (select created_at from auth.users where id = auth.uid()) < now() - interval '7 days' then return 'old'; end if;
  insert into public.referrals (invitee, referrer) values (auth.uid(), who) on conflict (invitee) do nothing;
  return case when found then 'ok' else 'already' end;
end $$;

-- El premio llega cuando la familia invitada juega por primera vez. Máximo 6 premios a quien invita.
create or replace function public.claim_referral() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.referrals; d int; u uuid; winners uuid[];
begin
  select * into r from public.referrals where invitee = auth.uid() and rewarded_at is null for update;
  if not found then return jsonb_build_object('status', 'none'); end if;
  select value into d from public.app_settings where key = 'referral_days';
  if coalesce(d, 0) = 0 then return jsonb_build_object('status', 'none'); end if;
  if not exists (select 1 from public.daily_routines x join public.children c on c.id = x.child_id
      where c.user_id = auth.uid() and x.completed and x.activity_id is not null) then
    return jsonb_build_object('status', 'waiting');
  end if;
  -- Bloquea a quien invita para que el tope se respete aunque dos invitados jueguen a la vez
  perform 1 from public.users where id = r.referrer for update;
  winners := array[auth.uid()];
  if (select count(*) from public.referrals where referrer = r.referrer and rewarded_at is not null) < 6 then
    winners := winners || r.referrer;
  end if;
  foreach u in array winners loop
    -- Se suma a lo que ya tenga de regalo
    insert into public.premium_grants (user_id, until)
      select u, greatest(now(), coalesce(max(g.until), now())) + make_interval(days => d) from public.premium_grants g where g.user_id = u;
  end loop;
  update public.referrals set rewarded_at = now() where invitee = auth.uid();
  return jsonb_build_object('status', 'ok', 'days', d);
end $$;

-- El administrador decide cuántos días se regalan (0 = apagado)
create or replace function public.admin_referrals() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'days', (select value from public.app_settings where key = 'referral_days'),
    'joined', (select count(*) from public.referrals),
    'rewarded', (select count(*) from public.referrals where rewarded_at is not null));
end $$;

create or replace function public.admin_set_referral(p_days int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_days is null or p_days < 0 or p_days > 365 then raise exception 'bad_date'; end if;
  update public.app_settings set value = p_days where key = 'referral_days';
end $$;

revoke execute on function public.my_referral(), public.accept_referral(text), public.claim_referral(),
  public.admin_referrals(), public.admin_set_referral(int) from public, anon;
grant execute on function public.my_referral(), public.accept_referral(text), public.claim_referral(),
  public.admin_referrals(), public.admin_set_referral(int) to authenticated;
