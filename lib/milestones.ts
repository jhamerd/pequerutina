import type { Lang } from "./i18n";

/**
 * Logros por edad, adaptados de las listas "Aprenda los signos. Reaccione pronto." de los CDC (EE. UU.):
 * https://www.cdc.gov/act-early/es/milestones/index.html
 * Es una selección resumida y la traducción al inglés y portugués es propia.
 * Pendiente de revisión por la especialista. No es una prueba de desarrollo.
 */
export type Area = "social" | "lenguaje" | "cognitivo" | "movimiento";
export interface Milestone { id: string; months: number; area: Area; es: string; en: string; pt: string }

type Row = [string, string, string];
const set = (months: number, areas: Record<Area, Row[]>): Milestone[] =>
  (Object.keys(areas) as Area[]).flatMap((area) => areas[area].map(([es, en, pt], i) => ({ id: `${months}-${area}-${i}`, months, area, es, en, pt })));

export const MILESTONES: Milestone[] = [
  ...set(12, {
    social: [
      ["Juega a las palmaditas con usted", "Plays pat-a-cake with you", "Brinca de bater palminhas com você"],
    ],
    lenguaje: [
      ["Dice «adiós» con la mano", "Waves bye-bye", "Dá tchau com a mão"],
      ["Llama a sus padres «mamá», «papá» u otro nombre", "Calls a parent “mama”, “dada” or another name", "Chama os pais de “mamãe”, “papai” ou outro nome"],
      ["Se detiene cuando oye «no»", "Pauses when told “no”", "Para quando ouve “não”"],
    ],
    cognitivo: [
      ["Mete algo en un recipiente", "Puts something in a container", "Coloca algo dentro de um pote"],
      ["Busca cosas que ve que usted esconde", "Looks for things they see you hide", "Procura o que viu você esconder"],
    ],
    movimiento: [
      ["Se pone de pie apoyándose", "Pulls up to stand", "Fica de pé se apoiando"],
      ["Camina apoyándose en los muebles", "Walks holding on to furniture", "Anda segurando nos móveis"],
      ["Toma cosas pequeñas con el pulgar y el índice", "Picks up small things with thumb and finger", "Pega coisas pequenas com o polegar e o indicador"],
    ],
  }),
  ...set(15, {
    social: [
      ["Copia a otros niños mientras juega", "Copies other children while playing", "Imita outras crianças ao brincar"],
      ["Le muestra un objeto que le gusta", "Shows you an object they like", "Mostra um objeto de que gosta"],
      ["Aplaude cuando se emociona", "Claps when excited", "Bate palmas quando se anima"],
    ],
    lenguaje: [
      ["Intenta decir una o dos palabras además de «mamá» o «papá»", "Tries to say one or two words besides “mama” or “dada”", "Tenta dizer uma ou duas palavras além de “mamãe” ou “papai”"],
      ["Señala para pedir algo o ayuda", "Points to ask for something or for help", "Aponta para pedir algo ou ajuda"],
    ],
    cognitivo: [
      ["Usa las cosas como corresponde (teléfono, taza, libro)", "Uses things the right way (phone, cup, book)", "Usa as coisas do jeito certo (telefone, copo, livro)"],
      ["Apila al menos dos objetos", "Stacks at least two objects", "Empilha pelo menos dois objetos"],
    ],
    movimiento: [
      ["Da unos pasos sin ayuda", "Takes a few steps alone", "Dá alguns passos sem ajuda"],
      ["Come con los dedos", "Feeds themselves with fingers", "Come com os dedos"],
    ],
  }),
  ...set(18, {
    social: [
      ["Se aleja, pero mira que usted esté cerca", "Moves away but checks you are close", "Se afasta, mas confere se você está perto"],
      ["Señala para mostrarle algo interesante", "Points to show you something interesting", "Aponta para mostrar algo interessante"],
      ["Mira unas páginas de un libro con usted", "Looks at a few book pages with you", "Olha algumas páginas de um livro com você"],
    ],
    lenguaje: [
      ["Intenta decir tres o más palabras", "Tries to say three or more words", "Tenta dizer três ou mais palavras"],
      ["Sigue una indicación sin que haga gestos", "Follows a one-step direction without gestures", "Segue um pedido sem gestos"],
    ],
    cognitivo: [
      ["Imita las tareas de la casa", "Copies you doing chores", "Imita as tarefas de casa"],
      ["Juega de forma sencilla, como empujar un carrito", "Plays simply, like pushing a toy car", "Brinca de forma simples, como empurrar um carrinho"],
    ],
    movimiento: [
      ["Camina sin apoyarse", "Walks without holding on", "Anda sem se apoiar"],
      ["Hace garabatos", "Scribbles", "Faz rabiscos"],
      ["Intenta usar la cuchara", "Tries to use a spoon", "Tenta usar a colher"],
    ],
  }),
  ...set(24, {
    social: [
      ["Nota cuando alguien está lastimado o triste", "Notices when others are hurt or upset", "Percebe quando alguém está machucado ou triste"],
      ["Mira su cara para saber cómo reaccionar", "Looks at your face to see how to react", "Olha para o seu rosto para saber como reagir"],
    ],
    lenguaje: [
      ["Señala cosas en un libro cuando le pregunta", "Points to things in a book when asked", "Aponta coisas no livro quando perguntam"],
      ["Dice al menos dos palabras juntas", "Says at least two words together", "Diz pelo menos duas palavras juntas"],
      ["Señala al menos dos partes del cuerpo", "Points to at least two body parts", "Aponta pelo menos duas partes do corpo"],
    ],
    cognitivo: [
      ["Sostiene algo con una mano mientras usa la otra", "Holds something in one hand while using the other", "Segura algo com uma mão enquanto usa a outra"],
      ["Juega con más de un juguete a la vez", "Plays with more than one toy at once", "Brinca com mais de um brinquedo ao mesmo tempo"],
    ],
    movimiento: [
      ["Patea una pelota", "Kicks a ball", "Chuta uma bola"],
      ["Corre", "Runs", "Corre"],
      ["Come con cuchara", "Eats with a spoon", "Come com colher"],
    ],
  }),
  ...set(30, {
    social: [
      ["Juega al lado de otros niños y a veces con ellos", "Plays next to other children and sometimes with them", "Brinca ao lado de outras crianças e às vezes com elas"],
      ["Le muestra lo que puede hacer («¡mírame!»)", "Shows you what they can do (“look at me!”)", "Mostra o que sabe fazer (“olha!”)"],
      ["Sigue rutinas simples, como recoger juguetes", "Follows simple routines, like picking up toys", "Segue rotinas simples, como guardar brinquedos"],
    ],
    lenguaje: [
      ["Dice unas 50 palabras", "Says about 50 words", "Diz umas 50 palavras"],
      ["Une palabras con una acción («perrito corre»)", "Joins words with an action (“doggie run”)", "Junta palavras com uma ação (“cachorro corre”)"],
      ["Nombra lo que ve en un libro", "Names things in a book", "Diz o nome do que vê no livro"],
    ],
    cognitivo: [
      ["Juega a imaginar (da de comer a una muñeca)", "Pretends (feeds a doll)", "Brinca de faz de conta (dá comida à boneca)"],
      ["Sigue instrucciones de dos pasos", "Follows two-step instructions", "Segue instruções de dois passos"],
      ["Sabe al menos un color", "Knows at least one color", "Sabe pelo menos uma cor"],
    ],
    movimiento: [
      ["Gira cosas, como perillas o tapas", "Twists things, like knobs or lids", "Gira coisas, como maçanetas ou tampas"],
      ["Se quita algunas prendas", "Takes off some clothes", "Tira algumas roupas"],
      ["Salta con los dos pies", "Jumps with both feet", "Pula com os dois pés"],
    ],
  }),
  ...set(36, {
    social: [
      ["Se calma en unos 10 minutos cuando usted se va", "Calms down within 10 minutes after you leave", "Acalma-se em até 10 minutos depois que você sai"],
      ["Nota a otros niños y se une a jugar", "Notices other children and joins them", "Percebe outras crianças e entra na brincadeira"],
    ],
    lenguaje: [
      ["Conversa con al menos dos idas y vueltas", "Has a back-and-forth chat (two turns or more)", "Conversa com pelo menos duas trocas"],
      ["Pregunta «quién», «qué», «dónde» o «por qué»", "Asks who, what, where or why", "Pergunta “quem”, “o quê”, “onde” ou “por quê”"],
      ["Dice su nombre cuando se lo preguntan", "Says their name when asked", "Diz o próprio nome quando perguntam"],
      ["Otros le entienden casi siempre", "Others understand them most of the time", "Os outros entendem quase sempre"],
    ],
    cognitivo: [
      ["Dibuja un círculo si le muestra cómo", "Draws a circle when shown how", "Desenha um círculo quando mostram como"],
      ["Evita tocar cosas calientes si se lo advierte", "Avoids hot things when warned", "Evita coisas quentes quando avisam"],
    ],
    movimiento: [
      ["Ensarta cuentas o fideos grandes", "Strings large beads or pasta", "Enfia contas ou macarrão grande num fio"],
      ["Se pone alguna ropa sin ayuda", "Puts on some clothes alone", "Veste algumas roupas sem ajuda"],
      ["Usa el tenedor", "Uses a fork", "Usa o garfo"],
    ],
  }),
  ...set(48, {
    social: [
      ["Imagina ser otra persona o cosa al jugar", "Pretends to be someone or something else", "Finge ser outra pessoa ou coisa ao brincar"],
      ["Consuela a quien está triste o lastimado", "Comforts others who are hurt or sad", "Consola quem está triste ou machucado"],
      ["Le gusta ayudar", "Likes to be a helper", "Gosta de ajudar"],
    ],
    lenguaje: [
      ["Forma oraciones de 4 o más palabras", "Says sentences of four or more words", "Forma frases com 4 ou mais palavras"],
      ["Cuenta algo que pasó en su día", "Tells something that happened that day", "Conta algo que aconteceu no dia"],
      ["Responde preguntas sencillas («¿para qué es el abrigo?»)", "Answers simple questions (“what is a coat for?”)", "Responde perguntas simples (“para que serve o casaco?”)"],
    ],
    cognitivo: [
      ["Dice algunos colores", "Names a few colors", "Diz algumas cores"],
      ["Dice lo que sigue en un cuento conocido", "Says what comes next in a known story", "Diz o que vem depois numa história conhecida"],
      ["Dibuja personas con 3 o más partes", "Draws a person with 3 or more body parts", "Desenha pessoas com 3 ou mais partes"],
    ],
    movimiento: [
      ["Atrapa una pelota grande casi siempre", "Catches a large ball most of the time", "Agarra uma bola grande quase sempre"],
      ["Desabotona algunos botones", "Unbuttons some buttons", "Desabotoa alguns botões"],
      ["Sostiene el lápiz con los dedos", "Holds a crayon with fingers and thumb", "Segura o lápis com os dedos"],
    ],
  }),
  ...set(60, {
    social: [
      ["Sigue reglas o espera su turno al jugar", "Follows rules or takes turns in games", "Segue regras ou espera a vez nos jogos"],
      ["Canta, baila o actúa para usted", "Sings, dances or acts for you", "Canta, dança ou atua para você"],
      ["Hace tareas simples de la casa", "Does simple chores", "Faz tarefas simples de casa"],
    ],
    lenguaje: [
      ["Cuenta una historia con al menos 2 sucesos", "Tells a story with at least two events", "Conta uma história com pelo menos 2 acontecimentos"],
      ["Mantiene una conversación de varias idas y vueltas", "Keeps a conversation going for several turns", "Mantém uma conversa com várias trocas"],
      ["Usa o reconoce rimas sencillas", "Uses or recognizes simple rhymes", "Usa ou reconhece rimas simples"],
    ],
    cognitivo: [
      ["Cuenta hasta 10", "Counts to 10", "Conta até 10"],
      ["Usa palabras de tiempo, como «ayer» o «mañana»", "Uses time words, like yesterday or tomorrow", "Usa palavras de tempo, como “ontem” e “amanhã”"],
      ["Presta atención de 5 a 10 minutos", "Pays attention for 5 to 10 minutes", "Presta atenção por 5 a 10 minutos"],
      ["Escribe algunas letras de su nombre", "Writes some letters of their name", "Escreve algumas letras do nome"],
    ],
    movimiento: [
      ["Abotona algunos botones", "Buttons some buttons", "Abotoa alguns botões"],
      ["Salta en un pie", "Hops on one foot", "Pula num pé só"],
    ],
  }),
];

export const AGES = [...new Set(MILESTONES.map((m) => m.months))];
/** La lista de la edad más reciente que el niño ya cumplió; null antes del primer año. */
export const ageSet = (months: number): number | null => [...AGES].reverse().find((a) => a <= months) ?? null;
export const milestonesFor = (months: number) => MILESTONES.filter((m) => m.months === ageSet(months));
export const milestoneText = (m: Milestone, lang: Lang) => m[lang];
