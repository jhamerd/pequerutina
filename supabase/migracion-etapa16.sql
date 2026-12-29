-- Etapa 16: administrador, Premium de regalo y enlaces de invitación. Se puede ejecutar más de una vez.
create table if not exists public.app_admins (user_id uuid primary key references public.users(id) on delete cascade);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
insert into public.app_admins (user_id)
  select p.id from public.users p join auth.users u on u.id = p.id where lower(u.email) = 'jhamerdlc@gmail.com'
  on conflict do nothing;

create table if not exists public.invites (
  code          text primary key,
  label         text not null check (char_length(label) between 1 and 80),
  days          int check (days between 1 and 730),
  premium_until timestamptz,
  max_uses      int not null default 1 check (max_uses between 1 and 1000),
  uses          int not null default 0,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  check ((days is null) <> (premium_until is null))
);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

create table if not exists public.premium_grants (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  until       timestamptz not null,
  invite_code text references public.invites(code),
  created_at  timestamptz not null default now(),
  unique (user_id, invite_code)
);
alter table public.premium_grants enable row level security;
drop policy if exists "ver mis regalos" on public.premium_grants;
create policy "ver mis regalos" on public.premium_grants for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.premium_grants from anon, authenticated;
grant select on public.premium_grants to authenticated;

create or replace function public.is_premium() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.subscriptions s
      where s.user_id = auth.uid() and (s.status = 'authorized' or s.paid_until > now()))
    or exists (select 1 from public.premium_grants g where g.user_id = auth.uid() and g.until > now());
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;

create or replace function public.require_admin() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
end $$;

-- Canjear un enlace. La fila se bloquea para que no se usen más cupos de los que hay.
create or replace function public.redeem_invite(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i public.invites; mine timestamptz; new_until timestamptz;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into i from public.invites where code = p_code for update;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  select g.until into mine from public.premium_grants g where g.user_id = auth.uid() and g.invite_code = p_code;
  if found then return jsonb_build_object('status', 'already', 'until', mine); end if;
  if not i.active or i.premium_until <= now() then return jsonb_build_object('status', 'closed'); end if;
  if i.uses >= i.max_uses then return jsonb_build_object('status', 'full'); end if;
  new_until := coalesce(i.premium_until, now() + make_interval(days => i.days));
  insert into public.premium_grants (user_id, until, invite_code) values (auth.uid(), new_until, p_code);
  update public.invites set uses = uses + 1 where code = p_code;
  return jsonb_build_object('status', 'ok', 'until', new_until);
end $$;

create or replace function public.admin_overview() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'stats', jsonb_build_object(
      'accounts', (select count(*) from public.users),
      'active_week', (select count(*) from (
          select c.user_id from public.daily_routines r join public.children c on c.id = r.child_id
          where r.completed and r.activity_id is not null and r.routine_date > current_date - 7
          group by c.user_id having count(distinct r.routine_date) >= 2) x),
      'gifted', (select count(distinct user_id) from public.premium_grants where until > now()),
      'paying', (select count(*) from public.subscriptions where status = 'authorized')),
    'users', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select u.id, u.email, u.created_at,
          (select max(g.until) from public.premium_grants g where g.user_id = u.id and g.until > now()) as gift_until,
          exists (select 1 from public.subscriptions s where s.user_id = u.id and (s.status = 'authorized' or s.paid_until > now())) as subscribed
        from auth.users u order by u.created_at desc limit 500) x), '[]'::jsonb),
    'invites', coalesce((select jsonb_agg(i order by i.created_at desc) from public.invites i), '[]'::jsonb));
end $$;

create or replace function public.admin_grant(p_email text, p_days int, p_until timestamptz) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare uid uuid; new_until timestamptz;
begin
  perform public.require_admin();
  select p.id into uid from public.users p join auth.users u on u.id = p.id where lower(u.email) = lower(trim(p_email));
  if uid is null then raise exception 'no_such_user'; end if;
  new_until := coalesce(p_until, now() + make_interval(days => p_days));
  if new_until is null or new_until <= now() then raise exception 'bad_date'; end if;
  insert into public.premium_grants (user_id, until) values (uid, new_until);
  return new_until;
end $$;

-- Quita solo lo regalado; una suscripción pagada no se toca.
create or replace function public.admin_revoke(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.premium_grants set until = now() where user_id = p_user and until > now();
end $$;

create or replace function public.admin_create_invite(p_label text, p_days int, p_until timestamptz, p_max int) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  perform public.require_admin();
  if p_until <= now() then raise exception 'bad_date'; end if;
  insert into public.invites (code, label, days, premium_until, max_uses) values (c, trim(p_label), p_days, p_until, p_max);
  return c;
end $$;

create or replace function public.admin_set_invite(p_code text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.invites set active = p_active where code = p_code;
end $$;

revoke execute on function public.is_admin(), public.require_admin(), public.redeem_invite(text), public.admin_overview(),
  public.admin_grant(text, int, timestamptz), public.admin_revoke(uuid), public.admin_create_invite(text, int, timestamptz, int),
  public.admin_set_invite(text, boolean) from public, anon;
grant execute on function public.is_admin(), public.redeem_invite(text), public.admin_overview(),
  public.admin_grant(text, int, timestamptz), public.admin_revoke(uuid), public.admin_create_invite(text, int, timestamptz, int),
  public.admin_set_invite(text, boolean) to authenticated;
