-- Solo si ya habías ejecutado schema.sql antes de la etapa 2 (no hace falta en modo demo).
alter table public.daily_routines add column if not exists planned boolean not null default false;
