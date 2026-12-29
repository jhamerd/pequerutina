-- El reloj: cada 15 minutos la base de datos pide a la app que envíe los avisos.
-- Se ejecuta solo en Supabase (usa extensiones que no existen en las pruebas locales).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('pequerutina-avisos', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://pequerutina.vercel.app/api/avisos',
    headers := jsonb_build_object('content-type', 'application/json',
      'x-cron-secret', (select value from public.push_config where key = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
$$);
