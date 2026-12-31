-- Etapa 18: métricas del piloto para el panel de administrador. Se puede ejecutar más de una vez.
-- Solo el administrador puede consultarlas (require_admin). No expone nombres, fotos ni notas de niños.
create or replace function public.admin_pilot() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  rows_json jsonb;
  total_cnt int;
  w4_cnt int;
begin
  perform public.require_admin();

  with base as (
    select
      u.id,
      u.email,
      u.created_at as registered_at,
      (u.created_at at time zone 'America/Lima')::date as reg_date
    from public.users p
    join auth.users u on u.id = p.id
  ),
  plays as (
    select distinct
      c.user_id,
      r.routine_date
    from public.daily_routines r
    join public.children c on c.id = r.child_id
    where r.completed and r.activity_id is not null
  ),
  per_user as (
    select
      b.id,
      b.email,
      b.registered_at,
      count(pl.routine_date) filter (where pl.routine_date between b.reg_date and b.reg_date + 6)::int as w1,
      count(pl.routine_date) filter (where pl.routine_date between b.reg_date + 7 and b.reg_date + 13)::int as w2,
      count(pl.routine_date) filter (where pl.routine_date between b.reg_date + 14 and b.reg_date + 20)::int as w3,
      count(pl.routine_date) filter (where pl.routine_date between b.reg_date + 21 and b.reg_date + 27)::int as w4,
      max(pl.routine_date) as last_played
    from base b
    left join plays pl on pl.user_id = b.id
    group by b.id, b.email, b.registered_at, b.reg_date
  )
  select
    count(*)::int,
    count(*) filter (where w4 > 0)::int,
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', id,
        'email', email,
        'registered_at', registered_at,
        'w1', w1,
        'w2', w2,
        'w3', w3,
        'w4', w4,
        'last_played', last_played
      ) order by registered_at desc
    ), '[]'::jsonb)
  into total_cnt, w4_cnt, rows_json
  from (select * from per_user order by registered_at desc limit 500) limited;

  return jsonb_build_object(
    'total_accounts', total_cnt,
    'week4_families', w4_cnt,
    'accounts', rows_json
  );
end $$;

revoke execute on function public.admin_pilot() from public, anon;
grant execute on function public.admin_pilot() to authenticated;
