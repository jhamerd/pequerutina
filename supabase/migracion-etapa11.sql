-- Etapa 11: planes gratis y Premium. Se puede ejecutar más de una vez.

create table if not exists public.subscriptions (
  user_id            uuid primary key references public.users(id) on delete cascade,
  mp_preapproval_id  text not null unique,
  plan               text not null check (plan in ('mensual','anual')),
  status             text not null check (status in ('pending','authorized','paused','cancelled')),
  paid_until         timestamptz,
  updated_at         timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
-- La familia solo puede LEER su suscripción; la escribe el servidor cuando Mercado Pago confirma.
drop policy if exists "ver mi suscripcion" on public.subscriptions;
create policy "ver mi suscripcion" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

create or replace function public.is_premium() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.subscriptions s
    where s.user_id = auth.uid() and (s.status = 'authorized' or s.paid_until > now()));
$$;

alter table public.activities add column if not exists premium boolean not null default false;
update public.activities set premium = id not in ('animales-sonidos','baile-pausa','camino-cinta','cancion-nueva','cuento-senala','instrumentos-cocina','manitos','meter-sacar','mural','pelota-medias','titeres-media','torre-vasos') where owner_id is null;
drop policy if exists "ver catalogo y propias" on public.activities;
create policy "ver catalogo y propias" on public.activities for select to authenticated
  using (owner_id = (select auth.uid()) or (owner_id is null and (not premium or (select public.is_premium()))));

-- Plan gratis: un perfil. Editar los que ya existen siempre se permite.
create or replace function public.limit_free_children() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_premium()
     and not exists (select 1 from public.children where id = new.id)
     and exists (select 1 from public.children where user_id = new.user_id) then
    raise exception 'free_plan_limit';
  end if;
  return new;
end $$;
drop trigger if exists limit_free_children on public.children;
create trigger limit_free_children before insert on public.children for each row execute function public.limit_free_children();

-- No se puede borrar la cuenta con un cobro activo: seguiría cobrando.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'authorized') then
    raise exception 'active_subscription';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
