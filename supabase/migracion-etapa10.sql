-- Etapa 10: cada persona puede eliminar su cuenta. Se puede ejecutar más de una vez.
-- Borra solo al usuario que hace la llamada; sus datos caen en cascada.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
