-- Solo si tus tablas se crearon antes de la etapa 3 (no hace falta en modo demo).
alter table public.daily_routines add column if not exists skip_order int;
