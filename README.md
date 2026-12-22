# PequeRutina

PWA móvil-first para planificar rutinas diarias y dinámicas **sin pantallas** para niños de 1 a 7 años.

## Qué incluye
- **Hoy:** hasta 3 dinámicas sugeridas por edad, filtros de tiempo (`≤ 10/20/30 min`), energía, *Sin materiales* o *En casa*, motivo de recomendación, botón para cambiar sugerencia y notas/hitos del día editables.
- **Dinámicas:** catálogo curado de **48 dinámicas** (cubriendo las 5 áreas de desarrollo desde los 12 meses), buscador, filtro por área, planificación directa a la rutina de hoy (**Mañana / Tarde / Noche**) y creación/edición de **dinámicas propias** de la familia.
- **Rutina:** línea de tiempo por franjas con barra de progreso, hábitos adaptativos y personalizables por hijo, y pasos/materiales/calificación desplegables sin salir de la rutina.
- **Perfil:** gestión multi-hijo (con selector rápido en cabecera), resumen semanal de los últimos 7 días con racha y balance por áreas, y bitácora editable.

## Probar en tu computadora (modo demo, sin configurar nada)
Requiere Node 20.9 o superior.

```bash
npm install
npm run dev        # servidor de desarrollo en http://localhost:3000
```

Para probar exactamente como en producción:

```bash
npm run build
npm run start      # servidor de producción en http://localhost:3000
```

En modo demo los datos quedan solo en el navegador (`localStorage`).

## Conectar Supabase (opcional para sincronizar entre dispositivos)
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En SQL Editor ejecuta `supabase/schema.sql` y luego `supabase/seed.sql` (48 dinámicas).
3. Copia `.env.example` como `.env.local` y pega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (nunca la `service_role`).
4. Si la confirmación por correo está activa, configura en Authentication la URL del sitio.

## Subir a GitHub y desplegar en un servidor de prueba (Vercel)
1. Crea un repositorio vacío en GitHub y enlázalo:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/pequerutina.git
   git push -u origin main
   ```
2. Importa el repositorio en [vercel.com](https://vercel.com) (detecta Next.js automáticamente).
3. Si vas a usar Supabase, agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en *Environment Variables* (si las dejas vacías, Vercel desplegará en modo demo).
4. La instalación como PWA y el Service Worker se activan automáticamente en HTTPS de producción.

## Estructura
- `app/(tabs)/` — Hoy, Dinámicas, Rutina, Perfil
- `app/api/generar/` — Endpoint reservado para IA (Fase 2, exige JWT y responde 501)
- `components/` — `AppProvider`, `ActivityCard`, `Timeline`, `Filters`, `CustomActivityForm`, `WeeklySummary`, `ChildSwitcher`, `NoteBox`, `ChildForm`, `AuthForm`
- `lib/` — `activities` (catálogo), `recommend` (motor), `habits`, `routine`, `stats`, `dates`, `store/` (demo o Supabase)
- `supabase/` — `schema.sql` (tablas + RLS) y `seed.sql`
- `tests/` — motor de recomendación, hábitos, resumen semanal y políticas RLS en PGlite

## Comandos
```bash
npm test            # pruebas unitarias y RLS (Vitest + PGlite)
npm run typecheck   # verificación estricta de TypeScript
npm run build       # compilación de producción
npm run seed        # regenera supabase/seed.sql tras editar lib/activities.ts
```

## Cómo recomienda
- La edad, el tiempo, la energía y los materiales son filtros estrictos.
- Los intereses y las calificaciones de días anteriores ordenan los resultados con ventanas de caducidad y tope por área; lo completado en los últimos 3 días baja de prioridad salvo si pediste repetirlo.
- El género solo se guarda en el perfil: no limita qué juegos se muestran.

## Antes de publicar para familias externas
- Que un profesional de educación inicial revise el catálogo y sus edades.
- Publicar política de privacidad y consentimiento (se guardan datos de menores; en Perú aplica la Ley N.° 29733).
- Agregar recuperación de contraseña, borrado completo de cuenta y soporte offline completo en modo Supabase.
