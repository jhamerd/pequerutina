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

Español e inglés. La app sigue el idioma del dispositivo (es-MX, es-AR → español; en → inglés; otros → inglés) y se puede cambiar a mano en Perfil, en el inicio y en el registro.

Para sumar un idioma: crea `lib/i18n/<id>.ts` (copia `en.ts`), traduce las dinámicas como en `activities-en.ts` y regístralo en `lib/i18n/index.ts`. `npm test` avisa si falta algo en inglés.

El nombre e instalación de la app (manifest) siguen en español.
