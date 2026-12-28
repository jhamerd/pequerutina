# PequeRutina · MVP

PWA para planificar rutinas y dinámicas sin pantallas (1 a 7 años).

## Probar en tu computadora (modo demo, sin configurar nada)
Requiere Node 20.9 o superior.

    npm install
    npm run dev        # http://localhost:3000

En modo demo los datos quedan solo en el navegador.

## Respaldo
En *Perfil* puedes descargar y restaurar un archivo con perfiles, rutinas, calificaciones y notas.
En modo demo es la única copia fuera del navegador, y sirve para pasar los datos a otro dispositivo.

## Conectar Supabase
1. Crea un proyecto en supabase.com.
2. En SQL Editor ejecuta `supabase/schema.sql` y luego `supabase/seed.sql`.
3. Copia `.env.example` como `.env.local` y pega la URL y la clave anónima (nunca la `service_role`).
4. Si la confirmación por correo está activa, configura en Authentication la URL del sitio.

## Desplegar en Vercel
Sube la carpeta a un repositorio, impórtalo en Vercel y agrega las dos variables de entorno.
La instalación como app y el modo sin conexión solo funcionan en producción (HTTPS).

## Estructura
    app/(tabs)/      Hoy, Dinámicas, Rutina, Perfil
    app/api/generar  Endpoint para la IA (Fase 2, responde 501)
    components/      ActivityCard, Timeline, Filters, ChildForm, AppProvider…
    lib/             activities (catálogo), recommend (motor), habits, store/ (demo o Supabase)
    supabase/        schema.sql (tablas + RLS), seed.sql
    tests/           motor de recomendación y políticas RLS

## Comandos
    npm test            # pruebas
    npm run typecheck
    npm run seed        # regenera seed.sql tras editar lib/activities.ts

## Cómo recomienda
- La edad, el tiempo, la energía y los materiales son filtros estrictos.
- Los intereses y las calificaciones de días anteriores ordenan los resultados;
  lo hecho en los últimos 3 días baja de prioridad.
- El género solo se guarda en el perfil: no limita qué juegos se muestran.

## Antes de publicar para familias
- Que un profesional de educación inicial revise el catálogo y sus edades.
- Publica una política de privacidad: se guardan datos de menores
  (en Perú aplica la Ley N.° 29733 de protección de datos personales).
- Falta: recuperación de contraseña y borrado de la cuenta completa.

## Idiomas

Español, portugués e inglés. La app sigue el idioma del dispositivo (es-MX, es-AR → español; pt-BR → portugués; en → inglés; otros → inglés) y se puede cambiar a mano en Perfil, en el inicio y en el registro.

Para sumar un idioma: crea `lib/i18n/<id>.ts` (copia `en.ts`), traduce las dinámicas como en `activities-en.ts` y regístralo en `lib/i18n/index.ts`. `npm test` avisa si falta una traducción.

El nombre e instalación de la app (manifest) siguen en español.

## Conectar Supabase (proyecto nuevo)

1. SQL Editor → pega todo `supabase/instalar.sql` → Run (una sola vez). Si ya habías ejecutado `schema.sql`, ejecuta solo `migracion-etapa10.sql`.
2. Crea `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` (Project URL) y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (la clave **publishable** o la antigua `anon`). Nunca la `secret` ni la `service_role`.
3. Authentication → URL Configuration: Site URL `http://localhost:3000`; en Redirect URLs agrega `http://localhost:3000/**`.
4. Reinicia `npm run dev`.

El correo que trae Supabase solo envía a los miembros de tu organización y muy pocos mensajes por hora. Para vender hace falta configurar un SMTP propio (Authentication → Emails).

## Textos legales

`lib/i18n/legal.ts` es un borrador: completa lo que está entre [corchetes] y haz que lo revise un abogado.

## Planes y cobro (solo Perú)

Gratis: 1 perfil y 12 dinámicas. Premium: S/ 14.90 al mes o S/ 99 al año, con 7 días de prueba. Los precios están en `lib/planes.ts`.

Base de datos existente: ejecuta `supabase/migracion-etapa11.sql`.

Para cobrar (modo prueba):
1. Mercado Pago Developers → crea una aplicación de Suscripciones y usuarios de prueba (vendedor y comprador).
2. Publica la app en una dirección https (Mercado Pago no puede avisar a `localhost`).
3. Variables del servidor: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`, `APP_URL`.
4. En la aplicación de Mercado Pago → Webhooks: URL `APP_URL/api/pagos/aviso`, evento "Planes y suscripciones".

Probar Premium sin cobrar (SQL Editor; borra la fila después):

```sql
insert into public.subscriptions (user_id, mp_preapproval_id, plan, status, paid_until)
select id, 'prueba-manual', 'anual', 'cancelled', now() + interval '30 days' from auth.users where email = 'TU_CORREO'
on conflict (user_id) do update set paid_until = excluded.paid_until;
-- quitar: delete from public.subscriptions where mp_preapproval_id = 'prueba-manual';
```

Pendiente antes de vender: las dinámicas Premium aún viajan dentro del código de la app (las usa el modo demo).

## Libro de Reclamaciones

- Página pública: `/libro-de-reclamaciones`. Las hojas quedan en Supabase → Table Editor → `complaints`.
- Responde en máximo **15 días hábiles** (`due_date`) y anota la respuesta en `provider_response` y `responded_at`. La respuesta se envía por correo desde tu cuenta.
- Copia automática por correo (al consumidor y a ti): en Vercel agrega `SMTP_PASS` (contraseña de aplicación de Gmail) y opcionalmente `SMTP_USER`.
- **Pendiente:** completa el domicilio fiscal en `lib/empresa.ts`.
- En una base ya instalada ejecuta `supabase/migracion-etapa12.sql`.
