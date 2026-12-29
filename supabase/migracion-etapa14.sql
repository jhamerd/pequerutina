-- Etapa 14: logros por edad que marca la familia. Se puede ejecutar más de una vez.
create table if not exists public.child_milestones (
  child_id     uuid not null references public.children(id) on delete cascade,
  milestone_id text not null check (char_length(milestone_id) <= 40),
  achieved_on  date not null,
  primary key (child_id, milestone_id)
);
alter table public.child_milestones enable row level security;
drop policy if exists "logros de mis hijos" on public.child_milestones;
create policy "logros de mis hijos" on public.child_milestones for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())));
revoke all on public.child_milestones from anon;
grant select, insert, update, delete on public.child_milestones to authenticated;
