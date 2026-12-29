-- Etapa 13: fotos de perfil privadas. Se puede ejecutar más de una vez.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];

-- Cada cuenta solo entra en su propia carpeta: fotos/<id de la cuenta>/...
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'fotos propias') then
    create policy "fotos propias" on storage.objects for all to authenticated
      using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
      with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;
end $$;
