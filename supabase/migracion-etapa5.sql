-- Solo si tus tablas se crearon antes de la etapa 5 (no hace falta en modo demo).
alter table public.children add column if not exists hidden_habits text[] not null default '{}';
alter table public.children add column if not exists custom_habits jsonb not null default '[]';
