-- Generado con: npm run seed · Para un proyecto NUEVO: pegar todo y ejecutar una sola vez.
begin;

-- PequeRutina · esquema para Supabase (ejecutar en SQL Editor, luego seed.sql)

create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  created_at timestamptz not null default now()
);

create table public.children (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  birth_date date not null check (birth_date <= current_date),
  gender     text not null check (gender in ('nina','nino','sin_especificar')),
  interests  text[] not null default '{}'
             check (interests <@ array['arte','movimiento','musica','cuentos','bloques']),
  hidden_habits text[] not null default '{}',
  custom_habits jsonb  not null default '[]',
  created_at timestamptz not null default now()
);
create index children_user_idx on public.children(user_id);

create table public.activities (
  id         text primary key,
  owner_id   uuid references public.users(id) on delete cascade, -- null = catálogo público
  title      text not null,
  skill      text not null check (skill in ('motricidad_fina','motricidad_gruesa','lenguaje','autonomia','creatividad')),
  goal       text not null,
  interests  text[] not null,
  min_months int  not null check (min_months >= 0),
  max_months int  not null,
  duration   int  not null check (duration in (10,20,30)),
  energy     text not null check (energy in ('activa','tranquila')),
  materials  text[] not null default '{}',
  steps      text[] not null,
  safety     text,
  check (max_months >= min_months)
);

create table public.daily_routines (
  id           uuid primary key default gen_random_uuid(),
  child_id     uuid not null references public.children(id) on delete cascade,
  routine_date date not null,
  item_key     text not null,               -- 'habit:dientes-am' | 'act:torre-vasos'
  slot         text not null check (slot in ('manana','tarde','noche')),
  activity_id  text references public.activities(id) on delete cascade,
  completed    boolean not null default false,
  planned      boolean not null default false, -- agregada a mano a la rutina
  skip_order   int,                            -- sugerencia cambiada ese día (1, 2, 3…)
  completed_at timestamptz,
  unique (child_id, routine_date, item_key)
);

create table public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.children(id) on delete cascade,
  log_date    date not null,
  activity_id text references public.activities(id) on delete cascade,
  rating      text check (rating in ('encanto','normal','repetir')),
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  -- o es una calificación (actividad + rating) o es una nota del día
  check ((activity_id is not null and rating is not null and note is null)
      or (activity_id is null and rating is null and note is not null))
);
create unique index one_rating_per_day on public.activity_logs(child_id, log_date, activity_id);
create index logs_child_date_idx on public.activity_logs(child_id, log_date desc);

-- Crea la fila en public.users al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security: cada familia solo ve lo suyo
alter table public.users          enable row level security;
alter table public.children       enable row level security;
alter table public.activities     enable row level security;
alter table public.daily_routines enable row level security;
alter table public.activity_logs  enable row level security;

create policy "perfil propio" on public.users for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "hijos propios" on public.children for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "ver catalogo y propias" on public.activities for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
create policy "crear propias" on public.activities for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "editar propias" on public.activities for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "borrar propias" on public.activities for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "rutina de mis hijos" on public.daily_routines for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())));

create policy "bitacora de mis hijos" on public.activity_logs for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.user_id = (select auth.uid())));

grant select, insert, update, delete on
  public.users, public.children, public.activities, public.daily_routines, public.activity_logs
  to authenticated;

-- Etapa 10: cada persona puede eliminar su cuenta. Se puede ejecutar más de una vez.
-- Borra solo al usuario que hace la llamada; sus datos caen en cascada.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Generado con: npm run seed
insert into public.activities (id,title,skill,goal,interests,min_months,max_months,duration,energy,materials,steps,safety) values
('torre-vasos','Torre de vasos','motricidad_fina','Coordinar ojo y mano al apilar',array['bloques'],12,47,10,'tranquila',array['vasos de plástico'],array['Pon 6 vasos sobre el piso.','Apila dos despacio para que lo vea.','Deja que continúe la torre.','Celebren cuando se caiga y vuelvan a armarla.'],null),
('meter-sacar','La olla tragona','motricidad_fina','Practicar agarrar, meter y sacar',array['bloques','movimiento'],12,30,10,'tranquila',array['ollas y cucharas','medias'],array['Junta varios pares de medias hechos bolita.','Muéstrale cómo meterlos en la olla.','Volteen la olla y cuenten en voz alta.','Anímale a sacarlos con un cucharón.'],null),
('animales-sonidos','¿Cómo hace el animal?','lenguaje','Imitar sonidos y ampliar vocabulario',array['cuentos','musica'],12,35,10,'tranquila','{}',array['Siéntense frente a frente.','Nombra un animal y haz su sonido.','Espera a que lo imite.','Añade un gesto o movimiento para cada animal.'],null),
('cuento-senala','Señala y nombra','lenguaje','Reconocer y nombrar objetos',array['cuentos'],12,35,10,'tranquila',array['libros o cuentos'],array['Elijan un libro con dibujos grandes.','Pregunta: «¿Dónde está el perro?».','Espera a que señale y repite el nombre.','Amplía la frase: «Sí, el perro marrón corre».'],null),
('tunel-sillas','Túnel de aventuras','motricidad_gruesa','Gatear, agacharse y orientarse',array['movimiento'],12,47,20,'activa',array['sábana o manta','sillas'],array['Separa dos sillas firmes y cubre con una sábana.','Pon su peluche al otro lado.','Invítale a cruzar gateando.','Asómate por el otro extremo para recibirle.'],'Usa sillas estables y quédate al lado para que no jale la sábana.'),
('baile-pausa','Baile y estatua','motricidad_gruesa','Control del cuerpo y atención',array['musica','movimiento'],18,95,10,'activa','{}',array['Canten o pongan música sin video.','Bailen libremente.','Al detener la música, todos quedan como estatuas.','Deja que el niño dirija la siguiente ronda.'],null),
('cocinita','Mi pequeña cocina','creatividad','Juego simbólico e imitación',array['arte','cuentos'],18,59,20,'tranquila',array['ollas y cucharas'],array['Dale ollas y cucharones limpios.','Pregunta qué van a cocinar hoy.','Prueba su «comida» y describe el sabor.','Sirvan la mesa para sus peluches.'],null),
('medias-pares','Cazadores de medias','autonomia','Ayudar en casa y comparar',array['movimiento'],24,59,10,'tranquila',array['medias'],array['Mezcla 4 pares de medias.','Muestra una y pídele que busque su pareja.','Junten cada par.','Guarden las medias en su cajón.'],null),
('pintar-agua','Pintor de agua','creatividad','Trazos libres sin ensuciar',array['arte'],18,59,20,'tranquila',array['brocha o pincel grande','recipiente con agua'],array['Pon un poco de agua en un recipiente.','Vayan al patio o a una pared que pueda mojarse.','Pinten líneas, círculos y su nombre.','Observen cómo desaparecen al secarse.'],'No dejes al niño solo con agua, ni un momento, y vacía el recipiente al terminar.'),
('instrumentos-cocina','Orquesta de cocina','creatividad','Explorar ritmos fuerte y suave',array['musica'],12,59,10,'activa',array['ollas y cucharas'],array['Volteen dos o tres ollas.','Toquen fuerte y luego muy suave.','Marca un ritmo corto para que lo imite.','Canten su canción favorita con la orquesta.'],null),
('camino-cinta','Camino del equilibrista','motricidad_gruesa','Equilibrio y coordinación',array['movimiento'],30,95,20,'activa',array['cinta adhesiva'],array['Pega en el piso una línea recta y otra en zigzag.','Caminen por la línea sin salirse.','Prueben de puntitas, de lado y hacia atrás.','Lleven un peluche en la cabeza como reto.'],'Despeja muebles con esquinas cerca del camino y guarda la cinta al terminar.'),
('pelota-medias','Encesta la media','motricidad_gruesa','Puntería y fuerza controlada',array['movimiento'],30,95,10,'activa',array['medias','caja de cartón'],array['Hagan bolitas con medias.','Coloca la caja a un paso de distancia.','Lancen por turnos y cuenten los aciertos.','Aleja la caja un paso en cada ronda.'],null),
('rasgado','Collage de papel rasgado','motricidad_fina','Fortalecer los dedos para escribir',array['arte'],36,83,20,'tranquila',array['papel o revistas','goma en barra'],array['Rasguen papeles de colores en trozos.','Dibuja una figura grande en una hoja.','Peguen los trozos dentro de la figura.','Pónganle nombre a la obra y exhíbanla.'],'Acompaña el uso de la goma y evita que la lleve a la boca.'),
('pinzas-colores','Rescate con pinzas','motricidad_fina','Fuerza de pinza (pulgar e índice)',array['bloques','movimiento'],36,71,10,'tranquila',array['pinzas de ropa','caja de cartón'],array['Coloca pinzas en el borde de una caja.','Pídele que las retire usando dos dedos.','Ahora que las vuelva a poner una por una.','Cuenten cuántas logra seguidas.'],null),
('titeres-media','Teatro de títeres','lenguaje','Narrar y expresar emociones',array['cuentos','arte'],36,95,20,'tranquila',array['medias'],array['Pónganse una media en la mano: ¡ya es un personaje!','Elijan nombre y voz para cada títere.','Inventen un problema y cómo resolverlo.','Presenten la función detrás de una silla.'],null),
('construye-caja','Ciudad de cartón','creatividad','Planear y construir',array['bloques','arte'],36,95,30,'tranquila',array['caja de cartón','crayones o colores','cinta adhesiva'],array['Decidan qué lugar van a construir.','Dibujen puertas y ventanas en las cajas.','Unan las piezas con cinta.','Recorran la ciudad con sus juguetes.'],'Si hay que cortar cartón, lo hace un adulto.'),
('busqueda-colores','Búsqueda del color','lenguaje','Nombrar colores y describir',array['movimiento'],30,71,10,'activa','{}',array['Di un color en voz alta.','El niño busca y toca algo de ese color.','Pídele que diga qué es el objeto.','Cambien: ahora él dice el color.'],null),
('ayudante-lavado','Lavamos juntos','autonomia','Seguir una secuencia y cuidar sus cosas',array['movimiento'],36,95,20,'tranquila',array['recipiente con agua','juguetes de plástico'],array['Preparen agua con un poco de jabón.','Lava un juguete mientras él observa.','Enjuaguen juntos.','Sequen y guarden cada juguete.'],'No dejes al niño solo con agua, ni un momento, y vacía el recipiente al terminar.'),
('cuento-caja','La caja de las historias','lenguaje','Crear relatos con inicio y final',array['cuentos'],42,95,20,'tranquila',array['caja de cartón','juguetes de plástico'],array['Metan 4 juguetes en una caja.','Saca uno y empieza: «Había una vez…».','Él saca el siguiente y continúa.','Terminen juntos cuando salga el último.'],null),
('mural','Mural gigante','creatividad','Expresión libre a gran escala',array['arte'],30,95,30,'tranquila',array['papel o revistas','crayones o colores','cinta adhesiva'],array['Peguen varias hojas en el piso o la pared.','Elijan un tema: su familia, la selva, el mar.','Dibujen al mismo tiempo, cada uno en un lado.','Que cuente qué pasa en el mural.'],null),
('yoga-animales','Yoga de los animales','motricidad_gruesa','Calma, equilibrio y respiración',array['movimiento','cuentos'],36,95,10,'tranquila','{}',array['Estírense como un gato.','Párense en un pie como una garza.','Háganse bolita como una tortuga.','Respiren 5 veces inflando la barriga como globo.'],null),
('cancion-nueva','Inventa la canción','lenguaje','Rimas y memoria auditiva',array['musica'],36,95,10,'tranquila','{}',array['Elijan una melodía conocida.','Cambien la letra usando su nombre.','Busquen dos palabras que rimen.','Cántenla dos veces con gestos.'],null),
('circuito','Circuito de retos','motricidad_gruesa','Planificar movimientos y resistencia',array['movimiento'],48,95,30,'activa',array['cinta adhesiva','sillas','medias'],array['Diseñen juntos 4 estaciones: saltar, gatear, lanzar y equilibrar.','Marquen cada una con cinta.','Recorran el circuito contando en voz alta.','Que proponga una estación nueva.'],'Usa sillas estables y no permitas treparlas.'),
('sandwich','Chef de refrigerio','autonomia','Preparar algo por sí mismo',array['arte'],48,95,20,'tranquila',array['pan y fruta'],array['Lávense las manos.','Que elija los ingredientes.','Arme su refrigerio y forme una cara con la fruta.','Coman juntos y limpien la mesa.'],'Los cuchillos los usa un adulto. Revisa alergias y corta fruta redonda (uvas) a lo largo.'),
('tienda','La tiendita de casa','autonomia','Sumar, pedir y agradecer',array['cuentos','bloques'],54,95,30,'tranquila',array['envases vacíos','papel o revistas','crayones o colores'],array['Ordenen envases limpios como productos.','Dibujen precios y billetes.','Uno vende y otro compra.','Calculen el vuelto y cambien de rol.'],'Usa envases limpios, sin bordes filosos y que no hayan tenido productos de limpieza.'),
('diario-dibujo','Mi cómic del día','lenguaje','Ordenar ideas y escribir',array['arte','cuentos'],60,95,20,'tranquila',array['papel o revistas','crayones o colores'],array['Dobla una hoja en 4 cuadros.','Que dibuje 4 momentos de su día.','Añadan globos de texto.','Léanlo juntos en voz alta.'],null),
('puente','Ingenieros de puentes','creatividad','Probar, fallar y mejorar',array['bloques'],54,95,30,'tranquila',array['vasos de plástico','caja de cartón','juguetes de plástico'],array['Separen dos torres de vasos.','Crucen un cartón como puente.','Pongan juguetes encima uno por uno.','Rediseñen para que aguante más.'],null),
('origami','Barquito de papel','motricidad_fina','Precisión y seguir instrucciones',array['arte','bloques'],60,95,20,'tranquila',array['papel o revistas'],array['Dobla tu hoja mientras él dobla la suya.','Doblen por la mitad y lleven las esquinas al centro.','Suban los bordes y abran en forma de sombrero; repitan hasta el barco.','Decoren y hagan una regata sobre la mesa.'],null),
('mimica','Adivina con mímica','lenguaje','Comunicación no verbal y vocabulario',array['cuentos','movimiento'],48,95,10,'activa','{}',array['Piensa en un animal u oficio sin decirlo.','Actúalo sin hablar.','El niño adivina y luego actúa él.','Jueguen 3 rondas cada uno.'],null),
('ritmo-palmas','Eco de ritmos','creatividad','Memoria auditiva y ritmo',array['musica'],48,95,10,'tranquila','{}',array['Aplaude un patrón corto.','Él lo repite como un eco.','Sumen golpes en piernas y pies.','Ahora él inventa y tú repites.'],null),
('mi-cuerpo','¿Dónde está tu nariz?','lenguaje','Reconocer las partes del cuerpo',array['cuentos','movimiento'],12,35,10,'tranquila','{}',array['Siéntate frente a él.','Toca tu nariz y nómbrala.','Pregunta: «¿Dónde está tu nariz?».','Sigan con ojos, orejas, manos y pies.'],null),
('imita-me','El espejo divertido','motricidad_gruesa','Imitar movimientos del cuerpo',array['movimiento'],12,47,10,'activa','{}',array['Párense frente a frente.','Haz un movimiento lento: aplaudir o levantar los brazos.','Espera a que lo copie y celébralo.','Ahora copia tú lo que él haga.'],'Despeja el espacio y aléjense de escaleras y muebles con esquinas.'),
('cancion-gestos','Canción con gestos','lenguaje','Unir palabras con acciones',array['musica'],12,47,10,'tranquila','{}',array['Elige una canción infantil que ya conozcan.','Cántala despacio con un gesto para cada frase.','Haz una pausa para que complete una palabra o gesto.','Repítanla: repetir ayuda a aprender.'],null),
('persecucion','¡Que te atrapo!','motricidad_gruesa','Caminar, correr y detenerse',array['movimiento'],15,59,10,'activa','{}',array['Avisa con voz divertida: «¡Te voy a atrapar!».','Persíguelo despacio dejando que se aleje.','Atrápalo con un abrazo suave.','Cambien: ahora él te persigue a ti.'],'Despeja el espacio y aléjense de escaleras y muebles con esquinas.'),
('animales-mueve','Caminamos como animales','motricidad_gruesa','Fuerza y coordinación de todo el cuerpo',array['movimiento','cuentos'],18,71,10,'activa','{}',array['Caminen como oso, con manos y pies.','Salten o agáchense como sapos.','Caminen de puntitas como jirafas.','Que él elija el siguiente animal.'],'Despeja el espacio y aléjense de escaleras y muebles con esquinas.'),
('montana-cojines','Montaña de cojines','motricidad_gruesa','Equilibrio al trepar y bajar',array['movimiento'],12,47,20,'activa',array['cojines'],array['Pongan los cojines en el piso, lejos de muebles.','Invítale a subir gateando.','Enséñale a bajar sentado o de espaldas.','Escondan un peluche en la cima.'],'Quédate al lado todo el tiempo y arma la montaña solo sobre el piso, nunca sobre camas o sillones.'),
('escondite-peluche','¿Dónde está el peluche?','lenguaje','Buscar y entender «arriba, abajo, detrás»',array['cuentos','movimiento'],12,47,10,'tranquila',array['juguetes de plástico'],array['Muestra un juguete grande.','Escóndelo a la vista, por ejemplo detrás de una silla.','Pregunta dónde está y den pistas: «debajo», «detrás».','Que él lo esconda para que lo busques.'],null),
('guardar-caja','Todo a su casa','autonomia','Guardar por sí mismo',array['bloques'],12,47,10,'tranquila',array['caja de cartón','juguetes de plástico'],array['Pon una caja grande abierta.','Guarda un juguete diciendo «a su casa».','Entrégale otro para que lo guarde.','Aplaudan cuando no quede ninguno.'],'Retira grapas y cintas sueltas de la caja.'),
('ropa-canasta','Ayudante de la ropa','autonomia','Seguir indicaciones sencillas',array['movimiento'],12,35,10,'tranquila',array['medias','caja de cartón'],array['Esparce algunas medias grandes.','Pídele: «Trae una media y ponla en la caja».','Nombra el color de cada una.','Carguen juntos la caja a su lugar.'],null),
('me-visto','Yo me lo pongo','autonomia','Ponerse y quitarse prendas',array['movimiento'],18,59,10,'tranquila',array['medias'],array['Siéntense en el piso con medias grandes.','Muestra cómo abrirla con las dos manos.','Ayúdale a meter la punta del pie y que él jale.','Ahora que se las quite solo.'],null),
('limpio-mesa','Limpiamos juntos','autonomia','Participar en las tareas de casa',array['movimiento'],18,59,10,'tranquila',array['trapos'],array['Dale un trapo pequeño, seco o apenas húmedo con agua.','Limpia tú una parte de la mesa.','Que él limpie la suya con movimientos circulares.','Muéstrale lo limpio que quedó y agradécele.'],'Sin productos de limpieza: solo agua.'),
('platano','Pelo mi fruta','autonomia','Comer con más independencia',array['arte'],18,47,10,'tranquila',array['pan y fruta'],array['Lávense las manos.','Abre un poco la cáscara de un plátano.','Que él termine de pelarlo.','Coman juntos y lleven la cáscara a la basura.'],'Que coma sentado y contigo. Ofrece trozos blandos y revisa alergias; los cuchillos los usa un adulto.'),
('envases-bolos','Boliche de envases','motricidad_gruesa','Lanzar o rodar con dirección',array['movimiento','bloques'],18,71,20,'activa',array['envases vacíos','medias'],array['Paren 5 envases en el piso.','Hagan una pelota con medias.','Rueden la pelota para derribarlos.','Cuenten los caídos y vuelvan a armar.'],'Usa envases grandes y limpios, sin tapas ni bordes filosos, que no hayan tenido productos de limpieza.'),
('tambor-envases','Tambores de casa','creatividad','Descubrir sonidos distintos',array['musica'],12,47,10,'activa',array['envases vacíos','ollas y cucharas'],array['Pongan envases y ollas boca abajo.','Golpeen cada uno y escuchen.','Pregunta cuál suena más fuerte.','Toquen mientras cantan.'],'Usa envases grandes y limpios, sin tapas ni bordes filosos, que no hayan tenido productos de limpieza.'),
('garabatos','Mis primeros trazos','motricidad_fina','Sujetar el crayón y dejar huella',array['arte'],15,41,10,'tranquila',array['papel o revistas','crayones o colores'],array['Pega o sujeta una hoja grande.','Ofrécele un crayón grueso.','Haz un trazo y espera el suyo.','Nombra lo que ves: «una línea larga».'],'Crayones gruesos, siempre contigo al lado para que no los muerda ni camine con ellos.'),
('hojear','Paso las páginas','motricidad_fina','Precisión de dedos y gusto por los libros',array['cuentos'],12,35,10,'tranquila',array['libros o cuentos'],array['Elijan un libro de tapa dura.','Muéstrale cómo pasar una hoja despacio.','Déjale pasar las siguientes.','Comenten un dibujo de cada página.'],null),
('trasvase','Agua de aquí para allá','motricidad_fina','Controlar las manos al verter',array['movimiento'],18,59,20,'tranquila',array['vasos de plástico','recipiente con agua'],array['Pongan el recipiente en el patio o sobre una toalla.','Llena un vaso y pásalo a otro despacio.','Que lo intente él, sin importar lo derramado.','Sequen juntos al terminar.'],'No dejes al niño solo con agua, ni un momento, y vacía el recipiente al terminar.'),
('manitos','Manitos limpias','autonomia','Aprender la rutina de lavarse las manos',array['musica','movimiento'],12,59,10,'tranquila','{}',array['Vayan juntos al lavamanos.','Mojen las manos y pongan un poco de jabón.','Froten palmas, dorsos y dedos mientras cantan.','Enjuaguen y sequen juntos; la próxima vez, que empiece él.'],'Sostenlo bien, revisa que el agua no esté caliente y no lo dejes solo en el baño.'),
('semaforo','Semáforo','motricidad_gruesa','Escuchar y frenar a tiempo',array['movimiento','musica'],36,95,10,'activa','{}',array['«Verde» es caminar, «amarillo» es ir lento y «rojo» es quedarse quieto.','Practiquen los tres colores.','Cambia de color sin avisar.','Que él dirija el semáforo.'],'Despeja el espacio y aléjense de escaleras y muebles con esquinas.'),
('simon-dice','Simón dice','lenguaje','Comprender instrucciones de varios pasos',array['cuentos','movimiento'],42,95,10,'activa','{}',array['Explica: solo se obedece si empiezas con «Simón dice».','Da órdenes sencillas.','Añade dos acciones seguidas para subir el reto.','Cambien de rol.'],'Despeja el espacio y aléjense de escaleras y muebles con esquinas.'),
('isla-cojines','El piso es el mar','motricidad_gruesa','Saltar con control y equilibrio',array['movimiento'],42,95,20,'activa',array['cojines'],array['Separen cojines como islas, a pasos cortos.','Crucen de isla en isla sin tocar el mar.','Rescaten un peluche al otro lado.','Cambien las islas de lugar.'],'Solo sobre el piso y sin calcetines resbalosos. Aleja muebles con esquinas.'),
('cama-equipo','Tiendo mi cama','autonomia','Cuidar su propio espacio',array['movimiento'],36,95,10,'tranquila',array['sábana o manta','cojines'],array['Extiendan la manta juntos, cada uno de un lado.','Que él alise las arrugas.','Coloque la almohada o los cojines.','La próxima vez, que empiece él.'],null),
('mesa-familia','Pongo la mesa','autonomia','Contar y organizar',array['arte'],42,95,10,'tranquila',array['vasos de plástico'],array['Cuenten cuántas personas van a comer.','Que reparta un vaso por persona.','Sumen cucharas y servilletas.','Revisen juntos que nadie se quede sin nada.'],null),
('gratitud','Tres cosas lindas','lenguaje','Expresar lo que siente y agradecer',array['cuentos'],36,95,10,'tranquila','{}',array['Siéntense juntos en un lugar tranquilo.','Cuenta algo bueno de tu día.','Que él cuente tres cosas que le gustaron.','Pregunta cómo se sintió con cada una.'],null),
('plantas','Cuidador de plantas','autonomia','Asumir una responsabilidad',array['arte'],36,95,10,'tranquila',array['vasos de plástico','trapos'],array['Elijan una planta de casa que no sea tóxica.','Revisen con el dedo si la tierra está seca.','Rieguen con medio vaso de agua.','Limpien sus hojas con un trapo suave.'],'Verifica que la planta no sea tóxica y que se lave las manos al terminar.')
on conflict (id) do update set title=excluded.title, skill=excluded.skill, goal=excluded.goal, interests=excluded.interests,
  min_months=excluded.min_months, max_months=excluded.max_months, duration=excluded.duration, energy=excluded.energy,
  materials=excluded.materials, steps=excluded.steps, safety=excluded.safety;

-- Etapa 11: planes gratis y Premium. Se puede ejecutar más de una vez.

create table if not exists public.subscriptions (
  user_id            uuid primary key references public.users(id) on delete cascade,
  mp_preapproval_id  text not null unique,
  plan               text not null check (plan in ('mensual','anual')),
  status             text not null check (status in ('pending','authorized','paused','cancelled')),
  paid_until         timestamptz,
  updated_at         timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
-- La familia solo puede LEER su suscripción; la escribe el servidor cuando Mercado Pago confirma.
drop policy if exists "ver mi suscripcion" on public.subscriptions;
create policy "ver mi suscripcion" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

create or replace function public.is_premium() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.subscriptions s
    where s.user_id = auth.uid() and (s.status = 'authorized' or s.paid_until > now()));
$$;

alter table public.activities add column if not exists premium boolean not null default false;
update public.activities set premium = id not in ('animales-sonidos','baile-pausa','camino-cinta','cancion-nueva','cuento-senala','instrumentos-cocina','manitos','meter-sacar','mural','pelota-medias','titeres-media','torre-vasos') where owner_id is null;
drop policy if exists "ver catalogo y propias" on public.activities;
create policy "ver catalogo y propias" on public.activities for select to authenticated
  using (owner_id = (select auth.uid()) or (owner_id is null and (not premium or (select public.is_premium()))));

-- Plan gratis: un perfil. Editar los que ya existen siempre se permite.
create or replace function public.limit_free_children() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_premium()
     and not exists (select 1 from public.children where id = new.id)
     and exists (select 1 from public.children where user_id = new.user_id) then
    raise exception 'free_plan_limit';
  end if;
  return new;
end $$;
drop trigger if exists limit_free_children on public.children;
create trigger limit_free_children before insert on public.children for each row execute function public.limit_free_children();

-- No se puede borrar la cuenta con un cobro activo: seguiría cobrando.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.subscriptions where user_id = auth.uid() and status = 'authorized') then
    raise exception 'active_subscription';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Etapa 12: Libro de Reclamaciones. Se puede ejecutar más de una vez.

-- Sin relación con users: las hojas se conservan aunque se elimine la cuenta.
create table if not exists public.complaints (
  id                bigint generated always as identity primary key,
  code              text not null unique,
  created_at        timestamptz not null default now(),
  due_date          date not null,
  name              text not null check (length(name) between 1 and 120),
  doc_type          text not null check (doc_type in ('DNI','CE','OTRO')),
  doc_number        text not null check (length(doc_number) between 1 and 20),
  address           text not null check (length(address) between 1 and 200),
  phone             text not null check (length(phone) between 1 and 30),
  email             text not null check (length(email) between 3 and 200),
  guardian          text not null default '' check (length(guardian) <= 120),
  good_type         text not null check (good_type in ('producto','servicio')),
  amount            numeric(10,2) check (amount >= 0),
  description       text not null check (length(description) between 1 and 500),
  kind              text not null check (kind in ('reclamo','queja')),
  detail            text not null check (length(detail) between 1 and 3000),
  request           text not null check (length(request) between 1 and 1000),
  lang              text not null default 'es',
  -- La empresa completa estos dos al responder (Table Editor de Supabase)
  provider_response text,
  responded_at      timestamptz
);
create table if not exists public.complaint_counter (year int primary key, last int not null);

-- Nadie lee ni escribe las tablas desde la app: solo el panel de Supabase.
alter table public.complaints enable row level security;
alter table public.complaint_counter enable row level security;
revoke all on public.complaints, public.complaint_counter from anon, authenticated;
grant select, update on public.complaints to service_role;

create or replace function public.register_complaint(d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Lima')::date;
  y int := extract(year from today);
  n int;
  due date := today;
  business int := 0;
  new_code text;
begin
  -- Freno contra envíos masivos
  if (select count(*) from public.complaints where lower(email) = lower(d->>'email') and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.complaints where created_at > now() - interval '1 day') >= 100 then
    raise exception 'too_many';
  end if;
  -- 15 días hábiles (sin descontar feriados: así la fecha límite nunca queda más tarde de lo legal)
  while business < 15 loop
    due := due + 1;
    if extract(isodow from due) < 6 then business := business + 1; end if;
  end loop;
  -- Numeración correlativa: si la hoja falla, el número no se consume
  insert into public.complaint_counter as c (year, last) values (y, 1)
    on conflict (year) do update set last = c.last + 1 returning last into n;
  new_code := y || '-' || lpad(n::text, 6, '0');
  insert into public.complaints (code, due_date, name, doc_type, doc_number, address, phone, email, guardian, good_type, amount, description, kind, detail, request, lang)
  values (new_code, due, d->>'name', d->>'docType', d->>'docNumber', d->>'address', d->>'phone', d->>'email', coalesce(d->>'guardian',''),
    d->>'goodType', nullif(d->>'amount','')::numeric, d->>'description', d->>'kind', d->>'detail', d->>'request', coalesce(d->>'lang','es'));
  return jsonb_build_object('code', new_code, 'date', today, 'dueDate', due);
end $$;
revoke execute on function public.register_complaint(jsonb) from public;
grant execute on function public.register_complaint(jsonb) to anon, authenticated;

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

-- Etapa 15: avisos al celular. Se puede ejecutar más de una vez.
create table if not exists public.push_subscriptions (
  endpoint     text primary key check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  user_id      uuid not null references public.users(id) on delete cascade,
  p256dh       text not null check (char_length(p256dh) <= 200),
  auth         text not null check (char_length(auth) <= 100),
  lang         text not null default 'es' check (lang in ('es','pt','en')),
  tz           text not null default 'America/Lima' check (char_length(tz) <= 60),
  routine_hour int check (routine_hour between 7 and 21),
  game_hour    int check (game_hour between 7 and 21),
  last_routine date,
  last_game    date,
  seen_at      timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "mis avisos" on public.push_subscriptions;
create policy "mis avisos" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;
-- El servidor necesita leer los nombres y lo jugado para escribir el aviso
grant select on public.children, public.daily_routines to service_role;

-- Claves de envío: nadie salvo el servidor puede leerlas.
create table if not exists public.push_config (key text primary key, value text not null);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
grant select, insert, update on public.push_config to service_role;
insert into public.push_config (key, value)
  values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;

-- Etapa 16: administrador, Premium de regalo y enlaces de invitación. Se puede ejecutar más de una vez.
create table if not exists public.app_admins (user_id uuid primary key references public.users(id) on delete cascade);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
insert into public.app_admins (user_id)
  select p.id from public.users p join auth.users u on u.id = p.id where lower(u.email) = 'jhamerdlc@gmail.com'
  on conflict do nothing;

create table if not exists public.invites (
  code          text primary key,
  label         text not null check (char_length(label) between 1 and 80),
  days          int check (days between 1 and 730),
  premium_until timestamptz,
  max_uses      int not null default 1 check (max_uses between 1 and 1000),
  uses          int not null default 0,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  check ((days is null) <> (premium_until is null))
);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

create table if not exists public.premium_grants (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  until       timestamptz not null,
  invite_code text references public.invites(code),
  created_at  timestamptz not null default now(),
  unique (user_id, invite_code)
);
alter table public.premium_grants enable row level security;
drop policy if exists "ver mis regalos" on public.premium_grants;
create policy "ver mis regalos" on public.premium_grants for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.premium_grants from anon, authenticated;
grant select on public.premium_grants to authenticated;

create or replace function public.is_premium() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.subscriptions s
      where s.user_id = auth.uid() and (s.status = 'authorized' or s.paid_until > now()))
    or exists (select 1 from public.premium_grants g where g.user_id = auth.uid() and g.until > now());
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;

create or replace function public.require_admin() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
end $$;

-- Canjear un enlace. La fila se bloquea para que no se usen más cupos de los que hay.
create or replace function public.redeem_invite(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i public.invites; mine timestamptz; new_until timestamptz;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into i from public.invites where code = p_code for update;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  select g.until into mine from public.premium_grants g where g.user_id = auth.uid() and g.invite_code = p_code;
  if found then return jsonb_build_object('status', 'already', 'until', mine); end if;
  if not i.active or i.premium_until <= now() then return jsonb_build_object('status', 'closed'); end if;
  if i.uses >= i.max_uses then return jsonb_build_object('status', 'full'); end if;
  new_until := coalesce(i.premium_until, now() + make_interval(days => i.days));
  insert into public.premium_grants (user_id, until, invite_code) values (auth.uid(), new_until, p_code);
  update public.invites set uses = uses + 1 where code = p_code;
  return jsonb_build_object('status', 'ok', 'until', new_until);
end $$;

create or replace function public.admin_overview() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'stats', jsonb_build_object(
      'accounts', (select count(*) from public.users),
      'active_week', (select count(*) from (
          select c.user_id from public.daily_routines r join public.children c on c.id = r.child_id
          where r.completed and r.activity_id is not null and r.routine_date > current_date - 7
          group by c.user_id having count(distinct r.routine_date) >= 2) x),
      'gifted', (select count(distinct user_id) from public.premium_grants where until > now()),
      'paying', (select count(*) from public.subscriptions where status = 'authorized')),
    'users', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select u.id, u.email, u.created_at,
          (select max(g.until) from public.premium_grants g where g.user_id = u.id and g.until > now()) as gift_until,
          exists (select 1 from public.subscriptions s where s.user_id = u.id and (s.status = 'authorized' or s.paid_until > now())) as subscribed
        from auth.users u order by u.created_at desc limit 500) x), '[]'::jsonb),
    'invites', coalesce((select jsonb_agg(i order by i.created_at desc) from public.invites i), '[]'::jsonb));
end $$;

create or replace function public.admin_grant(p_email text, p_days int, p_until timestamptz) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare uid uuid; new_until timestamptz;
begin
  perform public.require_admin();
  select p.id into uid from public.users p join auth.users u on u.id = p.id where lower(u.email) = lower(trim(p_email));
  if uid is null then raise exception 'no_such_user'; end if;
  new_until := coalesce(p_until, now() + make_interval(days => p_days));
  if new_until is null or new_until <= now() then raise exception 'bad_date'; end if;
  insert into public.premium_grants (user_id, until) values (uid, new_until);
  return new_until;
end $$;

-- Quita solo lo regalado; una suscripción pagada no se toca.
create or replace function public.admin_revoke(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.premium_grants set until = now() where user_id = p_user and until > now();
end $$;

create or replace function public.admin_create_invite(p_label text, p_days int, p_until timestamptz, p_max int) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  perform public.require_admin();
  if p_until <= now() then raise exception 'bad_date'; end if;
  insert into public.invites (code, label, days, premium_until, max_uses) values (c, trim(p_label), p_days, p_until, p_max);
  return c;
end $$;

create or replace function public.admin_set_invite(p_code text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.invites set active = p_active where code = p_code;
end $$;

revoke execute on function public.is_admin(), public.require_admin(), public.redeem_invite(text), public.admin_overview(),
  public.admin_grant(text, int, timestamptz), public.admin_revoke(uuid), public.admin_create_invite(text, int, timestamptz, int),
  public.admin_set_invite(text, boolean) from public, anon;
grant execute on function public.is_admin(), public.redeem_invite(text), public.admin_overview(),
  public.admin_grant(text, int, timestamptz), public.admin_revoke(uuid), public.admin_create_invite(text, int, timestamptz, int),
  public.admin_set_invite(text, boolean) to authenticated;

-- Etapa 17: invita a otra familia. Se puede ejecutar más de una vez.
create table if not exists public.app_settings (key text primary key, value int not null);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings values ('referral_days', 30) on conflict do nothing;

create table if not exists public.referral_codes (
  user_id uuid primary key references public.users(id) on delete cascade,
  code    text not null unique
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;

create table if not exists public.referrals (
  invitee     uuid primary key references public.users(id) on delete cascade,
  referrer    uuid not null references public.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  rewarded_at timestamptz,
  check (invitee <> referrer)
);
alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;

-- Mi enlace y cómo van mis invitaciones
create or replace function public.my_referral() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.referral_codes values (auth.uid(), substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    on conflict (user_id) do nothing;
  select code into c from public.referral_codes where user_id = auth.uid();
  return jsonb_build_object('code', c,
    'days', (select value from public.app_settings where key = 'referral_days'),
    'joined', (select count(*) from public.referrals where referrer = auth.uid()),
    'rewarded', (select count(*) from public.referrals where referrer = auth.uid() and rewarded_at is not null));
end $$;

-- Solo cuentas nuevas, una sola vez
create or replace function public.accept_referral(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if coalesce((select value from public.app_settings where key = 'referral_days'), 0) = 0 then return 'off'; end if;
  select user_id into who from public.referral_codes where code = p_code;
  if who is null then return 'invalid'; end if;
  if who = auth.uid() then return 'self'; end if;
  if (select created_at from auth.users where id = auth.uid()) < now() - interval '7 days' then return 'old'; end if;
  insert into public.referrals (invitee, referrer) values (auth.uid(), who) on conflict (invitee) do nothing;
  return case when found then 'ok' else 'already' end;
end $$;

-- El premio llega cuando la familia invitada juega por primera vez. Máximo 6 premios a quien invita.
create or replace function public.claim_referral() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.referrals; d int; u uuid; winners uuid[];
begin
  select * into r from public.referrals where invitee = auth.uid() and rewarded_at is null for update;
  if not found then return jsonb_build_object('status', 'none'); end if;
  select value into d from public.app_settings where key = 'referral_days';
  if coalesce(d, 0) = 0 then return jsonb_build_object('status', 'none'); end if;
  if not exists (select 1 from public.daily_routines x join public.children c on c.id = x.child_id
      where c.user_id = auth.uid() and x.completed and x.activity_id is not null) then
    return jsonb_build_object('status', 'waiting');
  end if;
  -- Bloquea a quien invita para que el tope se respete aunque dos invitados jueguen a la vez
  perform 1 from public.users where id = r.referrer for update;
  winners := array[auth.uid()];
  if (select count(*) from public.referrals where referrer = r.referrer and rewarded_at is not null) < 6 then
    winners := winners || r.referrer;
  end if;
  foreach u in array winners loop
    -- Se suma a lo que ya tenga de regalo
    insert into public.premium_grants (user_id, until)
      select u, greatest(now(), coalesce(max(g.until), now())) + make_interval(days => d) from public.premium_grants g where g.user_id = u;
  end loop;
  update public.referrals set rewarded_at = now() where invitee = auth.uid();
  return jsonb_build_object('status', 'ok', 'days', d);
end $$;

-- El administrador decide cuántos días se regalan (0 = apagado)
create or replace function public.admin_referrals() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'days', (select value from public.app_settings where key = 'referral_days'),
    'joined', (select count(*) from public.referrals),
    'rewarded', (select count(*) from public.referrals where rewarded_at is not null));
end $$;

create or replace function public.admin_set_referral(p_days int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_days is null or p_days < 0 or p_days > 365 then raise exception 'bad_date'; end if;
  update public.app_settings set value = p_days where key = 'referral_days';
end $$;

revoke execute on function public.my_referral(), public.accept_referral(text), public.claim_referral(),
  public.admin_referrals(), public.admin_set_referral(int) from public, anon;
grant execute on function public.my_referral(), public.accept_referral(text), public.claim_referral(),
  public.admin_referrals(), public.admin_set_referral(int) to authenticated;

commit;
