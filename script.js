'use strict';

/* =========================================================
   ParchmentBlitz · lógica del juego
   ========================================================= */

/* ---------- 1. Configuración ---------- */
const CONFIG = {
  // Dirección pública del juego, p. ej. 'https://midominio.com/'.
  // Vacía: los enlaces de reto usan la dirección donde esté abierta la página.
  SITE_URL: '',
  GUESTS: false,         // true: se puede jugar sin cuenta (además, dar los permisos a anon en supabase/schema.sql)
  QUESTIONS_PER_DUEL: 7,
  QUESTIONS_PER_PAIR: 10, // con dos temas: 5 de cada uno (igual que private.game_length en supabase/schema.sql)
  SECONDS: 10,
  WORD_SECONDS: 25,      // en «Pergamino Roto»
  HURRY_SECONDS: 3,
  BASE_POINTS: 100,      // igual que en supabase/schema.sql
  POINTS_PER_SECOND: 10,
  FEEDBACK_MS: 2400,
  GLOBE_MS: 3800,        // en el planeta hay que ver dónde estaba
  BLOW_MS: 8000,         // para elegir el golpe, igual que en una sala (private.strike_ms, en supabase/schema.sql)
  BET_MS: 9000,          // para apostar contra una partida grabada; en vivo lo marca la sala
  EXTRA_SECONDS: 5,      // comodín de tiempo
  RUSH_SECONDS: 4,       // lo que quita «Prisa»; en «Pergamino Roto», RUSH_WORD_SECONDS
  RUSH_WORD_SECONDS: 10,
  FREEZE_SECONDS: 3,     // el reloj se detiene al usar cualquier comodín
  TRIVIA_POWERS: false,  // true: los comodines valen en todos los modos, no solo en Conquista y «Pergamino Roto» (igual que private.trivia_powers)
  REVEAL_MS: 2200,      // lo que se ve la correcta antes de marcarla con el comodín (con el reloj detenido)
  LOADING_MS: 6000,     // la pantalla de carga nunca dura más que esto
  POLL_MS: 900,          // cada cuánto se consulta la sala en vivo
  MATCH_MS: 5000,       // espera mínima a un rival conectado; la máxima es 1,8 veces mayor
  TOURNEY_MS: 20000,   // cada cuánto se actualiza la pantalla de torneos
  FIND_MS: 350,          // pausa al escribir antes de buscar jugadores
  FRIENDS_MS: 10000,     // cada cuánto se consultan amigos y retos
  FRIENDS_NOW_MS: 4000,  // lo mismo, mientras se mira la lista de amigos
  LOST_MS: 25000,        // sin conexión durante este tiempo se abandona la sala
  MAX_NAME: 10
};
const gameLength = (category) => (category.includes('+') ? CONFIG.QUESTIONS_PER_PAIR : CONFIG.QUESTIONS_PER_DUEL);
const maxScore = (category) => gameLength(category) * (CONFIG.BASE_POINTS + CONFIG.SECONDS * CONFIG.POINTS_PER_SECOND);
const THEMES = ['general', 'history', 'geography', 'science', 'football', 'movies', 'music', 'sports', 'myths', 'games', 'pokemon', 'yugioh', 'digimon', 'religion', 'emojis'];
const CATEGORIES = [...THEMES, 'america', 'europe', 'asia', 'africa', 'argentina', 'brazil', 'chile', 'colombia', 'cuba', 'ecuador', 'spain', 'usa', 'morocco', 'mexico', 'peru',
  'venezuela', 'words', ...THEMES.map((id) => 'words_' + id)]; // en Pergamino Roto, 'words' mezcla todos los temas
/** Une dos temas: 'games+pokemon' o, en Pergamino Roto, 'words_games+pokemon'. Siempre por orden alfabético, como los espera el servidor. */
function joinThemes(a, b) {
  const names = [a, b].map((id) => id.replace('words_', '')).sort();
  return (a.startsWith('words_') ? 'words_' : '') + names.join('+');
}
/** ¿Se pueden unir? No la mezcla de todo, ni un tema de trivia con uno de palabras. */
const canJoin = (a, b) => a !== b && ![a, b].includes('words') && a.startsWith('words_') === b.startsWith('words_');
function isCategory(id) {
  if (CATEGORIES.includes(id)) return true;
  const [a, b, ...more] = String(id).replace('words_', '').split('+').map((name) => (String(id).startsWith('words_') ? 'words_' : '') + name);
  return !more.length && CATEGORIES.includes(a) && CATEGORIES.includes(b) && canJoin(a, b) && joinThemes(a, b) === id;
}
const RACES = ['survival', 'sprint', 'survival_words', 'sprint_words']; // con amigos: la sala lleva una de estas en lugar de la categoría
/** Países con preguntas propias y las zonas horarias que los delatan: así cada jugador ve el suyo sin pedirle su ubicación. */
const COUNTRIES = {
  argentina: /^America\/(Argentina\/|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario)/,
  brazil: /^(Brazil\/|America\/(Araguaina|Bahia$|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_|Recife|Rio_Branco|Santarem|Sao_Paulo))/,
  chile: /^(Chile\/|America\/(Coyhaique|Punta_Arenas|Santiago)|Pacific\/Easter)/,
  colombia: /^America\/Bogota/,
  cuba: /^(America\/Havana|Cuba)/,
  ecuador: /^(America\/Guayaquil|Pacific\/Galapagos)/,
  spain: /^(Europe\/Madrid|Atlantic\/Canary|Africa\/Ceuta)/,
  usa: /^(US\/|America\/(Adak|Anchorage|Boise|Chicago|Denver|Detroit|Fort_Wayne|Indiana|Juneau|Kentucky|Los_Angeles|Louisville|Menominee|Metlakatla|New_York|Nome|North_Dakota|Phoenix|Sitka|Yakutat)|Pacific\/Honolulu)/,
  morocco: /^Africa\/Casablanca/,
  mexico: /^(Mexico\/|America\/(Bahia_Banderas|Cancun|Chihuahua|Ciudad_Juarez|Ensenada|Hermosillo|Matamoros|Mazatlan|Merida|Mexico_City|Monterrey|Ojinaga|Tijuana))/,
  peru: /^America\/Lima/,
  venezuela: /^America\/Caracas/
};
const LETTERS = ['A', 'B', 'C', 'D'];

/* ---------- 2. Preguntas ----------
   Están en el servidor (tabla private.questions), junto con las respuestas,
   para que nadie pueda verlas aquí. */

/* ---------- 3. Textos de la interfaz ---------- */
const TEXT = {
  es: {
    pageTitle: 'ParchmentBlitz · Duelo de trivia contra el reloj',
    language: 'Idioma',
    sampleWord: 'PER_AMI_O', // en la tarjeta de las reglas: «_» es una letra que falta
    languageError: 'No se pudo cargar ese idioma. Revisa tu conexión e inténtalo de nuevo.',
    ad: 'Publicidad',
    tagline: 'Un duelo de saber contra el reloj',
    categoryLabel: 'Elige tu campo de batalla',
    themeLabel: 'Elige el tema de las palabras',
    all: 'Todos los temas',
    modes: 'Modos rápidos',
    byRegion: 'Por regiones del mundo',
    byCountry: 'Por países',
    moreCountries: 'Más países',
    pickCountry: 'Elige un país',
    start: 'Iniciar Duelo',
    accept: 'Aceptar el Duelo',
    decline: 'Rechazar el reto y jugar por mi cuenta',
    account: 'Mi cuenta',
    playAs: 'Juegas como {name}',
    signedIn: 'Sesión iniciada',
    wordsCard: 'Escribe la respuesta letra a letra',
    wordsHelp: 'Aquí no hay opciones: la respuesta es una palabra con todas las casillas vacías. Toca las fichas para escribirla; si te equivocas, cambia las letras mientras quede tiempo. A los 10 segundos empiezan a aparecer letras solas.',
    wordsPrize: 'Con tu cuenta ganas 1 de plata por cada letra que completes y 1 de oro por cada palabra. Si completas tú toda la palabra, antes de que aparezca una letra, la plata vale el doble y ganas 2 de oro más. Los duelos también cuentan para el ranking.',
    menuBack: 'Menú',
    trivia: 'Trivia',
    triviaCard: 'Duelos, salas y torneos con el tema que elijas',
    pairTitle: 'Unir 2 temas',
    pairHelp: '{n} preguntas: 5 de cada tema.',
    pairPick: 'Toca otro tema para unirlo.',
    pairFirst: 'Toca los dos temas que quieres unir.',
    pairNone: 'Ninguno',
    pairWith: 'Unir con otro tema (10 preguntas)',
    wordsRules: 'Buscamos un rival de tu nivel: {n} palabras, 25 segundos cada una. Cuanto antes las completes, más puntos ganas. Puedes usar cada comodín una vez por partida.',
    wordsCoins: 'Con tu cuenta ganas 1 de plata por cada letra que completes y 1 de oro por cada palabra. Si completas tú toda la palabra: plata doble y 2 de oro más.',
    survivalWords: 'Las palabras son cada vez más difíciles, con 25 segundos para cada una. Si no completas una a tiempo, se acaba. Salen de todos los temas.',
    sprintWords: 'Tienes 60 segundos para completar todas las que puedas. Cada palabra suma 8 segundos y pasar una resta 3. Salen de todos los temas.',
    wordLabel: 'Palabra: {word}',
    wordGap: 'falta',
    tiles: 'Letras',
    wordUndo: 'Borrar',
    wordPass: 'Pasar',
    wordPassSure: '¿Pasar? Toca otra vez',
    wordRetry: 'No es esa palabra. Toca una letra para cambiarla.',
    wordPassed: 'Sin completar. 0 puntos',
    wordOn: '¡Esta es la palabra!',
    wordSilver: '+{n} de plata',
    wordWhole: '¡Palabra entera! +{n} de plata y {gold} de oro',
    wordLast: 'Solo falta una letra: esa es tuya.',
    hintText: 'Pista: {hint}',
    rulesChallenge: 'Este duelo no es en vivo: {name} ya jugó. Tú respondes las mismas {n} preguntas e intentas superar su puntaje.',
    shareHelp: 'Tu rival juega cuando abra el enlace, con las mismas {n} preguntas.',
    rules: 'Buscamos un rival de tu nivel: {n} preguntas, 10 segundos cada una. Cuanto antes aciertes, más puntos ganas.',
    challengeTitle: 'Te llaman a duelo',
    challenge: '¡{name} te desafía a superar sus {score} puntos en {category}!',
    soundModes: { all: 'Música y efectos', fx: 'Solo efectos', off: 'Sin sonido' },
    progress: 'Pregunta {n} de {total}',
    score: 'Puntos',
    points: 'puntos',
    good: '¡Correcto! +{points} ({base} + {bonus} por rapidez)',
    bad: 'Respuesta incorrecta. 0 puntos',
    timeout: '¡Se agotó el tiempo! 0 puntos',
    totalScore: 'Puntaje total',
    accuracy: 'Precisión',
    hits: 'Aciertos',
    share: 'Retar a un amigo',
    copy: 'Copiar enlace del reto',
    copied: 'Enlace del reto copiado',
    copyFailed: 'Copia el enlace que aparece bajo el botón',
    again: 'Jugar de nuevo',
    home: 'Volver al inicio',
    homeShort: 'Inicio',
    shareText: '⚔️ ¡{name} te desafía en ParchmentBlitz! Supera sus {score} puntos en {category}. ¿Aceptas el duelo?',
    win: '¡{name} gana el duelo!',
    tie: '¡Duelo empatado!',
    winDetail: 'Has superado a {rival} por {diff} puntos.',
    loseDetail: 'Te faltaron {diff} puntos para igualar a {rival}.',
    tieDetail: 'Ninguno cede. Habrá que batirse de nuevo.',
    friends: 'Amigos',
    goFriends: 'Ir a amigos',
    friendsInvite: 'Entra con tu cuenta para agregar amigos y retarlos desde el juego.',
    friendsNoName: 'Elige un nombre de usuario para que tus amigos te reconozcan.',
    friendsError: 'No se pudo cargar tu lista de amigos.',
    myCode: 'Tu código',
    copyCode: 'Copiar enlace',
    codeCopied: 'Enlace copiado',
    codeText: '¡Agrégame en ParchmentBlitz! Soy {name} y mi código es {code}',
    findTitle: 'Buscar jugadores',
    find: 'Buscar',
    findHint: 'Nombre o código',
    findHelp: 'Escribe su nombre de usuario, o parte de él, y pídele amistad.',
    finding: 'Buscando…',
    findNone: 'No hay ningún jugador con ese nombre o código.',
    findFriend: 'Ya es tu amigo',
    friendSent: 'Solicitud enviada',
    bonds: { // qué se puede hacer con otro jugador: [botón, con su nombre]
      new: ['Agregar', 'Agregar a {name}'],
      asked: ['Aceptar', 'Aceptar a {name} como amigo'],
      sent: ['Enviada', 'Solicitud enviada']
    },
    friendAdded: '¡Ya son amigos!',
    newFriend: '¡{name} y tú ya son amigos!',
    codeHelp: 'Quien abra tu enlace y entre con su cuenta será tu amigo al instante.',
    refresh: 'Actualizar',
    friendsFresh: 'Lista de amigos al día',
    friend_not_found: 'No hay ningún jugador con ese código.',
    own_code: 'Ese es tu propio código.',
    friend_blocked: 'Bloqueaste a esa persona. Desbloquéala primero.',
    friends_full: 'Tu lista de amigos está llena.',
    friendError: 'No se pudo completar. Inténtalo de nuevo.',
    friendsEmpty: 'Aún no tienes amigos aquí. Búscalos por su nombre o comparte tu código.',
    groups: { challenges: 'Te han retado', requests: 'Quieren ser tus amigos', friends: 'Mis amigos', results: 'Últimos retos', sent: 'Solicitudes enviadas', blocked: 'Bloqueados' },
    status: { online: 'En línea', playing: 'Jugando', offline: 'Desconectado' },
    record: 'Tú {wins} – {losses}',
    challengeBtn: 'Retar',
    acceptDuel: 'Aceptar duelo',
    play: 'Jugar',
    acceptFriend: 'Aceptar',
    reject: 'Rechazar',
    cancelRequest: 'Cancelar',
    unblock: 'Desbloquear',
    manage: 'Opciones de {name}',
    remove: 'Eliminar',
    block: 'Bloquear',
    removeConfirm: '¿Eliminar a {name} de tus amigos? Se borrará su marcador.',
    blockConfirm: '¿Bloquear a {name}? No podrá enviarte solicitudes ni retos.',
    beat: '{category} · {score} puntos',
    liveNow: '{category} · en vivo',
    duelTitle: 'Retar a {name}',
    duelPick: '¿Con qué tema?',
    duelChange: 'Cambiar de tema',
    modesLive: 'Modos rápidos (solo en vivo)',
    duelLive: 'Duelo en vivo',
    duelLiveHelp: 'Juegan a la vez, ahora mismo.',
    duelLiveOff: '{name} no está disponible ahora.',
    leaveDuel: 'Dejarle un reto',
    leaveDuelHelp: 'Juegas ahora y {name} responde cuando entre.',
    leaveDuelOff: '{name} aún tiene pendiente tu último reto.',
    callText: '¡{name} te reta a un duelo de {category}!',
    notNow: 'Ahora no',
    waitFriend: 'Esperando a que {name} acepte…',
    friendDeclined: '{name} no puede jugar ahora. Puedes dejarle un reto.',
    friend_offline: 'Ya no está disponible. Puedes dejarle un reto.',
    duel_pending: 'Aún tiene pendiente tu último reto.',
    challenge_gone: 'Ese reto ya no está disponible.',
    newChallenge: '¡{name} te dejó un reto!',
    newRequest: '{name} quiere ser tu amigo',
    newResult: '{name} respondió a tu reto',
    resultLine: '{category} · {mine} – {theirs}',
    outcomes: { win: 'Ganaste', lose: 'Perdiste', tie: 'Empate' },
    saveSent: 'Reto enviado a {name}. Tiene 7 días para responder. Cuando lo haga, los dos ganarán plata y oro.',
    ranking: 'Ranking',
    shop: 'Tienda',
    goShop: 'Ir a la tienda',
    shopTitle: 'Tienda del reino',
    shopInvite: 'Entra con tu cuenta para ganar monedas, comprar y guardar tus comodines. Recibirás de regalo 3 de 50:50, 3 de +5 segundos, 3 Pistas, 3 Letras y 1 Respuesta correcta.',
    shopError: 'No se pudo cargar la tienda.',
    earnTitle: 'Cómo ganar más',
    earnNames: { rubies: 'Rubíes', diamonds: 'Diamantes', coins: 'Oro', silver: 'Plata' },
    earnStreak: 'Llevas {n} de 7 días',
    earnToday: 'Hoy llevas {n}',
    earnWays: {
      diamonds: [['Cumplir las 5 misiones del día', 1], ['Cumplir todas las misiones de la semana', 3], ['Entrar 7 días seguidos', 1], ['Todas las estrellas de una era del modo historia', 1], ['Las 75 estrellas de la Prehistoria', 4], ['Las 90 estrellas de un minijuego', 2], ['Llegar a 100 aciertos en Supervivencia (una sola vez)', 500]],
      coins: [['Subir de nivel', '60–300'], ['Cada acierto en «Iniciar duelo»', 3], ['Ganar uno de esos duelos', 10], ['Cada acierto en partidas con amigos', 1], ['Cada acierto en Supervivencia o 60 segundos', 1], ['Llegar a 5, 10, 15, 20 y 30 aciertos en Supervivencia', '10–100'], ['Cada palabra de Pergamino Roto', 1], ['Cada palabra de Pergamino Roto que completes sin letras regaladas', 2], ['Reparar una lámina de la Biblioteca perdida', '35–90'], ['Cada acierto en Conquista', 2], ['Ganar una Conquista', 20], ['Las 3 estrellas de una isla de la Campaña', '40–150'], ['Los comercios de tu ciudad en Mi reino, al día', '54–450'], ['Vencer al guardián de otra ciudad', '3–45'], ['Lo que saquees en esa ciudad', '6–66'], ['Superar el reto de una era en el modo historia', '60–200'], ['Todas las estrellas de una era del modo historia', 80], ['Superar el nivel 10, 20 o 30 de un minijuego', '30–90'], ['Las 90 estrellas de un minijuego', 300], ['Cada misión del día', 30], ['Cada misión de la semana', 100]],
      silver: [['Subir de nivel', '120–600'], ['Cada acierto en salas privadas, equipos y retos con amigos', 3], ['Ganar una de esas partidas', 10], ['Cada letra que completes en Pergamino Roto', 1], ['Cada acierto en Conquista', 2], ['Ganar una Conquista', 10], ['Cada estrella nueva en la Campaña', 15], ['Cada acierto al atacar una ciudad', 3], ['Cada 2 habitantes de tu ciudad, por día', 1], ['Subir de nivel tu ciudad', '24–220'], ['Ayudar a un amigo en su ciudad', 5], ['Cada vez que tu guardián resista', 5], ['Cada estrella nueva en el modo historia', 10], ['Cada estrella nueva en los minijuegos', 6], ['Subir con el pozo de la Mina de plata', '10–8000'], ['Cada misión del día', 30], ['Cada misión de la semana', 100]]
    },
    earnMore: 'En los torneos, los primeros puestos se reparten el pozo. En la tienda, el «Doble de monedas» y los pergaminos de la Plata y del Oro duplican lo que ganas.',
    diamondsSoon: 'Próximamente podrás comprar diamantes.',
    buyDiamonds: 'Comprar diamantes',
    diamondsApp: 'Los diamantes se compran en la app de Android.',
    gotDiamonds: '¡Recibiste {n} diamantes!',
    silver: '{n} de plata',
    coins: '{n} monedas',
    coin: '1 moneda',
    diamonds: '{n} diamantes',
    kinds: { power: 'Comodines', title: 'Títulos', frame: 'Marcos para tu foto', shield: 'Escudos de duelo', avatar: 'Foto de perfil', extra: 'Ayudas de progreso', guardian: 'Guardianes', supply: 'Para tu reino', theme: 'Carpas', scroll: 'Pergaminos con habilidad', effect: 'Efectos de victoria', emote: 'Reacciones', name: 'Cambio de nombre', fighter: 'Gladiadores' },
    kindHelp: { power: 'Sirven en Pergamino Roto y en Conquista. Puedes usar uno de cada tipo por partida.', emote: 'Para las partidas en vivo. Cada una se compra una vez y se usa siempre. Tócalas para verlas.', title: 'Se ven junto a tu nombre en el ranking.', frame: 'Se ven en el ranking y en los duelos.', shield: 'Tu escudo en la sala, en la apuesta final y en el resultado de cada duelo. Tu rival también lo ve.', avatar: 'Reemplaza tu foto de Google ante todos. Lo que compras es tuyo: puedes quitarlo y volver a usarlo gratis.', extra: 'Se usan solos cuando hacen falta.', guardian: 'Defienden tu reino mientras no estás. Cada uno se compra una vez y es tuyo para siempre. Empiezas con soldados. Cuanto más poderosos, más preguntas hacen y más difíciles.', supply: 'Se usan en «Mi reino». Se gastan al ponerlos.', theme: 'El lugar donde juegas: cambia los colores y el fondo de todo el juego, solo en tu pantalla.', scroll: 'Llevas uno a la vez y nunca se gasta. Cada uno dice en qué modos sirve; en los torneos, ninguno. Se compran una vez y se cambian gratis.', effect: 'Se ven en tu pantalla al ganar un duelo. Toca «Ver» para probarlos.', name: 'El primer nombre es gratis; cambiarlo es un lujo.', fighter: 'Pelean por ti en los duelos de Trivia, y tu rival también los ve. Unos tienen una habilidad activa, que lanzas tú; otros, una continua, que actúa sola. El primero, Leo o Nerea, es gratis; los demás se compran una vez y son tuyos para siempre.' },
    items: {
      time: ['+5 segundos', 'Más tiempo para una palabra de Pergamino Roto'],
      half: ['50:50', 'En Conquista: quita dos respuestas incorrectas'],
      chance: ['Doble oportunidad', 'Si fallas, eliges otra vez'],
      raptor: ['Raptor', 'Veloz: hace 5 preguntas de dinosaurios, 1 difícil, con solo 8 segundos cada una. Lo vence quien acierte 3'],
      mammoth: ['Mamut', 'Hace 5 preguntas de mamíferos y la era del hielo, 3 fáciles. Lo vence quien acierte 3'],
      chief: ['Jefe de la tribu', 'Hace 5 preguntas de toda la Prehistoria, de dificultad media. Lo vence quien acierte 3'],
      monk: ['Monje escriba', 'Hace 5 preguntas de historia, 2 fáciles. Lo vence quien acierte 3'],
      tamer: ['Domadora', 'Hace 5 preguntas de Pokémon, Yu-Gi-Oh! y Digimon, 1 difícil. La vence quien acierte 4'],
      captain: ['Capitana', 'Hace 5 preguntas de cultura general, 1 difícil. La vence quien acierte 4'],
      minotaur: ['Minotauro', 'Hace 5 preguntas de mitología, 3 difíciles, y solo da 8 segundos. Lo vence quien acierte 4'],
      golem: ['Gólem de piedra', 'Hace 4 preguntas y 1 palabra, 3 difíciles. Lo vence quien acierte 4'],
      cupid: ['Cupido', 'Hace 5 preguntas de música, cine y series, 2 fáciles y 1 difícil. Lo vence quien acierte 3'],
      smith: ['Herrero', 'Hace 5 preguntas de ciencia y cultura general, 1 fácil y 1 difícil. Lo vence quien acierte 4'],
      inca: ['Guerrero del Sol', 'Hace 5 preguntas de América e historia, 1 fácil y 1 difícil. Lo vence quien acierte 4'],
      pirate: ['Capitana pirata', 'Hace 5 preguntas de geografía y de los continentes, 2 difíciles. La vence quien acierte 4'],
      pumpkin: ['Señor Calabaza', 'Hace 5 preguntas de cine y mitología, 1 fácil y 2 difíciles. Lo vence quien acierte 4'],
      catrina: ['Catrina', 'Hace 5 preguntas de historia y música, 2 difíciles. La vence quien acierte 4'],
      nicholas: ['San Nicolás', 'Hace 4 preguntas de todos los temas y 1 palabra, 2 difíciles. Lo vence quien acierte 4'],
      jester: ['Bufón', 'Hace 5 preguntas de videojuegos, 4 fáciles. Lo vence quien acierte 3'],
      bard: ['Juglaresa', 'Hace 5 preguntas de música, 2 fáciles y 1 difícil. La vence quien acierte 3'],
      alchemist: ['Alquimista', 'Hace 5 preguntas de ciencia y misterios, 3 fáciles. Lo vence quien acierte 3'],
      archer: ['Arquero', 'Hace 5 preguntas de cine y series, 1 difícil. Lo vence quien acierte 4'],
      viking: ['Vikingo', 'Hace 5 preguntas de geografía, 1 fácil y 1 difícil. Lo vence quien acierte 4'],
      dragon_baby: ['Dragón bebé', 'Pequeño, pero ya muerde: hace 3 preguntas y 2 palabras, 2 difíciles. Lo vence quien acierte 4'],
      knight: ['Caballero', 'Hace 5 preguntas, 3 difíciles. Lo vence quien acierte 4'],
      sorceress: ['Hechicera', 'Hace 5 preguntas difíciles, con solo 8 segundos cada una. La vence quien acierte 4'],
      griffin: ['Grifo', 'Hace 5 preguntas difíciles, con solo 7 segundos cada una. Lo vence quien acierte 4'],
      dragon_elder: ['Dragón anciano', 'Guarda la sabiduría de los siglos: hace 5 preguntas, las más difíciles del juego, que nadie más conoce. Lo vence quien acierte 3'],
      dragon: ['Dragón adulto', 'El guardián más fuerte: hace 3 preguntas y 2 palabras, todas difíciles. Lo vence quien acierte las 5'],
      kingdom_name: ['Nombre de tu reino', 'Ponle otro nombre a tu reino'],
      truce: ['Tregua', 'Una niebla esconde tu reino 24 horas y nadie puede atacarte. Una cada 3 días; termina si atacas'],
      catapult: ['Catapulta', 'Al atacar una ciudad, te hace falta un acierto menos. Una al día; se gasta solo si ganas'],
      war: ['Pergamino de guerra', 'Un ataque más a la ciudad de un rival. Cada día tienes 3; los que compras se guardan'],
      energy: ['Energía real', '20 de energía para construir, cobrar y cosechar en tu ciudad'],
      grain: ['Suministros', '100 suministros para abrir tus comercios'],
      hint: ['Pista', 'Un dato más en Pergamino Roto'],
      letter: ['Letra', 'Completa una letra en Pergamino Roto'],
      answer: ['Respuesta correcta', 'Completa la palabra por ti en Pergamino Roto. Una por partida; no vale en todo o nada'],
      pack: ['Cofre de comodines', '5 de 50:50, 5 de +5 segundos y 5 Pistas'],
      double: ['Doble de monedas', 'Monedas de oro ×2 en 5 partidas de «Iniciar duelo»'],
      saver: ['Salvador de racha', 'Si faltas un día, tu racha sigue'],
      rush: ['Prisa', 'En Pergamino Roto: la siguiente palabra de tu rival empieza con 10 segundos menos'],
      spy: ['Catalejo', 'En Conquista: muestra entre qué números está la respuesta'],
      wings: ['Alas', 'En Conquista: atacas un territorio que no es vecino'],
      topic: ['Estandarte', 'En Conquista: eliges el tema de tu ataque'],
      fort: ['Fortaleza', 'En Conquista: un territorio tuyo aguanta un ataque más'],
      scroll_shield: ['Pergamino del Escudo', 'En Pergamino Roto, detiene las «Prisas»; en Mi reino, cada una de tus tierras tiene 15 de defensa más'],
      scroll_seer: ['Pergamino del Vidente', 'En Pergamino Roto, las palabras 3 y 6 salen ya con su pista'],
      scroll_fortune: ['Pergamino de la Fortuna', '6 monedas de oro más si aciertas 5 o más en un duelo, y la mitad más en los cofres de la Historia y de los minijuegos'],
      scroll_flame: ['Pergamino de la Llama', 'En Pergamino Roto, desde el tercer acierto seguido cada uno vale 20 puntos más; al atacar en Conquista, tu respuesta cuenta como 1 segundo más rápida'],
      scroll_time: ['Pergamino del Tiempo', '1 segundo más en cada palabra de Pergamino Roto y en cada pregunta de la Historia'],
      scroll_silver: ['Pergamino de la Plata', 'El doble de monedas de plata en tus duelos y un 10 % más al subir de la Mina de plata'],
      scroll_gold: ['Pergamino del Oro', 'El doble de monedas de oro en tus duelos y un 10 % más al recoger en Mi reino. Con él puesto no se gasta «Doble de monedas»'],
      theme_papyrus: ['Carpa del desierto'],
      theme_wood: ['Carpa vikinga'],
      theme_night: ['Carpa de las estrellas', 'Descansa la vista'],
      theme_gold: ['Carpa real'],
      theme_elf: ['Carpa del bosque élfico', 'Hojas, enredaderas y oro viejo. Muy tranquila'],
      theme_ice: ['Carpa glacial', 'Azul hielo, plata y escarcha en las esquinas'],
      theme_arcane: ['Carpa del alquimista', 'Púrpura y verde, con pergaminos llenos de símbolos'],
      theme_joust: ['Carpa del torneo', 'Rayas blancas y azules, y estandartes de justa'],
      theme_lava: ['Carpa del volcán', 'Carbón, carmesí y brasas encendidas'],
      emote_laugh: ['Risa'],
      emote_cry: ['Llanto'],
      emote_angry: ['Enojo'],
      emote_well: ['Bien jugado'],
      emote_king: ['El rey se ríe'],
      emote_queen: ['Beso de la reina'],
      emote_jester: ['Burla del bufón'],
      emote_wizard: ['Mago asombrado'],
      emote_knight: ['Caballero asustado'],
      emote_snail: ['¡Qué lento!'],
      emote_viking: ['Grito vikingo'],
      emote_dragon: ['Furia del dragón'],
      effect_coins: ['Lluvia de monedas'],
      effect_fireworks: ['Fuegos artificiales'],
      effect_dragon: ['Aliento de dragón'],
      effect_banners: ['Estandartes reales'],
      effect_runes: ['Círculo de runas'],
      effect_storm: ['Furia de la tormenta'],
      rename: ['Nombre nuevo', 'Tu ranking y tus amigos se mantienen'],
      title_scribe: ['Escriba Real'],
      title_keeper: ['Guardián del Reloj'],
      title_sage: ['Sabio del Reino'],
      title_blitz: ['Rayo del Pergamino'],
      title_time: ['Viajero del Tiempo', 'Se gana al completar la Prehistoria en el modo historia'],
      title_sea: ['Señor de los Mares', 'Se gana con las 36 estrellas de la Campaña de Conquista'],
      title_books: ['Guardián de los Libros', 'Se gana al reparar las 12 láminas de la Biblioteca perdida'],
      frame_shield: ['Escudo del guardián'],
      frame_swords: ['Espadas cruzadas'],
      frame_castle: ['Murallas del castillo'],
      frame_cannons: ['Cañones de asedio'],
      frame_dragon: ['Dragón guardián'],
      frame_crown: ['Corona del reino'],
      shield_viking: ['Escudo vikingo'],
      shield_templar: ['Escudo templario'],
      shield_oak: ['Escudo del bosque'],
      shield_frost: ['Escudo de escarcha'],
      shield_lava: ['Escudo del volcán'],
      shield_lion: ['Escudo del león'],
      shield_dragon: ['Escudo del dragón'],
      shield_royal: ['Escudo imperial'],
      avatar_knight: ['Caballero'],
      avatar_king: ['Rey'],
      avatar_queen: ['Reina'],
      avatar_wizard: ['Mago'],
      avatar_archer: ['Arquero'],
      avatar_viking: ['Vikingo'],
      avatar_dragon: ['Dragón'],
      avatar_jester: ['Bufón']
    },
    have: 'Tienes {n}',
    haveGames: 'Te quedan {n} partidas',
    preview: 'Ver',
    streakSaved: 'Tu salvador de racha protegió el día que faltaste.',
    equip: 'Usar',
    unequip: 'Quitar',
    ownedGuard: 'Es tuyo',
    ownedIt: 'La tienes',
    emotes: 'Reacciones',
    close: 'Cerrar',
    emoteMore: 'Consigue más en la tienda.',
    emoteMute: 'Silenciar las de otros',
    emoteUnmute: 'Ver las de otros',
    emoteFailed: 'No se pudo enviar la reacción.',
    buyConfirm: '¿Comprar «{item}» por {price}?',
    bought: 'Compra realizada',
    not_enough: 'No te alcanza todavía. ¡Sigue jugando!',
    buyError: 'No se pudo completar. Revisa tu saldo antes de volver a intentarlo.',
    powerupUsed: 'Ya usaste este comodín en esta partida.',
    no_powerups: 'Ya no te quedan comodines de este tipo.',
    claimNoPowers: 'No se pudo guardar el puntaje: usaste comodines que tu cuenta ya no tiene.',
    gift: '¡7 días seguidos! Ganaste 1 diamante',
    gifts: {
      answer: ['¡Un regalo del reino!', 'Recibes un comodín muy valioso: completa por ti una palabra de Pergamino Roto. No vale en todo o nada: úsalo antes.'],
      christmas: ['¡Feliz Navidad!', 'El reino te envía este regalo.'],
      newyear: ['¡Feliz Año Nuevo!', 'Empieza el año con buen pie.'],
      halloween: ['¡Feliz Halloween!', 'Un regalo para una noche de misterios.'],
      anniversary: ['¡Feliz aniversario!', 'Gracias por jugar con nosotros desde hace {years}.']
    },
    yearCount: ['1 año', '{n} años'],
    giftTake: '¡Gracias!',
    earned: 'Ganaste {coins}',
    stock: '×{n}',
    howTo: 'Cómo se juega',
    introSkip: 'Saltar',
    introNext: 'Siguiente',
    introStart: 'A jugar',
    introPractice: 'Practicar primero',
    practice: 'Práctica',
    scribe: 'El Escriba',
    coachNext: 'Entendido',
    coachSkip: 'Salir de la práctica',
    coachSkipTour: 'Saltar',
    tutHelloTouch: '¡Hola! Soy el Caballero. Gira el teléfono: de lado se juega mejor. Haz un duelo corto contra el Escriba, de 3 preguntas, y te enseño cómo funciona.',
    tutHello: '¡Hola! Soy el Caballero. Haz un duelo corto contra el Escriba, de 3 preguntas, y te enseño cómo funciona.',
    tutTimer: 'Tienes 10 segundos para cada pregunta. Cuando la mecha se consume, se acaba el tiempo.',
    tutAnswer: 'Toca la respuesta correcta lo antes posible. Acertar vale 100 puntos, más 10 por cada segundo que te sobre.',
    tutGo: '¡Empezar!',
    tutGood: '¡Muy bien! Ganaste {points} puntos. Este es el marcador: tu puntaje, el mío y quién va ganando.',
    tutBad: 'Esa no era, pero fallar no resta puntos. Este es el marcador: tu puntaje, el mío y quién va ganando.',
    tutLate: 'Se acabó el tiempo. Si dudas, arriesga: fallar no resta puntos. Este es el marcador: tu puntaje, el mío y quién va ganando.',
    tutBet: 'Antes de la última pregunta apuestas parte de tus puntos. Si aciertas, los ganas; si fallas, los pierdes. Elige una cantidad.',
    tutLoan: 'Te presto 100 puntos para probar la apuesta. Si aciertas la última pregunta, ganas lo que apuestes; si fallas, lo pierdes. Elige una cantidad.',
    tutEnd: '¡Ya sabes jugar! Terminaste {mine} a {rival}. Los duelos de verdad tienen 7 preguntas, o 10 si unes dos temas. Con tu cuenta, cada acierto te da 3 monedas para la tienda, y ganar, 10 más. Ahora entra en «Trivia» y elige un tema. Pergamino Roto, Conquista, Mi reino y el modo historia tienen su propio tutorial.',
    tutPlay: 'Ir a jugar',
    tutMenu: 'Las preguntas están en «Trivia»: eliges el tema y juegas un duelo, una sala con amigos, un torneo o un modo rápido. Los otros cuadros son las demás modalidades.',
    tutMenuCode: '¿Un amigo te dio un código de sala? Entra en Trivia, Pergamino Roto o Conquista y escríbelo ahí. El código sirve en cualquiera de los tres.',
    tutMenuThemes: 'Dos temas nuevos en Trivia y en Pergamino Roto: Religión y Emojis. A ver si adivinas: 🦁👑',
    tutMenuFriends: 'En «Amigos» puedes buscar a cualquier jugador por su nombre y pedirle amistad. También desde el ranking, en las salas y al terminar una partida.',
    tutMenuStory: '¿Juegas solo? Este es el «Modo historia»: un camino de niveles que empieza cuando nace la Tierra. Avanzas a tu ritmo y repites cuando quieras.',
    tutMenuPowers: 'Los comodines ahora son dibujos. Durante la partida, deja el dedo sobre uno y te dirá qué hace. En la tienda están todos explicados.',
    tutMenuGo: 'Entendido',
    introOpen: 'Romper el sello',
    intro: [
      ['Vence al reloj', 'Responde 7 preguntas con 10 segundos para cada una, o une dos temas y serán 10. Cuanto más rápido aciertes, más puntos ganas.'],
      ['Elige tu gladiador', 'Pelea por ti: cada acierto es un golpe suyo. Su habilidad suma puntos, para tu reloj o le quita puntos a tu rival.'],
      ['Reta y conquista', 'Juega con amigos y conversa con ellos en las salas, conquista territorios, defiende tu propio reino y gana monedas para la tienda.']
    ],
    preparing: 'Preparando el duelo…',
    checking: 'Comprobando…',
    connectionLost: 'Se perdió la conexión y la partida no se pudo terminar.',
    saveFriendly: 'Los retos son duelos amistosos y no cuentan para el ranking.',
    saveDone: 'Sumaste {n} puntos al ranking global.',
    claimDone: 'Puntaje guardado en el ranking global.',
    seeRanking: 'Ver ranking',
    google: 'Continuar con Google',
    orGuest: 'o juega como invitado',
    joinWhy: 'Regístrate gratis para jugar. Es un toque con tu cuenta de Google, y así se guardan tus monedas, tus comodines y tus puntos.',
    joinInApp: 'Para registrarte, abre parchmentblitz.com en tu navegador (Chrome o Safari): Google no lo permite desde esta ventana.',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'Escribe tu nombre',
    nameError: 'Escribe tu nombre para jugar.',
    live: 'Sala 1 contra 1',
    soloTitle: 'Modos rápidos, solo o con amigos',
    survival: 'Supervivencia',
    sprint: '60 segundos',
    updating: 'Actualizando el juego…',
    updated: 'Juego actualizado: ya tienes lo último.',
    missions: 'Misiones de hoy',
    missionPrize: 'Cada misión te da',
    missionsPrize: 'Si las cumples todas, además',
    missionsLeft: 'Hay misiones nuevas en {time}.',
    missionsGuest: 'Entra con tu cuenta para cumplirlas y ganar las monedas.',
    missionsCount: '{n} de {total} cumplidas',
    missionsTitle: 'Misiones',
    todayTitle: 'Hoy',
    weekTitle: 'Esta semana',
    weekOpens: 'Las misiones de la semana empiezan el lunes 28 de diciembre, con premios más grandes.',
    daysLeft: '{n} días',
    weekLeft: 'Cambian en {time}.',
    weekDone: '¡Misión de la semana cumplida! +{n} de oro y +{n} de plata',
    weekAll: '¡Cumpliste todas las misiones de la semana! +{n} de oro, +{n} de plata y 3 diamantes',
    missionPaid: 'Cumplida',
    missionDone: '¡Misión cumplida! +{n} de oro y +{n} de plata',
    missionsAll: '¡Cumpliste las 5 misiones de hoy! +{n} de oro, +{n} de plata y 1 diamante',
    missionKinds: {
      hits: 'Acierta {n} preguntas',
      duels: 'Juega {n} duelos',
      wins: 'Gana {n} duelos',
      win: 'Gana un duelo',
      friend: 'Gana a un amigo en una sala, un reto o por equipos',
      survival: 'Llega a {n} aciertos en Supervivencia',
      sprint: 'Logra {n} aciertos en 60 segundos',
      words: 'Completa {n} palabras en Pergamino Roto',
      whole: 'Completa {n} palabras de Pergamino Roto sin letras regaladas',
      pieces: 'Repara {n} trozos en la Biblioteca perdida',
      plates: 'Completa {n} láminas de la Biblioteca perdida',
      conquest: 'Juega {n} partidas de Conquista',
      conquestOne: 'Juega una partida de Conquista',
      lands: 'Conquista {n} territorios en Conquista',
      isles: 'Conquista {n} islas en la Campaña',
      isle: 'Conquista una isla en la Campaña',
      story: 'Acierta {n} preguntas en el modo historia',
      minis: 'Supera {n} niveles de los minijuegos',
      mine: 'Supera {n} niveles de la Mina de plata',
      kingdom: 'Acierta {n} preguntas al atacar o reparar en Mi reino',
      city: 'Cobra o cosecha {n} veces en Mi reino',
      raids: 'Vence a {n} guardianes en Mi reino',
      days: 'Cumple las 5 misiones del día, {n} días',
      friends: 'Gana {n} veces a amigos en salas, retos o por equipos',
      category: 'Acierta {n} preguntas de {category}'
    },
    modeCoins: 'Con tu cuenta ganas 1 moneda de oro por acierto.',
    goalsTitle: 'Premios extra por llegar a:',
    goalNext: 'Premio a los {n} aciertos:',
    goalLeft: 'Te quedaste a {n} del premio de los {goal} aciertos:',
    goalWon: '¡Meta de {n}! +{coins} de oro',
    grandWon: '¡Llegaste a 100! Ganaste {n} diamantes',
    grandNote: 'Una sola vez por jugador',
    grandDone: '✓ Ya ganaste este premio',
    survivalRules: 'Las preguntas son cada vez más difíciles, con 10 segundos para cada una. Al primer error se acaba.',
    sprintRules: 'Tienes 60 segundos para acertar todas las que puedas. Cada acierto suma 2 segundos y cada fallo resta 3.',
    modeGo: 'Jugar solo',
    modeFriends: 'Jugar con amigos',
    modeFriendsHelp: 'Con amigos juegan de 2 a 8: a todos les tocan las mismas preguntas, cada uno a su ritmo, y gana quien acierte más.',
    raceHelp: 'De 2 a 8 jugadores con las mismas preguntas, cada uno a su ritmo. Gana quien acierte más. Con tu cuenta, cada acierto suma {n} puntos en el ranking.',
    raceLeft: 'En juego: {n}',
    raceWait: '¡Terminaste! Faltan los demás',
    racePlaying: 'jugando…',
    racePoints: '+{n} puntos para el ranking',
    raceDeclined: '{name} no puede jugar ahora.',
    raceLive: 'Este modo solo se juega en vivo.',
    noRecord: 'Aún no tienes récord.',
    myRecord: 'Tu récord: {n}',
    runProgress: 'Pregunta {n}',
    hitsLabel: 'Aciertos',
    runGood: '¡Correcto!',
    runBad: 'Incorrecto.',
    runTimeout: '¡Se acabó el tiempo!',
    runHits: 'aciertos',
    runHit: 'acierto',
    newRecord: '¡Nuevo récord!',
    runOver: 'Fin de la partida',
    runAll: '¡Respondiste todas!',
    oldRecord: 'Tu récord anterior era {n}.',
    firstRecord: 'Este es tu primer récord.',
    quitRun: '¿Terminar la partida aquí?',
    shareRun: '¡{n} en {mode}! ¿Puedes superarme en ParchmentBlitz?',
    teams: 'Sala por equipos',
    teamNames: ['Leones', 'Dragones'],
    teamTitle: 'Sala por equipos',
    teamInvite: '¡{name} te espera para un duelo por equipos de {category}!',
    teamInviteText: '⚔️ ¡{name} arma equipos en ParchmentBlitz para un duelo de {category}! Código de sala: {code}. Entra ya:',
    teamHelp: 'Hasta 4 por equipo. Cada equipo suma el promedio de sus jugadores, así que pueden jugar 2 contra 3. Tus puntos también suman en el ranking.',
    switchTeam: 'Cambiar de equipo',
    startTeams: 'Empezar',
    teamWaitRival: 'Hace falta al menos un jugador en cada equipo.',
    teamReady: '¡Todo listo! Empieza cuando quieras.',
    teamWaitHost: '{name} dará la señal de inicio…',
    away: 'ausente',
    freeSeat: 'Libre',
    host: 'anfitrión',
    team_full: 'Ese equipo ya está completo.',
    team_empty: 'Hace falta alguien presente en cada equipo.',
    teamAnswered: '{n} de {total} listos',
    waitTeams: 'Esperando a los demás…',
    teamWin: '¡Ganan los {name}!',
    teamDetail: 'Puntaje de cada equipo: el promedio de sus jugadores.',
    melee: 'Todos contra todos',
    meleeInvite: '¡{name} te espera para un todos contra todos de {category}!',
    meleeInviteText: '⚔️ ¡{name} armó un todos contra todos de {category} en ParchmentBlitz! Código de sala: {code}. Entra ya:',
    meleeHelp: 'De 2 a 8 jugadores, cada uno por su cuenta. Todos responden las mismas {n} preguntas y gana quien sume más puntos.',
    meleeSeats: 'Jugadores: {n} de 8',
    melee_empty: 'Hace falta al menos otro jugador.',
    meleeWin: '¡{name} gana la partida!',
    meleeTie: '¡Empate en el primer lugar!',
    meleeDetail: 'Quedaste en el puesto {n} de {total}.',
    place: '{n}.º',
    teamAgain: 'Otra partida',
    teamAgainWait: 'El anfitrión puede empezar otra partida.',
    joinLabel: '¿Te dieron un código de sala?',
    join: 'Entrar',
    tourneys: 'Torneos',
    tourneyHelp: 'Todos pagan la misma entrada y juegan 3 partidas cuando quieran. El pozo se reparte entre quienes sumen más puntos.',
    tourneyInvite: 'Entra con tu cuenta para participar en los torneos.',
    tourneyName: 'Primero elige tu nombre de usuario.',
    tourneyNew: 'Crear torneo',
    tourneyCodeLabel: '¿Te dieron el código de un torneo?',
    tourneySee: 'Ver',
    tourneyLists: { mine: 'Mis torneos', open: 'Abiertos' },
    tourneyNone: 'Ahora no hay torneos abiertos. ¡Crea el primero!',
    tourneyBy: 'Torneo de {name}',
    tourneyLine: '{category} · {n} de {total} jugadores',
    tourneyLeft: 'quedan {time}',
    days: '{d} d {h} h', hours: '{h} h {m} min', hoursOnly: '{h} h', minutes: '{m} min',
    tourneyDuration: { 1: '1 hora', 6: '6 horas', 24: '1 día', 72: '3 días' },
    tourneyPot: 'Pozo', tourneyEntry: 'Entrada', tourneyPlayers: 'Jugadores', tourneyEnds: 'Tiempo',
    tourneyPlaces: 'Lugares', tourneyTime: 'Duración', tourneyWho: 'Quién puede entrar',
    tourneyAll: 'Cualquiera', tourneyPrivate: 'Solo con el código',
    less: 'Menos', more: 'Más',
    currencies: { silver: 'Plata', coins: 'Oro', diamonds: 'Diamantes' },
    tourneyOver: 'Terminado', tourneyEnding: 'Cerrando',
    tourneyRules: 'Las preguntas van de fácil a difícil y son distintas para cada uno. En un empate gana quien respondió más rápido. No valen las apuestas ni los pergaminos con habilidad.',
    tourneyWordRules: 'Tampoco valen los comodines «Respuesta» y «Prisa».',
    tourneyFighters: 'Gladiadores', tourneyFight: 'Con gladiadores', tourneyPlain: 'Sin gladiadores',
    tourneyFightRule: 'Con gladiadores: valen los golpes fuertes y las habilidades.',
    tourneyPlainRule: 'Sin gladiadores: solo cuentan tus aciertos y tu rapidez.',
    tourneyCode: 'Código del torneo',
    tourneyCopy: 'Copiar enlace',
    tourneyBack: 'Ver todos los torneos',
    tourneyJoin: 'Entrar',
    tourneyJoinAsk: '¿Pagar {price} para entrar al torneo?',
    tourneyPay: 'Pagar y crear',
    tourneyPlay: 'Jugar partida {n} de 3',
    tourneyGoOn: 'Seguir la partida {n} de 3',
    tourneyReturn: 'Volver al torneo',
    tourneyOffline: 'Se perdió la conexión. Cuando vuelva, puedes seguir la partida.',
    tourneyGames: { 0: 'Sin jugar', 1: '1 de 3 partidas', 2: '2 de 3 partidas', 3: '3 de 3 partidas' },
    tourneyAlone: 'Invita a alguien: si nadie más entra, recuperas tu entrada.',
    tourneyWait: '¡Ya jugaste tus 3 partidas! El pozo se reparte cuando acabe el torneo.',
    tourneyFull: 'Este torneo ya está completo.',
    tourneyClosing: 'Se acabó el tiempo. En unos minutos se reparte el pozo.',
    tourneyWon: '¡Quedaste en el puesto {n} y ganaste {price}!',
    tourneyLost: 'Quedaste en el puesto {n}. ¡Suerte en el próximo!',
    tourneyBackMoney: 'Faltaron rivales, así que se devolvió la entrada.',
    tourneyEnded: 'Este torneo ya terminó.',
    tourneyCancel: 'Cancelar torneo',
    tourneyCancelAsk: '¿Cancelar el torneo? Recuperas tu entrada.',
    tourneyClose: 'Cerrar inscripciones',
    tourneyCloseAsk: '¿Cerrar las inscripciones? No entrará nadie más, y el pozo se reparte en cuanto todos jueguen sus 3 partidas.',
    tourneyCanceled: 'Torneo cancelado. Recuperaste tu entrada.',
    tourneyShare: '🏆 ¡{name} te invita a un torneo de {category} en ParchmentBlitz! Entrada: {price}. Código: {code}. Entra ya:',
    tourneySaved: 'Sumaste {n} puntos al torneo y al ranking global.',
    quitTourney: '¿Salir de la partida? Podrás seguirla después, pero esta pregunta contará como fallada.',
    tournament_closed: 'Ese torneo ya no está disponible.',
    too_many_tournaments: 'Ya tienes 3 torneos en marcha. Espera a que termine uno.',
    bad_tournament: 'La entrada va de 1 a {n}.',
    roomCode: 'Código de la sala',
    openApp: 'Abrir en la app',
    appReady: '¡Listo! Ya puedes volver al juego.',
    appReturn: 'Volver al juego',
    joinRoom: 'Entrar a la sala',
    liveTitle: 'Duelo en vivo',
    liveInvite: '¡{name} te espera para un duelo en vivo de {category}!',
    rulesLive: 'Los dos responden las mismas {n} preguntas a la vez. Gana quien sume más puntos.',
    lobbyTitle: 'Sala de duelo',
    tips: [
      'Responder rápido suma hasta 100 puntos extra por pregunta.',
      'El reloj de arena te da 5 segundos más.',
      'Supervivencia y 60 segundos también se juegan con amigos.',
      'En Pergamino Roto puedes elegir el tema de las palabras.',
      'En Conquista, los castillos se atacan con números: gana quien más se acerque.',
      'Con Doble oportunidad puedes fallar una vez.',
      'Entra 7 días seguidos y gana 1 diamante.',
      'Cumple las 5 misiones del día y gana 1 diamante.',
      'En Mi reino, jugar cualquier modo te da energía para construir.',
      'Tus guardianes defienden tu reino mientras no estás.',
      'Las murallas y las torres protegen el oro de tus comercios.',
      'Llega a 100 aciertos en Supervivencia y gana 500 diamantes.',
      'Juega con amigos para ganar monedas de plata y de oro.',
      'Reúne hasta 4 jugadores por equipo y conquista la sala.',
      'En «Todos contra todos» caben hasta 8 jugadores en la misma sala.',
      'En las partidas en vivo puedes enviar reacciones a tus rivales.'
    ],
    matchTitle: 'Buscando rival',
    matchFound: '¡Rival encontrado!',
    searching: 'Buscando a alguien de tu nivel…',
    matchHelp: 'Si nadie está conectado ahora, jugarás contra una partida real que otro jugador ya terminó.',
    recorded: 'Grabada',
    recordedDetail: 'Es una partida real que {name} jugó antes.',
    recordedOther: 'Es una partida real que {name} jugó antes, con otras preguntas.',
    bet: 'Apuesta',
    betTitle: 'Todo o nada',
    betHelp: 'Falta la última pregunta, y es difícil. Si aciertas, ganas lo que apuestes; si fallas, lo pierdes.',
    betNote: 'La apuesta decide el duelo. En el ranking cuenta tu puntaje sin ella.',
    betNone: 'No apuesto',
    betQuarter: 'Un cuarto',
    betHalf: 'La mitad',
    betAll: '¡Todo!',
    betAsk: '¿Cuántos puntos apuestas?',
    betZero: 'No tienes puntos para apostar.',
    betGo: '¡Va la última pregunta!',
    betThinking: 'Eligiendo…',
    betReady: 'Ya eligió',
    betMine: 'Apuestas {n}',
    betTheirs: 'Apuesta {n}',
    betNothing: 'No apuesta',
    betWon: 'apuesta ganada: +{n}',
    betLost: 'apuesta perdida: −{n}',
    recordedIntro: '{name} no está en línea: jugarás contra una partida real que ya terminó.',
    rivalDone: 'Ya respondió',
    nextRival: 'Buscar otro rival',
    noRival: 'Todavía no hay rivales en esta categoría. ¡Marca el primer puntaje!',
    inRoom: 'En la sala',
    notInRoom: 'Fuera de la sala',
    emptySeat: 'Tu rival',
    waitRival: 'Esperando a que entre tu amigo…',
    waitReturn: 'Esperando a que {name} vuelva a la sala…',
    getReady: '¡Prepárate! El duelo empieza ya',
    invite: 'Invitar por WhatsApp',
    inviteCopy: 'Copiar enlace de la sala',
    inviteCopied: 'Enlace de la sala copiado',
    inviteHelp: 'Vuelve aquí después de enviarlo: el duelo empieza cuando los dos estén en la sala.',
    leave: 'Salir de la sala',
    quitGame: '¿Abandonar la partida? Perderás los puntos de este duelo.',
    yes: 'Sí',
    no: 'No',
    inviteText: '⚔️ ¡{name} te espera en ParchmentBlitz para un duelo EN VIVO de {category}! Código de sala: {code}. Entra ya:',
    room_unavailable: 'Esa sala ya no está disponible. Revisa el código o crea tu propia sala.',
    thinking: 'Pensando…',
    lead: { win: '¡Vas ganando!', lose: 'Vas perdiendo', tie: 'Van empatados' },
    teamLead: { win: '¡Van ganando!', lose: 'Van perdiendo', tie: 'Van empatados' },
    leadBy: 'por {n}',
    ownTeam: 'Tu equipo',
    rivalHit: '✓ Acertó',
    rivalMiss: '✗ Falló',
    rivalGone: 'Sin conexión',
    waitAnswer: 'Esperando a {name}…',
    powers: 'Comodines',
    scrolls: { scroll_shield: 'Escudo', scroll_seer: 'Vidente', scroll_fortune: 'Fortuna', scroll_flame: 'Llama', scroll_time: 'Tiempo', scroll_silver: 'Plata ×2', scroll_gold: 'Oro ×2' },
    rushSent: '¡Prisa para {name}! Su siguiente pregunta empieza con {n} segundos menos.',
    rushBlocked: 'El escudo de {name} paró la prisa. No gastaste el comodín.',
    rushLast: 'Es la última pregunta: ya no hay otra que apurar.',
    rushedBy: '¡{name} te metió prisa! Tienes {n} segundos menos.',
    rushShielded: '¡Tu escudo paró la prisa de {name}!',
    flame: 'Llama +{n}',
    betNoAnswer: 'Aquí no vale el comodín «Respuesta».',
    answerOn: '¡La correcta es la {letter}!',
    answerWait: 'Buscando la respuesta…',
    chanceOn: 'Puedes fallar una vez.',
    chanceRetry: '¡Fallaste! Te queda otra oportunidad.',
    powerError: 'No se pudo usar el comodín.',
    goodSecond: '¡Correcto a la segunda! +{points}',
    rematch: 'Pedir la revancha',
    rematchAccept: 'Aceptar la revancha',
    rematchSent: 'Revancha pedida…',
    rematchWait: 'Esperando la respuesta de {name}.',
    rematchAsked: '¡{name} quiere la revancha!',
    rematchGone: '{name} salió de la sala.',
    saveInvite: 'Entra con tu cuenta para guardar este puntaje en el ranking global.',
    saveNoName: 'Puntaje guardado. Elige un nombre de usuario para aparecer en el ranking.',
    connecting: 'Conectando…',
    offline: 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
    startError: 'No se pudo iniciar el duelo. Inténtalo de nuevo.',
    rate_limit: 'Has jugado muchas partidas seguidas. Descansa un rato y vuelve.',
    signInError: 'No se pudo entrar. Inténtalo de nuevo.',
    boardTitle: 'Ranking global',
    boardModes: 'Modalidad',
    boardMode: { // tablas del ranking: [nombre, qué suma]
      all: ['General', 'La suma de todas las modalidades.'],
      trivia: ['Trivia', 'Lo que suman tus partidas de preguntas.'],
      words: ['Pergamino Roto', 'Lo que suman tus palabras completadas.'],
      conquest: ['Conquista', 'Lo que suman tus partidas en el mapa.'],
      story: ['Historia', 'Lo que suman tus mejores marcas en cada nivel del modo historia.'],
      minis: ['Feria', 'Lo que suman tus estrellas en los minijuegos.'],
      kingdom: ['Mi reino', 'Lo que suman los ataques a otros reinos. Bajo cada nombre, cómo está hoy el suyo.']
    },
    boardBuilt: ['1 edificio', '{n} edificios'],
    week: 'Esta semana',
    allTime: 'Histórico',
    allCategories: 'Todas las categorías',
    categoryFilter: 'Categoría',
    boardLoading: 'Consultando los registros…',
    boardError: 'No se pudo cargar el ranking.',
    retry: 'Reintentar',
    boardEmpty: 'Aún no hay nadie aquí. ¡Estrena la tabla!',
    you: 'tú',
    accountInvite: 'Entra para guardar tus puntajes en el ranking. Los demás verán tu nombre de usuario y tu foto de Google.',
    signedAs: 'Compites como {name}',
    nickLabel: 'Nombre de usuario',
    nickPlaceholder: 'Elige tu nombre de usuario',
    nickSave: 'Guardar nombre',
    nickChange: 'Cambiar nombre',
    photoChange: 'Cambiar foto',
    nickHint: 'Piénsalo bien: cada cambio se paga. Elige con qué moneda.',
    nickFirst: 'Elígelo con calma: es gratis, pero cambiarlo después cuesta muchas monedas.',
    nickConfirm: '¿Pasar a llamarte «{name}» por {price}?',
    cancel: 'Cancelar',
    nickSaved: 'Nombre de usuario guardado',
    nickname_taken: 'Ese nombre de usuario ya está en uso. Prueba con otro.',
    nickname_length: 'El nombre de usuario debe tener entre 2 y 10 caracteres.',
    nickError: 'No se pudo guardar el nombre de usuario. Inténtalo de nuevo.',
    signOut: 'Cerrar sesión',
    deleteAccount: 'Eliminar cuenta',
    deleteConfirm: '¿Eliminar tu cuenta, tu nombre de usuario y todos tus puntajes? No se puede deshacer.',
    deleted: 'Cuenta eliminada',
    deleteError: 'No se pudo eliminar la cuenta. Inténtalo de nuevo.',
    guidePage: 'Guía',
    privacy: 'Privacidad',
    categories: { general: 'Cultura General', history: 'Historia Mundial', geography: 'Geografía', science: 'Ciencia y Misterios', football: 'Fútbol', movies: 'Cine y Series', music: 'Música', sports: 'Deportes', myths: 'Mitología', games: 'Videojuegos', pokemon: 'Pokémon', yugioh: 'Yu-Gi-Oh!', digimon: 'Digimon', religion: 'Religión', emojis: 'Emojis', america: 'América', europe: 'Europa', asia: 'Asia y Oceanía', africa: 'África', argentina: 'Argentina', brazil: 'Brasil', chile: 'Chile', colombia: 'Colombia', cuba: 'Cuba', ecuador: 'Ecuador', spain: 'España', usa: 'Estados Unidos', morocco: 'Marruecos', mexico: 'México', peru: 'Perú', venezuela: 'Venezuela', words: 'Pergamino Roto' },
    ladder: ['Aprendiz', 'Escudero', 'Escriba', 'Cronista', 'Erudito', 'Sabio', 'Maestro', 'Gran Maestro', 'Oráculo', 'Leyenda'],
    ranksTitle: 'Rangos',
    levels: 'Niveles',
    levelsTitle: 'Niveles y rangos',
    level: 'Nivel {n}',
    levelShort: 'Nv. {n}',
    levelNext: 'Te faltan {n} puntos para el nivel {level}',
    levelNew: '¡Subiste al nivel {n}!',
    levelsHelp: 'Suma puntos en el ranking y sube hasta el nivel 100. Cada nivel trae premios.',
    levelTop: 'Llegaste al nivel más alto',
    levelTaken: 'Recibido',
    levelFirst: 'Aquí empiezas',
    levelUpText: 'Sumaste puntos en el ranking y subiste de nivel. Estos son tus premios:',
    levelsUpText: 'Pasaste del nivel {from} al {to} con tus puntos del ranking. Estos son tus premios:',
    ranksHelp: 'Subes con los puntos que sumas en el ranking. Lo que ganas no se pierde.',
    ranksGuest: 'Inicia sesión y sube de nivel con tus puntos.',
    rankNext: 'Te faltan {n} puntos para {rank}',
    rankTop: 'Tienes el rango más alto: {n} puntos',
    rankPoints: '{n} pts',
    rankNew: '¡Nuevo rango! {rank}',
    rankUpTitle: '¡Ahora eres {rank}!',
    rankUpText: 'Llegaste a {n} puntos en el ranking. Tu rango se ve junto a tu nombre y en tus duelos.',
    rankFirstTitle: 'Tu rango: {rank}',
    rankFirstText: 'Llevas {n} puntos en el ranking. Sigue sumando para subir: hay diez rangos.',
    verdicts: [
      ['Buen comienzo', 'Todo gran sabio empezó barriendo la biblioteca.'],
      ['Bien jugado', 'Tu pluma ya conoce el camino de los libros.'],
      ['Gran partida', 'Los consejeros del reino piden tu opinión.'],
      ['Partida magistral', 'Hasta el reloj se inclina a tu paso.']
    ]
  },
  en: {
    pageTitle: 'ParchmentBlitz · Trivia duel against the clock',
    language: 'Language',
    sampleWord: 'PAR_HME_T',
    languageError: 'That language could not be loaded. Check your connection and try again.',
    ad: 'Advertisement',
    tagline: 'A duel of wits against the clock',
    categoryLabel: 'Choose your battlefield',
    themeLabel: 'Choose the theme of the words',
    all: 'All themes',
    modes: 'Quick modes',
    byRegion: 'By world region',
    byCountry: 'By country',
    moreCountries: 'More countries',
    pickCountry: 'Choose a country',
    start: 'Start Duel',
    accept: 'Accept the Duel',
    decline: 'Decline and play on my own',
    account: 'My account',
    playAs: 'You play as {name}',
    signedIn: 'Signed in',
    wordsCard: 'Spell the answer letter by letter',
    wordsHelp: 'There are no options here: the answer is a word with every space empty. Tap the tiles to spell it; if you get it wrong, change the letters while there is time left. After 10 seconds, letters start to appear on their own.',
    wordsPrize: 'With your account you earn 1 silver for each letter you fill in and 1 gold for each word. If you fill in the whole word yourself, before any letter appears, you get double silver and 2 extra gold. Duels also count for the ranking.',
    menuBack: 'Menu',
    trivia: 'Trivia',
    triviaCard: 'Duels, rooms and tournaments on the theme you choose',
    pairTitle: 'Join 2 themes',
    pairHelp: '{n} questions: 5 from each theme.',
    pairPick: 'Tap another theme to join it.',
    pairFirst: 'Tap the two themes you want to join.',
    pairNone: 'None',
    pairWith: 'Join with another theme (10 questions)',
    wordsRules: 'We find you a rival of your level: {n} words, 25 seconds each. The sooner you complete them, the more you score. You can use each power-up once per game.',
    wordsCoins: 'With your account you earn 1 silver for each letter you fill in and 1 gold for each word. Fill in the whole word yourself: double silver and 2 extra gold.',
    survivalWords: 'Words get harder and harder, with 25 seconds for each. If you do not complete one in time, it is over. They come from every theme.',
    sprintWords: 'You have 60 seconds to complete as many as you can. Each word adds 8 seconds and passing takes away 3. They come from every theme.',
    wordLabel: 'Word: {word}',
    wordGap: 'missing',
    tiles: 'Letters',
    wordUndo: 'Delete',
    wordPass: 'Pass',
    wordPassSure: 'Pass? Tap again',
    wordRetry: 'That is not the word. Tap a letter to change it.',
    wordPassed: 'Not completed. 0 points',
    wordOn: 'This is the word!',
    wordSilver: '+{n} silver',
    wordWhole: 'Whole word! +{n} silver and {gold} gold',
    wordLast: 'Only one letter left: that one is yours.',
    hintText: 'Hint: {hint}',
    rulesChallenge: 'This duel is not live: {name} has already played. You answer the same {n} questions and try to beat their score.',
    shareHelp: 'Your rival plays when they open the link, with the same {n} questions.',
    rules: 'We find you a rival of your level: {n} questions, 10 seconds each. The sooner you get it right, the more you score.',
    challengeTitle: 'You have been challenged',
    challenge: '{name} challenges you to beat their {score} points in {category}!',
    soundModes: { all: 'Music and effects', fx: 'Effects only', off: 'Sound off' },
    progress: 'Question {n} of {total}',
    score: 'Points',
    points: 'points',
    good: 'Correct! +{points} ({base} + {bonus} for speed)',
    bad: 'Wrong answer. 0 points',
    timeout: 'Time is up! 0 points',
    totalScore: 'Total score',
    accuracy: 'Accuracy',
    hits: 'Correct',
    share: 'Challenge a Friend',
    copy: 'Copy challenge link',
    copied: 'Challenge link copied',
    copyFailed: 'Copy the link shown below the button',
    again: 'Play again',
    home: 'Back to start',
    homeShort: 'Home',
    shareText: '⚔️ {name} challenges you on ParchmentBlitz! Beat their {score} points in {category}. Do you accept the duel?',
    win: '{name} wins the duel!',
    tie: 'The duel is a draw!',
    winDetail: 'You beat {rival} by {diff} points.',
    loseDetail: 'You were {diff} points short of matching {rival}.',
    tieDetail: 'Neither yields. A rematch is in order.',
    friends: 'Friends',
    goFriends: 'Go to friends',
    friendsInvite: 'Sign in to add friends and challenge them from the game.',
    friendsNoName: 'Choose a username so your friends can recognize you.',
    friendsError: 'Could not load your friends list.',
    myCode: 'Your code',
    copyCode: 'Copy link',
    codeCopied: 'Link copied',
    codeText: 'Add me on ParchmentBlitz! I am {name} and my code is {code}',
    findTitle: 'Find players',
    find: 'Search',
    findHint: 'Name or code',
    findHelp: 'Type their username, or part of it, and send them a friend request.',
    finding: 'Searching…',
    findNone: 'There is no player with that name or code.',
    findFriend: 'Already your friend',
    friendSent: 'Request sent',
    bonds: {
      new: ['Add', 'Add {name}'],
      asked: ['Accept', 'Accept {name} as a friend'],
      sent: ['Sent', 'Request sent']
    },
    friendAdded: 'You are now friends!',
    newFriend: 'You and {name} are now friends!',
    codeHelp: 'Anyone who opens your link and signs in becomes your friend right away.',
    refresh: 'Refresh',
    friendsFresh: 'Friends list is up to date',
    friend_not_found: 'There is no player with that code.',
    own_code: 'That is your own code.',
    friend_blocked: 'You blocked that person. Unblock them first.',
    friends_full: 'Your friends list is full.',
    friendError: 'Could not complete it. Try again.',
    friendsEmpty: 'No friends here yet. Find them by name or share your code.',
    groups: { challenges: 'You were challenged', requests: 'Friend requests', friends: 'My friends', results: 'Latest challenges', sent: 'Requests sent', blocked: 'Blocked' },
    status: { online: 'Online', playing: 'Playing', offline: 'Offline' },
    record: 'You {wins} – {losses}',
    challengeBtn: 'Challenge',
    acceptDuel: 'Accept duel',
    play: 'Play',
    acceptFriend: 'Accept',
    reject: 'Decline',
    cancelRequest: 'Cancel',
    unblock: 'Unblock',
    manage: 'Options for {name}',
    remove: 'Remove',
    block: 'Block',
    removeConfirm: 'Remove {name} from your friends? Your win record will be deleted.',
    blockConfirm: 'Block {name}? They will not be able to send you requests or challenges.',
    beat: '{category} · {score} points',
    liveNow: '{category} · live',
    duelTitle: 'Challenge {name}',
    duelPick: 'Which theme?',
    duelChange: 'Change theme',
    modesLive: 'Quick modes (live only)',
    duelLive: 'Live duel',
    duelLiveHelp: 'You both play at the same time, right now.',
    duelLiveOff: '{name} is not available right now.',
    leaveDuel: 'Leave a challenge',
    leaveDuelHelp: 'You play now and {name} answers later.',
    leaveDuelOff: '{name} has not answered your last challenge yet.',
    callText: '{name} challenges you to a {category} duel!',
    notNow: 'Not now',
    waitFriend: 'Waiting for {name} to accept…',
    friendDeclined: '{name} cannot play now. You can leave a challenge.',
    friend_offline: 'No longer available. You can leave a challenge.',
    duel_pending: 'They have not answered your last challenge yet.',
    challenge_gone: 'That challenge is no longer available.',
    newChallenge: '{name} left you a challenge!',
    newRequest: '{name} wants to be your friend',
    newResult: '{name} answered your challenge',
    resultLine: '{category} · {mine} – {theirs}',
    outcomes: { win: 'You won', lose: 'You lost', tie: 'Tie' },
    saveSent: 'Challenge sent to {name}. They have 7 days to answer. You will both earn silver and gold when they do.',
    ranking: 'Ranking',
    shop: 'Shop',
    goShop: 'Go to the shop',
    shopTitle: 'Kingdom shop',
    shopInvite: 'Sign in to earn coins, buy items and keep your power-ups. You will get 3 of 50:50, 3 of +5 seconds, 3 Hints, 3 Letters and 1 Right answer as a gift.',
    shopError: 'Could not load the shop.',
    earnTitle: 'How to earn more',
    earnNames: { rubies: 'Rubies', diamonds: 'Diamonds', coins: 'Gold', silver: 'Silver' },
    earnStreak: 'Day {n} of 7',
    earnToday: 'Today: {n}',
    earnWays: {
      diamonds: [['Complete the 5 daily missions', 1], ['Complete every weekly mission', 3], ['Come back 7 days in a row', 1], ['All the stars of an era in Story mode', 1], ['All 75 stars of Prehistory', 4], ['All 90 stars of a minigame', 2], ['Reach 100 right answers in Survival (only once)', 500]],
      coins: [['Leveling up', '60–300'], ['Each correct answer in “Start Duel”', 3], ['Winning one of those duels', 10], ['Each correct answer in games with friends', 1], ['Each correct answer in Survival or 60 seconds', 1], ['Reaching 5, 10, 15, 20 and 30 right answers in Survival', '10–100'], ['Each word in Torn Scroll', 1], ['Each Torn Scroll word you complete without free letters', 2], ['Mending a plate of the Lost Library', '35–90'], ['Each correct answer in Conquest', 2], ['Winning a Conquest', 20], ['All 3 stars of a Campaign island', '40–150'], ['The shops of your city in My Kingdom, per day', '54–450'], ['Beating the guardian of another city', '3–45'], ['What you loot in that city', '6–66'], ['Beating the challenge of an era in Story mode', '60–200'], ['All the stars of an era in Story mode', 80], ['Beating level 10, 20 or 30 of a minigame', '30–90'], ['All 90 stars of a minigame', 300], ['Each daily mission', 30], ['Each weekly mission', 100]],
      silver: [['Leveling up', '120–600'], ['Each correct answer in private rooms, teams and friend challenges', 3], ['Winning one of those games', 10], ['Each letter you fill in in Torn Scroll', 1], ['Each correct answer in Conquest', 2], ['Winning a Conquest', 10], ['Each new Campaign star', 15], ['Each right answer when attacking a city', 3], ['Every 2 people in your city, per day', 1], ['Leveling up your city', '24–220'], ['Helping a friend in their city', 5], ['Each time your guardian holds', 5], ['Each new star in Story mode', 10], ['Each new star in the minigames', 6], ['Coming up with the pot from the Silver Mine', '10–8000'], ['Each daily mission', 30], ['Each weekly mission', 100]]
    },
    earnMore: 'In tournaments, the top places share the pot. In the shop, “Double coins” and the Scrolls of Silver and Gold double what you earn.',
    diamondsSoon: 'Buying diamonds is coming soon.',
    buyDiamonds: 'Buy diamonds',
    diamondsApp: 'Diamonds are sold in the Android app.',
    gotDiamonds: 'You got {n} diamonds!',
    silver: '{n} silver',
    coins: '{n} coins',
    coin: '1 coin',
    diamonds: '{n} diamonds',
    kinds: { power: 'Power-ups', title: 'Titles', frame: 'Frames for your photo', shield: 'Duel shields', avatar: 'Profile picture', extra: 'Progress boosts', guardian: 'Guardians', supply: 'For your kingdom', theme: 'Tents', scroll: 'Scrolls with abilities', effect: 'Victory effects', emote: 'Reactions', name: 'Name change', fighter: 'Gladiators' },
    kindHelp: { power: 'They work in Torn Scroll and Conquest. You can use one of each per game.', emote: 'For live games. Buy each one once and use it forever. Tap them to see them.', title: 'Shown next to your name in the ranking.', frame: 'Shown in the ranking and in duels.', shield: 'Your shield in the room, in the final bet and in the result of every duel. Your rival sees it too.', avatar: 'Replaces your Google picture for everyone. What you buy is yours: take it off and use it again for free.', extra: 'They are used automatically when needed.', guardian: 'They defend your kingdom while you are away. Buy each one once and it is yours forever. You start with soldiers. The more powerful they are, the more questions they ask, and the harder.', supply: 'For “My Kingdom”. They are used up when you place them.', theme: 'The place where you play: it changes the colors and background of the whole game, only on your screen.', scroll: 'You carry one at a time and it never runs out. Each one tells you which modes it works in; none works in tournaments. Buy each one once and switch for free.', effect: 'Shown on your screen when you win a duel. Tap “View” to try them.', name: 'The first name is free; changing it is a luxury.', fighter: 'They fight for you in Trivia duels, and your rival sees them too. Some have an active ability, which you trigger; others a passive one, which works on its own. Your first one, Leo or Nerea, is free; buy the others once and they are yours forever.' },
    items: {
      time: ['+5 seconds', 'More time for a word in Torn Scroll'],
      half: ['50:50', 'In Conquest: removes two wrong answers'],
      chance: ['Double Chance', 'If you miss, choose again'],
      raptor: ['Raptor', 'Fast: asks 5 questions about dinosaurs, 1 of them hard, with only 8 seconds each. Beaten with 3 right answers'],
      mammoth: ['Mammoth', 'Asks 5 questions about mammals and the ice age, 3 of them easy. Beaten with 3 right answers'],
      chief: ['Tribe Chief', 'Asks 5 questions about all of Prehistory, of medium difficulty. Beaten with 3 right answers'],
      monk: ['Scribe Monk', 'Asks 5 questions about history, 2 of them easy. Beaten with 3 right answers'],
      tamer: ['Beast Tamer', 'Asks 5 questions about Pokémon, Yu-Gi-Oh! and Digimon, 1 of them hard. Beaten with 4 right answers'],
      captain: ['Siege Captain', 'Asks 5 general knowledge questions, 1 of them hard. Beaten with 4 right answers'],
      minotaur: ['Minotaur', 'Asks 5 questions about mythology, 3 of them hard, and gives only 8 seconds. Beaten with 4 right answers'],
      golem: ['Stone Golem', 'Asks 4 questions and 1 word, 3 of them hard. Beaten with 4 right answers'],
      cupid: ['Cupid', 'Asks 5 questions about music, movies and series, 2 easy and 1 hard. Beaten with 3 right answers'],
      smith: ['Blacksmith', 'Asks 5 questions about science and general knowledge, 1 easy and 1 hard. Beaten with 4 right answers'],
      inca: ['Sun Warrior', 'Asks 5 questions about the Americas and history, 1 easy and 1 hard. Beaten with 4 right answers'],
      pirate: ['Pirate Captain', 'Asks 5 questions about geography and the continents, 2 of them hard. Beaten with 4 right answers'],
      pumpkin: ['Lord Pumpkin', 'Asks 5 questions about movies and mythology, 1 easy and 2 hard. Beaten with 4 right answers'],
      catrina: ['La Catrina', 'Asks 5 questions about history and music, 2 of them hard. Beaten with 4 right answers'],
      nicholas: ['Saint Nicholas', 'Asks 4 questions about every theme and 1 word, 2 of them hard. Beaten with 4 right answers'],
      jester: ['Jester', 'Asks 5 questions about video games, 4 of them easy. Beaten with 3 right answers'],
      bard: ['Bard', 'Asks 5 questions about music, 2 easy and 1 hard. Beaten with 3 right answers'],
      alchemist: ['Alchemist', 'Asks 5 questions about science and mysteries, 3 of them easy. Beaten with 3 right answers'],
      archer: ['Archer', 'Asks 5 questions about movies and series, 1 of them hard. Beaten with 4 right answers'],
      viking: ['Viking', 'Asks 5 questions about geography, 1 easy and 1 hard. Beaten with 4 right answers'],
      dragon_baby: ['Baby Dragon', 'Small, but it already bites: asks 3 questions and 2 words, 2 of them hard. Beaten with 4 right answers'],
      knight: ['Knight', 'Asks 5 questions, 3 of them hard. Beaten with 4 right answers'],
      sorceress: ['Sorceress', 'Asks 5 hard questions, with only 8 seconds each. Beaten with 4 right answers'],
      griffin: ['Griffin', 'Asks 5 hard questions, with only 7 seconds each. Beaten with 4 right answers'],
      dragon_elder: ['Elder Dragon', 'It keeps the wisdom of centuries: asks 5 questions, the hardest in the game, that no one else knows. Beaten with 3 right answers'],
      dragon: ['Adult Dragon', 'The strongest guardian: asks 3 questions and 2 words, all hard. Beaten with 5 out of 5'],
      kingdom_name: ['Name of your kingdom', 'Give your kingdom another name'],
      truce: ['Truce', 'A fog hides your kingdom for 24 hours and nobody can attack you. One every 3 days; ends if you attack'],
      catapult: ['Catapult', 'When you attack a city, you need one right answer fewer. One a day; used up only if you win'],
      war: ['War Scroll', 'One more attack on a rival’s city. You get 3 every day; the ones you buy are kept'],
      energy: ['Royal Energy', '20 energy to build, collect and harvest in your city'],
      grain: ['Supplies', '100 supplies to open your shops'],
      hint: ['Hint', 'One more clue in Torn Scroll'],
      letter: ['Letter', 'Fills in one letter in Torn Scroll'],
      answer: ['Right answer', 'Fills in the word for you in Torn Scroll. One per game; not in all or nothing'],
      pack: ['Power-up chest', '5 of 50:50, 5 of +5 seconds and 5 Hints'],
      double: ['Double coins', 'Gold coins ×2 in 5 “Start Duel” games'],
      saver: ['Streak saver', 'If you miss a day, your streak goes on'],
      rush: ['Rush', 'In Torn Scroll: your rival starts the next word with 10 seconds less'],
      spy: ['Spyglass', 'In Conquest: shows between which numbers the answer lies'],
      wings: ['Wings', 'In Conquest: attack a territory that is not next to yours'],
      topic: ['Banner', 'In Conquest: choose the theme of your attack'],
      fort: ['Fortress', 'In Conquest: a territory of yours withstands one more attack'],
      scroll_shield: ['Scroll of the Shield', 'In Torn Scroll, it stops every “Rush” used on you; in My Kingdom, each of your lands gets 15 more defense'],
      scroll_seer: ['Scroll of the Seer', 'In Torn Scroll, words 3 and 6 already show their hint'],
      scroll_fortune: ['Scroll of Fortune', '6 more gold coins if you get 5 or more right in a duel, and half as much again from Story and minigame chests'],
      scroll_flame: ['Scroll of the Flame', 'In Torn Scroll, from the third right answer in a row each one is worth 20 more points; when you attack in Conquest, your answer counts as 1 second faster'],
      scroll_time: ['Scroll of Time', '1 more second for every word in Torn Scroll and every question in the Story'],
      scroll_silver: ['Scroll of Silver', 'Twice the silver coins in your duels, and 10% more when you leave the Silver Mine'],
      scroll_gold: ['Scroll of Gold', 'Twice the gold coins in your duels, and 10% more when you collect in My kingdom. While you carry it, “Double coins” is not used up'],
      theme_papyrus: ['Desert tent'],
      theme_wood: ['Viking tent'],
      theme_night: ['Tent of the stars', 'Easy on the eyes'],
      theme_gold: ['Royal tent'],
      theme_elf: ['Elven Forest Tent', 'Leaves, ivy and old gold. Very calm'],
      theme_ice: ['Glacial Tent', 'Ice blue, silver and frost in the corners'],
      theme_arcane: ['Alchemist’s Tent', 'Purple and green, with scrolls full of symbols'],
      theme_joust: ['Tournament Tent', 'White and blue stripes, and jousting banners'],
      theme_lava: ['Volcano Tent', 'Charcoal, crimson and glowing embers'],
      emote_laugh: ['Laugh'],
      emote_cry: ['Cry'],
      emote_angry: ['Angry'],
      emote_well: ['Well played'],
      emote_king: ['Laughing king'],
      emote_queen: ['Queen’s kiss'],
      emote_jester: ['Jester’s taunt'],
      emote_wizard: ['Amazed wizard'],
      emote_knight: ['Scared knight'],
      emote_snail: ['So slow!'],
      emote_viking: ['Viking roar'],
      emote_dragon: ['Dragon’s fury'],
      effect_coins: ['Coin rain'],
      effect_fireworks: ['Fireworks'],
      effect_dragon: ['Dragon’s breath'],
      effect_banners: ['Royal banners'],
      effect_runes: ['Rune circle'],
      effect_storm: ['Storm’s fury'],
      rename: ['New name', 'You keep your ranking and friends'],
      title_scribe: ['Royal Scribe'],
      title_keeper: ['Keeper of the Clock'],
      title_sage: ['Sage of the Realm'],
      title_blitz: ['Parchment Lightning'],
      title_time: ['Time Traveler', 'Won by completing Prehistory in Story mode'],
      title_sea: ['Lord of the Seas', 'Won with all 36 stars of the Conquest Campaign'],
      title_books: ['Keeper of the Books', 'Won by mending all 12 plates of the Lost Library'],
      frame_shield: ['Guardian’s shield'],
      frame_swords: ['Crossed swords'],
      frame_castle: ['Castle walls'],
      frame_cannons: ['Siege cannons'],
      frame_dragon: ['Guardian dragon'],
      frame_crown: ['Crown of the realm'],
      shield_viking: ['Viking shield'],
      shield_templar: ['Templar shield'],
      shield_oak: ['Forest shield'],
      shield_frost: ['Frost shield'],
      shield_lava: ['Volcano shield'],
      shield_lion: ['Lion shield'],
      shield_dragon: ['Dragon shield'],
      shield_royal: ['Imperial shield'],
      avatar_knight: ['Knight'],
      avatar_king: ['King'],
      avatar_queen: ['Queen'],
      avatar_wizard: ['Wizard'],
      avatar_archer: ['Archer'],
      avatar_viking: ['Viking'],
      avatar_dragon: ['Dragon'],
      avatar_jester: ['Jester']
    },
    have: 'You have {n}',
    haveGames: '{n} games left',
    preview: 'View',
    streakSaved: 'Your streak saver covered the day you missed.',
    equip: 'Use',
    unequip: 'Remove',
    ownedGuard: 'Yours',
    ownedIt: 'Owned',
    emotes: 'Reactions',
    close: 'Close',
    emoteMore: 'Get more in the shop.',
    emoteMute: 'Mute others',
    emoteUnmute: 'Show others',
    emoteFailed: 'The reaction could not be sent.',
    buyConfirm: 'Buy “{item}” for {price}?',
    bought: 'Purchase complete',
    not_enough: 'Not enough yet. Keep playing!',
    buyError: 'Could not complete it. Check your balance before trying again.',
    powerupUsed: 'You already used this power-up in this game.',
    no_powerups: 'You have none of these power-ups left.',
    claimNoPowers: 'The score could not be saved: you used power-ups your account no longer has.',
    gift: '7 days in a row! You earned 1 diamond',
    gifts: {
      answer: ['A gift from the realm!', 'You get a very valuable power-up: it fills in one word for you in Torn Scroll. It does not work in all or nothing, so use it before.'],
      christmas: ['Merry Christmas!', 'The realm sends you this gift.'],
      newyear: ['Happy New Year!', 'Start the year on the right foot.'],
      halloween: ['Happy Halloween!', 'A gift for a night of mysteries.'],
      anniversary: ['Happy anniversary!', 'Thank you for playing with us for {years}.']
    },
    yearCount: ['1 year', '{n} years'],
    giftTake: 'Thank you!',
    earned: 'You earned {coins}',
    stock: '×{n}',
    howTo: 'How to play',
    introSkip: 'Skip',
    introNext: 'Next',
    introStart: 'Play',
    introPractice: 'Practice first',
    practice: 'Practice',
    scribe: 'The Scribe',
    coachNext: 'Got it',
    coachSkip: 'Leave practice',
    coachSkipTour: 'Skip',
    tutHelloTouch: 'Hello! I am the Knight. Turn your phone: it plays better sideways. Have a short duel against the Scribe, just 3 questions, and I will show you how it works.',
    tutHello: 'Hello! I am the Knight. Have a short duel against the Scribe, just 3 questions, and I will show you how it works.',
    tutTimer: 'You have 10 seconds for each question. When the fuse burns out, time is up.',
    tutAnswer: 'Tap the right answer as fast as you can. A correct answer is worth 100 points, plus 10 for every second left.',
    tutGo: 'Start!',
    tutGood: 'Well done! You earned {points} points. This is the scoreboard: your score, mine and who is winning.',
    tutBad: 'Not that one, but wrong answers cost nothing. This is the scoreboard: your score, mine and who is winning.',
    tutLate: 'Time is up. When in doubt, take a guess: wrong answers cost nothing. This is the scoreboard: your score, mine and who is winning.',
    tutBet: 'Before the last question you bet some of your points. Get it right to win them; miss it and you lose them. Pick an amount.',
    tutLoan: 'I will lend you 100 points to try the bet. Get the last question right to win your bet; miss it and you lose it. Pick an amount.',
    tutEnd: 'Now you know how to play! You finished {mine} to {rival}. Real duels have 7 questions, or 10 if you join two themes. With your account, each correct answer earns you 3 coins for the shop, and winning, 10 more. Now open “Trivia” and choose a theme. Torn Scroll, Conquest, My Kingdom and Story mode have their own tutorials.',
    tutPlay: 'Go play',
    tutMenu: 'The questions are in “Trivia”: choose a theme and play a duel, a room with friends, a tournament or a quick mode. The other cards are the rest of the game modes.',
    tutMenuCode: 'Did a friend give you a room code? Open Trivia, Torn Scroll or Conquest and type it there. The code works in any of the three.',
    tutMenuThemes: 'Two new themes in Trivia and Torn Scroll: Religion and Emojis. Can you guess this one? 🦁👑',
    tutMenuFriends: 'In “Friends” you can find any player by name and send a request. You can also do it from the ranking, in the rooms and after a match.',
    tutMenuStory: 'Playing alone? This is “Story mode”: a path of levels that starts when the Earth is born. Go at your own pace and replay any time.',
    tutMenuPowers: 'Power-ups are now pictures. During a game, hold your finger on one and it will tell you what it does. The shop explains them all.',
    tutMenuGo: 'Got it',
    introOpen: 'Break the seal',
    intro: [
      ['Beat the clock', 'Answer 7 questions with 10 seconds for each, or join two themes for 10. The faster you get them right, the more points you earn.'],
      ['Choose your gladiator', 'He or she fights for you: every right answer is a blow. Their ability adds points, stops your clock or takes points from your rival.'],
      ['Challenge and conquer', 'Play with friends and chat with them in the rooms, conquer territories, defend your own kingdom and earn coins for the shop.']
    ],
    preparing: 'Preparing the duel…',
    checking: 'Checking…',
    connectionLost: 'The connection was lost and the game could not be finished.',
    saveFriendly: 'Challenges are friendly and do not count towards the ranking.',
    saveDone: 'You added {n} points to the global ranking.',
    claimDone: 'Score saved to the global ranking.',
    seeRanking: 'See ranking',
    google: 'Continue with Google',
    orGuest: 'or play as a guest',
    joinWhy: 'Sign up for free to play. It takes one tap with your Google account and keeps your coins, power-ups and points safe.',
    joinInApp: 'To sign up, open parchmentblitz.com in your browser (Chrome or Safari): Google does not allow it from this window.',
    nameLabel: 'Your name',
    namePlaceholder: 'Enter your name',
    nameError: 'Enter your name to play.',
    live: '1 vs 1 room',
    soloTitle: 'Quick modes, solo or with friends',
    survival: 'Survival',
    sprint: '60 seconds',
    updating: 'Updating the game…',
    updated: 'Game updated: you have the latest.',
    missions: 'Today’s missions',
    missionPrize: 'Each mission gives you',
    missionsPrize: 'Complete them all and also get',
    missionsLeft: 'New missions in {time}.',
    missionsGuest: 'Sign in to complete them and earn the coins.',
    missionsCount: '{n} of {total} completed',
    missionsTitle: 'Missions',
    todayTitle: 'Today',
    weekTitle: 'This week',
    weekOpens: 'Weekly missions start on Monday, December 28, with bigger prizes.',
    daysLeft: '{n} days',
    weekLeft: 'They change in {time}.',
    weekDone: 'Weekly mission complete! +{n} gold and +{n} silver',
    weekAll: 'You completed every mission of the week! +{n} gold, +{n} silver and 3 diamonds',
    missionPaid: 'Completed',
    missionDone: 'Mission complete! +{n} gold and +{n} silver',
    missionsAll: 'You completed all 5 missions today! +{n} gold, +{n} silver and 1 diamond',
    missionKinds: {
      hits: 'Answer {n} questions correctly',
      duels: 'Play {n} duels',
      wins: 'Win {n} duels',
      win: 'Win a duel',
      friend: 'Beat a friend in a room, a challenge or as a team',
      survival: 'Reach {n} correct answers in Survival',
      sprint: 'Get {n} correct answers in 60 seconds',
      words: 'Complete {n} words in Torn Scroll',
      whole: 'Complete {n} Torn Scroll words without free letters',
      pieces: 'Mend {n} pieces in the Lost Library',
      plates: 'Complete {n} plates of the Lost Library',
      conquest: 'Play {n} games of Conquest',
      conquestOne: 'Play a game of Conquest',
      lands: 'Conquer {n} territories in Conquest',
      isles: 'Conquer {n} islands in the Campaign',
      isle: 'Conquer an island in the Campaign',
      story: 'Get {n} questions right in Story mode',
      minis: 'Beat {n} minigame levels',
      mine: 'Pass {n} levels of the Silver Mine',
      kingdom: 'Get {n} questions right attacking or repairing in My Kingdom',
      city: 'Collect or harvest {n} times in My Kingdom',
      raids: 'Beat {n} guardians in My Kingdom',
      days: 'Complete the 5 daily missions on {n} days',
      friends: 'Beat friends {n} times in rooms, challenges or teams',
      category: 'Answer {n} {category} questions correctly'
    },
    modeCoins: 'With an account you earn 1 gold coin for each right answer.',
    goalsTitle: 'Extra prizes for reaching:',
    goalNext: 'Prize at {n} right answers:',
    goalLeft: 'You were {n} short of the prize for {goal} right answers:',
    goalWon: 'Goal of {n} reached! +{coins} gold',
    grandWon: 'You reached 100! You earned {n} diamonds',
    grandNote: 'Only once per player',
    grandDone: '✓ You already won this prize',
    survivalRules: 'Questions get harder and harder, with 10 seconds for each. One mistake and it is over.',
    sprintRules: 'You have 60 seconds to get as many right as you can. Each right answer adds 2 seconds and each miss takes away 3.',
    modeGo: 'Play solo',
    modeFriends: 'Play with friends',
    modeFriendsHelp: 'With friends, 2 to 8 players get the same questions, each at their own pace, and whoever gets the most right wins.',
    raceHelp: '2 to 8 players with the same questions, each at their own pace. Whoever gets the most right wins. With an account, each right answer adds {n} points to the ranking.',
    raceLeft: 'Still in: {n}',
    raceWait: 'You are done! Waiting for the rest',
    racePlaying: 'playing…',
    racePoints: '+{n} points for the ranking',
    raceDeclined: '{name} cannot play now.',
    raceLive: 'This mode is only played live.',
    noRecord: 'You have no record yet.',
    myRecord: 'Your record: {n}',
    runProgress: 'Question {n}',
    hitsLabel: 'Correct',
    runGood: 'Correct!',
    runBad: 'Wrong.',
    runTimeout: 'Time is up!',
    runHits: 'right answers',
    runHit: 'right answer',
    newRecord: 'New record!',
    runOver: 'Game over',
    runAll: 'You answered them all!',
    oldRecord: 'Your previous record was {n}.',
    firstRecord: 'This is your first record.',
    quitRun: 'End the game here?',
    shareRun: '{n} in {mode}! Can you beat me on ParchmentBlitz?',
    teams: 'Team room',
    teamNames: ['Lions', 'Dragons'],
    teamTitle: 'Team room',
    teamInvite: '{name} is waiting for you for a {category} team duel!',
    teamInviteText: '⚔️ {name} is forming teams on ParchmentBlitz for a {category} duel! Room code: {code}. Join now:',
    teamHelp: 'Up to 4 per team. Each team scores the average of its players, so 2 vs 3 is fine. Your points also count for the ranking.',
    switchTeam: 'Switch team',
    startTeams: 'Start',
    teamWaitRival: 'Each team needs at least one player.',
    teamReady: 'All set! Start whenever you want.',
    teamWaitHost: '{name} will give the starting signal…',
    away: 'away',
    freeSeat: 'Free',
    host: 'host',
    team_full: 'That team is already full.',
    team_empty: 'Each team needs someone present.',
    teamAnswered: '{n} of {total} ready',
    waitTeams: 'Waiting for the others…',
    teamWin: 'The {name} win!',
    teamDetail: 'Each team scores the average of its players.',
    melee: 'Free for all',
    meleeInvite: '{name} is waiting for you for a {category} free for all!',
    meleeInviteText: '⚔️ {name} set up a {category} free for all on ParchmentBlitz! Room code: {code}. Join now:',
    meleeHelp: '2 to 8 players, everyone for themselves. All answer the same {n} questions and the highest score wins.',
    meleeSeats: 'Players: {n} of 8',
    melee_empty: 'At least one more player is needed.',
    meleeWin: '{name} wins the game!',
    meleeTie: 'A tie for first place!',
    meleeDetail: 'You finished in place {n} of {total}.',
    place: '#{n}',
    teamAgain: 'Play again',
    teamAgainWait: 'The host can start another game.',
    joinLabel: 'Got a room code?',
    join: 'Join',
    tourneys: 'Tournaments',
    tourneyHelp: 'Everyone pays the same entry and plays 3 games whenever they like. The pot is shared among the top scores.',
    tourneyInvite: 'Sign in to take part in tournaments.',
    tourneyName: 'Choose your username first.',
    tourneyNew: 'Create tournament',
    tourneyCodeLabel: 'Got a tournament code?',
    tourneySee: 'View',
    tourneyLists: { mine: 'My tournaments', open: 'Open' },
    tourneyNone: 'No open tournaments right now. Create the first one!',
    tourneyBy: '{name}’s tournament',
    tourneyLine: '{category} · {n} of {total} players',
    tourneyLeft: '{time} left',
    days: '{d} d {h} h', hours: '{h} h {m} min', hoursOnly: '{h} h', minutes: '{m} min',
    tourneyDuration: { 1: '1 hour', 6: '6 hours', 24: '1 day', 72: '3 days' },
    tourneyPot: 'Pot', tourneyEntry: 'Entry', tourneyPlayers: 'Players', tourneyEnds: 'Time',
    tourneyPlaces: 'Places', tourneyTime: 'Duration', tourneyWho: 'Who can join',
    tourneyAll: 'Anyone', tourneyPrivate: 'Only with the code',
    less: 'Less', more: 'More',
    currencies: { silver: 'Silver', coins: 'Gold', diamonds: 'Diamonds' },
    tourneyOver: 'Finished', tourneyEnding: 'Closing',
    tourneyRules: 'Questions go from easy to hard and are different for each player. In a tie, the faster player wins. No bets and no scrolls with abilities.',
    tourneyWordRules: 'No “Answer” or “Rush” power-ups either.',
    tourneyFighters: 'Gladiators', tourneyFight: 'With gladiators', tourneyPlain: 'No gladiators',
    tourneyFightRule: 'With gladiators: strong blows and abilities count.',
    tourneyPlainRule: 'No gladiators: only your right answers and your speed count.',
    tourneyCode: 'Tournament code',
    tourneyCopy: 'Copy link',
    tourneyBack: 'See all tournaments',
    tourneyJoin: 'Join',
    tourneyJoinAsk: 'Pay {price} to join the tournament?',
    tourneyPay: 'Pay and create',
    tourneyPlay: 'Play game {n} of 3',
    tourneyGoOn: 'Resume game {n} of 3',
    tourneyReturn: 'Back to the tournament',
    tourneyOffline: 'Connection lost. You can resume the game once it is back.',
    tourneyGames: { 0: 'Not played yet', 1: '1 of 3 games', 2: '2 of 3 games', 3: '3 of 3 games' },
    tourneyAlone: 'Invite someone: if nobody else joins, you get your entry back.',
    tourneyWait: 'You have played your 3 games! The pot is shared when the tournament ends.',
    tourneyFull: 'This tournament is full.',
    tourneyClosing: 'Time is up. The pot will be shared in a few minutes.',
    tourneyWon: 'You finished in place {n} and won {price}!',
    tourneyLost: 'You finished in place {n}. Good luck next time!',
    tourneyBackMoney: 'There were not enough rivals, so the entry was returned.',
    tourneyEnded: 'This tournament is over.',
    tourneyCancel: 'Cancel tournament',
    tourneyCancelAsk: 'Cancel the tournament? You get your entry back.',
    tourneyClose: 'Close entries',
    tourneyCloseAsk: 'Close entries? Nobody else can join, and the pot is shared as soon as everyone has played their 3 games.',
    tourneyCanceled: 'Tournament cancelled. You got your entry back.',
    tourneyShare: '🏆 {name} invites you to a {category} tournament on ParchmentBlitz! Entry: {price}. Code: {code}. Join now:',
    tourneySaved: 'You added {n} points to the tournament and the global ranking.',
    quitTourney: 'Leave the game? You can resume it later, but this question will count as wrong.',
    tournament_closed: 'That tournament is no longer available.',
    too_many_tournaments: 'You already have 3 tournaments running. Wait for one to finish.',
    bad_tournament: 'The entry goes from 1 to {n}.',
    roomCode: 'Room code',
    openApp: 'Open in the app',
    appReady: 'All set! You can go back to the game.',
    appReturn: 'Back to the game',
    joinRoom: 'Enter the room',
    liveTitle: 'Live duel',
    liveInvite: '{name} is waiting for you in a live {category} duel!',
    rulesLive: 'You both answer the same {n} questions at the same time. The highest score wins.',
    lobbyTitle: 'Duel room',
    tips: [
      'Quick answers earn up to 100 extra points per question.',
      'The hourglass gives you 5 more seconds.',
      'You can also play Survival and 60 seconds with friends.',
      'In Torn Scroll you can choose the theme of the words.',
      'In Conquest, castles are attacked with numbers: the closest answer wins.',
      'With Double chance you can miss once.',
      'Sign in 7 days in a row and earn 1 diamond.',
      'Complete the 5 daily missions and earn 1 diamond.',
      'In My Kingdom, playing any mode gives you energy to build.',
      'Your guardians defend your kingdom while you are away.',
      'Walls and towers protect the gold in your shops.',
      'Reach 100 right answers in Survival and earn 500 diamonds.',
      'Play with friends to earn silver and gold coins.',
      'Gather up to 4 players per team and conquer the room.',
      'A “Free for all” room fits up to 8 players.',
      'In live games you can send reactions to your rivals.'
    ],
    matchTitle: 'Finding a rival',
    matchFound: 'Rival found!',
    searching: 'Looking for someone of your level…',
    matchHelp: 'If nobody is online right now, you will play against a real game another player already finished.',
    recorded: 'Recorded',
    recordedDetail: 'This is a real game {name} played earlier.',
    recordedOther: 'This is a real game {name} played earlier, with other questions.',
    bet: 'Bet',
    betTitle: 'All or nothing',
    betHelp: 'One question left, and it is a hard one. Get it right to win your bet; miss it and you lose it.',
    betNote: 'The bet decides the duel. The ranking counts your score without it.',
    betNone: 'No bet',
    betQuarter: 'A quarter',
    betHalf: 'Half',
    betAll: 'All in!',
    betAsk: 'How many points do you bet?',
    betZero: 'You have no points to bet.',
    betGo: 'Here comes the last question!',
    betThinking: 'Choosing…',
    betReady: 'Bet placed',
    betMine: 'You bet {n}',
    betTheirs: 'Bets {n}',
    betNothing: 'No bet',
    betWon: 'bet won: +{n}',
    betLost: 'bet lost: −{n}',
    recordedIntro: '{name} is offline: you will play against a real game they already finished.',
    rivalDone: 'Answered',
    nextRival: 'Find another rival',
    noRival: 'There are no rivals in this category yet. Set the first score!',
    inRoom: 'In the room',
    notInRoom: 'Away',
    emptySeat: 'Your rival',
    waitRival: 'Waiting for your friend to join…',
    waitReturn: 'Waiting for {name} to come back to the room…',
    getReady: 'Get ready! The duel is about to start',
    invite: 'Invite on WhatsApp',
    inviteCopy: 'Copy room link',
    inviteCopied: 'Room link copied',
    inviteHelp: 'Come back here after sending it: the duel starts when you are both in the room.',
    leave: 'Leave the room',
    quitGame: 'Leave the game? You will lose the points from this duel.',
    yes: 'Yes',
    no: 'No',
    inviteText: '⚔️ {name} is waiting for you on ParchmentBlitz for a LIVE {category} duel! Room code: {code}. Join now:',
    room_unavailable: 'That room is no longer available. Check the code or create your own room.',
    thinking: 'Thinking…',
    lead: { win: 'You’re winning!', lose: 'You’re losing', tie: 'It’s a tie' },
    teamLead: { win: 'You’re winning!', lose: 'You’re losing', tie: 'It’s a tie' },
    leadBy: 'by {n}',
    ownTeam: 'Your team',
    rivalHit: '✓ Correct',
    rivalMiss: '✗ Wrong',
    rivalGone: 'Offline',
    waitAnswer: 'Waiting for {name}…',
    powers: 'Power-ups',
    scrolls: { scroll_shield: 'Shield', scroll_seer: 'Seer', scroll_fortune: 'Fortune', scroll_flame: 'Flame', scroll_time: 'Time', scroll_silver: 'Silver ×2', scroll_gold: 'Gold ×2' },
    rushSent: 'Rush for {name}! Their next question starts with {n} seconds less.',
    rushBlocked: '{name}’s shield stopped the rush. You did not spend the power-up.',
    rushLast: 'This is the last question: there is no other one to rush.',
    rushedBy: '{name} rushed you! You have {n} seconds less.',
    rushShielded: 'Your shield stopped {name}’s rush!',
    flame: 'Flame +{n}',
    betNoAnswer: 'The “Answer” power-up does not work here.',
    answerOn: 'The right one is {letter}!',
    answerWait: 'Finding the answer…',
    chanceOn: 'You can miss once.',
    chanceRetry: 'Wrong! You have one more try.',
    powerError: 'Could not use the power-up.',
    goodSecond: 'Correct on the second try! +{points}',
    rematch: 'Ask for a rematch',
    rematchAccept: 'Accept the rematch',
    rematchSent: 'Rematch requested…',
    rematchWait: 'Waiting for {name} to answer.',
    rematchAsked: '{name} wants a rematch!',
    rematchGone: '{name} left the room.',
    saveInvite: 'Sign in to save this score to the global ranking.',
    saveNoName: 'Score saved. Choose a username to appear in the ranking.',
    connecting: 'Connecting…',
    offline: 'Could not connect. Check your connection and try again.',
    startError: 'Could not start the duel. Please try again.',
    rate_limit: 'You have played many games in a row. Take a break and come back.',
    signInError: 'Could not sign in. Please try again.',
    boardTitle: 'Global ranking',
    boardModes: 'Game mode',
    boardMode: {
      all: ['Overall', 'Every mode added together.'],
      trivia: ['Trivia', 'What your question games add up to.'],
      words: ['Torn Scroll', 'What the words you complete add up to.'],
      conquest: ['Conquest', 'What your games on the map add up to.'],
      story: ['Story', 'What your best results on every level of Story mode add up to.'],
      minis: ['Fair', 'What your stars in the minigames add up to.'],
      kingdom: ['My kingdom', 'What attacks on other kingdoms add up to. Below each name, how theirs is doing today.']
    },
    boardBuilt: ['1 building', '{n} buildings'],
    week: 'This week',
    allTime: 'All time',
    allCategories: 'All categories',
    categoryFilter: 'Category',
    boardLoading: 'Checking the records…',
    boardError: 'Could not load the ranking.',
    retry: 'Try again',
    boardEmpty: 'Nobody here yet. Be the first!',
    you: 'you',
    accountInvite: 'Sign in to save your scores to the ranking. Others will see your username and your Google photo.',
    signedAs: 'You compete as {name}',
    nickLabel: 'Username',
    nickPlaceholder: 'Choose your username',
    nickSave: 'Save username',
    nickChange: 'Change name',
    photoChange: 'Change picture',
    nickHint: 'Think it over: every change has a price. Choose how to pay.',
    nickFirst: 'Take your time: it is free now, but changing it later costs a lot of coins.',
    nickConfirm: 'Change your name to “{name}” for {price}?',
    cancel: 'Cancel',
    nickSaved: 'Username saved',
    nickname_taken: 'That username is taken. Try another one.',
    nickname_length: 'The username must have 2 to 10 characters.',
    nickError: 'Could not save the username. Please try again.',
    signOut: 'Sign out',
    deleteAccount: 'Delete account',
    deleteConfirm: 'Delete your account, username and all your scores? This cannot be undone.',
    deleted: 'Account deleted',
    deleteError: 'Could not delete the account. Please try again.',
    guidePage: 'Guide',
    privacy: 'Privacy',
    categories: { general: 'General Knowledge', history: 'World History', geography: 'Geography', science: 'Science & Mysteries', football: 'Football', movies: 'Movies & TV', music: 'Music', sports: 'Sports', myths: 'Mythology', games: 'Video Games', pokemon: 'Pokémon', yugioh: 'Yu-Gi-Oh!', digimon: 'Digimon', religion: 'Religion', emojis: 'Emojis', america: 'The Americas', europe: 'Europe', asia: 'Asia & Oceania', africa: 'Africa', argentina: 'Argentina', brazil: 'Brazil', chile: 'Chile', colombia: 'Colombia', cuba: 'Cuba', ecuador: 'Ecuador', spain: 'Spain', usa: 'United States', morocco: 'Morocco', mexico: 'Mexico', peru: 'Peru', venezuela: 'Venezuela', words: 'Torn Scroll' },
    ladder: ['Apprentice', 'Squire', 'Scribe', 'Chronicler', 'Scholar', 'Sage', 'Master', 'Grandmaster', 'Oracle', 'Legend'],
    ranksTitle: 'Ranks',
    levels: 'Levels',
    levelsTitle: 'Levels and ranks',
    level: 'Level {n}',
    levelShort: 'Lv. {n}',
    levelNext: '{n} points to go until level {level}',
    levelNew: 'You reached level {n}!',
    levelsHelp: 'Earn ranking points and climb to level 100. Every level brings rewards.',
    levelTop: 'You reached the highest level',
    levelTaken: 'Received',
    levelFirst: 'You start here',
    levelUpText: 'You added points to the ranking and leveled up. These are your rewards:',
    levelsUpText: 'You went from level {from} to {to} with your ranking points. These are your rewards:',
    ranksHelp: 'You climb with the points you add to the ranking. What you earn is never lost.',
    ranksGuest: 'Sign in and level up with your points.',
    rankNext: '{n} points to go until {rank}',
    rankTop: 'You hold the highest rank: {n} points',
    rankPoints: '{n} pts',
    rankNew: 'New rank! {rank}',
    rankUpTitle: 'You are now {rank}!',
    rankUpText: 'You reached {n} points in the ranking. Your rank shows next to your name and in your duels.',
    rankFirstTitle: 'Your rank: {rank}',
    rankFirstText: 'You have {n} points in the ranking. Keep adding to climb: there are ten ranks.',
    verdicts: [
      ['Good start', 'Every great sage began by sweeping the library.'],
      ['Well played', 'Your quill already knows its way around books.'],
      ['Great game', 'The royal advisers ask for your opinion.'],
      ['Masterful game', 'Even the clock bows as you pass.']
    ]
  }
};
const VERDICTS = [ // Puntaje mínimo de cada valoración de una partida
  { min: 0, numeral: 'I' },
  { min: 350, numeral: 'II' },
  { min: 700, numeral: 'III' },
  { min: 1050, numeral: 'IV' }
];

/* ---------- 4. Utilidades ---------- */
const $ = (id) => document.getElementById(id);

const store = { // localStorage puede estar bloqueado (modo privado, file://)
  get(key) { try { return localStorage.getItem('parchmentblitz.' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('parchmentblitz.' + key, value); } catch { /* sin almacenamiento */ } }
};

function cleanName(raw, max = CONFIG.MAX_NAME) {
  // Elimina caracteres de control y marcas invisibles de dirección de texto
  const text = String(raw || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(text).slice(0, max).join('').trim();
}

/** Texto traducido con sustitución de {variables}. Tras «Yu-Gi-Oh!» no se repite la exclamación. */
function t(key, vars = {}) {
  return TEXT[state.lang][key].replace(/\{(\w+)\}(!?)/g, (_, name, mark) => vars[name] + (String(vars[name]).endsWith('!') ? '' : mark));
}
/** Categoría marcada en el inicio: un tema o dos unidos. */
function chosenCategory() {
  const ids = themes.picked.map((value) => (!state.words ? value : value === 'all' ? 'words' : 'words_' + value));
  return ids.length === 2 && canJoin(...ids) ? joinThemes(...ids) : ids[ids.length - 1];
}
/** También de un tema de Pergamino Roto ('words_pokemon') o de un modo rápido ('survival_words'). */
/** Escribe una pregunta o una respuesta. Los emojis del principio (tema «Emojis») van aparte y más grandes. */
const EMOJI_HEAD = /^((?:\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]|\d(?=\uFE0F))+)(?:\s+(.+))?$/su;
function writeText(node, text) {
  if (node.said === text && node.hasChildNodes()) return;
  node.said = text;
  const [, emojis, rest] = EMOJI_HEAD.exec(text) || [];
  node.classList.toggle('with-emojis', Boolean(emojis));
  if (!emojis) { node.textContent = text; return; }
  node.replaceChildren(Object.assign(document.createElement('span'), { className: 'emojis', textContent: emojis }), ...(rest ? [' ' + rest] : []));
}
const categoryName = (id) => id.split('_').map((part) => part.split('+').map((name) => TEXT[state.lang].categories[name] || t(name)).join(' + ')).join(' · ');

for (const lang of ['es', 'en']) Object.assign(TEXT[lang], READY_TEXT[lang], REALM_TEXT[lang], KINGDOM_TEXT[lang], CITY_TEXT[lang], CAMPAIGN_TEXT[lang], BOOKS_TEXT[lang], STORY_TEXT[lang], QUEST_TEXT[lang], FAIR_TEXT[lang], MINE_TEXT[lang], ARENA_TEXT[lang], TALENT_TEXT[lang], INBOX_TEXT[lang], ALERT_TEXT[lang], OFFLINE_TEXT[lang], CHAT_TEXT[lang], MUNDO_TEXT[lang]); // los de «Conquista», «Mi reino», el modo historia, los minijuegos, la mina, el planeta, los guardianes de las misiones y el chat están en sus archivos

/* En una computadora: los textos que hablan de tocar o del dedo, dichos para ratón y teclado. Los de los demás
   idiomas, en «mouse», en sus archivos. */
const MOUSE_TEXT = {
  es: {
    wordsHelp: 'Aquí no hay opciones: la respuesta es una palabra con todas las casillas vacías. Escríbela con el teclado o haz clic en las fichas; si te equivocas, cambia las letras mientras quede tiempo. A los 10 segundos empiezan a aparecer letras solas.',
    pairPick: 'Haz clic en otro tema para unirlo.',
    pairFirst: 'Haz clic en los dos temas que quieres unir.',
    wordPassSure: '¿Pasar? Haz clic otra vez',
    wordRetry: 'No es esa palabra. Haz clic en una letra para cambiarla.',
    kindHelp: { emote: 'Para las partidas en vivo. Cada una se compra una vez y se usa siempre. Haz clic en ellas para verlas.', effect: 'Se ven en tu pantalla al ganar un duelo. Haz clic en «Ver» para probarlos.' },
    tutAnswer: 'Haz clic en la respuesta correcta lo antes posible, o pulsa 1, 2, 3 o 4 en el teclado. Acertar vale 100 puntos, más 10 por cada segundo que te sobre.',
    tutTalent: 'La habilidad de tu gladiador es activa: cada dos aciertos cargan un uso, hasta dos por duelo. Hoy ya la tienes lista: {name}. {help} Haz clic aquí para usarla.',
    tutMenuPowers: 'Los comodines ahora son dibujos. Durante la partida, pasa el ratón por encima de uno y te dirá qué hace. En la tienda están todos explicados.',
    realmHow: [null, 'En tu turno, haz clic en un territorio vecino para atacarlo. Todos responden la misma pregunta.'],
    realmReady: 'Haz clic en «Empezar» cuando estén todos',
    realmMine: '¡Tu turno! Haz clic en un territorio iluminado',
    realmMineFort: 'Haz clic en el territorio tuyo que quieras reforzar',
    realmThemeSet: 'Tema: {category}. Ahora haz clic en un territorio.',
    tutWords3: 'Escribe la palabra con el teclado o haz clic en las letras en orden. Para borrar, usa la tecla de retroceso o haz clic en una casilla. Tienes 25 segundos.',
    tutWords4: 'Los comodines ayudan: la lupa da un dato más y la «A» pone una letra. Haz clic en la lupa.',
    tutRealm2: 'En tu turno atacas un territorio vecino. Haz clic en {land}, el que está iluminado.',
    roadHelp: 'Es gratis. Traza con el ratón; con la rueda acercas o alejas.',
    landHelp: 'Haz clic en una parcela con cartel para añadirla a tu reino.',
    placeHelp: 'Arrástralo o haz clic donde quieras ponerlo.',
    plans: { bridge: [null, 'Sube y baja cuando haces clic en él'] },
    helpLeft: 'Haz clic en un edificio para ayudar. Te quedan {n}.',
    trialHelp: 'Haz clic en un edificio para moverlo. Al registrarte, tu ciudad quedará como la dejes aquí.',
    tutCity2: 'Este es tu castillo. Mueve el mapa arrastrándolo con el ratón y acércalo con la rueda. Haz clic en cualquier edificio para verlo, moverlo o cobrarlo.',
    tutPage2: 'Haz clic en un trozo y repáralo. Si aciertas, el trozo vuelve a su sitio y ganas plata y puntos. Si fallas, cambia de tema.',
    tutCity7: 'Empieza por hacer clic en los edificios que tienen un icono encima: ya están listos. Si pasas 2 días sin venir, algo se puede incendiar. ¡Y visita Camelot, la ciudad del rey Arturo!',
    tutCityRoads: 'En «Caminos» trazas las calles de tu reino con el ratón, de tierra o de adoquines. Es gratis, y si no quieres hacerlo se trazan solas.',
    tutStoryPrize: 'Cada era tiene un cofre que se abre con todas sus estrellas. Da oro, un diamante y, en algunas, un guardián que no se vende. Aquí arriba está el mayor, el de toda la Prehistoria. Haz clic en ellos para ver su premio.',
    learnMemory: 'Haz clic en dos cartas. Si son iguales, se quedan descubiertas. ¡Encuentra todas las parejas!',
    learnRopes: 'Arrastra los anillos con el ratón. Cuando ninguna cuerda se cruce con otra, todas se vuelven doradas.',
    learnPaths: 'Arrastra el ratón desde un color hasta el otro igual. Los caminos no se pueden cruzar.',
    globeHelp: 'Gira el planeta y haz clic en el lugar',
    globeAgain: 'Haz clic en otro sitio para cambiarlo',
    globeLabel: 'Planeta. Se gira con el ratón o con las flechas; Intro señala el centro.',
    tutMenuGlobe: '¡Novedad en geografía! En cada partida, dos preguntas se responden en un planeta: gíralo, haz clic en el lugar y pulsa «Aquí es». Cuanto más cerca, más puntos.'
  },
  en: {
    wordsHelp: 'There are no options here: the answer is a word with every space empty. Type it on your keyboard or click the tiles; if you get it wrong, change the letters while there is time left. After 10 seconds, letters start to appear on their own.',
    pairPick: 'Click another theme to join it.',
    pairFirst: 'Click the two themes you want to join.',
    wordPassSure: 'Pass? Click again',
    wordRetry: 'That is not the word. Click a letter to change it.',
    kindHelp: { emote: 'For live games. Buy each one once and use it forever. Click them to see them.', effect: 'Shown on your screen when you win a duel. Click “View” to try them.' },
    tutAnswer: 'Click the right answer as fast as you can, or press 1, 2, 3 or 4 on your keyboard. A correct answer is worth 100 points, plus 10 for every second left.',
    tutTalent: 'Your gladiator’s ability is active: every two right answers load one use, up to two per duel. Today it is ready: {name}. {help} Click here to use it.',
    tutMenuPowers: 'Power-ups are now pictures. During a game, move your mouse over one and it will tell you what it does. The shop explains them all.',
    realmHow: [null, 'On your turn, click a neighbouring territory to attack it. Everyone answers the same question.'],
    realmReady: 'Click “Start” when everyone is here',
    realmMine: 'Your turn! Click a glowing territory',
    realmMineFort: 'Click the territory of yours you want to fortify',
    realmThemeSet: 'Theme: {category}. Now click a territory.',
    tutWords3: 'Type the word on your keyboard or click the letters in order. To erase, use the backspace key or click a box. You have 25 seconds.',
    tutWords4: 'Power-ups help: the magnifying glass gives one more clue and the “A” fills in a letter. Click the magnifying glass.',
    tutRealm2: 'On your turn you attack a neighboring territory. Click {land}, the glowing one.',
    roadHelp: 'It is free. Draw with the mouse; use the wheel to zoom.',
    landHelp: 'Click a plot with a sign to add it to your kingdom.',
    placeHelp: 'Drag it or click where you want it.',
    plans: { bridge: [null, 'Goes up and down when you click it'] },
    helpLeft: 'Click a building to help. You have {n} left.',
    trialHelp: 'Click a building to move it. When you sign up, your city will stay the way you leave it here.',
    tutCity2: 'This is your castle. Drag the map with the mouse to move it and zoom with the wheel. Click any building to see it, move it or collect from it.',
    tutPage2: 'Click a piece and mend it. If you get it right, the piece goes back in place and you win silver and points. If you miss, its theme changes.',
    tutCity7: 'Start by clicking the buildings with an icon above them: they are ready. If you stay away for 2 days, something may catch fire. And visit Camelot, King Arthur’s city!',
    tutCityRoads: 'In “Paths” you draw the streets of your kingdom with the mouse, dirt or cobblestone. It is free, and if you would rather not, they draw themselves.',
    tutStoryPrize: 'Every era has a chest that opens with all its stars. It gives gold, a diamond and, in some, a guardian that is not for sale. Up here is the biggest one, for all of Prehistory. Click them to see their prize.',
    learnMemory: 'Click two cards. If they match, they stay face up. Find every pair!',
    learnRopes: 'Drag the rings with the mouse. When no ropes cross each other, they all turn golden.',
    learnPaths: 'Drag the mouse from one color to its match. Paths cannot cross.',
    globeHelp: 'Spin the planet and click the place',
    globeAgain: 'Click another spot to change it',
    globeLabel: 'Planet. Spin it with the mouse or the arrow keys; Enter marks the centre.',
    tutMenuGlobe: 'New in geography! In every game, two questions are answered on a planet: spin it, click the place and press “Right here”. The closer you are, the more points.'
  }
};

/* ---------- 4b. Otros idiomas ----------
   Español e inglés están en los archivos del juego. Los demás se descargan al elegirlos, de idiomas/,
   y lo que alguno no tenga traducido sale en inglés. */
const languages = {
  FILES: { // version.sh pone las versiones
    pt: 'idiomas/pt.json?v=f958813e',
    fr: 'idiomas/fr.json?v=152ef7c7',
    zh: 'idiomas/zh.json?v=57e93d55',
    ja: 'idiomas/ja.json?v=b757b2b4',
    ko: 'idiomas/ko.json?v=5b21c558'
  },
  SHORT: { zh: '中文', ja: '日本', ko: '한국' }, // en la barra; los demás, sus dos letras

  /** Primer idioma de la lista que el juego conoce. */
  pick(...ids) {
    return ids.map((id) => String(id || '').toLowerCase().split('-')[0]).find((id) => TEXT[id] || this.FILES[id]) || 'en';
  },

  join(base, own) {
    if (Array.isArray(base)) return base.map((item, i) => this.join(item, own && own[i]));
    if (base && typeof base === 'object') return Object.fromEntries(Object.keys(base).map((key) => [key, this.join(base[key], own && own[key])]));
    return own || base;
  },

  async load(id) {
    if (TEXT[id]) return;
    const response = await fetch(this.FILES[id]);
    if (!response.ok) throw new Error('offline');
    const { practice, mouse, ...texts } = await response.json();
    [TUTORIAL, TUTORIAL_WORDS, TUTORIAL_REALM].forEach((list, n) => list.forEach((question, i) => { question[id] = this.join(question.en, practice[n][i]); }));
    TEXT[id] = this.join(TEXT.en, texts);
    this.fit(id, mouse);
  },

  /** En una computadora, los textos de ratón y teclado. */
  fit(id, mouse) { if (!stage.touch.matches) TEXT[id] = this.join(TEXT[id], mouse); },

  async choose(id) {
    const list = document.querySelector('.langs');
    if (list.classList.contains('is-busy')) return;
    list.classList.add('is-busy');
    try {
      await this.load(id);
      state.lang = id;
      store.set('lang', id);
      $('langDialog').close();
      render();
      pocket.fill();
      alerts.sync();
    } catch { toast(t('languageError')); }
    list.classList.remove('is-busy');
  }
};
for (const id in MOUSE_TEXT) languages.fit(id, MOUSE_TEXT[id]);
/** Idioma en que se ve una pregunta o un mensaje del servidor: el elegido o, si no está traducido, inglés. */
const tongue = (item) => (item[state.lang] ? state.lang : 'en');
const said = (item) => item[tongue(item)];

/* ---------- 5. Estado ---------- */
const state = {
  lang: 'es',
  screen: 'home',
  name: '',
  category: 'general',
  menu: '',            // modalidad abierta en el inicio: 'trivia', 'words' o '' (menú principal)
  get words() { return this.menu === 'words'; },
  challenge: null,     // reto por enlace: { name, score, category, code }
  friendLink: null,    // enlace de un amigo por atender: { code, key }
  invite: null,        // invitación a una sala en vivo: { code, name, category }
  game: null,          // partida del servidor: { id, ranked, saved, live, shareCode }
  room: null,          // última respuesta de room_state durante un duelo en vivo
  skills: [],          // habilidades del gladiador en este duelo: { n, kind, spared, stolen } (talent)
  used: {},            // comodines gastados: { half, time, chance, answer, hint, letter }
  round: [],           // [{ es: {q, options}, en: {q, options}, correct, removed, extraTime, secondChance, revealed, firstChoice }]; ver también words
  current: 0,
  score: 0,
  stake: 0,            // puntos apostados en la última pregunta
  betAsked: false,     // ya se ofreció apostar contra una partida grabada
  betPoints: 0,        // lo que se ganó o perdió con ellos
  results: [],         // true / false por pregunta
  phase: 'idle',       // idle | loading | question | checking | answered
  outcome: null,       // { type: 'good'|'bad'|'timeout', chosen, points, second }
  nameError: '',       // clave de TEXT
  copyFallback: false,
  board: { status: 'loading', data: null, weekly: true, mode: 'all', category: 'all' }, // mode: all | trivia | words | conquest | kingdom
  editingNick: false,
  nickError: '',       // clave de TEXT
  earned: null,        // { coins, silver, diamonds } ganados en la partida
  duelFriend: null,    // amigo al que se va a retar en el cuadro de diálogo
  duelCategory: null,  // tema elegido para ese reto
  duelJoin: null,      // al unir dos temas para ese reto: el primero, o '' si falta elegirlo
  managing: '',        // código del amigo con las opciones abiertas
  shop: 'idle',        // idle | loading | error
  buying: false
};

/* Música: una pieza por zona del juego y otra para el menú de cada modalidad. Se genera con musica/componer.py. */
const music = {
  on: store.get('music') !== '0',
  PAD: 0.1, // el archivo repite 0,1 s a cada lado para que el bucle no se note
  TRACKS: {
    menu: { length: 59.52, volume: 0.42 },
    tienda: { length: 37.44, volume: 0.38 },
    salon: { length: 48, volume: 0.36 },
    letras: { length: 57.6, volume: 0.36 },
    campamento: { length: 53.76, volume: 0.36 },
    corte: { length: 51.2, volume: 0.36 },
    camino: { length: 51.84, volume: 0.34 },
    feria: { length: 48.96, volume: 0.32 },
    mina: { length: 51.2, volume: 0.34 },
    duelo: { length: 45.12, volume: 0.3 },
    batalla: { length: 46.592, volume: 0.34 },
    pergamino: { length: 48, volume: 0.31 },
    victoria: { volume: 0.5 },
    derrota: { volume: 0.55 }
  },
  PLACES: { shop: 'tienda', lobby: 'duelo', team: 'duelo', game: 'duelo', bet: 'duelo', tourneys: 'salon', tourney: 'salon', realm: 'campamento', campaign: 'campamento', kingdom: 'corte', story: 'camino', fair: 'feria', mini: 'feria', mine: 'mina', books: 'letras', page: 'letras' },
  MENUS: { trivia: 'salon', words: 'letras' }, // menú de cada modalidad
  buffers: new Map(),
  current: '',      // pieza elegida
  playing: null,    // { source, gain }
  holdUntil: 0,     // la fanfarria suena sola

  /** Pieza que corresponde a la pantalla actual. */
  get wanted() {
    if (!this.on || sound.muted) return '';
    const { screen, game } = state;
    if (realm.playing || (screen === 'game' && game && game.siege && !['story', 'mine', 'page'].includes(game.siege.kind))) return 'batalla'; // Conquista y Mi reino
    if (screen === 'game' && game && game.siege && game.siege.kind === 'mine') return 'mina';
    const round = screen === 'game' ? state.round[state.current] : screen === 'bet' && state.round[0];
    if (round && round.es.bank) return 'pergamino'; // Pergamino Roto
    const place = this.PLACES[screen];
    return place || (['home', 'results', 'run'].includes(screen) && this.MENUS[state.menu]) || 'menu';
  },

  async load(name) {
    let buffer = this.buffers.get(name);
    if (!buffer) {
      buffer = await sound.load(`musica/${name}.mp3?v=1`);
    }
    this.buffers.delete(name);
    this.buffers.set(name, buffer);
    // Solo se guardan descomprimidas las dos últimas: ocupan mucha memoria
    while (this.buffers.size > 2) this.buffers.delete(this.buffers.keys().next().value);
    return buffer;
  },

  start(name, buffer) {
    const { ctx } = sound;
    const { length, volume } = this.TRACKS[name];
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    if (length) Object.assign(source, { loop: true, loopStart: this.PAD, loopEnd: this.PAD + length });
    gain.gain.setValueAtTime(length ? 0 : volume, ctx.currentTime);
    if (length) gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
    source.connect(gain).connect(ctx.destination);
    source.start(0, length ? this.PAD : 0);
    return { source, gain };
  },

  stop(seconds = 0.6) {
    if (!this.playing) return;
    const { source, gain } = this.playing;
    const now = sound.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    source.stop(now + seconds + 0.05);
    this.playing = null;
  },

  /** Cambia de pieza si hace falta. Se puede llamar siempre. */
  async update() {
    if (!sound.ctx) return; // aún no ha habido ningún toque
    const name = performance.now() < this.holdUntil ? this.current : this.wanted;
    if (name === this.current) return;
    this.current = name;
    this.stop();
    if (!name) return;
    try {
      const buffer = await this.load(name);
      if (this.current === name && !this.playing) this.playing = this.start(name, buffer);
    } catch { // sin conexión: se intentará al cambiar de pantalla
      if (this.current === name) this.current = '';
    }
  },

  /** Al terminar: 'victoria' o 'derrota'. Después vuelve la música del menú. */
  async ending(name) {
    if (!this.on) sound[name](); // sin música, una versión breve
    if (!sound.ctx || !this.wanted) return;
    this.stop(0.3);
    this.current = name;
    this.holdUntil = performance.now() + 5000;
    setTimeout(() => this.update(), 5100);
    try {
      const buffer = await this.load(name);
      if (this.current === name && this.wanted) this.playing = this.start(name, buffer);
    } catch { /* sin fanfarria */ }
  }
};

/* ---------- 6. Sonido (Web Audio API) ---------- */
const sound = {
  muted: store.get('muted') === '1',
  get mode() { return this.muted ? 'off' : music.on ? 'all' : 'fx'; },
  ctx: null,
  master: null,

  /** Los navegadores solo permiten audio tras un gesto del usuario. */
  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
    music.update();
  },

  /** Música y efectos → solo efectos → silencio. */
  toggle() {
    const { mode } = this;
    music.on = mode !== 'all';
    this.muted = mode === 'fx';
    if (this.muted) music.on = false;
    store.set('music', music.on ? '1' : '0');
    store.set('muted', this.muted ? '1' : '0');
    music.update();
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    if (!this.muted) { this.unlock(); this.click(); }
  },

  get ready() { return !this.muted && this.ctx; },

  async load(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('audio');
    const data = await response.arrayBuffer();
    return new Promise((resolve, reject) => { this.ctx.decodeAudioData(data, resolve, reject); });
  },

  sample(buffer, volume = 1) {
    if (!this.ready) return;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(this.master);
    source.start();
  },

  tone(freq, { type = 'triangle', delay = 0, length = 0.2, volume = 0.3, slideTo = null } = {}) {
    if (!this.ready) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + length + 0.02);
  },

  knock(freq, volume, length = 0.05) { // ruido filtrado: golpe seco de madera
    if (!this.ready) return;
    const size = Math.ceil(this.ctx.sampleRate * length);
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 3);
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 2.5;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  },

  click() { this.knock(850, 0.9); this.tone(190, { length: 0.07, volume: 0.25, slideTo: 110 }); },
  tick(high) { this.knock(high ? 2600 : 1900, 0.8, 0.03); },
  success() {
    [[392, 0], [523.25, 0.1], [659.25, 0.2], [783.99, 0.3]].forEach(([freq, delay], i) => {
      const length = i === 3 ? 0.5 : 0.16;
      this.tone(freq, { type: 'sawtooth', delay, length, volume: 0.09 });
      this.tone(freq, { delay, length, volume: 0.22 });
    });
  },
  error() {
    this.tone(196, { type: 'sawtooth', length: 0.25, volume: 0.14, slideTo: 150 });
    this.tone(139, { type: 'sawtooth', delay: 0.2, length: 0.45, volume: 0.16, slideTo: 82 });
  },
  victoria() { [[392, 0, 0.14], [392, 0.16, 0.1], [523.25, 0.3, 0.3], [659.25, 0.6, 0.2], [783.99, 0.8, 0.9]].forEach((note) => this.note(note)); },
  derrota() { [[440, 0, 0.4], [392, 0.42, 0.18], [349.23, 0.62, 0.35], [329.63, 1, 0.5], [293.66, 1.55, 1.3, 277]].forEach((note) => this.note(note)); },
  note([freq, delay, length, slideTo, type = 'sawtooth']) {
    this.tone(freq, { type, delay, length, slideTo, volume: type === 'sawtooth' ? 0.09 : 0.2 });
    if (type === 'sawtooth') this.tone(freq, { delay, length, slideTo, volume: 0.16 });
  }
};

/* ---------- 7. Pintado de la interfaz ----------
   Todo se pinta desde "state", por lo que cambiar de idioma
   en cualquier momento solo requiere volver a llamar a render(). */
const optionButtons = LETTERS.map((letter, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'option';
  const key = document.createElement('span');
  key.className = 'option-key';
  const label = document.createElement('span');
  const rival = document.createElement('span'); // en vivo: quién más eligió esta opción
  rival.className = 'rival-pick';
  button.append(key, label, rival);
  button.addEventListener('click', () => answer(i));
  $('options').append(button);
  return { button, key, label, rival, letter };
});

const drawSample = () => document.querySelectorAll('[data-sample]').forEach((el) => {
  el.replaceChildren(...[...t('sampleWord')].map((letter) => {
    const cell = document.createElement('span');
    cell.className = 'cell' + (letter === '_' ? ' is-gap' : '');
    cell.textContent = letter === '_' ? '' : letter;
    return cell;
  }));
});

/** Cuadro de «Pergamino Roto»: el nombre, letra a letra, sobre la ilustración; en rojo, las que faltaban. */
function drawWordsArt() {
  const rows = categoryName('words').toUpperCase().split(' ');
  const wide = Math.min(64, 412 / Math.max(...rows.map((row) => row.length)));
  $('wordsArt').innerHTML = '<image href="menu/pergamino.webp?v=1" width="640" height="382"/>' + rows.map((row, i) => [...row].map((letter, n) => {
    const x = 328 + (n + .5 - row.length / 2) * wide;
    const y = 178 + i * 98;
    return `<text x="${x}" y="${y}"${(n + i) % 4 === 3 ? ' class="found"' : ''}>${letter}</text><path d="M${x - wide * .37} ${y + 15}h${wide * .74}"/>`;
  }).join('')).join('');
}

/** Carpa comprada en la tienda. */
function renderTheme() {
  document.body.dataset.theme = (online.wallet && online.wallet.theme) || '';
}

// En horizontal, el botón de volver también está en la barra lateral
const HOME_BUTTONS = { ranking: 'rankHome', shop: 'shopHome', friends: 'friendsHome', inbox: 'inboxHome', tourneys: 'tourneysHome', tourney: 'tourneyBack', kingdom: 'kingdomHome', story: 'storyHome', fair: 'fairHome', mine: 'mineHome', books: 'booksHome', page: 'pageBack', guards: 'albumBack', results: 'homeBtn', run: 'runHome' };

function render() {
  document.documentElement.lang = state.lang;
  $('guideLink').href = state.lang === 'es' ? '/guia/' : '/guide/';
  document.title = t('pageTitle');
  renderTheme();
  ranks.check();
  document.body.classList.toggle('at-home', state.screen === 'home');
  document.body.classList.toggle('at-game', state.screen === 'game');
  $('railHome').hidden = !HOME_BUTTONS[state.screen] && !state.menu;

  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-hint]').forEach((el) => { el.placeholder = t(el.dataset.i18nHint); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-cat]').forEach((el) => { el.textContent = categoryName(el.dataset.cat); });
  drawWordsArt();
  drawSample();
  document.querySelectorAll('optgroup').forEach((el) => { el.label = categoryName(el.dataset.group); });
  document.querySelectorAll('.lang-btn').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.lang === state.lang)));
  $('langNow').textContent = languages.SHORT[state.lang] || state.lang.toUpperCase();
  $('langBtn').setAttribute('aria-label', t('language') + ': ' + document.querySelector('.lang-btn[aria-pressed="true"]').textContent);
  if (!['home', 'friends', 'tourney'].includes(state.screen)) $('openApp').hidden = true; // ya está jugando aquí
  renderSound();

  for (const name of ['home', 'lobby', 'game', 'bet', 'results', 'ranking', 'shop', 'friends', 'inbox', 'team', 'run', 'tourneys', 'tourney', 'realm', 'campaign', 'kingdom', 'story', 'fair', 'mini', 'mine', 'books', 'page', 'guards']) $('screen-' + name).hidden = state.screen !== name;
  ({ home: renderHome, lobby: renderLobby, game: renderGame, bet: renderBet, results: renderResults, ranking: renderRanking, shop: renderShop, friends: renderFriends, inbox: () => { inbox.draw(); alerts.draw(); }, team: renderTeam, run: renderRun,
    tourneys: () => tourney.drawList(), tourney: () => tourney.draw(), realm: () => realm.draw(), campaign: () => campaign.draw(), kingdom: () => kingdom.draw(), story: () => story.draw(), fair: () => fair.draw(), mini: () => mini.draw(), mine: () => mine.draw(), books: () => books.draw(), page: () => books.drawPage(), guards: () => album.draw() })[state.screen]();
  renderBadge();
  ranks.draw();
  renderEarn();
  missions.draw();
  fitUser();
  if ($('duelDialog').open) renderDuelDialog();
  books.drawHelp();
  if ($('intro').open) renderIntro();
  if ($('tourneyDialog').open) tourney.drawForm();
  if (coach.step) coach.draw();
  back.sync();
  emotes.render();
  chat.render();
}

function renderSound() {
  const label = TEXT[state.lang].soundModes[sound.mode];
  $('soundBtn').setAttribute('aria-label', label);
  $('soundBtn').title = label;
  $('soundIcon').setAttribute('href', { all: '#icon-music', fx: '#icon-sound', off: '#icon-muted' }[sound.mode]);
}

/** Foto del jugador; sin foto (invitados) o si no carga, la inicial de su nombre. */
function setAvatar(el, name, url, frame) {
  const border = frame ? artUrl(frame) : '';
  const key = [name, url || '', border && frame].join(' ');
  if (el.dataset.key === key) return el; // evita parpadeos al repintar
  el.dataset.key = key;
  el.classList.toggle('framed', Boolean(border));
  el.textContent = (Array.from(name)[0] || '?').toUpperCase();
  [[url && (artUrl(url) || url), 'photo'], [border, 'border']].forEach(([src, className]) => {
    if (!src) return;
    const image = new Image();
    image.alt = '';
    image.className = className;
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('load', () => { if (el.dataset.key === key) el.append(image); });
    image.src = src;
  });
  return el;
}

const myFrame = () => (online.wallet ? online.wallet.frame : null);
const myShield = () => (online.wallet ? online.wallet.shield : null);

/* Niveles: pasar del nivel n al siguiente cuesta 2000 · n puntos. Los premios los da private.level_up, en el servidor */
const MAX_LEVEL = 100;
const levelStart = (level) => 1000 * level * (level - 1); // puntos con los que empieza
const levelOf = (points) => Math.min(MAX_LEVEL, Math.floor((1 + Math.sqrt(1 + points * 4 / 1000)) / 2));
const levelReached = (wallet) => Math.max(levelOf(wallet.points), wallet.level || 1); // el más alto que tuvo: lo que abrió sigue abierto
const RANK_LEVELS = [1, 5, 10, 20, 30, 40, 55, 70, 85, MAX_LEVEL]; // nivel en el que empieza cada rango
const LADDER = RANK_LEVELS.map(levelStart);
function levelPrize(level) {
  const coins = level % 10 === 0 ? 300 : level % 5 === 0 ? 150 : 60;
  const basic = level % 10 === 0 ? 2 : level % 5 === 0 ? 1 : 0;
  return { coins, silver: coins * 2, powers: { half: basic, time: basic, hint: basic, rush: Number(level % 10 === 0), answer: Number(level % 25 === 0) } };
}

/* Niveles y rangos: salen de los puntos acumulados en el ranking y no bajan */
const ranks = {
  isNew: false,    // subió de rango con la última partida
  newLevel: false, // y de nivel
  tab: 'levels',   // lista abierta: levels | ranks
  seen: '',        // jugador y nivel ya mostrados

  of: (points) => LADDER.filter((min) => points >= min).length - 1,
  name: (rank) => TEXT[state.lang].ladder[rank],
  number: (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'),
  get points() { return online.user && online.wallet && Number.isFinite(online.wallet.points) ? online.wallet.points : null; },

  badge(rank) {
    const image = new Image();
    image.alt = '';
    image.className = 'rank-badge';
    image.src = artUrl('rank_' + (rank + 1));
    return image;
  },

  title: (points, key = 'levelShort') => t(key, { n: levelOf(points) }) + ' · ' + ranks.name(ranks.of(points)),

  /** Medalla, nivel y rango; si el jugador no tiene (invitados), el otro texto. */
  mark(el, points, other) {
    const has = Number.isFinite(points);
    el.classList.toggle('with-rank', has);
    if (has) el.replaceChildren(this.badge(this.of(points)), this.title(points));
    else el.textContent = other;
  },

  /** Compara con el último rango anunciado en este dispositivo. */
  check() {
    const { points } = this;
    if (points === null || !online.nickname) return;
    const [player, before] = this.seen.split(' ');
    const level = levelOf(points);
    if (player === online.user.id && level > Number(before)) {
      this.newLevel = true;
      if (state.screen === 'results') sound.success();
    }
    this.seen = online.user.id + ' ' + level;
    const rank = this.of(points);
    const [id, last] = (store.get('rank') || '').split(' ');
    const first = id !== online.user.id;
    if (!first && Number(last) === rank) return;
    store.set('rank', online.user.id + ' ' + rank);
    if (!rank || (!first && Number(last) > rank)) return;
    online.gifts = online.gifts.filter((gift) => gift.rank === undefined).concat({ rank, first });
    if (first) return;
    this.isNew = true;
    if (state.screen === 'results' && !this.newLevel) sound.success();
  },

  draw() {
    const { points } = this;
    $('homeRank').hidden = points === null;
    if (points !== null) {
      this.mark($('homeRank'), points);
      const [level, ...title] = this.title(points).split(' · ');
      $('homeRank').lastChild.replaceWith(level, Object.assign(document.createElement('span'), { textContent: ' · ' + title.join(' · ') }));
    }
    ['boardRank', 'resultRank'].forEach((id) => {
      const card = $(id);
      const results = id === 'resultRank';
      card.hidden = results && (points === null || !state.game || !state.game.ranked);
      if (card.hidden || !card.offsetParent) return;
      const rank = this.of(points || 0);
      const level = levelOf(points || 0);
      const start = levelStart(level);
      const end = levelStart(level + 1);
      const newRank = results && this.isNew;
      const newLevel = results && this.newLevel;
      const key = [state.lang, points, newRank, newLevel].join(' ');
      if (card.dataset.key === key) return;
      card.dataset.key = key;
      const name = document.createElement('strong');
      name.textContent = points === null ? t('levelsTitle') : newRank ? t('rankNew', { rank: this.name(rank) }) : newLevel ? t('levelNew', { n: level }) : this.title(points, 'level');
      const line = document.createElement('small');
      line.textContent = points === null ? t('ranksGuest') : level === MAX_LEVEL ? t('levelTop') : t('levelNext', { n: this.number(end - points), level: level + 1 });
      const old = card.querySelector('.rank-bar');
      const bar = old || document.createElement('span');
      bar.className = 'rank-bar';
      bar.hidden = points === null;
      bar.style.setProperty('--done', points === null ? 0 : Math.min(1, (points - start) / (end - start)));
      card.replaceChildren(this.badge(rank), name, bar, line);
      card.classList.toggle('is-new', newRank || newLevel);
    });
    if ($('rankDialog').open) this.drawList();
  },

  drawList() {
    const { points, tab } = this;
    document.querySelectorAll('[data-ladder]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.ladder === tab)));
    const next = points !== null && LADDER[this.of(points) + 1];
    $('rankHelp').textContent = points === null ? t('ranksGuest') : tab === 'levels' ? t('levelsHelp')
      : next ? t('rankNext', { n: this.number(next - points), rank: this.name(this.of(points) + 1) }) : t('rankTop', { n: this.number(points) });
    $('rankList').replaceChildren(...(tab === 'levels' ? this.levelRows() : this.rankRows()));
  },

  row(badge, content, detail, isMine, isLocked) {
    const row = document.createElement('li');
    row.className = isMine ? 'is-mine' : isLocked ? 'is-locked' : '';
    if (isMine) row.setAttribute('aria-current', 'true');
    const small = document.createElement('span');
    small.textContent = detail;
    row.append(badge, content, small);
    return row;
  },

  rankRows() {
    const mine = this.points === null ? -1 : this.of(this.points);
    return LADDER.map((min, rank) => {
      const name = document.createElement('strong');
      name.textContent = this.name(rank);
      return this.row(this.badge(rank), name, t('level', { n: RANK_LEVELS[rank] }) + ' · ' + t('rankPoints', { n: this.number(min) }), rank === mine, rank > mine && mine >= 0);
    });
  },

  /** Premios de cada nivel: los que ya tiene y, al menos, los diez siguientes. */
  levelRows() {
    const mine = this.points === null ? 1 : levelOf(this.points);
    const taken = this.points === null ? 0 : levelReached(online.wallet);
    return Array.from({ length: Math.min(MAX_LEVEL, Math.ceil((Math.max(mine, taken) + 10) / 5) * 5) }, (_, i) => {
      const level = i + 1;
      const medal = document.createElement('span');
      medal.className = 'level-medal';
      medal.append(document.createElement('span'));
      medal.firstChild.className = 'sr-only';
      medal.firstChild.textContent = t('level', { n: '' });
      medal.append(level);
      const prize = document.createElement('div');
      prize.className = 'level-prize';
      const detail = [level > mine && t('rankPoints', { n: this.number(levelStart(level)) }), level > 1 && level <= taken && '✓ ' + t('levelTaken')];
      const row = this.row(medal, prize, detail.filter(Boolean).join(' · '), level === mine && this.points !== null, level > mine);
      if (level > 1) {
        const { coins, silver, powers } = levelPrize(level);
        prize.append(money('coins', coins), money('silver', silver));
        const more = document.createElement('small');
        const opened = online.items.filter((item) => item.level === level && TEXT[state.lang].items[item.id]); // comodines que se abren con él
        more.textContent = powerNames(powers).map((name) => name.replace(' × ', '\u00a0×\u00a0'))
          .concat(opened.map((item) => t('levelOpens', { power: TEXT[state.lang].items[item.id][0] }))).join(' · ');
        if (more.textContent) row.append(more);
      } else prize.textContent = t('levelFirst');
      return row;
    });
  },

  show(tab) {
    this.tab = tab;
    this.drawList();
    const row = $('rankList').querySelector('.is-mine');
    $('rankList').scrollTop = row ? row.offsetTop - $('rankList').offsetTop - 60 : 0;
  },

  open() {
    $('rankDialog').showModal();
    this.show('levels');
  }
};

/** «2 × 50:50» de cada comodín que haya en un premio. */
const powerNames = (powers) => Object.entries(powers || {}).filter(([, n]) => n).map(([id, n]) => n + ' × ' + TEXT[state.lang].items[id][0]);

/** Escudo comprado en la tienda; sin él se ve el de siempre. */
function setShield(el, id) {
  const src = id ? artUrl(id) : '';
  if ((el.dataset.art || '') === (src && id)) return;
  el.dataset.art = src && id;
  el.classList.toggle('has-art', Boolean(src));
  el.querySelectorAll('.shield-art').forEach((old) => old.remove());
  if (!src) return;
  const image = new Image();
  image.alt = '';
  image.className = 'shield-art';
  image.src = src;
  el.prepend(image);
}

function symbol(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'money');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#icon-' + id);
  svg.append(use);
  return svg;
}

/** País del jugador según la zona horaria de su aparato, si tiene preguntas propias. */
const myCountry = (() => {
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* navegador sin zona */ }
  return Object.keys(COUNTRIES).find((country) => COUNTRIES[country].test(zone)) || null;
})();

/** Placa para elegir una categoría que no está en index.html: un país o todos los temas. */
function categoryPlate(category, iconName = 'country') {
  const label = document.createElement('label');
  label.className = 'category';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'category';
  input.value = category;
  const plate = document.createElement('span');
  plate.className = 'category-plate';
  const icon = symbol(iconName);
  icon.setAttribute('class', 'icon');
  const name = document.createElement('span');
  name.dataset.cat = category;
  name.textContent = categoryName(category);
  plate.append(icon, name);
  label.append(input, plate);
  return label;
}

const MONEY_ICONS = { coins: 'coin', silver: 'silver', diamonds: 'diamond', rubies: 'ruby' };
function moneyText(currency, n) {
  return t(n === 1 && { coins: 'coin', diamonds: 'diamond', rubies: 'ruby' }[currency] || currency, { n });
}

/** Cantidad con el icono de su moneda; el lector de pantalla oye "60 monedas". */
function money(currency, n) {
  const el = document.createElement('span');
  el.className = 'price';
  const text = document.createElement('span');
  text.textContent = n;
  text.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = moneyText(currency, n);
  el.append(symbol(MONEY_ICONS[currency]), text, label);
  return el;
}

/** Botón junto al saldo y la lista de formas de ganar cada moneda. */
function renderEarn() {
  const { wallet } = online;
  document.querySelectorAll('[data-earn]').forEach((button) => { button.hidden = !wallet; });
  renderBuy();
  if (!wallet || !$('earnDialog').open) return;
  $('earnShop').hidden = state.screen === 'shop';
  const { earnNames, earnWays } = TEXT[state.lang];
  const more = document.createElement('p');
  more.textContent = t('earnMore');
  const rubies = document.createElement('section');
  const title = document.createElement('h3');
  title.append(symbol('ruby'), earnNames.rubies);
  rubies.append(title, Object.assign(document.createElement('p'), { textContent: t('rubyNote') }));
  $('earnList').replaceChildren(...Object.entries(earnWays).map(([currency, ways]) => {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.append(symbol(MONEY_ICONS[currency]), earnNames[currency]);
    const note = { diamonds: t('earnStreak', { n: (wallet.streak - 1) % 7 + 1 }), silver: t('earnToday', { n: wallet.silver_today }) }[currency];
    if (note) {
      const small = document.createElement('small');
      small.textContent = note;
      heading.append(small);
    }
    const list = document.createElement('ul');
    list.append(...ways.map(([text, n]) => {
      const item = document.createElement('li');
      item.append(text, money(currency, n));
      return item;
    }));
    section.append(heading, list);
    return section;
  }), rubies, more);
}

/** Botones «Comprar diamantes». En Android abren la pantalla de compra de la app o, si falta o es antigua, su ficha en Google Play. */
function renderBuy() {
  const { user, wallet, packs } = online;
  const selling = Boolean(packs && wallet && user) && /Android/.test(navigator.userAgent);
  document.querySelectorAll('[data-buy]').forEach((link) => {
    link.hidden = !selling;
    if (selling) link.href = `intent://comprar?usuario=${user.id}&idioma=${state.lang === 'es' ? 'es' : 'en'}#Intent;scheme=parchmentblitz;package=com.parchmentblitz.app;end`;
  });
}

/** Al volver de la pantalla de compra: si hay diamantes nuevos, se muestran. */
async function checkDiamonds() {
  const before = online.wallet && online.packs ? online.wallet.diamonds : null;
  if (before === null || !['home', 'shop'].includes(state.screen)) return;
  try { await online.loadShop(); } catch { return; }
  render();
  const more = online.wallet ? online.wallet.diamonds - before : 0;
  if (more > 0) toast(t('gotDiamonds', { n: more }));
}

function renderPurse(el) {
  const { wallet } = online;
  el.hidden = !wallet;
  if (wallet) el.replaceChildren(...['coins', 'silver', 'diamonds', 'rubies'].filter((currency) => currency !== 'rubies' || wallet.rubies || el.id === 'shopPurse').map((currency) => money(currency, wallet[currency] || 0)));
}

/** En horizontal, la fila del jugador va en una línea: se acorta por pasos hasta que cabe. */
function fitUser() {
  const row = $('homeUser');
  row.dataset.tight = 0;
  if (state.screen !== 'home' || stage.width < stage.height) return;
  for (let step = 1; step <= 3 && row.scrollWidth > row.clientWidth + 1; step++) row.dataset.tight = step;
}

/** En el inicio, las cifras grandes van abreviadas para que quepan: 12 345 -> 12k. */
function shortPurse(el) {
  renderPurse(el);
  el.querySelectorAll('.price [aria-hidden="true"]:not(svg)').forEach((text) => {
    const n = Number(text.textContent);
    if (n >= 10000) text.textContent = n >= 1e6 ? Math.floor(n / 1e5) / 10 + 'M' : Math.floor(n / 1e3) + 'k';
  });
}

/** Ventana de otra app (Instagram, Facebook, TikTok): Google no deja iniciar sesión ahí. */
const IN_APP = /FBAN|FBAV|Instagram|musical_ly|TikTok/i.test(navigator.userAgent);

function renderHome() {
  const { challenge, invite } = state;
  const ready = online.status === 'ready' || pocket.on;
  const guest = !online.user;
  const mustJoin = guest && !CONFIG.GUESTS;
  const loading = state.phase === 'loading';
  $('homeStatus').hidden = ready && !pocket.on;
  $('homeStatus').textContent = pocket.on ? t(pocket.isBack ? 'offBack' : 'offHome') : ready ? '' : t(online.status === 'failed' ? 'offEmpty' : 'connecting');
  $('homeRetry').hidden = online.status !== 'failed' && !pocket.on;
  $('homeRetry').textContent = t(pocket.isBack ? 'offJoin' : 'retry');
  $('homeSignIn').hidden = !ready || !guest;
  $('orGuest').hidden = mustJoin;
  $('joinWhy').hidden = !mustJoin;
  $('joinWhy').textContent = t(IN_APP ? 'joinInApp' : 'joinWhy');
  $('cityTrial').hidden = !mustJoin || !motor.works;
  $('homeUser').hidden = !ready || !online.nickname;
  setAvatar($('homeAvatar'), online.nickname || '', online.avatar, myFrame());
  shortPurse($('homePurse'));
  // En horizontal hay menos sitio: se ve solo el nombre
  const [as, after] = t('playAs', { name: '\n' }).split('\n');
  $('homeSignedAs').innerHTML = '<span class="play-as"></span>';
  $('homeSignedAs').firstChild.textContent = as;
  $('homeSignedAs').append((online.nickname || '') + after);
  $('homeSignedAs').hidden = !online.nickname;
  $('nameField').hidden = !ready || mustJoin || Boolean(online.nickname);
  $('nameLabel').textContent = t(guest ? 'nameLabel' : 'nickLabel');
  $('playerName').placeholder = t(guest ? 'namePlaceholder' : 'nickPlaceholder');
  $('playerName').setAttribute('aria-invalid', String(Boolean(state.nameError)));
  $('nameError').textContent = state.nameError ? t(state.nameError) : '';
  const free = ready && !mustJoin && !challenge && !invite;
  const atMain = free && !state.menu;
  const inWords = free && state.words;
  $('screen-home').classList.toggle('is-wide', free); // en horizontal, sin el logo y a dos columnas
  $('screen-home').classList.toggle('in-menu', free && !atMain);
  $('menuHead').hidden = !free || atMain;
  $('menuTitle').textContent = inWords ? categoryName('words') : t('trivia');
  $('categoryField').hidden = !free || atMain;
  $('homePlay').hidden = atMain;
  $('categoryLabel').textContent = t(inWords ? 'themeLabel' : 'categoryLabel');
  $('places').hidden = inWords;
  $('homeModes').hidden = !atMain;
  $('kingdomOpen').disabled = loading;
  kingdom.drawCard();
  $('storyOpen').disabled = loading;
  story.drawCard();
  $('fairOpen').disabled = loading;
  fair.drawCard();
  $('realmOpen').disabled = loading;
  $('wordsHead').hidden = !inWords;
  if ($('moreCountries')) $('moreCountriesText').textContent = t(myCountry ? 'moreCountries' : 'pickCountry');
  $('startBtn').hidden = !ready || mustJoin;
  $('startBtn').disabled = loading || mustJoin;
  $('startBtn').textContent = t(loading ? 'preparing' : invite && invite.page ? 'pageJoin' : invite ? 'joinRoom' : challenge ? 'accept' : 'start');
  $('roomBtns').hidden = !free;
  $('nearBtn').hidden = !free || !near.bridge;
  $('nearBtn').disabled = loading;
  $('soloModes').hidden = !free;
  $('mineOpen').hidden = !free || inWords;
  $('fighterBox').hidden = !ready || mustJoin || inWords || Boolean(invite && (invite.page || invite.realm || /^words/.test(invite.category || '')));
  roster.drawBox();
  $('mineOpen').disabled = loading;
  mine.drawCard();
  $('booksOpen').hidden = !inWords;
  $('booksOpen').disabled = loading;
  books.drawCard();
  document.querySelectorAll('[data-mode]').forEach((button) => { button.disabled = loading; });
  $('liveBtn').disabled = loading;
  $('teamBtn').disabled = loading;
  $('meleeBtn').disabled = loading;
  $('tourneyBtn').disabled = loading;
  $('joinRoom').hidden = !free || atMain || pocket.on;
  $('declineBtn').hidden = !challenge && !invite;
  $('rulesText').hidden = mustJoin && !challenge && !invite;
  $('rulesText').textContent = invite && invite.page ? t('pageJoinHelp') : invite && invite.isle ? t('campRoomHelp') : invite && invite.realm ? TEXT[state.lang].realmHow[4] + ' ' + t('realmRoomHelp') : invite && invite.team ? teamRules(invite.category, invite.melee) : invite ? t('rulesLive', { n: gameLength(invite.category) })
    : challenge ? t('rulesChallenge', { name: challenge.name, n: gameLength(challenge.category) }) : t(inWords ? 'wordsRules' : 'rules', { n: gameLength(chosenCategory()) });
  themes.render();

  $('challengeBox').hidden = !challenge && !invite;
  $('challengeTitle').textContent = t(invite && invite.page ? 'library' : invite ? 'liveTitle' : 'challengeTitle');
  $('challengeText').textContent = invite && invite.page ? t('pageInvite', { name: invite.name, plate: books.name(invite.page) }) : invite && invite.isle ? t('campInvite', { name: invite.name, isle: campaign.name(invite.isle) }) : invite ? t(invite.realm ? 'realmInvite' : invite.melee ? 'meleeInvite' : invite.team ? 'teamInvite' : 'liveInvite', { name: invite.name, category: categoryName(invite.category) })
    : challenge ? t('challenge', { name: challenge.name, score: challenge.score, category: categoryName(challenge.category) }) : '';
  showGift();
  menu.tour();
  alerts.offer();
}

/** Pergamino que lleva un jugador. */
function drawScroll(el, id) {
  const src = artUrl(id || '');
  el.hidden = !src;
  if (!src) return;
  const image = new Image();
  image.alt = '';
  image.src = src;
  el.replaceChildren(image, TEXT[state.lang].scrolls[id]);
}

function renderLobby() {
  if (!state.room) return; // pasando de la búsqueda a una partida grabada
  const { me, rival, phase, category, code, invited, open } = state.room;
  $('lobbyTitle').textContent = t(!open ? 'lobbyTitle' : rival ? 'matchFound' : 'matchTitle');
  $('matchHelp').hidden = !open || Boolean(rival);
  $('leaveBtn').textContent = t(open ? 'cancel' : 'leave');
  $('lobbyRival').classList.toggle('searching', open && !rival);
  const counting = phase === 'countdown';
  $('lobbyCat').textContent = categoryName(category);
  $('lobbyMyName').textContent = me.name;
  setAvatar($('lobbyMyAvatar'), me.name, me.avatar, me.frame);
  setAvatar($('lobbyRivalAvatar'), rival ? rival.name : '?', rival && rival.avatar, rival && rival.frame);
  if (!rival && invited) setAvatar($('lobbyRivalAvatar'), invited.name, invited.avatar, invited.frame);
  setShield($('lobbyMe'), me.shield);
  setShield($('lobbyRival'), rival ? rival.shield : invited && invited.shield);
  drawScroll($('lobbyMyScroll'), me.scroll);
  drawScroll($('lobbyRivalScroll'), rival && rival.scroll);
  $('lobbyRivalName').textContent = rival ? rival.name : invited ? invited.name : open ? '…' : t('emptySeat');
  ranks.mark($('lobbyRivalState'), rival && !rival.recorded && rival.online && rival.total !== null ? rival.total : undefined,
    rival ? t(rival.recorded ? 'recorded' : rival.online ? 'inRoom' : 'notInRoom') : open ? '' : '…');
  ranks.mark($('lobbyMyState'), ranks.points === null ? undefined : ranks.points, t('inRoom'));
  $('lobbyMe').classList.add('winner');
  $('lobbyRival').classList.toggle('winner', Boolean(rival && rival.online));
  $('lobbyRival').classList.toggle('empty', !rival);
  $('lobbyCount').textContent = counting ? Math.max(1, live.secondsToStart()) : 'VS';
  $('lobbyCount').classList.toggle('counting', counting);
  $('lobbyStatus').textContent = rival && rival.recorded ? t('recordedIntro', { name: rival.name }) : counting ? t('getReady') : rival ? t('waitReturn', { name: rival.name }) : invited ? t(invited.declined ? 'friendDeclined' : 'waitFriend', { name: invited.name }) : t(open ? 'searching' : 'waitRival');
  friendButton(rival && rival.contact, rival && rival.name, $('lobbyFriend'));
  $('lobbyShare').hidden = Boolean(rival || invited || open);
  $('lobbySave').hidden = Boolean(rival) || !invited;
  $('leaveBtn').hidden = counting;
  const link = roomLink(code);
  $('roomCode').textContent = code;
  const text = t('inviteText', { name: me.name, category: categoryName(category), code });
  $('inviteBtn').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + link);
  $('roomField').value = link;
  $('roomField').hidden = !state.copyFallback;
}

/** Preguntas de la partida: la práctica y los asedios tienen otra cantidad. */
function duelLength() { return (state.game && state.game.total) || gameLength(state.category); }

function renderPips(list, results, current) {
  list.replaceChildren(...Array.from({ length: duelLength() }, (_, i) => {
    const pip = document.createElement('li');
    if (i < results.length) pip.className = results[i] ? 'hit' : 'miss';
    else if (i === current) pip.className = 'now';
    return pip;
  }));
}

/** En los duelos por equipos: nombre y puntaje de un equipo, con la misma forma que un rival. */
function teamSide(team) {
  return { name: TEXT[state.lang].teamNames[team], score: state.room.scores[team] };
}

/** Todos contra todos: los jugadores, del primero al último, y el puesto de cada uno. */
function standings() {
  const players = !state.game.run ? state.room.players // en una carrera, los aciertos propios se saben antes que la sala
    : state.room.players.map((player) => (player.me ? { ...player, score: state.score, answered: state.game.run.over } : player));
  return players.map((player) => ({ ...player, place: 1 + players.filter((p) => p.score > player.score).length }))
    .sort((a, b) => a.place - b.place || b.me - a.me);
}

/** Cómo se juega en una sala de grupo. */
function teamRules(category, melee) {
  if (!RACES.includes(category)) return t(melee ? 'meleeHelp' : 'teamHelp', { n: gameLength(category) });
  const [mode, isWords] = category.split('_');
  return t(mode + (isWords ? 'Words' : 'Rules')) + ' ' + t('raceHelp', { n: racePoints(Boolean(isWords)) });
}

/** Sala de espera de grupo: por equipos o todos contra todos. */
function renderTeam() {
  const { me, players, phase, category, code, melee, invited } = state.room;
  const counting = phase === 'countdown';
  const present = players.filter((p) => p.online || p.me);
  const ready = melee ? present.length > 1 : [0, 1].every((team) => present.some((p) => p.team === team));
  const host = players.find((p) => p.host) || me;
  $('teamTitle').textContent = t(melee ? 'melee' : 'teamTitle');
  const isNear = near.owns(state.game.id);
  if (!RACES.includes(category) && !category.startsWith('words')) arena.warm(); // los gladiadores de quienes van llegando
  $('teamHelp').textContent = isNear ? t('nearLobby') : teamRules(category, melee);
  $('teamShare').classList.toggle('is-near', isNear);
  $('teamCards').classList.toggle('melee', Boolean(melee));
  $('teamCat').textContent = categoryName(category);
  $('teamCount').textContent = counting ? Math.max(1, live.secondsToStart()) : 'VS';
  $('teamCount').classList.toggle('counting', counting);
  [0, 1].forEach((team) => {
    $('teamName' + team).textContent = melee ? t('meleeSeats', { n: players.length }) : TEXT[state.lang].teamNames[team];
    const members = players.filter((p) => p.team === team);
    const rows = members.map((player) => {
      const row = document.createElement('li');
      row.classList.toggle('me', player.me);
      row.classList.toggle('is-away', !player.online && !player.me);
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.dataset.seat = player.seat;
      avatar.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = player.name;
      const note = [player.host && t('host'), !player.online && !player.me && t('away')].filter(Boolean).join(' · ');
      if (note) {
        const small = document.createElement('small');
        small.textContent = note;
        name.append(small);
      }
      row.append(setAvatar(avatar, player.name, player.avatar, player.frame), name, friendButton(player.contact, player.name));
      return row;
    });
    while (rows.length < (melee ? 8 : 4)) {
      const row = document.createElement('li');
      row.className = 'free';
      row.textContent = t('freeSeat');
      rows.push(row);
    }
    refill($('teamList' + team), rows);
  });
  $('teamStatus').textContent = counting ? t('getReady') : invited ? t(invited.declined ? 'raceDeclined' : 'waitFriend', { name: invited.name })
    : !ready ? t(melee ? 'melee_empty' : 'teamWaitRival')
    : me.host ? t('teamReady') : t('teamWaitHost', { name: host.name });
  $('teamStart').hidden = counting || !me.host;
  $('teamStart').disabled = !ready;
  $('teamSwitch').hidden = counting || Boolean(melee);
  $('teamSwitch').disabled = players.filter((p) => p.team !== me.team).length >= 4;
  $('teamShare').hidden = counting;
  $('teamLeave').hidden = counting;
  $('teamCode').textContent = code;
  const link = roomLink(code);
  $('teamInvite').href = 'https://wa.me/?text='
    + encodeURIComponent(t(melee ? 'meleeInviteText' : 'teamInviteText', { name: me.name, category: categoryName(category), code }) + '\n' + link);
  $('teamField').value = link;
  $('teamField').hidden = !state.copyFallback;
}

/** Rival de una partida grabada: se descubre al mismo paso que juega uno. */
function recordedRival(challenge) {
  const points = challenge.points.slice(0, state.current + (state.phase === 'answered' ? 1 : 0));
  const more = (points.length === duelLength() ? challenge.bet_points || 0 : 0) + talent.sum(talent.list(challenge.skill), 'spared', points.length) - talent.sum(state.skills, 'stolen');
  return { ...challenge, hits: points.map((value) => value > 0), score: Math.max(0, points.reduce((sum, value) => sum + value, more)) };
}

/** Tu puntaje en el marcador del duelo: lo que llevas, sin lo que te quitó el rival con su habilidad. */
function duelPoints() { return Math.max(0, state.score - talent.lost()); }

/** Quiénes se comparan en el marcador: tú (o tu equipo) y el rival. Sin rival, null. */
function scoreSides() {
  const { challenge, room, game } = state;
  if (game.siege) return null;
  if (room && room.players) {
    if (!room.melee) return [teamSide(room.me.team), teamSide(1 - room.me.team)].map((side, i) => ({ ...side, team: i ? 1 - room.me.team : room.me.team, line: i ? '' : t('ownTeam') }));
    const table = standings();
    const own = table.find((p) => p.me);
    return [own, table.find((p) => !p.me) || own].map((p) => ({ ...p, team: undefined, line: t('place', { n: p.place }) }));
  }
  const recorded = Boolean(challenge && challenge.points && !room); // también en un reto: se sabe cómo jugó quien lo mandó
  const rival = recorded ? recordedRival(challenge) : room && room.rival;
  if (!rival) return null;
  const { phase, outcome, current } = state;
  // La sala puede ir ya por la pregunta siguiente mientras aquí se ve la anterior
  const answered = rival.hits.length > current;
  const hit = rival.hits[current];
  const lastBet = current + 1 === duelLength() && rival.bet;
  const isGood = phase === 'answered' && outcome.type === 'good';
  const net = outcome ? outcome.spared - (!isGood && current + 1 === duelLength() ? state.stake : 0) : 0; // lo que salvó, sin la apuesta perdida
  const minus = (n) => (n ? (n > 0 ? ' −' : ' +') + Math.abs(n) : ''); // lo que le quita (o le da) la habilidad del otro
  return [
    { name: state.name, avatar: online.avatar, frame: myFrame(), score: duelPoints(), hits: state.results,
      line: phase !== 'answered' ? '' : (isGood || net > 0 ? '+' + (outcome.points + net) : minus(-net).trim() || t('rivalMiss')) + minus(talent.robbed()), tone: isGood ? 'good' : 'bad' },
    { ...rival, tag: recorded && !challenge.tutor, tone: answered ? (hit ? 'good' : 'bad') : '',
      line: t(answered ? (hit ? 'rivalHit' : 'rivalMiss') : recorded && state.rivalDone ? 'rivalDone' : !recorded && !rival.online ? 'rivalGone' : lastBet ? 'betTheirs' : 'thinking', { n: lastBet }) + minus(phase === 'answered' && answered && outcome.stolen) }
  ];
}

/** Marcador del duelo: los dos puntajes y si vas ganando, perdiendo o empatado. */
function renderRival() {
  const { room, game } = state;
  const sides = scoreSides();
  const inGroup = Boolean(room && room.players);
  $('scoreBar').hidden = !sides;
  $('screen-game').classList.toggle('is-versus', Boolean(sides));
  $('screen-game').classList.toggle('is-raid', Boolean(game.siege && ['raid', 'quest'].includes(game.siege.kind)));
  $('pips').hidden = Boolean(game.run || (sides && !inGroup));
  $('rivalBar').hidden = true;
  $('barReady').hidden = !inGroup;
  if (game.siege) siege.drawBar();
  if (!sides) return;

  const diff = sides[0].score - sides[1].score;
  const lead = diff > 0 ? 'win' : diff < 0 ? 'lose' : 'tie';
  $('scoreBar').dataset.lead = lead;
  const words = TEXT[state.lang][inGroup && !room.melee ? 'teamLead' : 'lead'][lead];
  if ($('barLead').textContent !== words) $('barLead').textContent = words; // un lector de pantalla solo lo dice si cambia
  $('barDiff').textContent = diff ? t('leadBy', { n: Math.abs(diff) }) : '';
  sides.forEach((side, i) => {
    const score = $('barScore' + i);
    const box = score.parentElement;
    box.classList.toggle('team-0', side.team === 0);
    box.classList.toggle('team-1', side.team === 1);
    $('barAvatar' + i).hidden = side.team !== undefined;
    setAvatar($('barAvatar' + i), side.name, side.avatar, side.frame);
    $('barName' + i).textContent = side.name;
    $('barPips' + i).hidden = !side.hits;
    if (side.hits) renderPips($('barPips' + i), side.hits, state.current);
    $('barState' + i).textContent = side.line || '';
    $('barState' + i).className = 'bar-state ' + (side.tone || '');
    if (score.textContent !== String(side.score)) {
      score.textContent = side.score;
      score.classList.remove('bump');
      void score.offsetWidth; // para que la animación vuelva a empezar
      if (side.score) score.classList.add('bump');
    }
  });
  $('barTag').hidden = !sides[1].tag;
  if (!inGroup) return;
  const done = room.n === state.current + 1 ? room.players.filter((p) => p.answered).length : room.players.length;
  $('barReady').textContent = game.run ? t('raceLeft', { n: standings().filter((p) => !p.answered).length })
    : t('teamAnswered', { n: done, total: room.players.length });
}

function renderGame() {
  const round = state.round[state.current];
  const question = said(round);
  const total = duelLength();
  const checking = state.phase === 'checking';
  const answered = state.phase === 'answered';
  const outcome = state.outcome;

  const isWord = Boolean(question.bank);
  const isGlobe = Boolean(round.globe);

  const { run, siege: battle } = state.game;
  $('progressText').textContent = t(run ? 'runProgress' : 'progress', { n: state.current + 1, total });
  $('scoreLabel').textContent = t(run || battle ? 'hitsLabel' : 'score');
  renderGoal($('goal'), 'goalNext');
  $('scoreText').textContent = duelPoints() + (battle && battle.need ? '/' + battle.need : '');
  renderPips($('pips'), state.results, state.current);
  renderRival();

  $('questionCat').textContent = battle ? siege.headline(battle) : run ? runName(run) + (run.best ? ' · ' + t('myRecord', { n: run.best }) : '')
    : (state.game.tutorial ? t('practice') : categoryName(round.topic || state.category)) + (state.stake && state.current + 1 === total ? ' · ' + t('betMine', { n: state.stake }) : '') + (round.strong ? ' · ' + t('blowOn') : '');
  writeText($('questionText'), question.q);

  const isAllowed = powersHere(round);
  document.querySelectorAll('.power').forEach((button) => {
    const kind = button.dataset.power;
    const active = Boolean({ half: round.removed, rush: round.rushing, time: round.extraTime, chance: round.secondChance, answer: Number.isInteger(round.revealed) || (isWord && round.revealing),
      hint: question.hint, letter: round.lettered }[kind]);
    button.hidden = !isAllowed || (battle && !SIEGE_POWERS.includes(kind) ? true : kind === 'time' ? Boolean(run) : isWord !== ['hint', 'letter'].includes(kind));
    button.classList.toggle('is-on', active);
    button.setAttribute('aria-disabled', String(!canUsePower(kind)));
    const stock = button.querySelector('.stock');
    stock.hidden = !online.wallet;
    stock.textContent = online.wallet ? t('stock', { n: online.wallet.unlimited ? '∞' : online.wallet.powers[kind] }) : '';
    button.setAttribute('aria-label', [...TEXT[state.lang].items[kind], stock.textContent].filter(Boolean).join('. '));
    if (isGlobe && !GLOBE_POWERS.includes(kind)) button.hidden = true;
    if (kind === 'answer') button.hidden = !isAllowed || Boolean(run || battle || state.game.tournament) || (!state.used.answer && !(online.wallet && online.wallet.powers.answer)); // solo lo ve quien lo tiene
    if (kind === 'rush') button.hidden = !isAllowed || !hasRival() || (!state.used.rush && !online.wallet.powers.rush);
  });
  talent.draw(round);
  $('powers').hidden = [...$('powers').children].every((button) => button.hidden);

  $('options').hidden = isWord || isGlobe;
  $('globeBoard').hidden = !isGlobe;
  $('screen-game').classList.toggle('is-globe', isGlobe && !blow.isOpen);
  if (isGlobe) globe.draw(round); else globe.rest();
  $('cells').hidden = !isWord;
  $('wordBoard').hidden = !isWord;
  $('screen-game').classList.toggle('is-word', isWord);
  if (isWord) words.draw(round);

  const room = state.room;
  const rivalChoice = answered && room && room.n === state.current + 1 && room.rival ? room.rival.choice : null;
  optionButtons.forEach(({ button, key, label, rival, letter }, i) => {
    const isCorrect = answered && i === round.correct;
    const isWrong = round.firstChoice === i || (answered && !isCorrect && [outcome.chosen, round.marked, round.also].includes(i));
    const isVeiled = talent.isVeiled(round);
    writeText(label, question.options[i] || '');
    button.classList.toggle('is-veiled', isVeiled);
    if (isVeiled) button.setAttribute('aria-label', t('veiledOption', { letter })); else button.removeAttribute('aria-label');
    key.textContent = isCorrect ? '✓' : isWrong ? '✗' : letter;
    button.classList.toggle('is-correct', isCorrect);
    button.classList.toggle('is-wrong', isWrong);
    const removed = Boolean(round.removed && round.removed.includes(i)) || (Number.isInteger(round.revealed) && i !== round.revealed);
    rival.hidden = rivalChoice !== i;
    rival.textContent = rivalChoice === i ? room.rival.name : '';
    button.classList.toggle('is-chosen', (checking && outcome.chosen === i) || (!answered && [round.marked, round.also].includes(i)));
    button.classList.toggle('is-removed', removed);
    button.classList.toggle('is-revealed', !answered && !checking && round.revealed === i);
    button.setAttribute('aria-disabled', String(answered || checking || removed || isWrong || Boolean(round.revealing && round.revealed !== i)));
  });

  const feedback = $('feedback');
  const retrying = Number.isInteger(round.firstChoice);
  feedback.className = 'feedback' + (answered ? (outcome.type === 'good' ? ' good' : ' bad') : Number.isInteger(round.revealed) || round.word || round.place ? ' given' : retrying || round.missed ? ' bad' : '');
  const waiting = answered && room && room.phase === 'question' && room.rival && room.rival.hits.length <= state.current;
  const waitingTeams = answered && room && room.players && room.phase === 'question' && room.n === state.current + 1;
  const paid = answered && outcome.letters && online.wallet;
  const whole = paid && outcome.whole ? t('wordWhole', { n: outcome.letters, gold: outcome.gold }) : '';
  const silver = paid && !whole ? ' · ' + t('wordSilver', { n: outcome.letters }) : '';
  feedback.textContent = answered && isGlobe ? globe.outcome(outcome, round.place) + (talent.outcome(outcome) && ' · ' + talent.outcome(outcome)) + (outcome.flame ? ' · ' + t('flame', { n: outcome.flame }) : '') + (waiting ? ' · ' + t('waitAnswer', { name: room.rival.name }) : waitingTeams ? ' · ' + t('waitTeams') : '')
    : answered && battle ? siege.outcomeText(outcome) : answered && run ? (whole || t({ good: 'runGood', bad: 'runBad', timeout: 'runTimeout' }[outcome.type]) + silver) + (outcome.prize ? ' · ' + t('goalWon', { n: state.score, coins: outcome.prize }) : '') + (outcome.gems ? ' · ' + t('grandWon', { n: outcome.gems }) : '') : answered
    ? (whole ? '+' + outcome.points + ' · ' + whole : t(round.strong && outcome.type === 'good' ? 'goodStrong' : outcome.second && outcome.type === 'good' ? 'goodSecond' : isWord && outcome.type === 'bad' ? 'wordPassed' : outcome.type,
      { points: round.strong ? outcome.points - outcome.bonus : outcome.points, base: CONFIG.BASE_POINTS, bonus: outcome.points - CONFIG.BASE_POINTS - outcome.flame - outcome.bonus }))
      + (talent.outcome(outcome) && ' · ' + talent.outcome(outcome))
      + (outcome.flame ? ' · ' + t('flame', { n: outcome.flame }) : '')
      + silver
      + (outcome.bet ? ' · ' + t(outcome.bet > 0 ? 'betWon' : 'betLost', { n: Math.abs(outcome.bet) }) : '')
      + (waiting ? ' · ' + t('waitAnswer', { name: room.rival.name }) : waitingTeams ? ' · ' + t('waitTeams') : '')
    : checking ? t('checking') : round.place ? t('globeOn', { place: said(round.place) }) : round.word ? t('wordOn') : round.missed ? t('wordRetry') : Number.isInteger(round.revealed) ? t('answerOn', { letter: LETTERS[round.revealed] }) : round.revealing ? t('answerWait') : retrying ? t('chanceRetry') : round.secondChance ? t('chanceOn') : question.hint ? t('hintText', { hint: question.hint }) : rushText(round) || talent.note();
  const plain = feedback.className === 'feedback';
  feedback.classList.toggle('is-long', answered && feedback.textContent.length > 52);
  feedback.classList.toggle('hint', Boolean(question.hint) && plain);
  feedback.classList.toggle('rushed', plain && !question.hint && Boolean(round.rushed_by) && !round.shielded && !answered && !checking && !round.secondChance);
  feedback.classList.toggle('guarded', plain && round.shielded === true && !answered && !checking);
  arena.draw();
}

/** Aviso de la prisa que lanzó un rival para esta pregunta. */
function rushText(round) {
  return round.rushed_by ? t(round.shielded ? 'rushShielded' : 'rushedBy', { name: round.rushed_by, n: round.globe ? globe.RUSH : CONFIG[round.es.bank ? 'RUSH_WORD_SECONDS' : 'RUSH_SECONDS'] }) : '';
}

/** Apuesta antes de la última pregunta. */
function renderBet() {
  if (!state.game) return;
  const { room } = state;
  const { mine } = duelSides();
  const rival = room ? room.rival : recordedRival(state.challenge);
  const closed = room ? !room.bet : !bet.finish; // ya no se cambia: se ven las dos apuestas
  const chosen = bet.chosen !== null || (room && room.me.bet !== null);
  const stateText = (n, own) => (n ? t(own ? 'betMine' : 'betTheirs', { n }) : t('betNothing'));

  $('betMyName').textContent = mine.name;
  setAvatar($('betMyAvatar'), mine.name, mine.avatar, mine.frame);
  setShield($('betMe'), mine.shield);
  setShield($('betRival'), rival.shield);
  $('betMyScore').textContent = mine.score;
  $('betMyState').textContent = closed || (room && room.me.bet !== null) ? stateText(room ? room.me.bet : state.stake, true) : '…';
  $('betRivalName').textContent = rival.name;
  setAvatar($('betRivalAvatar'), rival.name, rival.avatar, rival.frame);
  $('betRivalScore').textContent = rival.score;
  $('betRivalState').textContent = closed ? stateText(rival.bet) : t(!room || room.bet.rival ? 'betReady' : rival.online ? 'betThinking' : 'rivalGone');
  const counting = !closed && Number.isFinite(bet.left); // en la práctica no hay prisa
  $('betCount').textContent = counting ? bet.left : 'VS';
  $('betCount').classList.toggle('counting', counting);
  $('betStatus').textContent = closed ? t('betGo') : !mine.score ? t('betZero') : !chosen ? t('betAsk') : room ? t('waitAnswer', { name: rival.name }) : '';
  $('bets').hidden = !mine.score;
  $('betNoAnswer').hidden = Boolean(state.game.tutorial || !(CONFIG.TRIVIA_POWERS || state.category.startsWith('words')) || state.used.answer || !(online.wallet && online.wallet.powers.answer));
  document.querySelectorAll('[data-share]').forEach((button) => {
    const share = Number(button.dataset.share);
    button.querySelector('strong').textContent = betStake(mine.score, share);
    button.setAttribute('aria-disabled', String(closed || chosen || !bet.left));
    button.classList.toggle('is-chosen', bet.chosen === share);
  });
}

/** Lo que se ganó en la partida. */
function renderEarned(el) {
  const won = ['silver', 'coins', 'diamonds'].filter((currency) => state.earned && state.earned[currency]).map((currency) => [currency, state.earned[currency]]);
  el.hidden = !won.length;
  if (won.length > 1) el.replaceChildren(t('earned', { coins: '' }).trim(), ...won.map((prize) => money(...prize)));
  else if (won.length) {
    el.textContent = t('earned', { coins: moneyText(...won[0]) });
    el.prepend(symbol({ coins: 'coin', silver: 'silver', diamonds: 'diamond' }[won[0][0]]));
  }
}

/** Puntos que supone apostar una parte, como en supabase/schema.sql. */
function betStake(score, share) { return share === 100 ? score : Math.floor((score * share) / 1000) * 10; }

/** Puntaje que cuenta para el ranking y los retos: sin la apuesta. */
function plainScore() { return Math.max(0, state.score - state.betPoints - talent.lost()); }

function renderResults() {
  if (!state.game) return; // ya se está buscando otro rival
  const hits = state.results.filter(Boolean).length;
  const total = state.results.length;
  const score = plainScore();
  const rank = VERDICTS.filter((r) => score * CONFIG.QUESTIONS_PER_DUEL / gameLength(state.category) >= r.min).length - 1;
  const [title, line] = TEXT[state.lang].verdicts[rank];

  $('shareHelp').textContent = t('shareHelp', { n: gameLength(state.category) });
  $('rankSeal').textContent = VERDICTS[rank].numeral;
  $('resultName').textContent = state.name + ' · ' + categoryName(state.category);
  $('rankText').textContent = title;
  $('rankLine').textContent = line;
  $('resultScore').textContent = score;
  $('resultBetBox').hidden = !state.stake;
  $('resultBetBox').parentElement.classList.toggle('with-bet', Boolean(state.stake));
  $('resultBet').textContent = (state.betPoints < 0 ? '−' : '+') + Math.abs(state.betPoints);
  $('resultAccuracy').textContent = Math.round((hits / total) * 100) + '%';
  $('resultHits').textContent = hits + '/' + total;

  const link = challengeLink();
  $('shareBtn').href = 'https://wa.me/?text=' + encodeURIComponent(shareText() + '\n' + link);
  $('linkField').value = link;
  $('linkField').hidden = !state.copyFallback;

  const { live: isLive, ranked, saved, friend, open, tournament } = state.game;
  const isPocket = pocket.hosts(state.game);
  const isRoom = isLive && !open; // sala privada: se puede pedir la revancha
  renderEarned($('earned'));
  books.drawClaim();
  $('saveText').textContent = friend && !state.challenge ? t('saveSent', { name: friend }) : t(tournament ? 'tourneySaved' : state.game.trying ? 'offTry' : isPocket ? (pocket.isFull() ? 'offFull' : 'offSave') : !ranked ? 'saveFriendly' : saved ? 'saveDone' : 'saveInvite', { n: score, coins: RULES.MOST.coins });
  $('saveSignIn').hidden = !ranked || saved;
  $('saveRanking').hidden = Boolean(friend) || isPocket || (ranked && !saved);
  $('shareBox').hidden = isRoom || isPocket || Boolean(friend || tournament);
  $('resultFriends').hidden = !friend;
  $('againBtn').hidden = isRoom;
  $('againBtn').textContent = t(tournament ? 'tourneyReturn' : ranked ? 'nextRival' : 'again');
  $('rematchBox').hidden = !isRoom;
  if (isRoom) renderRematch();

  const { mine, rival } = duelSides();
  const players = isLive ? state.room.players : null;
  $('duelBox').hidden = !rival;
  friendButton(!players && rival && rival.contact, rival && rival.name, $('duelFriend'));
  $('teamTable').hidden = !players;
  if (!rival) return;
  const diff = mine.score - rival.score;
  const table = players && state.room.melee ? standings() : null;
  $('duelTitle').textContent = table && table.filter((p) => p.place === 1).length > 1 ? t('meleeTie')
    : diff === 0 ? t('tie') : t(table ? 'meleeWin' : players ? 'teamWin' : 'win', { name: diff > 0 ? mine.name : rival.name });
  if (players) renderTeamTable($('teamTable'), table || [...players].sort((a, b) => b.score - a.score));
  $('duelDetail').textContent = table ? t('meleeDetail', { n: table.find((p) => p.me).place, total: table.length }) : players ? t('teamDetail') : t(diff === 0 ? 'tieDetail' : diff > 0 ? 'winDetail' : 'loseDetail', { rival: rival.name, diff: Math.abs(diff) })
    + (talent.lost() ? ' ' + t(talent.lost() > 0 ? 'talentRobbed' : 'talentGifted', { name: talent.theirs('fighterNames'), n: Math.abs(talent.lost()) }) : '')
    + (rival.recorded ? ' ' + t(rival.bot ? 'offRival' : rival.other ? 'recordedOther' : 'recordedDetail', { name: rival.name }) : '');
  $('duelMyName').textContent = mine.name;
  setAvatar($('duelMyAvatar'), mine.name, mine.avatar, mine.frame);
  setAvatar($('duelRivalAvatar'), rival.name, rival.avatar, rival.frame);
  $('duelMyScore').textContent = mine.score;
  $('duelRivalName').textContent = rival.name;
  $('duelRivalScore').textContent = rival.score;
  setShield($('shieldMe'), mine.shield);
  setShield($('shieldRival'), rival.shield);
  $('shieldMe').classList.toggle('winner', diff > 0);
  $('shieldRival').classList.toggle('winner', diff < 0);
}

/** Los dos lados del duelo: jugador y rival, o los dos equipos. rival es null si se jugó sin nadie. */
function duelSides() {
  const { room, game, challenge } = state;
  if (game.live && room.melee) {
    const table = standings();
    return { mine: table.find((p) => p.me), rival: table.find((p) => !p.me) || null };
  }
  if (game.live && room.players) return { mine: teamSide(room.me.team), rival: teamSide(1 - room.me.team) };
  return {
    mine: { name: state.name, score: duelPoints(), avatar: online.avatar, frame: myFrame(), shield: myShield() },
    rival: game.live ? room.rival : challenge
  };
}

function renderTeamTable(list, players) {
  refill(list, players.map((player) => {
    const row = document.createElement('li');
    row.className = (player.place ? 'melee' : 'team-' + player.team) + (player.me ? ' me' : '');
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.dataset.seat = player.seat;
    avatar.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.textContent = player.name;
    const note = !player.place ? TEXT[state.lang].teamNames[player.team] : state.game.run && !player.answered ? t('racePlaying') : '';
    if (note) {
      const small = document.createElement('small');
      small.textContent = note;
      name.append(small);
    }
    const score = document.createElement('strong');
    score.textContent = player.score;
    row.append(setAvatar(avatar, player.name, player.avatar, player.frame), name, score, friendButton(player.contact, player.name));
    if (player.place) {
      const place = document.createElement('b');
      place.textContent = t('place', { n: player.place });
      row.prepend(place);
    }
    return row;
  }));
}

function renderRematch() {
  if (state.room.players) {
    const { host } = state.room.me;
    $('rematchText').textContent = host ? '' : t('teamAgainWait');
    $('rematchBtn').textContent = t('teamAgain');
    $('rematchBtn').hidden = !host;
    $('rematchBtn').disabled = false;
    return;
  }
  $('rematchBtn').hidden = false;
  const { me, rival } = state.room;
  const vars = { name: rival.name };
  $('rematchText').textContent = !rival.online ? t('rematchGone', vars)
    : me.rematch ? t('rematchWait', vars) : rival.rematch ? t('rematchAsked', vars) : '';
  $('rematchBtn').textContent = t(me.rematch ? 'rematchSent' : rival.rematch ? 'rematchAccept' : 'rematch');
  $('rematchBtn').disabled = me.rematch || !rival.online;
}

function renderRanking() {
  const { status, data, weekly, mode, category } = state.board;
  const modes = TEXT[state.lang].boardMode;
  [...$('boardModes').children].forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    button.lastChild.textContent = modes[button.dataset.mode][0];
  });
  $('boardHelp').textContent = modes[mode][1];
  $('boardCategory').hidden = mode !== 'trivia';
  $('weekBtn').setAttribute('aria-pressed', String(weekly));
  $('allTimeBtn').setAttribute('aria-pressed', String(!weekly));
  $('boardCategory').value = category;

  const top = data ? data.top : [];
  const message = status === 'loading' ? 'boardLoading' : status === 'error' ? 'boardError' : top.length ? '' : 'boardEmpty';
  $('boardMessage').textContent = message ? t(message) : '';
  $('boardRetry').hidden = status !== 'error';
  $('boardList').hidden = Boolean(message);
  $('boardList').classList.toggle('can-add', Boolean(online.nickname)); // deja sitio para el botón de amistad en todas las filas
  // Si el jugador no está entre los primeros, su fila se añade al final
  const rows = data && data.me && !top.some((row) => row.me) ? [...top, data.me] : top;
  $('boardList').replaceChildren(...rows.map((row) => {
    const item = document.createElement('li');
    item.className = (row.me ? 'me ' : '') + (row.pos <= 3 ? 'medal medal-' + row.pos : '');
    [['pos', row.pos], ['nick', row.nickname + (row.me ? ' (' + t('you') + ')' : '')], ['pts', row.score]].forEach(([cls, value]) => {
      const cell = document.createElement('span');
      cell.className = cls;
      cell.textContent = value;
      item.append(cell);
    });
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    item.children[0].after(setAvatar(avatar, row.nickname, row.avatar, row.frame));
    const count = (n, [one, many]) => n === 1 ? one : many.replace('{n}', n);
    const names = mode === 'kingdom' ? row.kingdom ? [t('kingdomLevel', { n: row.kingdom.level }), count(row.kingdom.buildings, TEXT[state.lang].boardBuilt)] : []
      : [Number.isFinite(row.total) && ranks.title(row.total), row.title && TEXT[state.lang].items[row.title] && TEXT[state.lang].items[row.title][0]].filter(Boolean);
    if (names.length) {
      const title = document.createElement('small');
      title.append(...(Number.isFinite(row.total) && mode !== 'kingdom' ? [ranks.badge(ranks.of(row.total)), ' '] : []), names.join(' · '));
      item.querySelector('.nick').append(title);
    }
    item.append(friendButton(row.contact, row.nickname));
    return item;
  }));

  const signedIn = Boolean(online.user);
  const askNick = signedIn && (!online.nickname || state.editingNick);
  $('accountGuest').hidden = signedIn || online.status !== 'ready';
  $('nickForm').hidden = !askNick;
  $('accountUser').hidden = !signedIn;
  $('signedAs').textContent = online.nickname ? t('signedAs', { name: online.nickname }) : '';
  $('nickChange').hidden = askNick;
  $('nickHint').textContent = t(online.nickname ? 'nickHint' : 'nickFirst');
  $('nickSave').hidden = Boolean(online.nickname); // los cambios se confirman con un botón de precio
  const rename = online.nickname && online.items.find((item) => item.id === 'rename');
  $('nickPrices').hidden = !rename;
  $('nickPrices').replaceChildren(...(rename ? CURRENCIES.filter((currency) => rename[currency]).map((currency) => {
    const button = priceButton(currency, rename[currency], t('nickChange'));
    button.addEventListener('click', () => payRename(currency, rename[currency]));
    return button;
  }) : []));
  $('nickCancel').hidden = !online.nickname;
  $('nickInput').placeholder = t('nickPlaceholder');
  $('nickError').textContent = state.nickError ? t(state.nickError) : '';
  $('nickInput').setAttribute('aria-invalid', String(Boolean(state.nickError)));
}

function renderShop() {
  const { wallet, items, user } = online;
  const loading = state.shop === 'loading' || online.status === 'loading';
  const failed = !loading && !items.length;
  renderTheme();
  renderPurse($('shopPurse'));
  $('exchangeOpen').hidden = !wallet || !online.rates;
  $('shopGuest').hidden = Boolean(user) || online.status !== 'ready';
  $('shopMessage').textContent = items.length ? '' : t(loading ? 'connecting' : 'shopError');
  $('shopRetry').hidden = !failed;
  renderBuy();
  $('shopSoon').hidden = !items.length || !$('buyDiamonds').hidden;
  $('shopSoon').textContent = t(online.packs ? 'diamondsApp' : 'diamondsSoon');

  $('shopList').replaceChildren(...['power', 'guardian', 'supply', 'scroll', 'fighter', 'extra', 'emote', 'avatar', 'frame', 'shield', 'theme', 'effect', 'title', 'name'].filter(() => items.length).map((kind) => {
    const section = document.createElement('section');
    section.className = 'parchment shop-group';
    const heading = document.createElement('h3');
    heading.textContent = TEXT[state.lang].kinds[kind];
    const help = document.createElement('p');
    help.textContent = TEXT[state.lang].kindHelp[kind];
    section.dataset.kind = kind;
    const list = document.createElement('ul');
    list.append(...items.filter((item) => item.kind === kind && isSold(item)).map(shopItem));
    section.append(heading, help, list);
    if (kind === 'guardian') section.append(album.link());
    return section;
  }));
}

const CURRENCIES = ['silver', 'coins', 'diamonds'];
/** Lo que solo se gana jugando no tiene precio y no sale en la tienda: los guardianes están en su apartado (album) y el título, en el modo historia. */
const isSold = (item) => CURRENCIES.some((key) => item[key]);

function priceButton(currency, amount, name) {
  const { wallet } = online;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'buy' + (wallet && wallet[currency] < amount ? ' short' : '');
  button.setAttribute('aria-label', name + ': ' + moneyText(currency, amount));
  button.append(money(currency, amount));
  button.disabled = !wallet || state.buying;
  return button;
}

/** Los botones para comprarlo, uno por divisa. after(error): al empezar la compra y al terminar, para quien no esté en la tienda. */
function shopPrices(item, name, after = () => {}) {
  return CURRENCIES.filter((key) => item[key]).map((currency) => {
    const button = priceButton(currency, item[currency], name);
    button.addEventListener('click', async () => {
      if (item.id === 'kingdom_name') kingdom.openName(); else if (item.kind === 'name') openRename(); // primero se escribe el nombre
      else if (online.wallet[currency] < item[currency]) { toast(t('not_enough')); after('not_enough'); }
      else if (await ask(t('buyConfirm', { item: name, price: moneyText(currency, item[currency]) }))) {
        const request = shopCall('buy_item', { p_item: item.id, p_currency: currency }, 'bought');
        after('');
        after(await request);
      }
    });
    return button;
  });
}

function shopItem(item) {
  const { wallet } = online;
  const [name, detail] = (item.kind === 'fighter' ? roster.label(item.id.slice(8)) : TEXT[state.lang].items[item.id]) || [item.id];
  const row = document.createElement('li');
  if (['frame', 'avatar'].includes(item.kind)) { // vista previa: los marcos, con la foto del jugador
    const isFrame = item.kind === 'frame';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    row.append(setAvatar(avatar, online.nickname || 'P', isFrame ? online.avatar : item.id, isFrame ? item.id : ''));
  }
  if (item.kind === 'shield') { // con la foto del jugador, como se verá en el duelo
    const chip = document.createElement('span');
    chip.className = 'chip-shield';
    chip.setAttribute('aria-hidden', 'true');
    const image = new Image();
    image.alt = '';
    image.className = 'shield-img';
    image.src = artUrl(item.id);
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    chip.append(image, setAvatar(avatar, online.nickname || 'P', online.avatar, ''));
    row.append(chip);
  }
  if (['theme', 'scroll', 'guardian', 'supply', 'fighter', 'power', 'extra', 'name'].includes(item.kind)) {
    const chip = document.createElement('span');
    chip.className = 'chip art';
    if (item.kind === 'theme') chip.dataset.theme = item.id; // con sus colores
    const image = new Image();
    image.alt = '';
    const isFighter = item.kind === 'fighter';
    const isFigure = isFighter || ['guardian', 'supply'].includes(item.kind);
    image.src = isFighter ? fighterArt(item.id.slice(8)) : isFigure ? figureUrl(item.id) : artUrl((SHOP_ART.has('power_' + item.id) ? 'power_' : '') + item.id);
    chip.classList.toggle('is-figure', isFigure);
    chip.append(image);
    row.append(chip);
  }
  if (item.kind === 'effect') {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip art see';
    const image = Object.assign(new Image(), { alt: '', src: artUrl(item.id) });
    chip.append(image, Object.assign(document.createElement('span'), { textContent: t('preview') }));
    chip.setAttribute('aria-label', t('preview') + ': ' + name);
    chip.addEventListener('click', () => celebrate(item.id));
    row.append(chip);
  }
  if (item.kind === 'emote') {
    const chip = emotes.button(item.id);
    chip.setAttribute('aria-label', t('preview') + ': ' + name);
    chip.addEventListener('click', () => { emotes.show(item.id, chip, 'preview'); emotes.play(item.id); });
    row.append(chip);
  }
  const info = document.createElement('div');
  info.className = 'shop-info';
  const title = document.createElement('strong');
  title.textContent = name;
  info.append(title);
  const stock = wallet && item.id in wallet.powers ? t('have', { n: wallet.unlimited ? '∞' : wallet.powers[item.id] })
    : wallet && item.kind === 'extra' ? t(item.id === 'double' ? 'haveGames' : 'have', { n: wallet.extras[item.id] }) : '';
  if (detail || stock) {
    const small = document.createElement('small');
    small.textContent = [detail, stock].filter(Boolean).join(' · ');
    info.append(small);
  }

  const actions = document.createElement('div');
  actions.className = 'shop-actions';
  const endless = wallet && wallet.unlimited && ['power', 'supply'].includes(item.kind);
  if (endless || (['emote', 'guardian'].includes(item.kind) && wallet && wallet.owned.includes(item.id))) { // no hay que elegirlos: siempre están a mano
    const mark = document.createElement('span');
    mark.className = 'owned';
    mark.textContent = endless ? '∞' : t(item.kind === 'guardian' ? 'ownedGuard' : 'ownedIt');
    actions.append(mark);
  } else if (wallet && item.id === 'fighter_' + arena.mine && !arena.isPending) { // siempre lucha uno: se cambia, no se quita
    actions.append(Object.assign(document.createElement('span'), { className: 'owned', textContent: t('fighterOn') }));
  } else if (item.kind === 'fighter' && arena.isFree(item.id.slice(8))) {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'buy', textContent: t('fighterTake'), disabled: state.buying });
    button.setAttribute('aria-label', t('fighterTake') + ': ' + name);
    button.addEventListener('click', () => roster.open(item.id.slice(8)));
    actions.append(button);
  } else if (wallet && wallet.owned.includes(item.id)) {
    const isWorn = wallet[item.kind] === item.id;
    const text = t(isWorn ? 'unequip' : 'equip');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'buy';
    button.textContent = text;
    button.setAttribute('aria-label', text + ': ' + name);
    button.disabled = state.buying;
    button.addEventListener('click', () => shopCall('equip_item', { p_item: item.id }));
    actions.append(button);
  } else if (wallet && levelReached(wallet) < item.level) {
    const mark = document.createElement('span');
    mark.className = 'owned';
    mark.textContent = t('levelBuy', { n: item.level });
    actions.append(mark);
  } else {
    actions.append(...shopPrices(item, name));
  }
  row.classList.toggle('three', ['guardian', 'fighter'].includes(item.kind) || actions.children.length > 2); // con su descripción larga, los precios van debajo
  row.append(info, actions);
  return row;
}

/* Amigos */
function renderBadge() {
  const { friends } = online;
  const count = friends && friends.code
    ? friends.challenges.length + friends.requests.length + friends.results.filter((r) => r.new).length : 0;
  $('friendsBadge').hidden = !count;
  $('friendsBadge').textContent = count;
  inbox.badge();
}

function refreshButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'friendsRefresh';
  button.className = 'buy quiet refresh';
  button.classList.toggle('is-busy', social.checking);
  button.disabled = social.checking;
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-refresh"/></svg><span></span>';
  button.lastChild.textContent = t('refresh');
  button.addEventListener('click', () => social.reload());
  return button;
}

function renderFriends() {
  const { friends: data, user, status } = online;
  const loading = status === 'loading' || (user && !data && !social.failed);
  const failed = status === 'failed' || (user && !data && social.failed);
  $('friendsGuest').hidden = Boolean(user) || status !== 'ready';
  $('friendsNoName').hidden = !data || Boolean(data.code);
  $('friendsMessage').textContent = loading || failed ? t(loading ? 'connecting' : 'friendsError') : '';
  $('friendsRetry').hidden = !failed;
  const ok = Boolean(data && data.code);
  $('friendsBody').hidden = !ok;
  if (!ok) return;

  $('myCode').textContent = '#' + data.code;
  const link = friendLink(data);
  $('codeShare').href = 'https://wa.me/?text='
    + encodeURIComponent(t('codeText', { name: online.nickname, code: '#' + data.code }) + '\n' + link);
  $('codeField').value = link;
  $('codeField').hidden = !state.copyFallback;
  finder.draw();

  const groups = ['challenges', 'requests', 'friends', 'results', 'sent', 'blocked']
    .filter((kind) => data[kind].length || kind === 'friends');
  $('friendsList').replaceChildren(...groups.map((kind) => {
    const section = document.createElement('section');
    section.className = 'parchment shop-group';
    const heading = document.createElement('h3');
    heading.textContent = TEXT[state.lang].groups[kind];
    if (kind === 'friends') heading.append(refreshButton());
    const list = document.createElement('ul');
    list.append(...data[kind].map((person) => friendRow(kind, person)));
    section.append(heading, list);
    if (!data[kind].length) {
      const empty = document.createElement('p');
      empty.textContent = t('friendsEmpty');
      section.append(empty);
    }
    return section;
  }));
}

function friendRow(kind, person) {
  const { name, code } = person;
  const row = document.createElement('li');
  const avatar = document.createElement('span');
  avatar.className = 'avatar' + (person.status ? ' is-' + person.status : '');
  avatar.setAttribute('aria-hidden', 'true');
  const info = document.createElement('div');
  info.className = 'shop-info';
  const title = document.createElement('strong');
  title.textContent = name;
  if (['friends', 'found', 'requests'].includes(kind) && Number.isFinite(person.total)) { // su rango
    const badge = ranks.badge(ranks.of(person.total));
    badge.alt = ranks.name(ranks.of(person.total));
    badge.title = badge.alt;
    const level = document.createElement('small');
    level.textContent = t('levelShort', { n: levelOf(person.total) });
    title.append(' ', badge, ' ', level);
  }
  const small = document.createElement('small');
  const category = person.category ? categoryName(person.category) : '';
  if (kind === 'friends') small.textContent = TEXT[state.lang].status[person.status] + ' · ' + t('record', person);
  else if (kind === 'challenges') small.textContent = t(person.live ? 'liveNow' : 'beat', { category, score: person.score });
  else if (kind === 'results') {
    const diff = person.mine - person.theirs;
    small.textContent = TEXT[state.lang].outcomes[diff > 0 ? 'win' : diff < 0 ? 'lose' : 'tie'] + ' · ' + t('resultLine', { ...person, category })
      + (person.silver ? ' · +' + moneyText('silver', person.silver) : '') + (person.coins ? ' · +' + moneyText('coins', person.coins) : '');
    row.classList.toggle('is-new', person.new);
  } else small.textContent = kind === 'found' && social.bond(code) === 'friends' ? t('findFriend') : '#' + code;
  info.append(title, small);

  const actions = document.createElement('div');
  actions.className = 'shop-actions';
  const button = (text, action, quiet) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'buy' + (quiet ? ' quiet' : '');
    el.textContent = text;
    el.setAttribute('aria-label', text + ': ' + name);
    el.disabled = social.acting;
    el.addEventListener('click', action);
    actions.append(el);
    return el;
  };
  const act = (action) => () => social.act('friend_action', { p_code: code, p_action: action });
  if (kind === 'found') actions.append(friendButton(code, name));
  else if (kind === 'challenges') {
    button(t('play'), () => acceptChallenge(person));
    button(t('reject'), () => social.act('decline_challenge', { p_id: person.id }), true);
  } else if (kind === 'requests') {
    button(t('acceptFriend'), act('accept'));
    button(t('reject'), act('remove'), true);
  } else if (kind === 'sent') button(t('cancelRequest'), act('remove'), true);
  else if (kind === 'blocked') button(t('unblock'), act('unblock'), true);
  else if (kind === 'friends') {
    const open = state.managing === code;
    row.classList.toggle('is-open', open);
    if (open) {
      button(t('remove'), async () => { if (await ask(t('removeConfirm', { name }))) act('remove')(); }, true);
      button(t('block'), async () => { if (await ask(t('blockConfirm', { name }))) act('block')(); }, true);
    } else button(t('challengeBtn'), () => openDuelDialog(person));
    const more = button(open ? '×' : '⋯', () => { state.managing = open ? '' : code; renderFriends(); }, true);
    more.classList.add('more');
    more.setAttribute('aria-label', t('manage', { name }));
    more.setAttribute('aria-expanded', String(open));
  }
  row.append(setAvatar(avatar, name, person.avatar, person.frame), info, actions);
  return row;
}

function renderDuelDialog() {
  const { code } = state.duelFriend;
  const friend = (online.friends && online.friends.friends.find((f) => f.code === code)) || state.duelFriend;
  const { name } = friend;
  const { duelCategory } = state;
  $('duelDialogTitle').textContent = t('duelTitle', { name });
  const { duelJoin } = state;
  $('duelPick').hidden = $('duelThemes').hidden = $('duelPair').hidden = Boolean(duelCategory);
  $('duelPairToggle').checked = duelJoin !== null;
  $('duelPairHelp').textContent = duelJoin ? categoryName(duelJoin).split(' · ').pop() + ' + …' : t(duelJoin === null ? 'pairHelp' : 'pairFirst', { n: CONFIG.QUESTIONS_PER_PAIR });
  document.querySelectorAll('#duelThemes [data-pick]').forEach((plate) => {
    const { pick } = plate.dataset;
    plate.setAttribute('aria-pressed', String(pick === duelJoin));
    plate.disabled = duelJoin !== null && (pick === 'words' || LIVE_ONLY.includes(pick) || Boolean(duelJoin && pick !== duelJoin && !canJoin(duelJoin, pick)));
  });
  $('duelHow').hidden = !duelCategory;
  $('duelRaid').hidden = Boolean(duelCategory);
  $('duelTheme').textContent = duelCategory ? categoryName(duelCategory) : '';
  document.querySelectorAll('#duelThemes [data-live]').forEach((plate) => { plate.disabled = duelJoin !== null || friend.status !== 'online'; });
  $('duelLive').disabled = friend.status !== 'online';
  $('duelLiveHelp').textContent = t(friend.status === 'online' ? 'duelLiveHelp' : 'duelLiveOff', { name });
  const isRace = LIVE_ONLY.includes(duelCategory);
  $('duelSave').disabled = friend.waiting || isRace;
  $('duelSaveHelp').textContent = t(isRace ? 'raceLive' : friend.waiting ? 'leaveDuelOff' : 'leaveDuelHelp', { name });
}

/** ¿Merece fanfarria? Ganar el duelo o, sin rival, acertar la mayoría. */
function wonDuel() {
  const { mine, rival } = duelSides();
  return rival ? mine.score > rival.score : state.results.filter(Boolean).length >= 5;
}

function lostDuel() {
  const { mine, rival } = duelSides();
  return Boolean(rival) && mine.score < rival.score;
}

function showScreen(name) {
  const finished = name === 'results' && state.screen === 'game';
  if (finished) books.claim();
  state.screen = name;
  coach.moved();
  if (online.wallet && online.wallet.effect) EffectParty.load(online.wallet.effect).catch(() => {}); // que al ganar no haya que esperarlas
  $('toast').classList.toggle('on-top', ['game', 'mine'].includes(name)); // que no tape las respuestas ni los botones
  render();
  if (finished && wonDuel()) {
    music.ending('victoria');
    celebrate(online.wallet && online.wallet.effect);
  } else if (finished && lostDuel()) music.ending('derrota');
  else music.update();
  if (['home', 'results', 'run', 'shop', 'guards'].includes(name)) missions.refresh();
  if (name === 'home') { pocket.leave(); setTimeout(() => pocket.check(), 1500); }
  stage.top();
  if (['lobby', 'team', 'game'].includes(name) && globe.is(state.category)) globe.prepare();
  if (name !== 'game') { globe.rest(); arena.rest(); }
  if (name === 'lobby' && !state.words) arena.warm();
  if (name !== 'kingdom') kingdom.rest();
  if (name !== 'mini') mini.rest();
}

/* ---------- 8. Reloj ----------
   El plazo lo fija un setTimeout (sigue corriendo con la pestaña oculta);
   el intervalo solo cambia el número y marca el tic-tac.                  */
const clock = {
  deadline: 0, frozenUntil: 0, limit: CONFIG.SECONDS, from: 0, onEnd: null, timeoutId: 0, tickId: 0, nextTick: 0, flames: [],

  /** left: segundos que quedan (menos del límite al volver a un duelo en vivo). */
  start(onEnd, left = CONFIG.SECONDS, limit = CONFIG.SECONDS) {
    this.stop();
    this.limit = limit;
    this.from = left;
    this.onEnd = onEnd;
    this.frozenUntil = 0;
    this.deadline = performance.now() + left * 1000;
    this.nextTick = 5;
    $('timer').classList.remove('stopped');
    this.timeoutId = setTimeout(onEnd, left * 1000);
    this.tickId = setInterval(() => this.draw(), 30);
    this.draw();
    this.burn();
  },

  /** Suma (o devuelve, si es negativo) segundos al reloj en marcha. */
  extend(seconds) {
    this.limit += seconds;
    this.from += seconds;
    this.nextTick = 5;
    this.postpone(seconds);
  },

  /** Detiene el reloj unos segundos (o deshace la pausa, si es negativo). */
  freeze(seconds) {
    this.frozenUntil = Math.max(this.frozenUntil, performance.now()) + seconds * 1000;
    this.postpone(seconds);
  },

  postpone(seconds) {
    clearTimeout(this.timeoutId);
    this.deadline += seconds * 1000;
    this.timeoutId = setTimeout(this.onEnd, Math.max(0, this.deadline - performance.now()));
    this.burn();
  },

  stop() {
    clearTimeout(this.timeoutId);
    $('timer').classList.add('stopped');
    if (!this.tickId) return; // ya estaba parado: la mecha se queda donde se apagó
    clearInterval(this.tickId);
    this.tickId = 0;
    this.burn();
  },

  /** Pone la mecha donde toca y, si el reloj anda, la deja quemándose sola: la mueve la tarjeta gráfica, sin gastar en cada fotograma. */
  burn() {
    const left = this.remaining();
    const timing = { delay: Math.max(0, this.frozenUntil - performance.now()), duration: left * 1000, fill: 'forwards' };
    const places = [(part) => part - 1, (part) => 1 - part, (part) => part - 1]; // el borde, el dibujo de la cuerda y la chispa
    this.flames.forEach((flame) => flame.cancel());
    this.flames = [];
    document.querySelectorAll('.fuse-rope b, .fuse-rope i, .fuse-spark').forEach((el, n) => {
      const at = (part) => `translateX(${(places[n](part) * 100).toFixed(3)}%)`;
      el.style.transform = at(left / this.limit);
      if (this.tickId && left > 0) this.flames.push(el.animate([{ transform: at(left / this.limit) }, { transform: at(0) }], timing));
    });
  },

  get frozen() { return performance.now() < this.frozenUntil; },

  remaining() { return Math.max(0, (this.deadline - Math.max(performance.now(), this.frozenUntil)) / 1000); },

  /** Segundos que lleva la pregunta. */
  elapsed() { return this.from - this.remaining(); },

  draw() {
    const left = this.remaining();
    $('timer').classList.toggle('frozen', this.frozen);
    $('timer').classList.toggle('hurry', left <= CONFIG.HURRY_SECONDS);
    const shown = String(Math.ceil(left));
    if ($('timerNum').textContent !== shown) $('timerNum').textContent = shown;

    if (left > 0 && left <= this.nextTick) {
      const step = left <= 1.5 ? 0.25 : left <= CONFIG.HURRY_SECONDS ? 0.5 : 1;
      this.nextTick = (Math.ceil(left / step) - 1) * step;
      sound.tick(Math.round(left / step) % 2 === 0);
    }
  }
};

/* ---------- 9. Desarrollo del duelo ---------- */
let advanceId = 0;
let rivalId = 0; // cuándo respondió el rival de una partida grabada

/** request: cómo obtener la partida si es un reto entre amigos; si no, se pide una normal. */
/** Busca un rival de nivel parecido. Si no aparece, live.apply llama a playRecorded. */
async function startMatch() {
  if (state.phase === 'loading') return;
  clearTimeout(advanceId);
  clearChallenge();
  if (pocket.on) { pocket.duel(); return; }
  state.matchWait = CONFIG.MATCH_MS * (1 + 0.8 * Math.random());
  state.phase = 'loading';
  render();
  try {
    const { id } = await online.call('find_rival', { p_category: state.category, p_name: state.name });
    await live.enter(id);
  } catch (error) {
    state.phase = 'idle';
    if (error.lost && pocket.open()) { toast(t('offNow')); pocket.duel(); return; }
    showScreen('home');
    toast(t(error.message === 'rate_limit' ? 'rate_limit' : 'startError'));
  }
}

/** Nadie conectado: se juega contra una partida real ya terminada. */
async function playRecorded() {
  const { game } = state;
  let recorded;
  try {
    recorded = await online.call('play_recorded', { p_game: game.id });
  } catch {
    return; // se vuelve a intentar en la siguiente consulta
  }
  if (state.game !== game || recorded.live) return; // canceló o entró un rival
  const { room } = state;
  live.stop();
  startDuel(async () => {
    state.challenge = recorded.rival && { ...recorded.rival, category: state.category, code: null };
    return { ...recorded, alone: !recorded.rival };
  }, 'home', recorded.rival && (async (ms) => { // la cuenta atrás es la de la sala, que presenta al rival
    if (state.screen !== 'lobby') { state.game = null; return false; } // salió mientras se pedía la pregunta
    const intro = { ...room, phase: 'countdown', n: 1, starts_in: ms, rival: { ...recorded.rival, online: true } };
    state.room = intro;
    live.countdown(intro);
    renderLobby();
    await new Promise((resolve) => setTimeout(resolve, ms));
    clearInterval(live.countId);
    if (state.room !== intro) return false;
    state.room = null;
    if (state.screen !== 'lobby') return false;
    showScreen('game');
    return true;
  }));
}

/** Enseña la partida debajo de la cuenta atrás. Da false si el jugador se fue antes de que terminara. */
function countIn(ms, look) {
  const { game } = state;
  const counted = starter.run(ms, look, () => state.game === game && state.screen === 'game');
  showScreen('game');
  return counted;
}

/** request: de dónde sale la partida, si no es una nueva; origin: pantalla a la que se vuelve si falla; count: otra cuenta atrás. */
async function startDuel(request, origin = 'friends', count = null) {
  if (state.phase === 'loading') return;
  clearTimeout(advanceId);
  state.phase = 'loading';
  render();

  let game;
  let first;
  try {
    const code = state.challenge ? state.challenge.code : null;
    game = request ? await request() : await online.call('start_game', { p_category: state.category, p_code: code });
    first = await online.call('next_question', { p_game: game.id }, 1);
  } catch (error) {
    state.phase = 'idle';
    if (request && origin === 'home') state.challenge = null;
    showScreen(request ? origin : 'home');
    toast(t(['rate_limit', 'duel_pending', 'challenge_gone', 'friend_not_found', 'tournament_closed'].includes(error.message) ? error.message : 'startError'));
    if (request) social.poll();
    return;
  }
  // El servidor conoce el puntaje y el nombre reales del retador; los de la URL se pueden manipular
  if (!request && state.challenge && game.rival_score !== null) {
    state.challenge.score = game.rival_score;
    if (game.rival_name) state.challenge.name = game.rival_name;
    state.challenge.avatar = game.rival_avatar;
    state.challenge.frame = game.rival_frame;
    state.challenge.shield = game.rival_shield;
    state.challenge.contact = game.rival_contact;
    Object.assign(state.challenge, game.rival_play);
  }

  state.game = { id: game.id, ranked: game.ranked, saved: game.saved, live: false, shareCode: null, friend: game.friend || '', tournament: game.tournament || '', fighters: Boolean(game.fighters), trying: game.trying || '' };
  resetDuel();
  if (state.challenge && state.challenge.points && !state.challenge.recorded) { // lo que apostó, para que el marcador acabe en su puntaje
    state.challenge.bet_points = state.challenge.score - state.challenge.points.reduce((sum, value) => sum + value, talent.sum(talent.list(state.challenge.skill), 'spared'));
  }
  if (game.hits) Object.assign(state, { results: game.hits, score: game.score, current: game.hits.length, skills: talent.list(game.skill) }); // torneo: sigue donde quedó
  state.round[state.current] = first;
  if (await (count ? count(first.starts_in || 0) : countIn(first.starts_in, starter.duel(game)))) beginQuestion();
}

function resetDuel() {
  missions.dirty = true;
  state.round = [];
  state.current = 0;
  state.score = 0;
  state.stake = 0;     // puntos apostados en la última pregunta
  state.betAsked = false;
  state.betPoints = 0; // lo que se ganó o perdió con ellos
  state.results = [];
  state.used = {};
  state.skills = [];
  state.earned = { coins: 0, silver: 0 };
  ranks.isNew = ranks.newLevel = false;
  state.outcome = null;
  state.copyFallback = false;
}

/** shift: milisegundos de más (Pergamino del Tiempo) o de menos («Prisa» del rival). */
function questionSeconds() {
  const { es, shift = 0, globe: isGlobe } = state.round[state.current];
  return (es.bank ? CONFIG.WORD_SECONDS : isGlobe ? globe.SECONDS : CONFIG.SECONDS) + shift / 1000;
}

function beginQuestion(left = questionSeconds(), limit = questionSeconds()) {
  state.phase = 'question';
  state.outcome = null;
  clearTimeout(rivalId);
  state.rivalDone = false;
  if (state.challenge && state.challenge.times) {
    rivalId = setTimeout(() => { state.rivalDone = true; if (state.phase === 'question') renderRival(); }, state.challenge.times[state.current]);
  }
  renderGame();
  $('questionText').focus({ preventScroll: true });
  clock.start(() => finishQuestion(null), left, limit);
  const round = state.round[state.current];
  words.watch(round);
  music.update();
  $('timer').classList.toggle('rushed', Boolean(round.rushed_by) && !round.shielded);
  if (round.rushed_by) {
    sound.tick(true);
    if (said(round).hint) toast(rushText(round)); // la pista ocupa el sitio del aviso
  }
}

function answer(position) {
  const { removed, firstChoice, revealing, revealed, marked } = state.round[state.current] || {};
  if (coach.step || state.phase !== 'question' || firstChoice === position || (removed && removed.includes(position))) return;
  if ((revealing || Number.isInteger(revealed)) && position !== revealed) return; // no se puede desperdiciar «Respuesta correcta»
  if (state.round[state.current].isSwapping) return; // está llegando la pregunta que pidió Baltasar
  if (clock.remaining() > 0 && talent.marks(position)) return; // Macario marca dos
  finishQuestion(clock.remaining() > 0 ? (Number.isInteger(marked) ? marked : position) : null);
}

let powerRequest = Promise.resolve();

/** ¿Es la pregunta de todo o nada? Ahí no vale «Respuesta»: sería ganar la apuesta sin riesgo. */
function inBetRound() {
  const { room } = state;
  return state.current + 1 === gameLength(state.category) && !state.game.tutorial && !state.game.siege && Boolean(state.betAsked || (room && !room.players));
}

/** Hay un rival al que apurar: en una sala o de una partida grabada. */
function hasRival() {
  const { room, challenge, game } = state;
  if (!online.wallet || !game || game.run || game.siege || game.tournament || game.tutorial) return false;
  if (!room) return Boolean(challenge && challenge.recorded);
  return room.players ? room.players.some((p) => (room.melee ? !p.me : p.team !== room.me.team)) : Boolean(room.rival);
}

/** Los comodines son dibujos: su nombre y lo que hacen salen al dejar el dedo encima, o al pasar el ratón. */
const powerTip = {
  timer: 0,
  held: false, // se dejó el dedo: al levantarlo no se usa

  show(button) {
    const tip = $('powerTip');
    const [name, detail] = button.id === 'talent' ? talent.tip() : TEXT[state.lang].items[button.dataset.power || button.dataset.realmPower];
    tip.children[0].textContent = name;
    tip.children[1].textContent = detail;
    tip.hidden = false;
    const at = button.getBoundingClientRect();
    const { offsetWidth: wide, offsetHeight: high } = tip;
    const within = (value, size, max) => Math.max(8, Math.min(value, max - size - 8));
    const above = at.top - high - 10;
    const side = at.left - wide - 10; // sin sitio encima ni debajo, a su izquierda
    const [left, top] = above >= 8 ? [at.left + at.width / 2 - wide / 2, above]
      : side >= 8 ? [side, at.top + at.height / 2 - high / 2] : [at.left + at.width / 2 - wide / 2, at.bottom + 10];
    tip.style.left = within(left, wide, stage.width) + 'px';
    tip.style.top = within(top, high, stage.height) + 'px';
  },

  hide(wait = 0) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { $('powerTip').hidden = true; }, wait);
  },

  init() {
    document.querySelectorAll('.power, .realm-power, #talent').forEach((button) => {
      const isMouse = (event) => event.pointerType === 'mouse';
      let isOver = false; // con ratón hace falta moverlo: el comodín puede aparecer debajo
      const later = (ms, held) => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => { this.held = held; this.show(button); }, ms);
      };
      if (button.id !== 'talent') button.querySelector('img').src = artUrl('power_' + (button.dataset.power || button.dataset.realmPower));
      button.addEventListener('pointerdown', (event) => { this.held = false; if (!isMouse(event)) later(350, true); });
      button.addEventListener('pointermove', (event) => { if (isMouse(event) && !isOver) { isOver = true; later(250, false); } });
      button.addEventListener('pointerleave', (event) => { if (isMouse(event)) { isOver = false; this.hide(); } });
      button.addEventListener('pointerup', (event) => { if (!isMouse(event)) this.hide(this.held ? 1600 : 0); });
      button.addEventListener('pointercancel', () => this.hide(this.held ? 1600 : 0));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
      button.addEventListener('click', (event) => {
        if (!this.held) { this.hide(); return; }
        this.held = false;
        event.stopImmediatePropagation();
      }, true);
    });
  }
};

const GLOBE_POWERS = ['time', 'rush', 'answer']; // los que valen en el planeta
const SIEGE_POWERS = ['half', 'hint', 'letter']; // los que valen fuera de los duelos: en las láminas de la Biblioteca, solo los de palabras

/** En Trivia mandan las habilidades de los gladiadores: los comodines valen en «Pergamino Roto» y en Conquista, que tiene los suyos. */
function powersHere(round) {
  const { game } = state;
  if (pocket.hosts(game) || (game.run && !round.es.bank)) return false;
  return CONFIG.TRIVIA_POWERS || Boolean(round.es.bank && (!game.siege || game.siege.kind === 'page'));
}

function canUsePower(kind) {
  if (state.game.tutorial) return kind === 'hint' && state.game.words && !state.game.realm && state.current === 1 && state.phase === 'question' && !state.used[kind];
  const round = state.round[state.current];
  const isWord = Boolean(round.es.bank);
  if (!powersHere(round)) return false;
  if (state.game.siege && !SIEGE_POWERS.includes(kind)) return false;
  if (state.game.run && !(isWord && ['hint', 'letter'].includes(kind))) return false;
  if (round.globe && !GLOBE_POWERS.includes(kind)) return false;
  if ((isWord ? ['half', 'chance'] : ['hint', 'letter']).includes(kind)) return false;
  if (state.phase !== 'question' || state.used[kind]) return false;
  if (kind === 'letter' && words.gaps(said(round).shown) < 2) return false; // la última la pone el jugador
  if (kind === 'hint' && said(round).hint) return false; // ya la enseñó el vidente
  if (kind === 'rush' && (!hasRival() || state.current + 1 === gameLength(state.category))) return false;
  if (online.wallet ? !online.wallet.powers[kind] : kind === 'answer') return false;
  if (kind === 'answer' && inBetRound()) return false;
  if (round.revealing || round.word || round.place || Number.isInteger(round.revealed)) return false; // con la respuesta a la vista, otro comodín se desperdiciaría
  // Juntos en la misma pregunta asegurarían el acierto
  return !((kind === 'half' && round.secondChance) || (kind === 'chance' && (round.removed || round.halving)));
}

/** Usa un comodín en la pregunta actual. */
function usePower(kind) {
  if (!canUsePower(kind)) {
    const round = state.round[state.current];
    const isOn = { half: round.removed, time: round.extraTime, chance: round.secondChance, answer: round.revealing,
      hint: said(round).hint, letter: round.lettered, rush: round.rushing }[kind];
    if (state.phase === 'question' && kind === 'rush' && !state.used.rush && state.current + 1 === gameLength(state.category)) toast(t('rushLast'));
    else if (state.phase === 'question' && !state.game.tutorial && state.used[kind] && !isOn) toast(t('powerupUsed'));
    else if (state.phase === 'question' && kind === 'answer' && !state.used.answer && inBetRound()) toast(t('betNoAnswer'));
    else if (state.phase === 'question' && kind === 'letter' && !state.used.letter && words.gaps(said(round).shown) < 2) toast(t('wordLast'));
    if (!state.game.tutorial && state.phase === 'question' && !state.used[kind] && online.wallet && !online.wallet.powers[kind]) toast(t('no_powerups'));
    return;
  }
  if (state.game.tutorial) { tutorial.power(kind); return; }
  const round = state.round[state.current];
  const n = state.current + 1;
  const { wallet } = online;
  state.used[kind] = true;
  if (wallet) wallet.powers[kind]--;
  // El efecto se ve al instante; las respuestas tachadas las decide el servidor
  clock.freeze(CONFIG.FREEZE_SECONDS);
  if (kind === 'half') round.halving = true;
  if (kind === 'time') { round.extraTime = true; clock.extend(CONFIG.EXTRA_SECONDS); }
  if (kind === 'chance') round.secondChance = true;
  if (kind === 'answer') round.revealing = true;
  if (kind === 'rush') round.rushing = true;
  const { shown } = said(round);
  const place = kind === 'letter' && { p_at: (words.next(round) < 0 ? shown.indexOf('_') : words.next(round)) + 1 };
  if (kind === 'letter') round.lettered = true;
  renderGame();
  const request = (state.game.siege ? online.call('siege_power', { p_id: state.game.id, p_n: n, p_kind: kind, ...place }, 1)
    : state.game.run ? online.call('use_run_power', { p_run: state.game.run.id, p_n: n, p_kind: kind, ...place }, 1)
    : online.call('use_powerup', { p_game: state.game.id, p_n: n, p_kind: kind, ...place }, 1)).then((result) => {
    if (result.question) words.receive(round, result.question);
    if (kind === 'rush') rushed(result.rush, n);
    if (kind === 'half') round.removed = result.removed;
    if (kind === 'answer') {
      round.word = result.word;
      round.revealed = result.revealed;
      if (result.place) round.place = result.place;
      if (!round.word && !round.place) optionButtons[round.revealed].button.scrollIntoView({ block: 'nearest' });
      // Se ve cuál es mientras el reloj sigue detenido y se marca sola; con el tiempo casi agotado, al momento
      const pause = Math.max(clock.remaining() > 1.5 ? 900 : 0, Math.min(CONFIG.REVEAL_MS, clock.frozenUntil - performance.now() - 200));
      setTimeout(() => {
        if (state.round[state.current] !== round) return;
        if (round.word) finishQuestion(null, said(round.word));
        else if (round.place) finishQuestion(null, round.place.at.join(','));
        else answer(round.revealed);
      }, pause);
    }
  }, (error) => {
    state.used[kind] = false;
    if (error.message === 'no_powerups') online.loadShop().catch(() => {}); // gastado en otro dispositivo
    else if (wallet) wallet.powers[kind]++;
    if (state.phase === 'question' && state.current + 1 === n) {
      clock.freeze(-CONFIG.FREEZE_SECONDS);
      if (kind === 'time') clock.extend(-CONFIG.EXTRA_SECONDS);
    }
    if (kind === 'half') round.halving = false;
    if (kind === 'time') round.extraTime = false;
    if (kind === 'chance') round.secondChance = false;
    if (kind === 'answer') round.revealing = false;
    if (kind === 'letter') round.lettered = false;
    if (kind === 'rush') round.rushing = false;
    toast(t(error.message === 'no_powerups' ? 'no_powerups' : 'powerError'));
  }).then(() => { if (state.screen === 'game') renderGame(); });
  powerRequest = Promise.all([powerRequest, request]);
}

/** El servidor ya le quitó tiempo al rival, para la pregunta que sigue a la n. */
function rushed({ name, blocked, rival, seconds }, n) {
  if (blocked) {
    if (online.wallet) online.wallet.powers.rush++;
    toast(t('rushBlocked', { name }));
    return;
  }
  const isWord = Boolean(state.round[n - 1] && state.round[n - 1].es.bank);
  const { challenge } = state;
  if (rival && challenge) {
    Object.assign(challenge, rival);
    challenge.times[n] = Math.min(challenge.times[n], 1000 * (isWord ? CONFIG.WORD_SECONDS - CONFIG.RUSH_WORD_SECONDS : CONFIG.SECONDS - CONFIG.RUSH_SECONDS));
  }
  toast(t('rushSent', { name: name || (challenge && challenge.name), n: seconds || CONFIG[isWord ? 'RUSH_WORD_SECONDS' : 'RUSH_SECONDS'] }));
}

/* ---------- Pergamino Roto ----------
   La respuesta se escribe con fichas de letras. En cada idioma, la pregunta trae la palabra
   (shown), con «_» en lo que falta, y las fichas (bank).
   round.put: letras puestas, [{ cell, tile }] por idioma. round.word: la solución, al terminar. */
/* Temas marcados en el inicio. Con «Unir 2 temas» se pueden marcar dos: el tercero sustituye al más antiguo. */
const themes = {
  joining: false,
  picked: ['general'], // el último, al final

  get inputs() { return [...document.querySelectorAll('input[name="category"]')]; },

  pick(values) {
    this.picked = this.joining ? values : values.slice(-1);
    this.inputs.forEach((input) => { input.type = this.joining ? 'checkbox' : 'radio'; });
    this.inputs.forEach((input) => { input.checked = this.picked.includes(input.value); });
  },

  join(on) {
    this.joining = on;
    this.pick(this.picked);
  },

  toggle({ value, checked }) {
    const rest = this.picked.filter((id) => id !== value && id !== 'all');
    if (checked) this.pick(value === 'all' ? [value] : [...rest, value].slice(-2));
    else this.pick(rest.length ? rest : [value]); // siempre queda uno
  },

  render() {
    $('pairHelp').textContent = this.joining && this.picked.length === 2 ? categoryName(chosenCategory()).split(' · ').pop() : t(this.joining ? 'pairPick' : 'pairHelp', { n: CONFIG.QUESTIONS_PER_PAIR });
  }
};

/* Inicio: el menú principal tiene un cuadro por modalidad. Trivia y Pergamino Roto se abren ahí mismo. */
const menu = {
  /** name: 'trivia', 'words' o '' (menú principal). */
  set(name) {
    const wasWords = state.words;
    state.menu = name;
    if (state.words !== wasWords) words.swap(state.words);
  },

  open(name) {
    const from = state.menu;
    this.set(name);
    render();
    music.update();
    stage.top();
    $(name ? 'menuTitle' : from === 'words' ? 'wordsOpen' : 'triviaOpen').focus({ preventScroll: true });
    const left = () => state.screen !== 'home' || state.menu !== name;
    if (name === 'words') lessons.teach('words', () => tutorial.startWords(), left);
    if (name === 'trivia') lessons.teach('intro', openIntro, left);
    if (!name) pocket.leave();
  },

  /** En el inicio, sin nada más en pantalla: primero la presentación del juego y luego dónde está cada cosa. */
  async tour() {
    if (pocket.on) return;
    const idle = () => state.screen === 'home' && !state.menu && !state.challenge && !state.invite && state.phase !== 'loading';
    if (!loading.done || online.status === 'loading' || state.linking || (online.user && !online.nickname) || !idle() || coach.step || online.gifts.length || store.get('room') || document.querySelector('dialog[open]')) return;
    if (online.status === 'ready' && !missions.asked) return; // un paso las señala; al llegar se dibuja otra vez
    if (lessons.ready && !lessons.seen('intro')) { openIntro(); return; }
    if (!online.nickname) return;
    await lessons.teach('menu', async () => {
      lessons.learn('menu');
      const gone = coach.begin(() => !idle());
      await null; // que el menú termine de dibujarse
      await coach.say('tutMenu', '#triviaOpen');
      if (gone()) return;
      await coach.say('tutMenuStory', '#storyOpen');
      if (gone()) return;
      await coach.say('tutMenuFair', '#fairOpen');
      if (gone()) return;
      if (quests.list.length) await coach.say('tutMenuQuests', '.home-form [data-missions]:not([hidden])');
      if (gone()) return;
      await coach.say('tutMenuFriends', '#friendsNav');
      if (gone()) return;
      await coach.say('tutMenuInbox', '#inboxNav');
      if (gone()) return;
      await coach.say('tutMenuCode', '#triviaOpen', { next: 'tutMenuGo', last: true });
      stage.top();
    }, () => !idle());
    if (idle() && !coach.step && !document.querySelector('dialog[open]')) quests.greet();
  }
};

/** Qué tutoriales ya vio o saltó el jugador. Se guarda en su cuenta, para que no se repitan en otro aparato.
    Al añadir algo a un tutorial, se pone en él y también aquí: a quien ya lo vio solo se le enseña lo nuevo.
    «quest» no es un tutorial: qué guardianes de las misiones se le han presentado, un bit por cada uno (quests.greet). */
const lessons = {
  NEWS: { intro: [], menu: [['tutMenuFriends', '#friendsNav', { next: 'tutMenuGo' }], ['tutMenuStory', '#storyOpen', { next: 'tutMenuGo' }], ['tutMenuPowers', '#shopNav', { next: 'tutMenuGo' }], ['tutMenuGlobe', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuFair', '#fairOpen', { next: 'tutMenuGo' }], ['tutMenuMine', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuInbox', '#inboxNav', { next: 'tutMenuGo' }], ['tutMenuArena', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuTalent', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuBooks', '#wordsOpen', { next: 'tutMenuGo' }], ['tutMenuThemes', '#triviaOpen', { next: 'tutMenuGo' }], [window.ParchmentNear ? 'tutMenuNear' : 'tutMenuOffline', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuKinds', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuBare', '#triviaOpen', { next: 'tutMenuGo' }], ['tutMenuQuests', '.home-form [data-missions]:not([hidden])', { next: 'tutMenuGo' }]], fair: [], mine: [], memory: [], ropes: [], paths: [], words: [['tutWordsBooks', '#booksOpen', { next: 'tutMenuGo' }]], library: [], page: [], offline: [], near: [], realm: [['tutRealmCamp', '#campaignOpen', { next: 'tutMenuGo' }]], campaign: [['tutCamp5', '.camp-node', { next: 'tutMenuGo' }]], city: [['tutCityLands', '#cityLand', { next: 'tutMenuGo' }], ['tutCityMoat', '#cityBuild', { next: 'tutMenuGo' }], ['tutCityGold', '#cityBuild', { next: 'tutMenuGo' }], ['tutCityRoads', '#cityBuild', { next: 'tutMenuGo' }], ['tutCityCollect', '#cityCollect', { next: 'tutMenuGo' }]], story: [['tutStoryPrize', '#storyCount', { next: 'tutMenuGo' }]], quest: [] }, // lo añadido, por orden: [clave del texto, qué señala, opciones de coach.say]
  here: {}, // los de esta visita, aunque el navegador no deje guardar nada

  key: (name) => (name === 'intro' ? name : 'tut-' + name),
  /** El último paso del menú habla de los guardianes de las misiones: espera a que salga el primero (private.next_guardians). */
  news(name) { return this.NEWS[name].filter(([key]) => key !== 'tutMenuQuests' || quests.list.length); },
  latest(name) { return 1 + this.news(name).length; },
  local(name) { return Math.max(this.here[name] || 0, Number(store.get(this.key(name))) || 0); },
  account(name) { return (online.wallet && online.wallet.lessons && online.wallet.lessons[name]) || 0; },
  /** Versión que vio; 0: ninguna. */
  seen(name) { return Math.max(this.local(name), this.account(name)); },
  /** Sin entrar, o si no se pudo leer la cuenta, no se sabe si ya lo vio: no se enseña nada. */
  get ready() { return Boolean(online.wallet) || (CONFIG.GUESTS && !online.user); },

  learn(name, version = this.latest(name)) {
    if (this.seen(name) >= version) return;
    this.here[name] = version;
    store.set(this.key(name), String(version));
    this.send({ [name]: version });
  },

  /** Lleva a la cuenta lo que se vio en este aparato antes de entrar, o lo que no se pudo enviar. */
  sync() {
    const ahead = Object.keys(this.NEWS).filter((name) => this.local(name) > this.account(name));
    if (ahead.length) this.send(Object.fromEntries(ahead.map((name) => [name, this.local(name)])));
  },

  send(seen) { if (online.wallet) online.call('learn', { p_lessons: seen }, 1).catch(() => {}); },

  /** full: el tutorial entero, que lo da por visto al empezar. left: si el jugador ya se fue de donde se enseña. */
  async teach(name, full, left) {
    const seen = this.seen(name);
    if (!this.ready || coach.step || seen >= this.latest(name)) return;
    if (!seen) return full();
    const news = this.news(name).slice(seen - 1);
    this.learn(name);
    const gone = coach.begin(left);
    await null; // que la pantalla termine de dibujarse
    for (const [i, [key, target, options]] of news.entries()) {
      await coach.say(key, target, { last: i === news.length - 1, ...options });
      if (gone()) return;
    }
    stage.top();
  }
};

const words = {
  passing: null, // pregunta en la que ya se tocó una vez «Pasar»

  all: categoryPlate('all', 'more'),
  other: ['all'], // lo elegido en la otra modalidad: cada una recuerda lo suyo

  /** Al entrar en esta modalidad o salir de ella, cambia los temas del selector. */
  swap(isOpen) {
    const chosen = themes.picked;
    if (isOpen) $('themes').prepend(this.all);
    themes.pick(this.other);
    if (!isOpen) this.all.remove();
    this.other = chosen;
  },

  gaps(text) { return text.split('_').length - 1; },

  /** Pregunta en la que se pueden mover letras ahora mismo. */
  playing() {
    const round = state.round[state.current];
    return state.screen === 'game' && state.phase === 'question' && round && round.es.bank && !round.word && !round.revealing ? round : null;
  },

  /** Letras puestas y fichas que ya no sirven porque su letra apareció sola. */
  layout(round) {
    const { shown, bank } = said(round);
    round.put = round.put || {};
    const put = (round.put[tongue(round)] || []).filter(({ cell }) => shown[cell] === '_');
    const spent = [];
    [...shown].forEach((letter, cell) => {
      if (letter === '_') return;
      const same = [...bank].map((_, tile) => tile).filter((tile) => bank[tile] === letter && !spent.includes(tile));
      const idle = same.filter((tile) => !put.some((move) => move.tile === tile));
      const tile = idle.length ? idle[0] : same[same.length - 1]; // si estaba en otra casilla, sobra
      spent.push(tile);
      if (!idle.length) put.splice(put.findIndex((move) => move.tile === tile), 1);
    });
    round.put[tongue(round)] = put;
    return { put, spent };
  },

  /** Casillas como las ve el jugador; '' en las vacías. */
  letters(round) {
    const { shown, bank } = said(round);
    const { put } = this.layout(round);
    return [...shown].map((letter, cell) => {
      const move = put.find((item) => item.cell === cell);
      return letter !== '_' ? letter : move ? bank[move.tile] : '';
    });
  },

  /** Primera casilla vacía. */
  next(round) { return this.letters(round).indexOf(''); },

  place(tile) {
    const round = this.playing();
    if (!round || tile < 0) return;
    const { put, spent } = this.layout(round);
    const cell = this.next(round);
    if (cell < 0 || spent.includes(tile) || put.some((move) => move.tile === tile)) return;
    round.put[tongue(round)] = [...put, { cell, tile }];
    round.missed = false;
    this.changed(round);
  },

  /** Letra escrita con el teclado. */
  type(key) {
    const round = this.playing();
    if (!round) return;
    const letter = key === 'Ñ' || said(round).bank.includes(key) ? key : key.normalize('NFD')[0];
    const { put, spent } = this.layout(round);
    const tile = [...said(round).bank].findIndex((item, i) => item === letter && !spent.includes(i) && !put.some((move) => move.tile === i));
    if (tile < 0) return;
    sound.unlock();
    sound.click();
    this.place(tile);
  },

  /** Quita la letra de una casilla o, sin decir cuál, la última que se puso. */
  remove(cell) {
    const round = this.playing();
    if (!round) return;
    const { put } = this.layout(round);
    const i = cell === undefined ? put.length - 1 : put.findIndex((move) => move.cell === cell);
    if (i < 0) return;
    round.put[tongue(round)] = put.filter((_, k) => k !== i);
    round.missed = false;
    renderGame();
  },

  /** La palabra se envía sola en cuanto está completa. */
  changed(round) {
    renderGame();
    const text = this.letters(round).join('');
    if (this.playing() !== round || text.length < said(round).shown.length || text === round.tried) return;
    round.tried = text;
    finishQuestion(null, text);
  },

  /** Vuelve a dejar escribir después de un envío. wrong: no era esa palabra; si no, falló la conexión. */
  again(wrong) {
    const round = state.round[state.current];
    round.missed = wrong;
    state.phase = 'question';
    state.outcome = null;
    if (wrong) sound.error();
    else { // al volver a poner la última letra se envía otra vez
      round.tried = '';
      this.remove();
    }
    if (clock.remaining() > 0) this.changed(round); else finishQuestion(null); // pudo aparecer una letra mientras tanto
  },

  /** Deja la palabra sin completar. Se pide un segundo toque para no hacerlo por error. */
  pass() {
    const round = this.playing();
    if (!round) return;
    if (this.passing === round) {
      this.passing = null;
      finishQuestion(null, '');
      return;
    }
    this.passing = round;
    setTimeout(() => { if (this.passing === round) { this.passing = null; if (state.screen === 'game') renderGame(); } }, 3000);
    renderGame();
  },

  /** Letras y pistas nuevas que manda el servidor. */
  receive(round, question) {
    let fresh = false;
    for (const lang of Object.keys(TEXT)) {
      if (!question[lang] || !round[lang]) continue;
      if (question[lang].hint) round[lang].hint = question[lang].hint;
      if (this.gaps(question[lang].shown) >= this.gaps(round[lang].shown)) continue; // una respuesta atrasada no las borra
      round[lang].shown = question[lang].shown;
      fresh = fresh || lang === tongue(round);
    }
    if (!fresh || state.screen !== 'game' || state.round[state.current] !== round || !['question', 'checking'].includes(state.phase)) return;
    sound.tone(1175, { length: 0.3, volume: 0.16 });
    this.changed(round);
  },

  /** Pide las letras que aparecen con el tiempo. En las salas en vivo llegan solas. */
  watch(round) {
    const { game } = state;
    if (!round.es.bank || (game.live && !game.run)) return;
    const n = state.current + 1;
    let next = 10.3; // las fija private.blanks en supabase/schema.sql: a los 10 segundos y cada 4
    let busy = false;
    const id = setInterval(async () => {
      if (state.game !== game || state.round[state.current] !== round || !['question', 'checking'].includes(state.phase)) { clearInterval(id); return; }
      if (busy || clock.elapsed() < next) return;
      busy = true;
      try {
        this.receive(round, game.tutorial ? tutorial.drip(round) : await online.call('word_letters', { p_id: game.run ? game.run.id : game.id, p_n: n }));
        next += 4;
      } catch { next += 1; }
      busy = false;
    }, 250);
  },

  draw(round) {
    const { shown, bank } = said(round);
    const { put, spent } = this.layout(round);
    const letters = round.word ? [...said(round.word).toUpperCase()] : this.letters(round);
    const next = round.word ? -1 : letters.indexOf('');
    const fill = (list, count, className) => { // sin rehacer los botones: la sala en vivo pinta cada segundo
      while (list.children.length > count) list.lastChild.remove();
      while (list.children.length < count) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        list.append(button);
      }
      return [...list.children];
    };
    fill($('cells'), shown.length, 'cell').forEach((cell, i) => {
      cell.textContent = letters[i];
      cell.tabIndex = -1;
      cell.className = 'cell' + (shown[i] !== '_' ? ' is-back' : letters[i] ? ' is-mine' : ' is-gap') + (i === next ? ' is-next' : '');
    });
    const { type } = (state.phase === 'answered' && state.outcome) || {};
    $('cells').className = 'cells' + (type ? (type === 'good' ? ' good' : ' bad') : round.word ? ' given' : round.missed ? ' missed' : '');
    $('cells').setAttribute('aria-label', t('wordLabel', { word: letters.map((letter) => letter || t('wordGap')).join(', ') }));

    const active = Boolean(this.playing());
    $('tiles').classList.toggle('many', bank.length > 10);
    fill($('tiles'), bank.length, 'tile').forEach((tile, i) => {
      const used = spent.includes(i) || put.some((move) => move.tile === i);
      tile.textContent = bank[i];
      tile.classList.toggle('is-used', used);
      tile.setAttribute('aria-disabled', String(used || !active));
    });
    $('wordUndo').disabled = !active || !put.length;
    $('wordPass').disabled = !active;
    $('wordPass').hidden = Boolean(state.game.run && state.game.run.mode === 'survival'); // allí sería rendirse
    $('wordPass').textContent = t(this.passing === round ? 'wordPassSure' : 'wordPass');
  }
};

// ---------- Modos en solitario ----------

const GOALS = [[5, 10], [10, 20], [15, 30], [20, 50], [30, 100]]; // aciertos y oro; las mismas metas que private.goal_prize
const GRAND = [100, 500, 'diamonds']; // el premio mayor, una sola vez: private.grand_prize

/** Próximo premio de Supervivencia, solo para quien tiene cuenta. */
function renderGoal(el, text) {
  const { run } = state.game;
  const next = run && run.mode === 'survival' && online.wallet && !(pocket.on && pocket.isFull()) && [...GOALS, ...(run.grand ? [GRAND] : [])].find(([hits]) => hits > state.score);
  el.hidden = !next;
  if (next) el.replaceChildren(t(text, { n: text === 'goalLeft' ? next[0] - state.score : next[0], goal: next[0] }), money(next[2] || 'coins', next[1]));
}

const solo = {
  /** Mejor marca conocida: la de la cuenta o, sin cuenta, la de este dispositivo. */
  best(key, saved) {
    return online.user ? saved : Number(store.get('best-' + key)) || 0;
  },

  key(mode, isWords) { return mode + (isWords ? '_words' : ''); },

  /** Explica las reglas y empieza si el jugador quiere. */
  open(mode) {
    const dialog = $('modeDialog');
    const show = (best) => { $('modeBest').textContent = best ? t('myRecord', { n: best }) : t('noRecord'); };
    const isWords = state.words;
    const key = this.key(mode, isWords);
    $('modeTitle').textContent = t(mode);
    $('modeRules').textContent = t(mode + (isWords ? 'Words' : 'Rules'));
    $('modeCoins').textContent = t(isWords ? 'wordsCoins' : 'modeCoins') + (pocket.on ? ' ' + t('offSolo', RULES.MOST) : '');
    $('modeGoals').hidden = mode !== 'survival';
    $('modeFriends').hidden = pocket.on;
    $('modeFriendsHelp').hidden = pocket.on;
    $('goalList').replaceChildren(...[...GOALS, ...(pocket.on ? [] : [GRAND])].map(([hits, n, currency]) => {
      const item = document.createElement('li');
      const goal = document.createElement('strong');
      goal.textContent = hits;
      item.append(goal, money(currency || 'coins', n));
      if (currency) {
        const note = document.createElement('small');
        note.textContent = t('grandNote');
        item.className = 'grand';
        item.append(note);
      }
      return item;
    }));
    if (online.user) {
      $('modeBest').textContent = '…';
      online.call('get_records', {}, 1).then((records) => {
        show(records[key]);
        if (!pocket.on && Math.max(records.survival, records.survival_words) >= GRAND[0]) $('goalList').querySelector('small').textContent = t('grandDone');
      }, () => { $('modeBest').textContent = ''; });
    } else show(this.best(key));
    dialog.returnValue = '';
    dialog.showModal();
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'go') this.start(mode, isWords);
      else if (dialog.returnValue === 'friends') play({ isLive: true, isTeam: true, isMelee: true, category: key });
    }, { once: true });
  },

  async start(mode, isWords) {
    if (state.phase === 'loading') return;
    clearTimeout(advanceId);
    state.phase = 'loading';
    render();
    let data;
    try {
      data = await online.call('start_run', { p_mode: mode, p_words: isWords });
    } catch (error) {
      state.phase = 'idle';
      if (error.lost && !pocket.on && pocket.open()) { toast(t('offNow')); this.start(mode, isWords); return; }
      showScreen('home');
      toast(t(error.message === 'rate_limit' ? 'rate_limit' : 'startError'));
      return;
    }
    clearChallenge();
    state.room = null;
    state.game = { id: data.id, live: false, run: { id: data.id, mode, words: isWords, best: this.best(this.key(mode, isWords), data.best), left: data.left, grand: data.grand } };
    resetDuel();
    state.round = [data.question];
    if (await countIn(data.starts_in, starter.solo(state.game.run))) this.ask();
  },

  ask() {
    const left = state.game.run.left / 1000;
    beginQuestion(left, state.game.run.mode === 'sprint' ? Math.max(60, left) : left);
  },

  async check(game, position, elapsed, text) {
    const { run } = game;
    const { current } = state;
    let result;
    try {
      result = await online.call('answer_run', { p_run: run.id, p_n: current + 1, p_choice: position, p_elapsed_ms: elapsed, ...(run.words && { p_text: text }) }, 2);
    } catch {
      if (state.game === game && !game.live) abortDuel();
      else if (state.game === game) race.resume();
      return;
    }
    if (result.retry) {
      if (state.game === game) words.again(true);
      return;
    }
    const { hit, question } = result;
    const key = this.key(run.mode, run.words);
    if (!online.user && result.score > this.best(key)) store.set('best-' + key, String(result.score));
    if (state.game !== game) return; // salió de la partida
    clock.stop();
    state.score = result.score;
    state.results.push(hit);
    if (online.wallet && result.coins > state.earned.coins) {
      online.wallet.coins += result.coins - state.earned.coins;
      state.earned.coins = result.coins;
    }
    if (result.silver) earnSilver(result.silver - state.earned.silver);
    if (online.wallet && result.gems) {
      online.wallet.diamonds += result.gems;
      state.earned.diamonds = result.gems;
      run.grand = 0;
    }
    run.left = result.left;
    showOutcome({ ...result, points: hit ? 1 : 0 }, position);
    const sprint = run.mode === 'sprint';
    if (sprint && !result.timed_out) {
      const change = $('timeChange');
      change.className = 'time-change';
      void change.offsetWidth; // vuelve a empezar la animación
      change.textContent = hit ? (run.words ? '+8' : '+2') : '−3';
      change.classList.add(hit ? 'good' : 'bad');
    }
    advanceId = setTimeout(() => {
      if (question) {
        state.round.push(question);
        state.current++;
        this.ask();
        return;
      }
      run.all = result.left > 0;
      run.over = true;
      state.phase = 'idle';
      showScreen('run');
      $('runTitle').focus({ preventScroll: true });
      if (game.live) { race.close(); live.poll(); return; }
      if (state.score > run.best) {
        music.ending('victoria');
        celebrate(online.wallet && online.wallet.effect);
      } else if (run.mode === 'survival' && !run.all) music.ending('derrota');
    }, question ? (sprint ? 800 : 1300) : CONFIG.FEEDBACK_MS); // las mismas pausas que en supabase/schema.sql
  }
};

/** Nombre del modo, con el apartado si es de palabras. */
function runName(run) { return categoryName(solo.key(run.mode, run.words)); }

function renderRun() {
  const { run } = state.game || {};
  if (!run) return; // ya se está preparando otra
  const record = state.score > run.best;
  $('runSeal').textContent = state.score;
  $('runMode').textContent = runName(run);
  $('runTitle').textContent = t(run.all ? 'runAll' : record ? 'newRecord' : 'runOver');
  $('runScore').textContent = state.score;
  $('runUnit').textContent = t(state.score === 1 ? 'runHit' : 'runHits');
  $('runBest').textContent = record ? t(run.best ? 'oldRecord' : 'firstRecord', { n: run.best }) : run.best ? t('myRecord', { n: run.best }) : t('noRecord');
  renderEarned($('runEarned'));
  renderGoal($('runGoal'), 'goalLeft');
  renderRace();
  $('runShare').href = 'https://wa.me/?text=' + encodeURIComponent(t('shareRun', { n: state.score + ' ' + t(state.score === 1 ? 'runHit' : 'runHits'), mode: runName(run) }) + '\n' + pageUrl());
}

/** Con amigos: quién va ganando o, cuando todos terminan, quién ganó. */
function renderRace() {
  const { live: isLive, run } = state.game;
  const room = isLive && state.room;
  const finished = Boolean(room) && room.phase === 'finished';
  $('raceBox').hidden = !room;
  $('runShare').hidden = Boolean(room) || pocket.hosts(state.game);
  $('runWait').hidden = !finished || room.me.host;
  $('runWait').textContent = t('teamAgainWait');
  $('runAgain').hidden = Boolean(room) && !(finished && room.me.host);
  $('runAgain').textContent = t(room ? 'teamAgain' : 'again');
  if (!room) return;
  const table = standings();
  const own = table.find((p) => p.me);
  const points = online.user && state.score ? t('racePoints', { n: state.score * racePoints(run.words) }) : '';
  $('raceTitle').textContent = !finished ? t('raceWait') : table[1] && table[1].place === 1 ? t('meleeTie') : t('meleeWin', { name: table[0].name });
  $('raceDetail').textContent = [finished && t('meleeDetail', { n: own.place, total: table.length }), points].filter(Boolean).join(' ');
  renderTeamTable($('raceTable'), table);
}

/** position: opción elegida (0-3), o null si se agotó el tiempo. text: lo mismo con palabras; vacío si pasa. */
async function finishQuestion(position, text = null) {
  if (state.phase !== 'question') return;
  const { marked, also } = state.round[state.current];
  const isLast = position === null && Number.isInteger(marked); // se acabó el tiempo con una ya marcada: vale esa
  if (isLast) position = marked;
  const left = isLast ? 0.05 : clock.remaining();
  const elapsed = Math.round((clock.limit - left) * 1000);
  const { game, current } = state;
  const isWord = Boolean(state.round[current].es.bank);
  const isGlobe = Boolean(state.round[current].globe);
  if (isGlobe && text === null) text = globe.answer(); // si se acaba el tiempo, vale lo que ya había señalado
  clock.draw();
  if (!isWord) clock.stop(); // una palabra se puede volver a intentar: el reloj no espera

  state.phase = 'checking';
  state.outcome = { chosen: position };
  renderGame();
  if (game.tutorial) { tutorial.check(position, left, text); return; }
  if (game.siege) { siege.check(game, position, elapsed, text); return; }
  if (game.run) {
    solo.check(game, position, Math.round(game.run.left - left * 1000), text); // el reloj de 60 s sigue de una pregunta a otra
    return;
  }
  let result;
  try {
    await powerRequest; // el comodín debe llegar al servidor antes que la respuesta
    result = await online.call('answer_question', {
      p_game: game.id, p_n: current + 1, p_choice: position, p_elapsed_ms: elapsed, ...((isWord || isGlobe) && { p_text: text }), ...(Number.isInteger(also) && { p_text: String(also) })
    }, 2);
  } catch {
    if (!game.live && state.game === game) abortDuel(); // en vivo, la sala se pone al día sola
    else if (isWord && text !== null && state.game === game && state.current === current && state.phase === 'checking') words.again(false);
    return;
  }
  // En vivo, la sala pudo cerrar la pregunta antes de llegar esta respuesta
  if (state.game !== game || state.current !== current || state.phase !== 'checking') return;
  if (result.retry && isWord) { words.again(true); return; }
  clock.stop();
  if (result.retry) { // doble oportunidad: falló la primera, el reloj sigue donde estaba
    state.round[current].firstChoice = position;
    state.phase = 'question';
    state.outcome = null;
    sound.error();
    renderGame();
    clock.start(() => finishQuestion(null), left, clock.limit);
    return;
  }
  state.game.shareCode = result.share_code;
  state.score += result.points + (result.spared || 0) + (result.bet_points || 0);
  talent.land(result, current + 1);
  talent.unveil(result.question);
  state.results.push(result.points > 0);
  if (online.wallet && result.coins) {
    online.wallet.coins += result.coins;
    state.earned.coins += result.coins;
  }
  earnSilver(result.letter_silver);
  if (!game.live) earnSilver(result.silver);
  showOutcome(result, position);
  if (!game.live) advanceId = setTimeout(nextStep, isGlobe ? CONFIG.GLOBE_MS : CONFIG.FEEDBACK_MS);
}

/** Plata que ya pagó el servidor. */
function earnSilver(silver) {
  if (!silver || !online.wallet) return;
  state.earned.silver += silver;
  online.wallet.silver += silver;
  online.wallet.silver_today += silver;
}

/** Muestra si la respuesta fue correcta. */
function showOutcome({ points, correct, timed_out: timedOut, second, flame = 0, bonus = 0, spared = 0, stolen = 0, bet_points: betPoints = 0, word, place, rival_pin: rivalPin, letters, gold = 3, whole, prize, gems }, chosen) {
  Object.assign(state.round[state.current], { correct, word, place, rivalPin });
  state.betPoints = betPoints;
  state.outcome = { type: points > 0 ? 'good' : timedOut ? 'timeout' : 'bad', chosen, points, second, flame, bonus, spared, stolen, bet: betPoints, letters, gold, whole, prize, gems };
  state.phase = 'answered';
  if (points > 0) sound.success(); else sound.error();
  renderGame();
}

function abortDuel() {
  const { tournament } = state.game;
  clock.stop();
  state.phase = 'idle';
  if (tournament) tourney.open(tournament); else showScreen('home');
  toast(t(tournament ? 'tourneyOffline' : 'connectionLost'));
}

async function nextStep() {
  const { game } = state;
  if (state.current + 1 < gameLength(state.category)) {
    if (blow.isTurn(state.current + 2)) {
      await new Promise((resolve) => blow.show(CONFIG.BLOW_MS, resolve));
      if (state.game !== game) return;
    }
    if (state.current + 2 === gameLength(state.category) && state.challenge && state.challenge.recorded && duelPoints()) {
      state.betAsked = true;
      await new Promise((resolve) => bet.show(CONFIG.BET_MS, resolve));
      if (state.game !== game) return;
    }
    let next;
    try {
      next = await online.call('next_question', { p_game: game.id }, 2);
    } catch {
      if (state.game === game) abortDuel();
      return;
    }
    if (state.game !== game) return; // el jugador abandonó la partida
    state.round.push(next);
    state.current++;
    if (state.screen === 'bet') { state.phase = 'loading'; showScreen('game'); }
    beginQuestion();
    return;
  }
  state.phase = 'idle';
  await arena.finish();
  if (state.game !== game || state.screen !== 'game') return;
  showScreen('results');
  $(state.challenge ? 'duelTitle' : 'rankText').focus({ preventScroll: true });
}

/* ---------- Práctica guiada ----------
   Un duelo corto contra el Escriba para quien empieza. No pasa por el servidor
   ni da puntos o monedas, y sus preguntas no salen en las partidas de verdad. */
const TUTORIAL = [
  {
    correct: 1,
    es: { q: '¿Cuántas horas tiene un día?', options: ['12', '24', '48', '60'] },
    en: { q: 'How many hours are there in a day?', options: ['12', '24', '48', '60'] }
  },
  {
    correct: 2,
    es: { q: '¿De qué material se hacía el pergamino?', options: ['Corteza de árbol', 'Seda', 'Piel de animal', 'Algodón'] },
    en: { q: 'What was parchment made from?', options: ['Tree bark', 'Silk', 'Animal skin', 'Cotton'] }
  },
  {
    correct: 2, net: 0,
    es: { q: '¿Con cuántas piezas empieza cada jugador una partida de ajedrez?', options: ['8', '12', '16', '20'] },
    en: { q: 'How many pieces does each player start a chess game with?', options: ['8', '12', '16', '20'] }
  }
];

/** Bocadillo que explica una parte de la pantalla y oscurece el resto. */
/** Palabras de práctica de «Pergamino Roto». */
const TUTORIAL_WORDS = [
  {
    es: { q: '¿Qué lleva el caballero en el brazo para parar los golpes?', word: 'ESCUDO', bank: 'DSOAERCUI', hint: 'Suele llevar pintado su blasón' },
    en: { q: 'What does a knight carry on one arm to block blows?', word: 'SHIELD', bank: 'HTLSOEIDR', hint: 'It often shows a coat of arms' }
  },
  {
    es: { q: '¿En qué gran edificio de piedra vivía el rey?', word: 'CASTILLO', bank: 'LOETSARLCMI', hint: 'Tiene torres, murallas y un foso' },
    en: { q: 'In what great stone building did the king live?', word: 'CASTLE', bank: 'TNECROSLA', hint: 'It has towers, walls and a moat' }
  }
];

/** Pregunta y territorio de la práctica de «Conquista». */
const TUTORIAL_REALM = [
  {
    correct: 2,
    es: { q: '¿Cuántos días tiene una semana?', options: ['5', '6', '7', '8'] },
    en: { q: 'How many days are there in a week?', options: ['5', '6', '7', '8'] }
  }
];

const coach = {
  step: null, // { key, vars, target, action, next, last, done }
  turn: 0,    // recorrido en marcha
  left: null, // si el jugador ya se fue de donde se enseña; en una práctica, null

  /** Empieza un recorrido fuera de una práctica. Devuelve una función que dice si ya se dejó. */
  begin(left) {
    const turn = ++this.turn;
    this.left = left;
    return () => turn !== this.turn || left();
  },

  /** Al cambiar de pantalla: tocar el botón que señala el bocadillo también lo cierra. */
  moved() { if (this.step && this.left && this.left()) this.skip(); },

  /** «Salir de la práctica», «Saltar» o el botón atrás. */
  skip() {
    if (state.game && state.game.tutorial) { tutorial.stop(); return; }
    this.turn++;
    if (this.step) this.next();
    stage.top();
  },

  /** action: se sigue tocando la parte señalada, no el botón del bocadillo. */
  say(key, target, { vars, action = false, next = 'coachNext', last = false } = {}) {
    return new Promise((done) => {
      this.step = { key, vars, target: target && document.querySelector(target), action, next, last, done };
      $('coach').hidden = false;
      document.querySelector('main').inert = !action;
      if (this.step.target) this.step.target.scrollIntoView({ block: 'center' });
      this.draw();
      $(action ? 'coachText' : 'coachNext').focus({ preventScroll: true });
    });
  },

  /** Guardián que habla, según lo que se enseña. */
  guide() {
    const { game, menu: open, screen } = state;
    if (screen === 'kingdom') return 'dragon_baby';
    if (screen === 'story') return 'alchemist';
    if (screen === 'fair') return 'jester';
    if (screen === 'mine') return 'miner';
    if (game && game.realm || ['realm', 'campaign'].includes(screen)) return 'viking';
    if (['books', 'page'].includes(screen)) return 'sorceress';
    if (screen === 'home' ? open === 'words' : game && game.words) return 'sorceress';
    return screen === 'home' && !open ? 'soldier' : 'knight';
  },

  next() {
    const { done } = this.step;
    this.hide();
    done();
  },

  hide() {
    this.step = null;
    $('coach').hidden = true;
    document.querySelector('main').inert = false;
  },

  draw() {
    const { key, vars, target, action, next, last } = this.step;
    const guide = this.guide();
    if ($('coachGuide').dataset.guide !== guide) {
      $('coachGuide').dataset.guide = guide;
      $('coachGuide').src = figureUrl(guide);
      $('coachFace').src = figureUrl(guide + '-cara');
    }
    $('coachName').textContent = guide === 'miner' ? t('miner') : TEXT[state.lang].guardNames[guide];
    $('coachText').textContent = t(key, vars);
    $('coachNext').textContent = t(next);
    $('coachNext').hidden = action;
    $('coachSkip').hidden = last;
    $('coachSkip').textContent = t(state.game && state.game.tutorial ? 'coachSkip' : 'coachSkipTour');
    $('coachRing').hidden = !target;
    if (!target) {
      const card = $('coachCard');
      card.classList.remove('is-tight');
      $('coachVeil').style.clipPath = 'none';
      card.style.width = '';
      if (card.offsetHeight > stage.height - 20) card.classList.add('is-tight');
      Object.assign(card.style, { left: (stage.width - card.offsetWidth) / 2 + 'px', top: Math.max(10, (stage.height - card.offsetHeight) / 2) + 'px' });
      return;
    }
    const rect = target.getBoundingClientRect();
    const spot = [rect.left - 7, rect.top - 7, rect.right + 7, rect.bottom + 7];
    const [x1, y1, x2, y2] = spot;
    $('coachVeil').style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px)`;
    Object.assign($('coachRing').style, { left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' });
    if (!this.place(spot, false)) this.place(spot, true);
  },

  /** Debajo de lo señalado si cabe; si no, encima o al lado, y siempre dentro de la pantalla. isTight: del guardián, solo la cara.
      Devuelve si quedó sin tapar lo señalado. */
  place([x1, y1, x2, y2], isTight) {
    const card = $('coachCard');
    card.classList.toggle('is-tight', isTight);
    card.style.width = '';
    const { width, height } = stage;
    let [wide, high] = [card.offsetWidth, card.offsetHeight];
    const beside = Math.max(x1, width - x2) - 24;
    if (beside < wide && beside >= (isTight ? 270 : 370) && Math.max(y1, height - y2) < high + 24) { // más estrecho, para que quepa al lado
      card.style.width = beside + 'px';
      [wide, high] = [beside, card.offsetHeight];
    }
    const within = (value, size, max) => Math.max(10, Math.min(value, max - size - 10));
    const middle = within((y1 + y2 - high) / 2, high, height);
    let [left, top] = [width / 2 - wide / 2, y2 + 14];
    if (top + high > height - 10) {
      if (y1 - 14 - high >= 10) top = y1 - 14 - high;
      else if (width - x2 >= x1 && width - x2 >= wide + 20) [left, top] = [x2 + 14, middle];
      else if (x1 >= wide + 20) [left, top] = [x1 - 14 - wide, middle];
      else top = y1 > height - y2 ? y1 - 14 - high : top;
    }
    [left, top] = [within(left, wide, width), within(top, high, height)];
    Object.assign(card.style, { left: left + 'px', top: top + 'px' });
    return high <= height - 20 && (top >= y2 || top + high <= y1 || left >= x2 || left + wide <= x1);
  }
};

const tutorial = {
  kept: null,     // reto que estaba esperando en el inicio
  from: 'home',   // pantalla a la que se vuelve
  list: TUTORIAL, // preguntas de esta práctica
  answered: null,
  lends: false,   // en la última pregunta se presta la habilidad del gladiador

  /** Prepara una práctica. Devuelve una función que dice si el jugador ya la dejó; null si ahora no se puede. */
  setUp(from, list, extra) {
    if (state.phase === 'loading' || state.screen !== from) return null;
    clearTimeout(advanceId);
    const game = { id: '', live: false, tutorial: true, total: list.length, ...extra };
    coach.left = null;
    this.kept = state.challenge;
    Object.assign(this, { from, list, lends: false });
    state.game = game;
    state.room = null;
    state.challenge = null;
    state.name = online.nickname || cleanName($('playerName').value) || t('you').replace(/^./, (c) => c.toUpperCase());
    resetDuel();
    return () => state.game !== game;
  },

  async start() {
    const gone = this.setUp('home', TUTORIAL);
    if (!gone) return;
    state.challenge = { name: t('scribe'), recorded: true, tutor: true, times: [3500, 6000, 4500], points: [150, 130, 0], bet: 70, bet_points: -70, score: 210 };

    this.put(0);
    showScreen('game');
    await coach.say(stage.touch.matches && !stage.low ? 'tutHelloTouch' : 'tutHello', null);
    if (gone()) return;
    const fighter = $('pitMine').offsetWidth ? '#pitMine' : !stage.low && $('arena').offsetWidth ? '#arena' : ''; // en las pantallas más pequeñas solo salen al final
    if (fighter) await coach.say('tutArena', fighter);
    if (gone()) return;
    await coach.say('tutTimer', '#timer');
    if (gone()) return;
    await coach.say('tutAnswer', '#options', { next: 'tutGo' });
    if (gone()) return;
    await this.ask();
    await this.pause(1600);
    if (gone()) return;
    const { type, points } = state.outcome;
    await coach.say({ good: 'tutGood', bad: 'tutBad', timeout: 'tutLate' }[type], '#scoreBar', { vars: { points } });
    if (gone()) return;

    const choosing = new Promise((resolve) => blow.show(Infinity, resolve));
    await coach.say('tutBlow', '#blow', { action: true });
    await choosing;
    if (gone()) return;
    this.put(1, blow.chosen);
    renderGame();
    const [name, help] = talent.about();
    if (talent.passive()) await coach.say('tutPassive', '#talent', { vars: { name, help: `${help} ${talent.alone()}` } });
    if (gone()) return;
    await this.ask();
    await this.pause(CONFIG.FEEDBACK_MS);
    if (gone()) return;

    const loan = !state.score;
    if (loan) state.score = 100;
    const betting = new Promise((resolve) => bet.show(Infinity, resolve));
    await coach.say(loan ? 'tutLoan' : 'tutBet', '#bets', { action: true });
    await betting;
    if (gone()) return;

    this.put(2);
    this.lends = true;
    const { told, seconds } = TALENTS[talent.kind]; // told: aquí no se puede usar, solo se cuenta
    const isUsed = !talent.passive() && !told;
    if (isUsed) state.phase = 'question'; // el reloj sigue parado hasta que use la habilidad
    showScreen('game');
    if (isUsed) await coach.say('tutTalent', '#talent', { action: true, vars: { name, help } });
    else if (told) await coach.say('tutTalentTold', '#talent', { vars: { name, help } });
    if (gone()) return;
    const third = this.ask();
    if (isUsed) clock.freeze(seconds);
    await third;
    await this.pause(CONFIG.FEEDBACK_MS);
    if (gone()) return;
    await arena.finish();
    if (gone()) return;
    await coach.say('tutEnd', null, { next: 'tutPlay', last: true, vars: { mine: state.score, rival: recordedRival(state.challenge).score } });
    if (!gone()) this.stop();
  },

  /** Práctica de «Pergamino Roto»: dos palabras. */
  async startWords() {
    const gone = this.setUp('home', TUTORIAL_WORDS, { words: true });
    if (!gone) return;
    lessons.learn('words');
    this.put(0);
    showScreen('game');
    for (const [key, target, options] of [['tutWords1', null], ['tutWords2', '#cells'], ['tutWords3', '#tiles', { next: 'tutGo' }]]) {
      await coach.say(key, target, options);
      if (gone()) return;
    }
    await this.ask();
    await this.pause(1600);
    if (gone()) return;
    const { type } = state.outcome;
    await coach.say(type === 'good' ? 'tutWordsGood' : 'tutWordsBad', '#cells', { vars: { word: said(TUTORIAL_WORDS[0]).word } });
    if (gone()) return;

    this.put(1);
    state.phase = 'question'; // el reloj sigue parado hasta que use el comodín
    renderGame();
    await coach.say('tutWords4', '[data-power="hint"]', { action: true });
    if (gone()) return;
    await coach.say('tutWords5', '#feedback', { next: 'tutGo' });
    if (gone()) return;
    const second = this.ask();
    clock.freeze(CONFIG.FREEZE_SECONDS);
    await second;
    await this.pause(CONFIG.FEEDBACK_MS);
    if (gone()) return;
    await coach.say('tutWords6', null, { next: 'tutPlay', last: true });
    if (gone()) return;
    this.stop();
    if (state.screen !== 'home' || state.menu !== 'words' || $('booksOpen').hidden) return;
    coach.begin(() => state.screen !== 'home' || state.menu !== 'words');
    await coach.say('tutWordsBooks', '#booksOpen', { next: 'tutMenuGo', last: true });
    stage.top();
  },

  /** Práctica de «Conquista»: un ataque, con el mapa de la presentación. */
  async startRealm() {
    const gone = this.setUp('realm', TUTORIAL_REALM, { realm: true });
    if (!gone) return;
    lessons.learn('realm');
    const target = 5; // un vecino, del señor azul
    const land = () => TEXT[state.lang].lands[target];
    realm.show([...REALM_START]);
    await coach.say('tutRealm1', '#realmPreview');
    if (gone()) return;
    realm.show([...REALM_START], target);
    await coach.say('tutRealm2', '#realmPreview', { action: true, vars: { land: land() } });
    if (gone()) return;
    this.put(0);
    showScreen('game');
    await coach.say('tutRealm3', '#options', { next: 'tutGo' });
    if (gone()) return;
    await this.ask();
    await this.pause(1600);
    if (gone()) return;
    const isMine = state.outcome.type === 'good';
    state.phase = 'idle';
    realm.show(REALM_START.map((seat, i) => (isMine && i === target ? 0 : seat)));
    showScreen('realm');
    for (const [key, spot, options] of [[isMine ? 'tutRealmWon' : 'tutRealmLost', '#realmPreview', { vars: { land: land() } }], ['tutRealm4', '#realmPreview'], ['tutRealm5', null],
      ['tutRealmCamp', '#campaignOpen'], ['tutRealm6', null, { next: 'tutPlay', last: true }]]) {
      await coach.say(key, spot, options);
      if (gone()) return;
    }
    this.stop();
  },

  /** Muestra la pregunta con el reloj parado. */
  put(n, strong = false) {
    state.current = n;
    const question = this.list[n];
    const torn = ({ q, word, bank }) => ({ q, bank, options: [], shown: word.replace(/./g, '_'), hint: null });
    state.round[n] = state.game.words ? Object.fromEntries(Object.keys(TEXT).map((lang) => [lang, torn(question[lang])])) : { ...question, correct: undefined, removed: null, strong };
    state.phase = 'loading';
    state.outcome = null;
    clock.stop();
    clock.limit = questionSeconds();
    clock.frozenUntil = 0;
    clock.deadline = performance.now() + clock.limit * 1000;
    clock.draw();
    clock.burn();
  },

  /** Dos respuestas incorrectas de la pregunta que se ve (Trébol de la Suerte). */
  wrong() { return [0, 1, 2, 3].filter((i) => i !== this.list[state.current].correct).slice(0, 2); },

  /** Pone en marcha el reloj y espera la respuesta. */
  ask() {
    return new Promise((resolve) => {
      this.answered = resolve;
      beginQuestion();
    });
  },

  pause(ms) { return new Promise((resolve) => { advanceId = setTimeout(resolve, ms); }); },

  /** El comodín que se enseña en la segunda palabra. */
  power(kind) {
    const question = this.list[state.current];
    const round = state.round[state.current];
    state.used[kind] = true;
    for (const lang of Object.keys(TEXT)) round[lang].hint = question[lang].hint;
    renderGame();
    coach.next();
  },

  /** La palabra con una letra más, como las que manda el servidor con el tiempo. */
  drip(round) {
    const more = (lang) => {
      const { shown, hint } = round[lang];
      const at = shown.lastIndexOf('_');
      return { hint, shown: words.gaps(shown) < 2 ? shown : shown.slice(0, at) + this.list[state.current][lang].word[at] + shown.slice(at + 1) };
    };
    return Object.fromEntries(Object.keys(TEXT).map((lang) => [lang, more(lang)]));
  },

  check(position, left, text) {
    const { correct } = this.list[state.current];
    const { word } = said(this.list[state.current]);
    if (word && text && text !== word) { words.again(true); return; }
    clock.stop();
    const hit = word ? text === word : position === correct || (position !== null && state.round[state.current].also === correct);
    const speed = CONFIG.BASE_POINTS + CONFIG.POINTS_PER_SECOND * Math.ceil(left);
    const worth = hit ? speed * (state.round[state.current].strong ? 2 : 1) : 0;
    const { bonus, spared, stolen, skill } = talent.reckon(hit, worth, speed, clock.limit - left);
    const points = hit ? worth + bonus : 0;
    const betPoints = hit ? state.stake : -state.stake;
    state.score += points + spared + betPoints;
    state.results.push(hit);
    talent.land({ spared, stolen, skill }, state.current + 1);
    showOutcome({ points, bonus, spared, stolen, correct, timed_out: word ? text === null : position === null, bet_points: betPoints, word: word && Object.fromEntries(Object.keys(TEXT).map((lang) => [lang, this.list[state.current][lang].word])) }, position);
    this.answered();
  },

  stop() {
    clearTimeout(advanceId);
    clearTimeout(rivalId);
    clock.stop();
    if (coach.step) coach.hide();
    state.game = null;
    state.phase = 'idle';
    state.challenge = this.kept;
    realm.show(null);
    showScreen(this.from);
    if (this.from === 'home') showGift();
  }
};

/* Antes de la última pregunta cada uno apuesta parte de sus puntos. En vivo el
   tiempo lo lleva la sala; contra una partida grabada, esta página. */
const bet = {
  endsAt: 0,
  timerId: 0,
  chosen: null, // parte elegida: 0, 25, 50 o 100 %
  finish: null, // contra una partida grabada: sigue el duelo

  get left() { return Math.max(0, Math.ceil((this.endsAt - performance.now()) / 1000)); },

  /** En vivo se llama en cada consulta, para ajustar el reloj. */
  show(ms, finish = null) {
    this.endsAt = performance.now() + ms;
    this.finish = finish;
    if (state.screen === 'bet') { renderBet(); return; }
    this.chosen = null;
    showScreen('bet');
    $('betTitle').focus({ preventScroll: true });
    clearInterval(this.timerId);
    let shown = this.left;
    this.timerId = setInterval(() => {
      if (state.screen !== 'bet') { clearInterval(this.timerId); return; }
      const { left } = this;
      if (left === shown) return;
      shown = left;
      renderBet();
      if (left && left <= CONFIG.HURRY_SECONDS && this.chosen === null) sound.tick(left % 2 === 0);
      if (!left && this.finish && this.chosen === null) this.choose(0);
    }, 100);
  },

  async choose(share) {
    if (state.screen !== 'bet' || this.chosen !== null) return;
    const { game } = state;
    this.chosen = share;
    if (coach.step) coach.next();
    renderBet();
    try {
      const stake = game.tutorial ? betStake(state.score, share)
        : await online.call('place_bet', { p_game: game.id, p_share: share }, 2);
      if (state.game === game) state.stake = stake;
    } catch (error) {
      if (state.game !== game) return;
      if (error.message !== 'bet_closed' && !this.finish) { // en vivo aún puede quedar tiempo
        this.chosen = null;
        renderBet();
        return;
      }
    }
    const { finish } = this;
    if (state.game !== game || !finish) return;
    this.finish = null;
    renderBet();
    setTimeout(finish, 1800); // para ver las dos apuestas
  }
};

/* ---------- 10. Duelo en vivo ----------
   El servidor dirige la sala (ver room_state en supabase/schema.sql). Aquí se
   consulta cada poco y se pinta lo que toque; si la página se recarga o el
   móvil la cierra, se vuelve a la sala con el identificador guardado. */
const live = {
  timerId: 0,
  countId: 0,
  busy: false,
  lastOk: 0,
  startsAt: 0,

  secondsToStart() { return Math.ceil((this.startsAt - performance.now()) / 1000 - 1); },

  /** team: sala por equipos. */
  enter(id, team = false) {
    clearTimeout(advanceId);
    state.game = { id, ranked: !near.owns(id), saved: false, live: true, team, shareCode: null };
    state.room = null;
    resetDuel();
    state.current = -1;
    state.phase = 'loading';
    if (!near.owns(id)) store.set('room', (team ? 'team:' : '') + id);
    this.lastOk = performance.now();
    return this.poll();
  },

  stop() {
    clearTimeout(this.timerId);
    clearInterval(this.countId);
    clock.stop();
    store.set('room', '');
    state.room = null;
    state.game = null;
    state.phase = 'idle';
    chat.receive('', null, false);
  },

  leave() {
    if (!state.game) return;
    online.call(state.game.team ? 'leave_team' : 'leave_room', { p_game: state.game.id }).catch(() => {});
    this.stop();
  },

  async poll() {
    if (this.busy || !state.game || !state.game.live) return;
    clearTimeout(this.timerId);
    this.busy = true;
    const { game } = state;
    let wait = CONFIG.POLL_MS;
    try {
      const room = await online.call(game.team ? 'team_state' : 'room_state', { p_game: game.id });
      if (state.game === game) {
        this.lastOk = performance.now();
        if (room.players) room.players.forEach((player, i) => { player.seat = i; });
        this.apply(room);
        emotes.receive(room);
        if (state.game === game) chat.receive(game.id, room.chat, room.players ? room.players.length > 1 : Boolean(room.rival));
        if (room.phase === 'countdown') wait = Math.min(wait, room.starts_in + 20);
        if (room.phase === 'finished') wait *= 3;
        // Con la página oculta no se empieza un duelo; se consulta de nuevo al volver
        if (document.hidden && ['lobby', 'finished'].includes(room.phase)) wait = 0;
        if (room.open && !room.rival && !document.hidden && room.waited > state.matchWait) await playRecorded();
      }
    } catch (error) {
      const gone = ['room_not_found', 'game_not_found'].includes(error.message);
      if (state.game === game && (gone || performance.now() - this.lastOk > CONFIG.LOST_MS)) {
        this.stop();
        showScreen('home');
        toast(t(gone ? 'room_unavailable' : 'connectionLost'));
      }
    }
    this.busy = false;
    if (wait && state.game && state.game.live) this.timerId = setTimeout(() => this.poll(), wait);
  },

  apply(room) {
    const { phase, n, me } = room;
    state.room = room;
    state.name = me.name;
    state.category = room.category;
    Object.assign(state.game, { saved: Boolean(online.user), open: room.open });

    if (phase === 'lobby' || (phase === 'countdown' && n === 1)) {
      if (state.current !== -1) { resetDuel(); state.current = -1; } // revancha
      state.game.run = null;
      state.phase = 'loading';
      this.countdown(room);
      const screen = state.game.team ? 'team' : 'lobby';
      if (state.screen !== screen) showScreen(screen); else if (state.game.team) renderTeam(); else renderLobby();
      return;
    }
    clearInterval(this.countId);
    if (room.run) { race.apply(room); return; }

    if (phase === 'finished') {
      state.score = me.total;
      state.stake = me.bet || 0;
      state.betPoints = me.bet_points || 0;
      state.results = me.hits;
      state.phase = 'idle';
      if (state.screen === 'results') { renderResults(); return; }
      if (!arena.isEnding) this.close(me);
      return;
    }
    if (phase === 'countdown') { // breve pausa entre preguntas
      if (room.bet) {
        state.score = me.total;
        blow.close();
        bet.show(room.bet.left);
      } else if (room.strike && state.screen === 'game') {
        blow.show(room.strike.left);
      } else if (state.screen === 'bet') renderBet();
      else if (state.screen === 'game') renderRival();
      return;
    }

    blow.close();
    if (state.current !== n - 1) {
      state.current = n - 1;
      state.score = me.total;
      state.stake = me.bet || 0;
      state.results = me.hits;
      state.used = me.used;
      state.skills = talent.list(me.skill);
      if ($('themeDialog').open) topics.close();
      state.round[n - 1] = { ...room.question, removed: me.removed, extraTime: me.extra_time, secondChance: me.second_chance, revealed: me.revealed, firstChoice: me.first_choice, word: me.word, place: me.place };
      const limit = questionSeconds() + (me.extra_time ? CONFIG.EXTRA_SECONDS : 0);
      state.phase = 'checking';
      state.outcome = { chosen: me.choice };
      if (state.screen !== 'game') showScreen('game');
      if (!me.answered) beginQuestion(Math.max(0, limit - me.elapsed / 1000), limit);
    } else if (room.question && room.question.es.bank) words.receive(state.round[n - 1], room.question);
    const used = talent.list(me.skill);
    if (used.length >= state.skills.length) state.skills = used; // si no, la que acaba de usar aún va de camino
    // Ya respondida según el servidor: al volver a la sala o si se agotó el tiempo sin conexión
    if (me.answered && state.phase !== 'answered') {
      clock.stop();
      state.score = me.total;
      state.results = me.hits;
      talent.unveil(room.question);
      showOutcome(me, me.choice);
      return;
    }
    if (me.answered && phase === 'reveal') { // con las dos respuestas, lo que hicieron las habilidades
      state.score = me.total;
      Object.assign(state.outcome, { points: me.points, bonus: me.bonus, spared: me.spared, stolen: me.stolen });
    }
    renderGame();
  },

  /** El golpe final, lo que se ganó y los resultados. */
  async close(me) {
    const { game } = state;
    if (state.screen === 'game') await arena.finish();
    if (state.game !== game || state.screen === 'results') return;
    const { coins, silver } = near.owns(game.id) ? pocket.earn(me) : me;
    if (online.wallet && coins) { // el oro de la sala; con rival al azar ya se sumó en cada acierto
      online.wallet.coins += coins;
      state.earned.coins += coins;
    }
    earnSilver(silver);
    pocket.claim();
    showScreen('results');
    $('duelTitle').focus({ preventScroll: true });
  },

  countdown(room) {
    clearInterval(this.countId);
    if (room.phase !== 'countdown') return;
    this.startsAt = performance.now() + room.starts_in;
    let shown = 0;
    this.countId = setInterval(() => {
      const left = this.secondsToStart();
      if (left === shown || left < 1 || !['lobby', 'team'].includes(state.screen)) return;
      shown = left;
      if (state.game && state.game.team) renderTeam(); else renderLobby();
      sound.tick(left % 2 === 0);
    }, 100);
  }
};

/* ---------- Modos rápidos con amigos ----------
   La sala da la salida y lleva el marcador; cada uno juega su partida a su ritmo, con solo. */
const race = {
  apply(room) {
    const { game } = state;
    if (!game.run) this.enter(room);
    const { run } = game;
    if (room.phase === 'finished' && !run.over && state.phase !== 'answered') { // terminó sin él: perdió la conexión
      clock.stop();
      state.phase = 'idle';
      run.over = true;
    }
    if (!run.over) { renderRival(); return; }
    if (state.screen === 'run') renderRun(); else showScreen('run');
    this.close();
  },

  /** Empieza la partida o, si se recargó la página, la sigue donde estaba. */
  enter({ run, category, phase }) {
    const [mode, isWords] = category.split('_');
    state.game.run = { id: run.id, mode, words: Boolean(isWords), best: solo.best(category, run.best), left: run.left, grand: run.grand, over: run.over || phase === 'finished' };
    state.current = run.n - 1;
    state.score = run.score;
    Object.assign(state.earned, { coins: run.coins, silver: run.silver });
    if (state.game.run.over) { state.phase = 'idle'; return; }
    state.round[state.current] = run.question;
    state.phase = 'loading';
    showScreen('game');
    const left = Math.max(0, run.left - run.elapsed) / 1000;
    beginQuestion(left, mode === 'sprint' ? Math.max(60, left) : run.left / 1000);
  },

  /** No se sabe si la respuesta llegó: la sala dirá por dónde va. */
  resume() {
    clock.stop();
    state.phase = 'loading';
    state.game.run = null;
    live.poll();
  },

  /** Premio y música, una vez, cuando ya terminaron todos. */
  close() {
    const { room, game: { run } } = state;
    if (room.phase !== 'finished' || run.closed) return;
    run.closed = true;
    earnSilver(room.me.silver);
    renderRun();
    const { mine, rival } = duelSides();
    if (rival && mine.score > rival.score) {
      music.ending('victoria');
      celebrate(online.wallet && online.wallet.effect);
    } else if (rival && mine.score < rival.score) music.ending('derrota');
  }
};

/** Puntos que suma al ranking cada acierto de un modo rápido con amigos (los mismos que en supabase/schema.sql). */
function racePoints(isWords) { return isWords ? 100 : 50; }

/* ---------- Reacciones ----------
   Solo en salas en vivo: contra una partida grabada nadie las vería. */
const ha = (freq) => [1, 0.9, 1, 0.9, 0.78].map((k, i) => [freq * k, i * 0.13, 0.09, freq * k * 0.85]);
const EMOTES = { // La voz está en musica/reacciones/. Si aún no se ha descargado, notas: [frecuencia, inicio, duración, hasta, timbre]
  emote_laugh: { free: true, move: 'bounce', notes: ha(620) },
  emote_cry: { free: true, move: 'sway', notes: [[620, 0, 0.4, 360, 'sine'], [560, 0.45, 0.55, 300, 'sine']] },
  emote_angry: { free: true, move: 'shake', notes: [[130, 0, 0.28, 95], [120, 0.3, 0.45, 80]] },
  emote_well: { free: true, move: 'beat', notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.35]] },
  emote_king: { move: 'bounce', notes: ha(230) },
  emote_queen: { move: 'beat', notes: [[900, 0, 0.09, 2000, 'sine'], [1047, 0.25, 0.12, null, 'sine'], [1319, 0.37, 0.4, null, 'sine']] },
  emote_jester: { move: 'sway', notes: [[300, 0, 0.18, 700, 'triangle'], [700, 0.2, 0.12, 420, 'triangle'], [190, 0.36, 0.45, 120]] },
  emote_wizard: { move: 'beat', notes: [784, 988, 1175, 1568].map((freq, i) => [freq, i * 0.08, i === 3 ? 0.6 : 0.12, null, 'sine']) },
  emote_knight: { move: 'shake', notes: Array.from({ length: 9 }, (_, i) => [i % 2 ? 1500 : 1900, i * 0.07, 0.04, null, 'triangle']) },
  emote_snail: { move: 'crawl', notes: [[196, 0, 0.5, 170, 'triangle'], [165, 0.55, 0.9, 105, 'triangle']] },
  emote_viking: { move: 'shake', notes: [[147, 0, 0.3], [196, 0.3, 0.7]] },
  emote_dragon: { move: 'lunge', roar: true, notes: [[95, 0, 0.9, 45], [140, 0.05, 0.75, 60]] }
};

const emotes = {
  open: false,
  muted: store.get('emotesMuted') === '1',
  seen: new Set(),
  readyAt: 0,

  /** Hay alguien conectado que pueda verlas. */
  get available() {
    const { room, game, screen } = state;
    if (!room || !game || !game.live || !['lobby', 'team', 'game', 'bet', 'results', 'run'].includes(screen)) return false;
    return room.players ? room.players.some((p) => !p.me && p.online) : Boolean(room.rival && room.rival.online);
  },

  name(id) { return (TEXT[state.lang].items[id] || [''])[0]; },

  button(id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'emote-pick';
    button.setAttribute('aria-label', this.name(id));
    const image = new Image();
    image.alt = '';
    image.src = artUrl(id);
    button.append(image);
    return button;
  },

  render() {
    const { available } = this;
    document.querySelectorAll('[data-emotes]').forEach((button) => {
      button.hidden = !available;
      button.setAttribute('aria-expanded', String(this.open));
    });
    if (available && !this.images) this.images = Object.keys(EMOTES).map((id) => Object.assign(new Image(), { src: artUrl(id) })); // listas para cuando lleguen
    if (available && sound.ready) Object.keys(EMOTES).forEach((id) => this.voice(id).catch(() => {}));
    if (this.open) { if (available) this.renderMute(); else this.toggle(false); }
  },

  toggle(open) {
    this.open = open;
    $('emotePanel').hidden = !open;
    if (open) {
      const owned = online.wallet ? online.wallet.owned : [];
      const mine = Object.keys(EMOTES).filter((id) => EMOTES[id].free || owned.includes(id));
      $('emoteGrid').replaceChildren(...mine.map((id) => {
        const button = this.button(id);
        button.addEventListener('click', () => this.send(id));
        return button;
      }));
      $('emoteMore').hidden = mine.length === Object.keys(EMOTES).length;
      this.renderMute();
      $('emoteGrid').firstChild.focus({ preventScroll: true });
    }
    this.render();
  },

  renderMute() { $('emoteMute').textContent = t(this.muted ? 'emoteUnmute' : 'emoteMute'); },

  mute() {
    this.muted = !this.muted;
    store.set('emotesMuted', this.muted ? '1' : '0');
    this.renderMute();
  },

  send(id) {
    if (performance.now() < this.readyAt) return; // el servidor también limita el ritmo
    this.readyAt = performance.now() + 2000;
    const { game, room } = state;
    this.toggle(false);
    this.show(id, this.anchor(room.players ? room.players.find((p) => p.me) : { me: true }), 'me');
    this.play(id);
    online.call('send_emote', { p_game: game.id, p_emote: id }).catch(() => toast(t('emoteFailed')));
  },

  /** Muestra las reacciones nuevas de los demás. */
  receive(room) {
    this.render();
    const others = room.players ? room.players.filter((p) => !p.me) : room.rival ? [room.rival] : [];
    const fresh = others.filter((p) => p.emote && !this.seen.has(p.emote.at));
    fresh.forEach((p) => this.seen.add(p.emote.at));
    if (this.muted || document.hidden) return;
    fresh.forEach((player, i) => setTimeout(() => {
      if (state.room !== room && !this.available) return;
      this.show(player.emote.id, this.anchor(player), room.players ? 'seat' + player.seat : 'rival', room.players ? player.name : '');
      this.play(player.emote.id);
      $('emoteSaid').textContent = player.name + ': ' + this.name(player.emote.id);
    }, i * 500));
  },

  /** De dónde sale: el retrato de quien reacciona o, durante las preguntas, su sitio en el marcador. */
  anchor(player) {
    const { room, screen } = state;
    if (screen === 'game') {
      if (player.me) return document.querySelector('.hud [data-emotes]');
      return $('barName' + Number(!room.players || room.melee || player.team !== room.me.team)).closest('.bar-side');
    }
    if (room.players) return document.querySelector(`#screen-${screen} [data-seat="${player.seat}"]`);
    return $({ lobby: 'lobby', bet: 'bet', results: 'duel' }[screen] + (player.me ? 'MyAvatar' : 'RivalAvatar'));
  },

  show(id, anchor, slot, name = '') {
    if (!EMOTES[id]) return; // de una versión más nueva
    const old = document.querySelector(`.emote[data-slot="${slot}"]`);
    if (old) old.remove();
    const box = anchor && anchor.getBoundingClientRect();
    const seen = box && box.width;
    const within = (value, max) => Math.max(52, Math.min(max - 52, value));
    const el = document.createElement('div');
    el.className = 'emote ' + EMOTES[id].move;
    el.dataset.slot = slot;
    el.setAttribute('aria-hidden', 'true');
    el.style.left = within(seen ? box.left + box.width / 2 : stage.width / 2, stage.width) + 'px';
    el.style.top = within(seen ? box.top + box.height / 2 : stage.height / 2, stage.height) + 'px';
    const image = new Image();
    image.alt = '';
    image.src = artUrl(id);
    el.append(image);
    if (name) {
      const label = document.createElement('span');
      label.textContent = name;
      el.append(label);
    }
    document.body.append(el);
    setTimeout(() => el.remove(), 2600);
  },

  voices: new Map(), // id → promesa del audio

  voice(id) {
    if (!this.voices.has(id)) {
      const loading = sound.load(`musica/reacciones/${id.slice(6)}.mp3?v=2`); // si cambian, hay que subir ?v=
      loading.catch(() => this.voices.delete(id)); // se reintentará la próxima vez
      this.voices.set(id, loading);
    }
    return this.voices.get(id);
  },

  async play(id) {
    if (!EMOTES[id] || !sound.ready) return;
    const late = new Promise((resolve, reject) => { setTimeout(reject, 1200); }); // con mala conexión llegaría a destiempo
    try {
      sound.sample(await Promise.race([this.voice(id), late]), 1.3);
    } catch {
      if (EMOTES[id].roar) sound.knock(420, 1.2, 0.9);
      EMOTES[id].notes.forEach((note) => sound.note(note));
    }
  }
};

function roomLink(code) {
  const url = pageUrl();
  url.search = new URLSearchParams({ sala: code, idioma: state.lang }).toString();
  return url.href;
}

/** Crea una sala o entra en la de la invitación. team: de grupo; melee: todos contra todos. */
async function startLive(team, melee) {
  if (state.phase === 'loading') return;
  if (state.invite && state.invite.realm) { realm.join(state.invite.code); return; }
  if (state.invite && state.invite.page) { books.join(state.invite.code); return; }
  state.phase = 'loading';
  renderHome();
  try {
    const { invite } = state;
    const kind = team ? 'team' : 'room';
    const room = invite
      ? await online.call('join_' + kind, { p_code: invite.code, p_name: state.name })
      : await online.call('create_' + kind, { p_category: state.category, p_name: state.name, ...(melee && { p_melee: true }) });
    clearChallenge();
    await live.enter(room.id, team);
  } catch (error) {
    state.phase = 'idle';
    if (error.message === 'room_unavailable') clearChallenge();
    showScreen('home');
    toast(t(['rate_limit', 'room_unavailable'].includes(error.message) ? error.message : 'startError'));
  }
}

async function requestRematch() {
  $('rematchBtn').disabled = true;
  try {
    await online.call(state.game.team ? 'team_again' : 'room_rematch', { p_game: state.game.id }, 1);
  } catch { /* la siguiente consulta deja el botón como corresponda */ }
  live.poll();
}

/** Comprueba la invitación de la URL y averigua quién invita. */
async function loadInvite(code) {
  try {
    const room = await online.call('room_info', { p_code: code }, 2);
    const info = room || await online.call('team_info', { p_code: code }, 2);
    const land = info ? null : await online.call('realm_info', { p_code: code }, 2);
    const cup = info || land ? null : await online.call('tournament_info', { p_code: code }, 2);
    const page = info || land || cup ? null : await online.call('folio_info', { p_code: code }, 2);
    if (cup) {
      clearChallenge();
      tourney.open(code, cup);
    } else if (land) {
      menu.set('');
      state.invite = { code, name: land.host, category: land.category, realm: true, isle: land.isle };
    } else if (page && page.open) {
      menu.set('');
      state.invite = { code, name: page.host, category: 'words', page: page.plate };
    } else if (info) {
      menu.set('');
      state.invite = { code, name: info.host, category: info.category, team: !room, melee: Boolean(info.melee) };
    } else {
      clearChallenge();
      toast(t(page ? 'pageFull' : 'room_unavailable'));
    }
  } catch {
    toast(t('offline'));
  }
  if (state.screen === 'home') renderHome();
}

/** Código de sala escrito a mano o en el enlace; '' si no tiene forma de código. */
function roomCode(text) {
  const code = (text || '').replace(/[^A-Za-z0-9]/g, '');
  if (/^[0-9a-f]{8}$/i.test(code)) return code.toLowerCase(); // formato anterior
  return code.length === 6 ? code.toUpperCase() : '';
}

const readInvite = (params) => roomCode(params.get('sala'));

/** Hay un recuadro para el código en cada modalidad con salas: Trivia y Pergamino Roto (el mismo), Conquista, la Campaña y la Biblioteca.
    Cualquier código vale en todos: se mira de qué es y, antes de entrar, se enseña en el inicio quién espera y a qué se juega. */
async function joinByCode(box) {
  const [input, button] = [box.querySelector('input'), box.querySelector('button')];
  if (button.disabled) return;
  const code = roomCode(input.value);
  if (!code) {
    input.focus();
    toast(t('room_unavailable'));
    return;
  }
  const { screen, menu: from } = state;
  button.disabled = true;
  await loadInvite(code);
  button.disabled = false;
  const isHere = state.screen === screen;
  if (!isHere || state.invite) input.value = '';
  if (!isHere || !state.invite) return;
  state.invite.back = { realm: () => realm.open(), campaign: () => campaign.open(), books: () => books.open() }[screen] || (() => menu.open(from));
  if (screen !== 'home') showScreen('home');
  stage.top();
  $('startBtn').focus({ preventScroll: true });
}

/** En la app, la cuenta de Google se elige en una pestaña del navegador: al terminar, esa pestaña
    devuelve a la app el permiso recibido. La reconoce por la marca que puso signIn(). */
function returnToApp(params) {
  if (stage.isApp || !params.has('app') || !(params.has('code') || params.has('error'))) return false;
  const answer = new URLSearchParams(['code', 'error'].filter((key) => params.has(key)).map((key) => [key, params.get(key)]));
  $('appReturn').href = `intent://entrar?${answer}#Intent;scheme=parchmentblitz;package=com.parchmentblitz.app;`
    + `S.browser_fallback_url=${encodeURIComponent(pageUrl().href)};end`;
  $('appReturn').hidden = false; // si el navegador no deja pasar solo, basta con un toque
  $('loadingTip').textContent = t('appReady');
  document.querySelector('.loading-bar').hidden = true;
  const go = () => { window.location.href = $('appReturn').href; };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  return true;
}

/** Si el enlace se abrió en el navegador y la app está instalada, ofrece pasar a ella. */
async function offerApp(params) {
  if (!['sala', 'amigo', 'retador', 'torneo'].some((key) => params.has(key)) || !navigator.getInstalledRelatedApps) return;
  if (document.referrer.startsWith('android-app://com.parchmentblitz.app')
    || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
  const { host, pathname, search, href } = window.location;
  try {
    if (!(await navigator.getInstalledRelatedApps()).some((app) => app.id === 'com.parchmentblitz.app')) return;
  } catch { return; }
  $('openApp').href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.parchmentblitz.app;`
    + `S.browser_fallback_url=${encodeURIComponent(href)};end`;
  $('openApp').hidden = false;
}

/* ---------- 11. Reto por enlace ---------- */
function pageUrl() {
  const url = new URL(CONFIG.SITE_URL || window.location.href);
  url.search = '';
  url.hash = '';
  return url;
}

function challengeLink() {
  const url = pageUrl();
  const params = new URLSearchParams({
    retador: state.name,
    puntos: plainScore(),
    categoria: state.category,
    idioma: state.lang
  });
  // Con este código, el rival recibe las mismas preguntas
  if (state.game.shareCode) params.set('duelo', state.game.shareCode);
  url.search = params.toString();
  return url.href;
}

function shareText() {
  return t('shareText', { name: state.name, score: plainScore(), category: categoryName(state.category) });
}

/** Lee el reto de la URL; devuelve null si falta algo o no es válido. */
function readChallenge(params) {
  const name = cleanName(params.get('retador'), 18);
  const points = params.get('puntos') || '';
  const category = params.get('categoria');
  if (!name || !/^\d{1,4}$/.test(points) || !isCategory(category) || Number(points) > maxScore(category)) return null;
  const code = params.get('duelo') || '';
  return { name, score: Number(points), category, code: /^[0-9a-f]{12}$/.test(code) ? code : null };
}

async function copyLink(field, done) {
  const link = field.value;
  let copied = false;
  try {
    await navigator.clipboard.writeText(link);
    copied = true;
  } catch { // Navegadores antiguos o páginas sin HTTPS
    const area = document.createElement('textarea');
    area.value = link;
    area.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(area);
    area.select();
    try { copied = document.execCommand('copy'); } catch { /* se muestra el enlace */ }
    area.remove();
  }
  if (!copied) {
    state.copyFallback = true;
    render();
    field.select();
  }
  toast(t(copied ? done : 'copyFailed'));
}

let toastId = 0;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.toggle('on-top', state.screen === 'game');
  $('toast').classList.add('show');
  clearTimeout(toastId);
  toastId = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function clearChallenge() {
  state.challenge = null;
  state.invite = null;
  // Quita el reto o la invitación de la barra de direcciones para que no vuelva al recargar
  try {
    const url = new URL(window.location.href);
    ['retador', 'puntos', 'categoria', 'idioma', 'duelo', 'sala', 'amigo', 'llave', 'torneo'].forEach((key) => url.searchParams.delete(key));
    history.replaceState(null, '', url);
  } catch { /* no permitido en algunos contextos file:// */ }
}

/* ---------- 12. Cuenta y ranking ---------- */
let boardRequest = 0;

async function loadBoard() {
  const request = ++boardRequest;
  const { weekly, mode, category } = state.board;
  Object.assign(state.board, { status: 'loading', data: null });
  if (state.screen === 'ranking') renderRanking();
  let result;
  try {
    const data = await online.call('leaderboard', { p_category: mode === 'trivia' && category !== 'all' ? category : mode === 'all' ? null : mode, p_weekly: weekly }, 1);
    result = { status: 'ready', data };
  } catch {
    result = { status: 'error', data: null };
  }
  if (request !== boardRequest) return; // ya se pidió otra tabla
  Object.assign(state.board, result);
  if (state.screen === 'ranking') renderRanking();
}

function openRanking() {
  if (state.game && state.game.friend) clearChallenge(); // ese reto ya se jugó
  state.editingNick = false;
  state.nickError = '';
  $('nickInput').value = online.nickname || cleanName(store.get('name'));
  showScreen('ranking');
  $('boardTitle').focus({ preventScroll: true });
  loadBoard();
}

/* Tienda */
async function openShop() {
  if (state.game && state.game.friend) clearChallenge(); // ese reto ya se jugó
  state.shop = 'loading';
  showScreen('shop');
  $('shopTitle').focus({ preventScroll: true });
  try { await online.loadShop(); } catch { /* se muestra lo último que se cargó */ }
  state.shop = 'idle';
  if (state.screen === 'shop') renderShop();
  announceGift();
}

/** Compra o pone un artículo. No se reintenta sola para no comprar dos veces. */
/** Da la clave del error, o '' si salió bien. */
async function shopCall(name, args, done) {
  if (state.buying) return '';
  let failed = '';
  state.buying = true;
  renderShop();
  try {
    online.wallet = await online.call(name, args);
    if (args.p_item.startsWith('fighter_')) store.set('fighter', online.wallet.fighter || 'lion');
    if (done) { toast(t(done)); sound.success(); }
  } catch (error) {
    failed = error.message === 'not_enough' ? 'not_enough' : 'buyError';
    toast(t(failed));
    await online.loadShop().catch(() => {}); // pudo completarse aunque fallara la respuesta
  }
  state.buying = false;
  if (state.screen === 'shop') renderShop();
  return failed;
}

/** Efecto de victoria: ver EffectParty en victoria.js. */
function celebrate(effect) {
  if (effect && !document.querySelector('.sky') && !effects.still.matches) new EffectParty(effect);
}

/** Regalos por fecha, de uno en uno. Se muestran en el inicio, nunca durante un duelo. */
function showGift() {
  const dialog = $('giftDialog');
  const gift = online.gifts[0];
  if (!gift || !loading.done || state.screen !== 'home' || state.phase === 'loading' || store.get('room') || !dialog.showModal || dialog.open || document.querySelector('dialog[open]')) return;
  const vars = gift.rank !== undefined && { rank: ranks.name(gift.rank), n: ranks.number(ranks.points || LADDER[gift.rank]) };
  const { level } = gift;
  const [title, text] = level ? [t('levelNew', { n: level.to }), t(level.to - level.from > 1 ? 'levelsUpText' : 'levelUpText', level)] : vars ? [t(gift.first ? 'rankFirstTitle' : 'rankUpTitle', vars), t(gift.first ? 'rankFirstText' : 'rankUpText', vars)] : gift.notice ? said(gift) : TEXT[state.lang].gifts[gift.id] || ['', '']; // también, mensajes del juego
  const [one, many] = TEXT[state.lang].yearCount;
  $('giftTitle').textContent = title;
  $('giftText').textContent = text.replace('{years}', gift.years === 1 ? one : many.replace('{n}', gift.years));
  const row = (content) => {
    const item = document.createElement('li');
    item.append(content);
    return item;
  };
  const prize = level || gift;
  $('giftList').replaceChildren(
    ...['rubies', 'diamonds', 'coins', 'silver'].filter((key) => prize[key]).map((key) => row(money(key, prize[key]))),
    ...Object.keys(prize.powers || {}).filter((id) => prize.powers[id]).map((id) => {
      const item = row(Object.assign(new Image(), { src: artUrl('power_' + id), alt: '' }));
      item.append(...powerNames({ [id]: prize.powers[id] }));
      return item;
    })
  );
  $('giftBadge').hidden = !vars;
  if (vars) $('giftBadge').src = artUrl('rank_' + (gift.rank + 1));
  $('giftLevel').hidden = !level;
  $('giftLevel').textContent = level ? level.to : '';
  $('giftTake').textContent = t(!level && (gift.notice || vars) ? 'coachNext' : 'giftTake');
  dialog.showModal();
  if (!gift.notice || level) sound.success();
}

function announceGift() {
  if (online.streakSaved) {
    online.streakSaved = false;
    toast(t('streakSaved'));
  }
  if (!online.bonus) return;
  toast(t('gift'));
  online.bonus = 0;
}

/* Amigos: se consulta al servidor cada pocos segundos, con el juego a la vista */
const social = {
  timerId: 0,
  busy: false,
  again: false,
  failed: false,
  acting: false,
  checking: false, // se tocó «Actualizar»
  known: null,    // avisos ya mostrados
  declined: '',   // último duelo en vivo rechazado o atendido

  get playing() { return ['game', 'bet', 'lobby', 'team'].includes(state.screen) || Boolean(realm.id) || state.phase === 'loading'; },

  async poll() {
    clearTimeout(this.timerId);
    if (!online.user || document.hidden) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    const { user } = online;
    const before = JSON.stringify(online.friends);
    try {
      const data = await online.call('get_friends', { p_busy: this.playing, p_seen: state.screen === 'friends' });
      if (online.user && online.user.id === user.id) {
        // El resultado nuevo sigue marcado mientras se mira la lista
        const old = online.friends && online.friends.results;
        if (state.screen === 'friends' && old && data.results) {
          data.results.forEach((r) => { r.new = r.new || old.some((o) => o.id === r.id && o.new); });
        }
        online.friends = data;
        this.failed = false;
        this.announce(data);
      }
    } catch { this.failed = true; }
    this.busy = false;
    if (before !== JSON.stringify(online.friends) || this.failed) this.refresh();
    clearTimeout(this.timerId);
    this.timerId = setTimeout(() => this.poll(), this.again ? 0 : state.screen === 'friends' || realm.waiting ? CONFIG.FRIENDS_NOW_MS : CONFIG.FRIENDS_MS);
    this.again = false;
  },

  /** Botón «Actualizar»: consulta ya, sin esperar el turno. */
  async reload() {
    this.checking = true;
    renderFriends();
    await Promise.all([this.poll(), new Promise((resolve) => setTimeout(resolve, 600))]); // que se vea girar
    this.checking = false;
    if (state.screen !== 'friends') return;
    renderFriends();
    toast(t(this.failed ? 'friendsError' : 'friendsFresh'));
  },

  /** Qué es para nosotros el dueño de un código: friends, sent, asked (nos la pidió) o new. '': no se le puede pedir. */
  bond(code) {
    const { friends: data } = online;
    const has = (kind) => data[kind].some((person) => person.code === code);
    if (!code || !data || !data.code || code === data.code || has('blocked')) return '';
    return has('friends') ? 'friends' : has('requests') ? 'asked' : has('sent') ? 'sent' : 'new';
  },

  /** Pide amistad, o la acepta si ya nos la habían pedido. */
  async ask(code, name) {
    const result = await this.act('add_friend', { p_code: code });
    if (!result) return;
    if (online.friends) online.friends.sent.unshift({ code, name }); // hasta la próxima consulta
    this.refresh();
    sound.click();
    toast(result === 'friends' ? t('newFriend', { name }) : t('friendSent'));
  },

  refresh() {
    renderBadge();
    document.querySelectorAll('[data-friend]').forEach(markFriend);
    if (state.screen === 'friends') renderFriends();
    if (realm.waiting) realm.draw();
    if ($('duelDialog').open) renderDuelDialog();
    books.drawHelp();
  },

  /** Avisa de lo nuevo y muestra el duelo en vivo que esté esperando. */
  announce(data) {
    if (!data.code) return;
    const events = [
      ...data.challenges.filter((c) => !c.live).map((c) => ['newChallenge', c.name, c.id]),
      ...data.requests.map((r) => ['newRequest', r.name, 'r' + r.code]),
      ...data.results.filter((r) => r.new).map((r) => ['newResult', r.name, r.id + 'x'])
    ];
    const friends = data.friends.map((f) => ['newFriend', f.name, 'f' + f.code]);
    const fresh = events.find(([, , id]) => !this.known || !this.known.has(id))
      || (this.known && friends.find(([, , id]) => !this.known.has(id)));
    if (!this.playing) {
      // Un amigo terminó el reto guardado: pudo llegar plata
      if (fresh && fresh[0] === 'newResult') online.loadShop().then(render).then(() => { missions.dirty = true; missions.refresh(); }).catch(() => {});
      if (fresh && (state.screen !== 'friends' || fresh[0] === 'newFriend')) toast(t(fresh[0], { name: fresh[1] }));
      this.known = new Set([...events, ...friends].map(([, , id]) => id));
    }
    const call = data.challenges.find((c) => c.live && c.id !== this.declined);
    if (call && !this.playing && $('callDialog').showModal && !$('intro').open) {
      const isNew = !this.call || this.call.id !== call.id;
      this.call = call;
      $('callAccept').textContent = t(call.isle ? 'acceptFriend' : 'acceptDuel');
      $('callText').textContent = call.isle ? t('campInvite', { name: call.name, isle: campaign.name(call.isle) }) : t('callText', { name: call.name, category: categoryName(call.category) });
      setAvatar($('callAvatar'), call.name, call.avatar, call.frame);
      if (!$('callDialog').open) {
        if ($('duelDialog').open) $('duelDialog').close();
        $('callDialog').showModal();
      }
      if (isNew) sound.success();
    } else if ($('callDialog').open) $('callDialog').close();
  },

  async act(name, args) {
    if (this.acting) return null;
    this.acting = true;
    this.refresh();
    let result = null;
    try {
      result = await online.call(name, args) || 'ok';
      state.managing = '';
    } catch (error) {
      toast(t(['friend_not_found', 'own_code', 'friend_blocked', 'friends_full'].includes(error.message) ? error.message : 'friendError'));
    }
    this.acting = false;
    this.refresh();
    this.poll();
    return result;
  }
};

/* Torneos: lista (tourneys) y ficha de uno (tourney). El servidor cobra, puntúa y reparte */
const tourney = {
  list: null,    // { mine, open }
  code: '',
  data: null,    // respuesta de tournament_info
  loadedAt: 0,
  failed: false,
  acting: false,
  waiting: '',   // pantalla a la que se vuelve al elegir nombre
  timerId: 0,
  form: { currency: 'silver', amount: { silver: 20, coins: 20, diamonds: 2 } },

  get showing() { return ['tourneys', 'tourney'].includes(state.screen); },
  max(currency) { return currency === 'diamonds' ? 1000 : 10000; },

  openList() {
    this.failed = false;
    showScreen('tourneys');
    $('tourneysTitle').focus({ preventScroll: true });
    this.refresh();
  },

  open(code, data = null) {
    if (this.code !== code) this.data = null;
    Object.assign(this, { code, failed: false });
    if (data) this.receive(data);
    state.copyFallback = false;
    showScreen('tourney');
    $('tourneyTitle').focus({ preventScroll: true });
    if (!data) this.refresh(); else this.later();
  },

  later() {
    clearTimeout(this.timerId);
    this.timerId = setTimeout(() => this.refresh(), CONFIG.TOURNEY_MS);
  },

  async refresh() {
    clearTimeout(this.timerId);
    if (!this.showing || document.hidden) return;
    const { screen } = state;
    const { code } = this;
    try {
      const data = screen === 'tourneys' ? await online.call('list_tournaments', {}, 1) : await online.call('tournament_info', { p_code: code }, 1);
      if (state.screen !== screen || this.code !== code || this.acting) return;
      this.failed = false;
      if (screen === 'tourney' && !data) { // cancelado o de hace más de una semana
        toast(t('tournament_closed'));
        this.openList();
        return;
      }
      this.receive(data);
    } catch {
      this.failed = true;
    }
    if (state.screen !== screen) return;
    if (screen === 'tourneys') this.drawList(); else this.draw();
    this.later();
  },

  /** Lo que responde cualquiera de las funciones de torneos trae la billetera al día. */
  receive(data) {
    if (data.wallet) online.wallet = data.wallet;
    this.loadedAt = Date.now();
    if (data.open) this.list = data;
    if (!data.code) return;
    const ended = data.over && this.data && this.data.code === data.code && !this.data.over;
    this.data = data;
    if (ended && data.me && data.me.prize && !data.refunded) sound.success();
  },

  left(cup) { return Math.max(0, cup.left - (Date.now() - this.loadedAt) / 1000); },

  time(cup) {
    if (cup.over) return t('tourneyOver');
    const minutes = Math.ceil(this.left(cup) / 60);
    if (!minutes) return t('tourneyEnding');
    const h = Math.floor(minutes / 60);
    return h >= 48 ? t('days', { d: Math.floor(h / 24), h: h % 24 }) : t(h ? 'hours' : 'minutes', { h, m: minutes % 60 });
  },

  title(cup) { return cup.host ? t('tourneyBy', { name: cup.host }) : t('tourneys'); },

  drawList() {
    const { list } = this;
    const ready = online.status === 'ready';
    renderPurse($('tourneysPurse'));
    $('tourneysGuest').hidden = Boolean(online.user) || !ready;
    $('tourneyNew').hidden = !online.user;
    const failed = online.status === 'failed' || (this.failed && !list);
    $('tourneysMessage').textContent = failed ? t('friendsError') : !list ? t('connecting') : list.open.length ? '' : t('tourneyNone');
    $('tourneysRetry').hidden = !failed;
    $('tourneysList').replaceChildren(...['mine', 'open'].filter((kind) => list && list[kind].length).map((kind) => {
      const section = document.createElement('section');
      section.className = 'parchment shop-group';
      const heading = document.createElement('h3');
      heading.textContent = TEXT[state.lang].tourneyLists[kind];
      const rows = document.createElement('ul');
      rows.append(...list[kind].map((cup) => this.row(cup, kind)));
      section.append(heading, rows);
      return section;
    }));
  },

  row(cup, kind) {
    const row = document.createElement('li');
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    const info = document.createElement('div');
    info.className = 'shop-info';
    const title = document.createElement('strong');
    title.textContent = this.title(cup);
    const line = document.createElement('small');
    line.textContent = t('tourneyLine', { category: categoryName(cup.category), n: cup.players, total: cup.places })
      + (cup.category.startsWith('words') ? '' : ' · ' + t(cup.fighters ? 'tourneyFight' : 'tourneyPlain')) + ' · ' + (cup.over || !this.left(cup) ? this.time(cup) : t('tourneyLeft', { time: this.time(cup) }));
    const pot = document.createElement('small');
    pot.className = 'tourney-row-pot';
    pot.append(t('tourneyPot') + ' ', money(cup.currency, cup.pot));
    info.append(title, line, pot);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'buy';
    button.setAttribute('aria-label', t('tourneySee') + ': ' + this.title(cup) + (kind === 'open' ? '. ' + t('tourneyEntry') + ': ' + moneyText(cup.currency, cup.entry) : ''));
    if (kind === 'open') button.append(money(cup.currency, cup.entry));
    else button.textContent = t(!cup.over && this.left(cup) && cup.me.games < 3 ? 'play' : 'tourneySee');
    button.addEventListener('click', () => this.open(cup.code));
    const actions = document.createElement('div');
    actions.className = 'shop-actions';
    actions.append(button);
    row.append(setAvatar(avatar, cup.host || '?', cup.avatar, cup.frame), info, actions);
    return row;
  },

  /** Qué puede hacer ahora el jugador: 'join', 'play' o '' */
  action() {
    const { data } = this;
    if (data.over || !online.user) return '';
    if (!data.me) return this.left(data) && data.players < data.places ? 'join' : '';
    return data.me.busy || (this.left(data) && data.me.games < 3) ? 'play' : '';
  },

  status() {
    const { data } = this;
    const { me } = data;
    if (data.over) {
      return data.refunded ? t('tourneyBackMoney') : !me ? t('tourneyEnded')
        : me.prize ? t('tourneyWon', { n: me.place, price: moneyText(data.currency, me.prize) }) : t('tourneyLost', { n: me.place });
    }
    if (!this.left(data)) return t('tourneyClosing');
    if (!me) return data.players >= data.places ? t('tourneyFull') : '';
    return data.players < 2 ? t('tourneyAlone') : me.games === 3 && !me.busy ? t('tourneyWait') : '';
  },

  draw() {
    const { data } = this;
    renderPurse($('tourneyPurse'));
    $('tourneyTitle').textContent = data ? this.title(data) : t('tourneys');
    $('tourneyCat').textContent = data ? categoryName(data.category) : '';
    $('tourneyMessage').textContent = data ? '' : t(this.failed || online.status === 'failed' ? 'friendsError' : 'connecting');
    $('tourneyRetry').hidden = Boolean(data) || !(this.failed || online.status === 'failed');
    $('tourneyBody').hidden = !data;
    if (!data) return;

    const { me, currency } = data;
    $('tourneyPot').replaceChildren(money(currency, data.pot));
    $('tourneyPrizes').hidden = data.refunded || data.prizes.length < 2;
    $('tourneyPrizes').replaceChildren(...data.prizes.map((prize, i) => {
      const item = document.createElement('li');
      item.append(t('place', { n: i + 1 }) + ' ', money(currency, prize));
      return item;
    }));
    $('tourneyEntry').replaceChildren(money(currency, data.entry));
    $('tourneyPlayers').textContent = data.players + '/' + data.places;
    $('tourneyLeft').textContent = this.time(data);
    const isWords = data.category.startsWith('words');
    $('tourneyArenaRule').hidden = isWords;
    $('tourneyArenaRule').textContent = isWords ? '' : t(data.fighters ? 'tourneyFightRule' : 'tourneyPlainRule');
    $('tourneyStatus').textContent = this.status();

    const action = this.action();
    const loading = this.acting || state.phase === 'loading';
    $('tourneyGo').hidden = !action;
    $('tourneyGo').disabled = loading;
    if (loading) $('tourneyGo').textContent = t('preparing');
    else if (action === 'join') $('tourneyGo').replaceChildren(t('tourneyJoin') + ' ', money(currency, data.entry));
    else if (action) $('tourneyGo').textContent = t(me.busy ? 'tourneyGoOn' : 'tourneyPlay', { n: me.games + (me.busy ? 0 : 1) });
    $('tourneySignIn').hidden = Boolean(online.user) || data.over || online.status !== 'ready';

    $('tourneyTable').replaceChildren(...data.table.map((player) => {
      const row = document.createElement('li');
      row.className = 'melee' + (player.me ? ' me' : '');
      const place = document.createElement('b');
      place.textContent = t('place', { n: player.place });
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      const small = document.createElement('small');
      small.append(data.over && player.prize ? money(currency, player.prize) : TEXT[state.lang].tourneyGames[player.games]);
      name.append(player.name, small);
      const score = document.createElement('strong');
      score.textContent = player.score;
      row.append(place, setAvatar(avatar, player.name, player.avatar, player.frame), name, score);
      return row;
    }));

    const open = !data.over && this.left(data) > 0 && data.players < data.places;
    const link = pageUrl();
    link.search = new URLSearchParams({ torneo: data.code, idioma: state.lang }).toString();
    $('tourneyRules').hidden = data.over;
    $('tourneyRules').textContent = t('tourneyRules') + (isWords ? ' ' + t('tourneyWordRules') : '');
    $('tourneyShareBox').hidden = !open;
    $('tourneyShown').textContent = data.code;
    $('tourneyShare').href = 'https://wa.me/?text=' + encodeURIComponent(t('tourneyShare', {
      name: online.nickname || data.host || '', category: categoryName(data.category), price: moneyText(currency, data.entry), code: data.code
    }) + '\n' + link.href);
    $('tourneyField').value = link.href;
    $('tourneyField').hidden = !state.copyFallback;
    $('tourneyClose').hidden = !data.mine;
    $('tourneyClose').disabled = loading;
    $('tourneyClose').textContent = t(data.pot === data.entry ? 'tourneyCancel' : 'tourneyClose');
  },

  async go() {
    const action = this.action();
    const { data, code } = this;
    if (!action || this.acting) return;
    if (!online.nickname) { this.askName(); return; }
    if (action === 'join') {
      if (online.wallet && online.wallet[data.currency] < data.entry) { toast(t('not_enough')); return; }
      if (await ask(t('tourneyJoinAsk', { price: moneyText(data.currency, data.entry) }))) await this.act('join_tournament', { p_code: code });
      return;
    }
    if (data.fighters && !await roster.ready(data.category)) return;
    clearChallenge();
    Object.assign(state, { room: null, name: online.nickname, category: data.category });
    await startDuel(async () => ({ ...await online.call('play_tournament', { p_code: code }), tournament: code }), 'tourney');
    this.refresh();
  },

  /** Para participar hace falta un nombre de usuario; al guardarlo se vuelve aquí. */
  askName() {
    this.waiting = state.screen;
    openRanking();
    toast(t('tourneyName'));
  },

  nameReady() {
    const { waiting } = this;
    this.waiting = '';
    if (waiting === 'tourney') this.open(this.code); else if (waiting) this.openList();
  },

  /** Llama a una función que cambia el torneo y muestra cómo queda. Devuelve la respuesta, o null si falla. */
  async act(name, args) {
    if (this.acting) return null;
    this.acting = true;
    if (state.screen === 'tourney') this.draw();
    let result = null;
    let error = '';
    try {
      result = await online.call(name, args);
      this.receive(result);
    } catch (failure) {
      error = ['not_enough', 'tournament_closed', 'too_many_tournaments', 'bad_tournament'].includes(failure.message) ? failure.message : 'friendError';
    }
    this.acting = false;
    if (error) toast(t(error, { n: this.max(this.form.currency) }));
    else if (name === 'join_tournament') sound.success();
    if (state.screen === 'tourney') this.draw();
    if (error || state.screen === 'tourneys') this.refresh(); else this.later(); // pudo hacerse aunque fallara la respuesta
    return result;
  },

  async close() {
    const alone = this.data.pot === this.data.entry;
    if (!await ask(t(alone ? 'tourneyCancelAsk' : 'tourneyCloseAsk'))) return;
    const result = await this.act('close_tournament', { p_code: this.code });
    if (!result || result.code) return;
    toast(t('tourneyCanceled'));
    this.openList();
  },

  byCode() {
    const code = roomCode($('tourneyCode').value);
    if (!code) {
      $('tourneyCode').focus();
      toast(t('tournament_closed'));
      return;
    }
    $('tourneyCode').value = '';
    this.open(code);
  },

  /* Crear */
  openForm() {
    if (!online.nickname) { this.askName(); return; }
    const [first, second = ''] = (([, isWords, names]) => names.split('+').map((name) => (isWords || '') + name))(/^(words_)?(.+)$/.exec(chosenCategory()));
    $('tourneyCategory').value = first;
    this.drawSecond(second);
    $('tourneyHours').value = '24';
    this.drawForm();
    $('tourneyAmount').value = this.form.amount[this.form.currency];
    if ($('tourneyDialog').showModal) $('tourneyDialog').showModal();
  },

  /** Los temas que se pueden unir al elegido. */
  drawSecond(value = $('tourneySecond').value) {
    const first = $('tourneyCategory').value;
    const options = CATEGORIES.filter((id) => canJoin(first, id));
    $('tourneySecond').replaceChildren(new Option(t('pairNone'), ''), ...options.map((id) => new Option(categoryName(id).split(' · ').pop(), id)));
    $('tourneySecond').value = options.includes(value) ? value : '';
    $('tourneyJoin').hidden = !options.length;
    $('tourneyArena').hidden = first.startsWith('words');
  },

  drawForm() {
    const { currency, amount } = this.form;
    const entry = amount[currency];
    const poor = Boolean(online.wallet) && online.wallet[currency] < entry;
    const hours = $('tourneyHours').value || '24';
    $('tourneyHours').replaceChildren(...Object.entries(TEXT[state.lang].tourneyDuration).map(([value, text]) => new Option(text, value, false, value === hours)));
    $('tourneyCurrency').replaceChildren(...CURRENCIES.map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(id === currency));
      button.append(symbol({ coins: 'coin', silver: 'silver', diamonds: 'diamond' }[id]), TEXT[state.lang].currencies[id]);
      button.addEventListener('click', () => {
        this.form.currency = id;
        this.drawForm();
        $('tourneyAmount').value = this.form.amount[id];
        $('tourneyCurrency').children[CURRENCIES.indexOf(id)].focus();
      });
      return button;
    }));
    const valid = entry >= 1 && entry <= this.max(currency);
    $('tourneyError').textContent = !valid ? t('bad_tournament', { n: this.max(currency) }) : poor ? t('not_enough') : '';
    $('tourneyCreate').disabled = !valid || poor || this.acting;
    $('tourneyCreate').replaceChildren(t('tourneyPay') + ' ', ...(valid ? [money(currency, entry)] : []));
  },

  setAmount(text) {
    this.form.amount[this.form.currency] = Number(text.replace(/\D/g, ''));
    this.drawForm();
  },

  /** Sube o baja a la siguiente cantidad redonda: 1, 2, 5, 10, 20, 50… */
  step(way) {
    const { currency, amount } = this.form;
    const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].filter((n) => n <= this.max(currency));
    const next = way > 0 ? steps.find((n) => n > amount[currency]) : steps.filter((n) => n < amount[currency]).pop();
    if (!next) return;
    $('tourneyAmount').value = next;
    this.setAmount(String(next));
  },

  async create() {
    if ($('tourneyCreate').disabled) return;
    const { currency, amount } = this.form;
    const request = this.act('create_tournament', {
      p_category: $('tourneySecond').value ? joinThemes($('tourneyCategory').value, $('tourneySecond').value) : $('tourneyCategory').value, p_currency: currency, p_entry: amount[currency],
      p_places: Number($('tourneyPlaces').value), p_hours: Number($('tourneyHours').value), p_listed: Boolean($('tourneyListed').value),
      p_fighters: Boolean($('tourneyFight').value) && !$('tourneyArena').hidden
    });
    this.drawForm();
    const result = await request;
    $('tourneyDialog').close();
    if (result) this.open(result.code, result);
  }
};

/** Lleva la llave de su dueño: quien lo abre queda como su amigo sin más pasos. */
function friendLink({ code, key }) {
  const url = pageUrl();
  url.search = new URLSearchParams({ amigo: code, llave: key, idioma: state.lang }).toString();
  return url.href;
}

function readFriend(params) {
  const code = (params.get('amigo') || '').toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? { code, key: params.get('llave') } : null;
}

/** Botón para pedirle amistad a otro jugador. El servidor solo da el código si se le puede pedir. */
function friendButton(code, name, el = document.createElement('button')) {
  if (!el.firstChild) {
    el.type = 'button';
    el.classList.add('add-friend');
    el.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-add-friend"/></svg><span></span>';
  }
  Object.assign(el.dataset, { friend: code || '', name: name || '' });
  markFriend(el);
  return el;
}

function markFriend(el) {
  const { friend, name } = el.dataset;
  const bond = social.bond(friend);
  const [short, full] = TEXT[state.lang].bonds[bond] || ['', ''];
  const label = full.replace('{name}', name);
  el.hidden = !full; // ya es amigo, está bloqueado, es uno mismo o juega sin cuenta
  el.disabled = bond === 'sent' || social.acting;
  el.dataset.bond = bond;
  el.setAttribute('aria-label', label);
  el.lastChild.textContent = el.classList.contains('named') ? label : short;
}

/** Cambia las filas de una lista solo si son otras, para no quitar un botón justo cuando lo tocan. */
function refill(list, rows) {
  const key = rows.map((row) => row.outerHTML).join('');
  if (list.filled === key) return;
  list.filled = key;
  list.replaceChildren(...rows);
}

/* Buscador de jugadores, en la pantalla de amigos */
const finder = {
  text: '',      // lo último que se buscó
  list: null,    // jugadores encontrados
  status: '',    // loading | error
  timerId: 0,

  get typed() { return $('addInput').value.trim(); },

  /** Busca solo, un momento después de escribir. */
  type() {
    clearTimeout(this.timerId);
    if (this.typed.length < 2) { this.clear(); return; }
    this.timerId = setTimeout(() => this.run(), CONFIG.FIND_MS);
  },

  clear() {
    clearTimeout(this.timerId);
    Object.assign(this, { text: '', list: null, status: '' });
    this.draw();
  },

  async run() {
    clearTimeout(this.timerId);
    const text = this.typed;
    if (text.length < 2) { $('addInput').focus(); return; }
    Object.assign(this, { text, status: 'loading' });
    this.draw();
    let list = null;
    try { list = await online.call('find_players', { p_text: text }, 1); } catch { /* se avisa abajo */ }
    if (this.text !== text) return; // ya se busca otra cosa
    Object.assign(this, { list, status: list ? '' : 'error' });
    this.draw();
  },

  draw() {
    const { list, status } = this;
    $('addInput').placeholder = t('findHint');
    $('foundNote').textContent = status === 'loading' && !list ? t('finding') : status === 'error' ? t('friendError') : !list ? t('findHelp') : list.length ? '' : t('findNone');
    $('foundList').hidden = !list || !list.length;
    refill($('foundList'), (list || []).map((person) => friendRow('found', person)));
  }
};

function openFriends() {
  state.managing = '';
  state.copyFallback = false;
  showScreen('friends');
  $('friendsTitle').focus({ preventScroll: true });
  social.poll();
}

/** Agrega el código escrito. Devuelve true si se pudo. */
async function addFriend() {
  const code = $('addInput').value.trim();
  if (!code) { $('addInput').focus(); return false; }
  const link = state.friendLink;
  const result = await social.act('add_friend', { p_code: code, p_key: link && '#' + link.code === code ? link.key : null });
  clearChallenge();
  if (!result) return false; // el código sigue escrito, para volver a intentarlo
  state.friendLink = null;
  $('addInput').value = '';
  finder.clear();
  toast(t(result === 'friends' ? 'friendAdded' : 'friendSent'));
  return true;
}

/** El enlace de un amigo se atiende solo en cuanto hay cuenta y nombre de usuario. */
async function addByLink() {
  if (!state.friendLink) return false;
  $('addInput').value = '#' + state.friendLink.code;
  return online.nickname ? addFriend() : false;
}

function openDuelDialog(friend) {
  state.duelFriend = friend;
  if (!$('duelDialog').showModal) return; // navegadores muy antiguos
  if (!$('duelThemes').firstChild) {
    buildDuelThemes();
    render(); // pone los nombres
  }
  state.duelJoin = null;
  pickDuelTheme(null);
  $('duelDialog').showModal();
  $('duelThemes').scrollTop = 0;
}

/** Quien reta juega primero; su amigo recibirá las mismas preguntas. */
async function leaveDuel(friend, category) {
  if (!await roster.ready(category)) return;
  if (state.game && state.game.live) live.leave();
  clearChallenge();
  state.name = online.nickname;
  state.category = category;
  startDuel(async () => ({
    ...await online.call('challenge_friend', { p_code: friend.code, p_category: category, p_live: false }), friend: friend.name
  }));
}

/** null: vuelve a la lista de temas. */
function pickDuelTheme(category) {
  if (category && state.duelJoin !== null) {
    if (!state.duelJoin || !canJoin(state.duelJoin, category)) { // el primero de los dos; tocarlo otra vez lo desmarca
      state.duelJoin = state.duelJoin === category ? '' : category;
      renderDuelDialog();
      return;
    }
    category = joinThemes(state.duelJoin, category);
    state.duelJoin = '';
  }
  state.duelCategory = category;
  renderDuelDialog();
  $('duelDialogTitle').focus({ preventScroll: true });
}

const LIVE_ONLY = [...RACES, 'conquest']; // no se pueden dejar guardados

/** Lista de todos los temas para retar a un amigo, por grupos. */
function buildDuelThemes() {
  const places = CATEGORIES.filter((category) => !THEMES.includes(category) && !category.startsWith('words'));
  const isCountry = (category) => category in COUNTRIES;
  const groups = [
    [null, THEMES],
    ['modesLive', LIVE_ONLY],
    ['words', CATEGORIES.filter((category) => category.startsWith('words'))],
    ['byRegion', places.filter((category) => !isCountry(category))],
    ['byCountry', places.filter(isCountry).sort((a, b) => (b === myCountry) - (a === myCountry))] // el suyo, primero
  ];
  $('duelThemes').replaceChildren(...groups.flatMap(([title, categories]) => {
    const grid = document.createElement('div');
    grid.className = title === 'modesLive' ? 'categories wide' : 'categories'; // nombres largos
    grid.append(...categories.map((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'category';
      button.dataset.pick = category;
      const plate = document.createElement('span');
      plate.className = 'category-plate';
      const name = document.createElement('span');
      const [base, theme] = category.split('_');
      const isRace = LIVE_ONLY.includes(category);
      if (isRace) button.dataset.live = '';
      name.dataset.cat = base === 'words' ? theme || 'all' : category; // el grupo ya dice «Pergamino Roto»
      const icon = symbol(isCountry(category) ? 'country' : category === 'words' ? 'more' : isRace ? base : theme || base);
      icon.setAttribute('class', 'icon');
      plate.append(icon, name);
      button.append(plate);
      button.addEventListener('click', () => pickDuelTheme(category));
      return button;
    }));
    if (!title) return [grid];
    const heading = document.createElement('p');
    heading.className = 'category-group';
    heading.dataset[title === 'words' ? 'cat' : 'i18n'] = title;
    return [heading, grid];
  }));
}

async function duelLive() {
  if (state.phase === 'loading') return;
  const { duelFriend: { code }, duelCategory } = state;
  $('duelDialog').close();
  if (state.game && state.game.live) live.leave();
  clearChallenge();
  state.phase = 'loading';
  try {
    const room = await online.call('challenge_friend', { p_code: code, p_category: duelCategory, p_live: true });
    if (room.realm) { state.phase = 'idle'; realm.begin(room.id); } else await live.enter(room.id, Boolean(room.team));
  } catch (error) {
    state.phase = 'idle';
    toast(t(['friend_offline', 'rate_limit', 'friend_not_found'].includes(error.message) ? error.message : 'startError'));
    social.poll();
  }
}

async function acceptChallenge(challenge) {
  if (state.phase === 'loading') return;
  if ($('callDialog').open) $('callDialog').close();
  if (!challenge.live && !await roster.ready(challenge.category)) return; // en vivo, el rival está esperando
  if (state.game && state.game.live) live.leave();
  clearChallenge();
  const accept = () => online.call('accept_challenge', { p_id: challenge.id }, challenge.live ? 0 : 2);
  if (!challenge.live) {
    state.name = online.nickname;
    state.category = challenge.category;
    startDuel(async () => {
      const game = await accept();
      state.challenge = { ...game.rival, category: game.category, code: null };
      return { ...game, friend: game.rival.name };
    });
    return;
  }
  social.declined = challenge.id;
  state.phase = 'loading';
  try {
    const room = await accept();
    if (room.realm) { state.phase = 'idle'; realm.begin(room.id); } else await live.enter(room.id, Boolean(room.team));
  } catch (error) {
    state.phase = 'idle';
    toast(t(['challenge_gone', 'room_unavailable'].includes(error.message) ? 'challenge_gone' : 'startError'));
    social.poll();
  }
}

async function signIn() {
  // La página se recarga al volver de Google: se recuerda dónde estaba el jugador
  store.set('returnTo', state.screen);
  store.set('challenge', state.screen === 'tourney' ? '?torneo=' + tourney.code
    : state.screen === 'home' && (state.challenge || state.invite) || state.screen === 'friends' ? window.location.search : '');
  // La partida del invitado se guardará en su cuenta al volver
  if (state.screen === 'results' && state.game.ranked && !state.game.saved) store.set('pending', state.game.id);
  try {
    await online.signIn(pageUrl().href + (stage.isApp ? '?app=1' : ''));
  } catch {
    toast(t('signInError'));
  }
}

/** Guarda el nombre de usuario. Devuelve '' o la clave del error. */
/** currency: con qué se paga; el primer nombre es gratis. */
async function saveUsername(raw, currency = null) {
  try {
    await online.call('set_nickname', { p_nickname: cleanName(raw), p_currency: currency });
    await online.loadProfile();
    return '';
  } catch (error) {
    return ['nickname_taken', 'nickname_length', 'not_enough'].includes(error.message) ? error.message : 'nickError';
  }
}

/** Desde la tienda: abre el formulario para escribir el nombre nuevo. */
function openRename() {
  openRanking();
  state.editingNick = Boolean(online.nickname);
  renderRanking();
  $('nickInput').focus();
}

async function payRename(currency, amount) {
  const name = cleanName($('nickInput').value);
  if ($('nickInput').value.trim() === online.nickname) { $('nickInput').focus(); return; }
  if (online.wallet[currency] < amount) { toast(t('not_enough')); return; }
  if (name.length >= 2 && !await ask(t('nickConfirm', { name, price: moneyText(currency, amount) }))) return;
  if (state.buying) return;
  state.buying = true;
  renderRanking();
  await submitNickname(null, currency);
  await online.loadShop().catch(() => {}); // saldo nuevo
  state.buying = false;
  render();
}

async function submitNickname(event, currency = null) {
  if (event) event.preventDefault();
  if (!currency && online.nickname) return; // Intro en el teclado: falta elegir la moneda
  $('nickSave').disabled = true;
  state.nickError = await saveUsername($('nickInput').value, currency);
  $('nickSave').disabled = false;
  if (!state.nickError) {
    state.editingNick = false;
    toast(t('nickSaved'));
    social.poll();
    if (state.friendLink) { openFriends(); addByLink(); return; } // venía del enlace de un amigo
    if (tourney.waiting) { tourney.nameReady(); return; }
    loadBoard(); // la tabla ya muestra el nombre nuevo
  }
  renderRanking();
}

/** Pregunta con Sí o No. Devuelve true si el jugador acepta. */
function ask(message) {
  const dialog = $('askDialog');
  if (!dialog.showModal) return Promise.resolve(window.confirm(message));
  $('askText').textContent = message;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

/* Botón Atrás: vuelve al inicio del juego en lugar de cerrarlo. Fuera del inicio
   se mantiene una entrada de más en el historial, que es la que gasta ese botón. */
const back = {
  extra: Boolean(history.state && history.state.inner),
  returning: false,

  sync() {
    const inner = state.screen !== 'home' || state.menu;
    if (inner && !this.extra) this.hold();
    else if (!inner && this.extra) {
      this.extra = false;
      this.returning = true;
      history.back();
    }
  },

  hold() {
    this.extra = true;
    history.pushState({ inner: true }, '');
  },

  async pressed() {
    if (this.returning) { // no fue el jugador: lo pidió sync()
      this.returning = false;
      if (!state.challenge && !state.invite) clearChallenge(); // la entrada anterior puede guardar el enlace
      if (this.extra) this.hold(); // ya se abrió otra pantalla
      return;
    }
    this.extra = false;
    if (emotes.open) { emotes.toggle(false); this.hold(); return; }
    if (chat.open) { chat.toggle(false); this.hold(); return; }
    if (coach.step && !(state.game && state.game.tutorial)) { coach.skip(); this.hold(); return; }
    const dialog = document.querySelector('dialog[open]');
    if (dialog) {
      dialog.close(dialog.id === 'callDialog' ? 'declined' : '');
      if (state.screen !== 'home' || state.menu) this.hold();
      return;
    }
    if (state.screen === 'home') { menu.open(''); return; }
    if (state.game && state.game.tutorial) { tutorial.stop(); return; }
    const { game } = state;
    if (state.screen === 'tourney') { tourney.openList(); return; }
    if (state.screen === 'realm') { if (realm.playing) this.hold(); realm.back(); return; }
    if (state.screen === 'campaign') { this.hold(); realm.open(); return; }
    if (state.screen === 'guards') { this.hold(); album.back(); return; }
    if (state.screen === 'mini') { this.hold(); mini.quit(); return; }
    if (state.screen === 'mine') { this.hold(); mine.leave(); return; }
    if (['books', 'page'].includes(state.screen)) { this.hold(); books.leave(); return; }
    if (state.screen === 'fair') { if (fair.back()) showScreen('home'); else this.hold(); return; }
    if (state.screen === 'kingdom') { if (kingdom.back()) showScreen('home'); else this.hold(); return; }
    const cup = game && ['game', 'results'].includes(state.screen) && game.tournament;
    if (['game', 'bet'].includes(state.screen)) {
      this.hold();
      if (!await ask(t(cup ? 'quitTourney' : game.siege ? ({ raid: 'quitRaid', cure: 'quitCure', story: 'quitStory', quest: 'quitQuest', mine: 'quitMine', page: 'quitPage' }[game.siege.kind]) : game.run ? 'quitRun' : 'quitGame')) || state.game !== game || !['game', 'bet'].includes(state.screen)) return;
    }
    if (game && game.siege) { siege.quit(); return; }
    if (game && game.live) live.leave();
    else {
      clearTimeout(advanceId);
      clock.stop();
      state.game = null;
      state.phase = 'idle';
    }
    clearChallenge();
    if (cup) tourney.open(cup); else showScreen('home');
  }
};

async function signOut() {
  alerts.leave();
  await online.signOut();
  social.known = null;
  $('friendsBadge').hidden = $('inboxBadge').hidden = true;
  inbox.list = null;
  openRanking();
}

async function deleteAccount() {
  if (!await ask(t('deleteConfirm'))) return;
  try {
    await online.call('delete_account');
  } catch {
    toast(t('deleteError'));
    return;
  }
  await signOut();
  toast(t('deleted'));
}

/** Conecta con el servidor y sigue donde estaba el jugador. */
async function connect(params) {
  const returning = params.has('code') || params.has('error'); // vuelve de Google
  const link = returning ? new URLSearchParams(store.get('challenge') || '') : params;
  if (returning) store.set('challenge', '');
  state.challenge = readChallenge(link);
  const inviteCode = readInvite(link);
  state.friendLink = readFriend(link);
  const cupCode = roomCode(link.get('torneo'));
  state.linking = Boolean(inviteCode || state.friendLink || cupCode); // hasta abrir lo del enlace, ni presentación ni visita guiada
  renderHome();

  await Promise.race([online.init(), pocket.late()]);
  if (online.status === 'failed') pocket.open();
  loading.step();
  if (!$('playerName').value) $('playerName').value = cleanName(store.get('name'));
  render();
  await loading.finished;
  if (pocket.on) { pocket.greet(); return; }
  if (online.status !== 'ready') return;
  pocket.claim();
  setTimeout(() => pocket.fill(), 4000);
  if (!returning) announceGift();
  social.poll();
  missions.refresh();

  // Duelo en vivo a medias: la página se recargó o el móvil la cerró
  const savedRoom = store.get('room') || '';
  const isTeam = savedRoom.startsWith('team:');
  if (savedRoom.startsWith('realm:')) {
    if (await realm.resume(savedRoom.slice(6))) { clearChallenge(); return; }
    store.set('room', '');
  }
  const roomId = savedRoom.startsWith('realm:') ? '' : savedRoom.replace('team:', '');
  if (roomId) {
    const room = await online.call(isTeam ? 'team_state' : 'room_state', { p_game: roomId }, 2).catch(() => null);
    if (room && room.phase !== 'finished' && (!inviteCode || inviteCode === room.code)) {
      clearChallenge();
      live.enter(roomId, isTeam);
      return;
    }
    store.set('room', '');
  }
  if (inviteCode) await loadInvite(inviteCode);
  if (state.friendLink && (online.user || !returning)) openFriends();
  const hasFriend = await addByLink();
  if (cupCode) {
    clearChallenge();
    tourney.open(cupCode);
  }
  if (!returning) return;

  if (!online.user) {
    toast(t('signInError'));
    return;
  }
  const pending = store.get('pending');
  store.set('pending', '');
  let noPowers = false;
  const saved = pending ? await online.call('claim_game', { p_game: pending }, 1)
    .catch((error) => { noPowers = error.message === 'no_powerups'; return false; }) : false;
  if (saved) online.loadShop().then(render).then(() => { missions.dirty = true; missions.refresh(); }).catch(() => {}); // monedas ganadas y comodines gastados
  if (saved || store.get('returnTo') === 'ranking') openRanking();
  else if (store.get('returnTo') === 'shop') openShop();
  else if (store.get('returnTo') === 'friends') openFriends();
  else if (store.get('returnTo') === 'tourneys') tourney.openList();
  else if (!online.nickname) $('playerName').focus();
  if (!hasFriend) toast(t(noPowers ? 'claimNoPowers' : !saved ? 'signedIn' : online.nickname ? 'claimDone' : 'saveNoName'));
}

/* ---------- 13. Introducción ----------
    La primera vez que se entra con una cuenta se rompe el sello y se explican las
   reglas (menu.tour). No aparece si hay un reto o una invitación. */
const INTRO_ART = ['#icon-intro-clock', '#icon-intro-talent', '#icon-intro-duel'];
const intro = { page: -1 }; // -1: pergamino cerrado

function renderIntro() {
  const { page } = intro;
  const pages = TEXT[state.lang].intro;
  $('intro').classList.toggle('is-open', page >= 0);
  $('introTitle').textContent = page < 0 ? 'ParchmentBlitz' : pages[page][0];
  $('introText').textContent = page < 0 ? '' : pages[page][1];
  $('introArt').dataset.page = page;
  $('introArt').innerHTML = page < 0 ? '' : `<img src="${page === 1 ? fighterArt('lion') : figureUrl(page ? 'knight' : 'soldier')}" alt=""><svg><use href="${INTRO_ART[page]}"/></svg>`;
  $('introSeal').setAttribute('aria-label', t('introOpen'));
  $('introNext').textContent = t(page < 0 ? 'introOpen' : page < pages.length - 1 ? 'introNext' : 'introPractice');
  $('introPlay').hidden = page < pages.length - 1;
  $('introPips').replaceChildren(...pages.map((_, i) => {
    const pip = document.createElement('li');
    if (i === page) pip.className = 'now';
    return pip;
  }));
}

function openIntro() {
  if (!$('intro').showModal) { lessons.learn('intro'); return; } // navegadores muy antiguos
  intro.page = -1;
  renderIntro();
  $('intro').showModal();
  $('introNext').focus();
}

function introNext() {
  if (intro.page === TEXT[state.lang].intro.length - 1) {
    $('intro').close();
    tutorial.start();
    return;
  }
  intro.page++;
  renderIntro();
  $('introTitle').focus({ preventScroll: true });
}

/** Misiones del día. El servidor lleva la cuenta y paga al cumplirlas; aquí se muestran. */
/** El tema con el que se abre Trivia en las misiones de guardianes que valen con varios. */
const MISSION_THEMES = { creatures: 'pokemon', songs: 'music', tools: 'science', sun: 'history', world: 'geography', monsters: 'myths', memory: 'history' };
/** A dónde lleva el botón «Jugar» de cada misión. Al agregar una modalidad, poner aquí la suya: lo que no esté, va a Trivia,
    con el tema marcado si la misión es de un tema. */
const MISSION_ROADS = {
  words: () => missions.home('words'),
  whole: () => missions.home('words'),
  pieces: () => books.open(),
  plates: () => books.open(),
  survival: () => missions.race('survival'),
  sprint: () => missions.race('sprint'),
  conquest: () => realm.open(),
  crowns: () => realm.open(),
  lands: () => realm.open(),
  isles: () => campaign.open(),
  story: () => story.open(),
  minis: () => fair.open(),
  mine: () => mine.open(),
  kingdom: () => kingdom.open(),
  city: () => kingdom.open(),
  raids: () => kingdom.open(),
  friend: () => missions.friends(),
  friends: () => missions.friends()
};

const missions = {
  data: null,   // respuesta de get_missions
  until: 0,     // cuándo cambian
  dirty: true,  // se ha jugado desde la última vez que se pidieron
  busy: false,
  asked: false, // ya se pidieron una vez, con o sin suerte

  async refresh() {
    if (online.status !== 'ready' || this.busy || (!this.dirty && Date.now() < this.until)) return;
    const old = this.data;
    this.busy = true;
    this.dirty = false;
    try {
      const data = await online.call('get_missions', {}, 1);
      this.data = data;
      this.until = Date.now() + data.left * 1000;
      if (online.wallet && data.wallet && state.screen !== 'game') online.wallet = data.wallet;
      if (online.wallet && levelOf(online.wallet.points) > online.wallet.level) await online.loadShop(); // hay premios de nivel por recibir
      const news = old ? [() => this.announce(old, data, 'missionDone', 'missionsAll'), () => this.announce(old.week, data.week, 'weekDone', 'weekAll'), () => quests.announce(old, data)] : [];
      const tell = () => { while (news.length) if (news.shift()()) { setTimeout(tell, 3600); return; } }; // una después de la otra
      tell();
    } catch { this.dirty = true; /* se intenta en la próxima pantalla */ }
    this.busy = false;
    this.asked = true;
    render();
  },

  paid(board) { return board.list ? board.list.filter((mission) => mission.paid).length : 0; },

  /** Avisa de las que se han cumplido desde la última consulta. */
  announce(old, board, one, all) {
    const fresh = old && old.day && old.day === board.day ? this.paid(board) - this.paid(old) : 0;
    if (fresh <= 0) return false;
    toast(t(this.paid(board) === board.list.length ? all : one, { n: board.coins * fresh }));
    sound.success();
    return true;
  },

  text({ kind, goal }) {
    const kinds = TEXT[state.lang].missionKinds;
    const key = kind === 'wins' && goal === 1 ? 'win' : kind === 'conquest' && goal === 1 ? 'conquestOne' : kind === 'isles' && goal === 1 ? 'isle' : kind === 'friend' && goal > 1 ? 'friends' : kinds[kind] ? kind : 'category';
    return kinds[key].replace('{n}', goal).replace('{category}', key === 'category' ? categoryName(kind) : '');
  },

  draw() {
    const { data } = this;
    document.querySelectorAll('[data-missions]').forEach((button) => {
      const home = state.screen === 'home';
      button.hidden = !data || (home ? Boolean(state.challenge || state.invite) : !online.user);
      if (!data) return;
      const label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = t('missionsCount', { n: this.paid(data), total: data.list.length }) + (quests.waiting ? '. ' + t('questReady') : '');
      button.classList.toggle('is-calling', quests.waiting > 0);
      button.querySelector('.pips').replaceChildren(label, ...data.list.map((mission) => {
        const pip = document.createElement('i');
        pip.classList.toggle('is-done', Boolean(mission.paid));
        return pip;
      }));
    });
    if ($('missionsDialog').open) this.drawList();
  },

  drawList() {
    const { data } = this;
    const { week } = data;
    quests.show(quests.tab);
    this.drawBoard('mission', data);
    $('missionsLeft').textContent = t('missionsLeft', { time: this.time((this.until - Date.now()) / 1000) });
    $('weekBoard').hidden = !week.list;
    $('weekOpens').hidden = Boolean(week.list);
    if (week.list) {
      this.drawBoard('week', week);
      $('weekLeft').textContent = t('weekLeft', { time: this.time(week.left - (data.left - (this.until - Date.now()) / 1000)) });
    }
    $('missionsSignIn').hidden = Boolean(online.user);
  },

  time(seconds) {
    const minutes = Math.max(1, Math.ceil(seconds / 60));
    const hours = Math.floor(minutes / 60);
    return hours >= 48 ? t('daysLeft', { n: Math.round(hours / 24) }) : t(hours ? 'hours' : 'minutes', { h: hours, m: minutes % 60 }).replace(/ /g, '\u00a0');
  },

  drawBoard(id, board) {
    $(id + 'Prize').replaceChildren(money('coins', board.coins), money('silver', board.silver));
    $(id + 'sPrize').replaceChildren(money('diamonds', board.diamonds));
    $(id + 'List').replaceChildren(...board.list.map((mission) => this.row(this.text(mission), mission.done, mission.goal, mission.paid, mission.paid && t('missionPaid'), this.road(mission.kind))));
  },

  /* ---- El botón «Jugar» ---- */
  /** Qué hace en una misión; nada si no hay cómo avanzar ahora en ella. */
  road(kind) {
    if (!online.nickname || pocket.on) return null;
    if (kind === 'days') { // la primera de hoy que falte
      const next = this.data.list.find((mission) => !mission.paid);
      return next ? this.road(next.kind) : null;
    }
    return MISSION_ROADS[kind] || (() => this.home('trivia', MISSION_THEMES[kind] || (isCategory(kind) ? kind : '')));
  },

  async go(road, text) {
    if (state.phase === 'loading') return;
    if ($('missionsDialog').open) $('missionsDialog').close();
    if (state.game && state.game.live) live.leave();
    if (state.screen === 'run') state.game = null;
    clearChallenge();
    await road();
    if (!coach.step && !document.querySelector('dialog[open]')) toast(text); // qué había que hacer
  },

  /** A Trivia o a Pergamino Roto, con el botón de empezar a la vista. theme: el que queda marcado. */
  home(name, theme) {
    menu.set(name);
    if (theme) {
      $('pairToggle').checked = false;
      themes.join(false);
      themes.pick([theme]);
    }
    if (state.screen !== 'home') showScreen('home');
    menu.open(name);
    const plate = theme && themes.inputs.find((input) => input.checked).nextElementSibling;
    this.aim($('startBtn'), plate);
    if (plate && document.documentElement.classList.contains('low')) [plate, $('startBtn')].forEach((el) => el.scrollIntoView({ block: 'nearest' })); // acostado suelen caber los dos, uno al lado del otro
  },

  race(mode) {
    this.home('trivia');
    if (!document.querySelector('dialog[open]')) solo.open(mode);
  },

  /** A la lista de amigos, para retarlos; si aún no tiene, a crear una sala. */
  friends() {
    if (online.friends && (online.friends.friends || []).length) { openFriends(); return; }
    this.home('trivia');
    this.aim($('roomBtns'));
  },

  /** Lleva la vista a algo y lo hace brillar un momento. */
  aim(...targets) {
    document.querySelectorAll('.is-aim').forEach((el) => el.classList.remove('is-aim'));
    targets[0].scrollIntoView({ block: 'center' });
    targets.filter(Boolean).forEach((el) => {
      el.classList.add('is-aim');
      el.addEventListener('animationend', () => el.classList.remove('is-aim'), { once: true });
    });
  },

  /** Una misión con su barra. label: lo que se lee en vez de lo que falta; road: a dónde lleva su botón. */
  row(text, done, goal, isDone, label, road) {
    const item = document.createElement('li');
    item.classList.toggle('is-done', Boolean(isDone));
    const name = document.createElement('span');
    name.textContent = text;
    const count = document.createElement('strong');
    count.textContent = label || done + '/' + goal;
    const bar = document.createElement('span');
    bar.className = 'mission-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--done', isDone ? 1 : done / goal);
    item.append(name, count, bar);
    if (road && !isDone) {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'buy', textContent: t('play') });
      button.setAttribute('aria-label', t('play') + ': ' + text);
      button.addEventListener('click', () => this.go(road, text));
      item.append(button);
    }
    return item;
  },

  /** tab: 'missions' o 'guards', los guardianes que se ganan con ellas. */
  open(tab = 'missions') {
    if (!this.data) return;
    quests.tab = tab;
    $('missionsDialog').showModal();
    this.drawList();
    $('questPage').scrollTop = $('missionPage').scrollTop = 0;
    this.refresh(); // por si cambiaron con el juego abierto
  }
};

/** Versiones nuevas: sw.js las descarga enteras y aquí se decide cuándo empezar a usarlas. */
const updates = {
  registration: null,
  ready: false,       // hay otra versión descargada y esta página es de la anterior
  hiddenAt: 0,

  /** Busca una versión nueva y, si la hay, espera a que se descargue. */
  async check(onFound) {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    try {
      await Promise.race([this.registration.update(), wait(2500)]);
    } catch { return; /* sin conexión */ }
    const { installing, waiting, active } = this.registration; // pudo instalarse mientras se preguntaba
    const worker = installing || waiting || (active !== navigator.serviceWorker.controller && active);
    if (!worker) return;
    if (onFound) onFound();
    await Promise.race([wait(20000), new Promise((resolve) => {
      const look = () => { if (['activated', 'redundant'].includes(worker.state)) resolve(); };
      worker.addEventListener('statechange', look);
      look();
    })]);
  },

  /** Al abrir el juego: la versión nueva se instala durante la pantalla de carga. */
  async start(url) {
    const sw = navigator.serviceWorker;
    let current = Boolean(sw.controller); // en la primera visita la página ya es la última
    const first = !current;
    sw.addEventListener('controllerchange', () => {
      this.ready = current;
      current = true;
      // Con una conexión lenta llega con el juego ya abierto: se pone en cuanto no haya nada a medias
      if (this.ready && !this.timer) this.timer = setInterval(() => this.applyIdle(), 1500);
    });
    try {
      this.registration = await sw.register('sw.js');
    } catch { return; }
    if (first) return;
    await this.check(() => { $('loadingTip').textContent = t('updating'); });
    if (this.ready) await this.apply(url);
    setInterval(() => { if (!document.hidden && !this.ready) this.check(); }, 600000); // por si se queda abierto
  },

  /** Vuelve a abrir el juego con la versión nueva; nunca dos veces seguidas. */
  apply(url) {
    const last = Number(store.get('updated')) || 0;
    if (Date.now() - last < 60000) return null;
    store.set('updated', String(Date.now()));
    store.set('fresh', '1');
    window.location.replace(url.split('#')[0]); // con almohadilla no se volvería a cargar
    return new Promise(() => {}); // se queda la pantalla de carga
  },

  /** La pone si el jugador está en el menú y no tiene nada a medias. */
  applyIdle() {
    const idle = this.ready && loading.done && state.screen === 'home' && !state.menu && state.phase === 'idle' && !document.hidden && !coach.step
      && !state.challenge && !state.invite && !state.linking && online.status !== 'loading' && !document.querySelector('dialog[open]') && document.activeElement.tagName !== 'INPUT';
    if (idle) this.apply(window.location.href);
  },

  /** Al volver a la app después de un rato. */
  async resume() {
    if (!this.registration || Date.now() - this.hiddenAt < 60000) return;
    if (!this.ready) await this.check();
    this.applyIdle();
  }
};

/* Pantalla de carga: avanza al llegar las letras y al conectar la cuenta. La
   primera vez de cada visita dura lo justo para verse; sin conexión se retira igual. */
const loading = {
  steps: 1,
  finished: null,

  step() {
    if (this.done) return; // con la red muy lenta, el juego ya se abrió
    this.steps++;
    $('loadingFill').style.width = Math.round(this.steps / 3 * 100) + '%';
    if (this.steps === 3) setTimeout(() => this.ready(), 350); // deja ver la barra llena
  },

  tip() {
    if (this.done) return;
    const { tips } = TEXT[state.lang];
    $('loadingTip').textContent = tips[Math.floor(Math.random() * tips.length)];
  },

  /** updated: se cumple cuando ya no hay una versión nueva ni un idioma que esperar. */
  start(updated) {
    let seen = false;
    try {
      seen = Boolean(sessionStorage.getItem('parchmentblitz.splash'));
      sessionStorage.setItem('parchmentblitz.splash', '1');
    } catch { /* sin almacenamiento */ }
    this.tip();
    $('loadingFill').style.width = '33%';
    document.querySelector('.app').inert = true;
    const loaded = new Promise((resolve) => { this.ready = resolve; });
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    document.fonts.ready.then(() => this.step());
    this.finished = Promise.race([Promise.all([loaded, wait(seen ? 0 : 1800)]), wait(CONFIG.LOADING_MS)]).then(() => updated).then(() => {
      document.querySelector('.app').inert = false;
      $('loading').classList.add('is-done');
      setTimeout(() => $('loading').remove(), 400);
      loading.done = true;
    });
  }
};

/* ---------- 14. Eventos ---------- */
document.addEventListener('pointerdown', () => sound.unlock());
document.addEventListener('click', (event) => {
  sound.unlock();
  const target = event.target.closest('button, a, .category input');
  if (target && target.id !== 'soundBtn' && !target.classList.contains('option')) sound.click();
});

$('langBtn').addEventListener('click', () => $('langDialog').showModal());
document.querySelectorAll('.lang-btn').forEach((button) => button.addEventListener('click', () => languages.choose(button.dataset.lang)));

document.querySelectorAll('[data-missions]').forEach((button) => button.addEventListener('click', () => missions.open()));
document.querySelectorAll('[data-ranks]').forEach((button) => button.addEventListener('click', () => ranks.open()));
document.querySelectorAll('[data-ladder]').forEach((button) => button.addEventListener('click', () => ranks.show(button.dataset.ladder)));
$('giftDialog').addEventListener('close', () => {
  const { notice } = online.gifts.shift() || {};
  if (notice) online.call('read_notice', { p_id: notice }, 1).catch(() => {}); // si falla, volverá a salir
  showGift();
  menu.tour();
});
$('soundBtn').addEventListener('click', () => {
  sound.toggle();
  renderSound();
  toast(TEXT[state.lang].soundModes[sound.mode]);
});

$('categoryField').addEventListener('change', (event) => {
  const { target } = event;
  if (target === $('pairToggle')) themes.join(target.checked);
  else if (target.name === 'category') themes.toggle(target);
  renderHome();
});

$('playerName').addEventListener('input', () => {
  if (state.nameError) { state.nameError = ''; renderHome(); }
});

function showNameError(key) {
  state.nameError = key;
  renderHome();
  $('playerName').focus();
}

$('startForm').addEventListener('submit', (event) => {
  event.preventDefault();
  sound.unlock();
  const isMelee = event.submitter === $('meleeBtn');
  const isTeam = state.invite ? state.invite.team : isMelee || event.submitter === $('teamBtn');
  play({ isLive: Boolean(state.invite) || isTeam || event.submitter === $('liveBtn'), isTeam, isMelee });
});

/** Comprueba el nombre del jugador: true si ya puede jugar. */
async function readyName() {
  // Fuera del inicio no se redibuja el botón de empezar: tras una partida sigue como estaba al prepararla
  const isBusy = state.screen === 'home' ? $('startBtn').disabled : state.phase === 'loading' || (!online.user && !CONFIG.GUESTS);
  if (isBusy || (online.status !== 'ready' && !pocket.on)) return false;
  const typed = cleanName($('playerName').value);
  if (!online.user) {
    if (!typed) {
      showNameError('nameError');
      return false;
    }
    store.set('name', typed);
  } else if (!online.nickname) { // primera partida con cuenta: reserva el nombre de usuario
    $('startBtn').disabled = true;
    const error = await saveUsername(typed);
    if (error) {
      showNameError(error);
      return false;
    }
    addByLink(); // venía del enlace de un amigo
  }
  state.name = online.nickname || typed;
  return true;
}

async function play({ isLive, isTeam, isMelee, category = chosenCategory() }) {
  if (!await readyName()) return;
  state.category = state.challenge ? state.challenge.category : category;
  const { invite } = state;
  if (!(invite && (invite.realm || invite.page)) && !await roster.ready(invite ? invite.category : state.category)) { renderHome(); return; }
  if (isLive) startLive(isTeam, isMelee); else if (state.challenge) startDuel(); else startMatch();
}

document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => { sound.unlock(); solo.open(button.dataset.mode); }));
$('runAgain').addEventListener('click', () => { if (state.game.live) requestRematch(); else solo.start(state.game.run.mode, state.game.run.words); });
$('railHome').addEventListener('click', () => $(HOME_BUTTONS[state.screen] || 'menuBack').click());
$('runHome').addEventListener('click', () => {
  if (state.game.live) live.leave(); else state.game = null;
  showScreen('home');
});
$('triviaOpen').addEventListener('click', () => { sound.unlock(); menu.open('trivia'); });
$('wordsOpen').addEventListener('click', () => { sound.unlock(); menu.open('words'); });
$('menuBack').addEventListener('click', () => menu.open(''));
$('tiles').addEventListener('click', (event) => words.place([...$('tiles').children].indexOf(event.target)));
$('cells').addEventListener('click', (event) => words.remove([...$('cells').children].indexOf(event.target)));
$('wordUndo').addEventListener('click', () => words.remove());
$('wordPass').addEventListener('click', () => words.pass());
document.querySelectorAll('.join').forEach((box) => {
  box.querySelector('button').addEventListener('click', () => joinByCode(box));
  box.querySelector('input').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // Intro no debe iniciar una partida normal
    joinByCode(box);
  });
});
document.querySelectorAll('[data-emotes]').forEach((button) => button.addEventListener('click', () => emotes.toggle(!emotes.open)));
$('emoteMute').addEventListener('click', () => emotes.mute());
$('emoteClose').addEventListener('click', () => emotes.toggle(false));
document.addEventListener('pointerdown', (event) => { // tocar fuera lo cierra
  if (emotes.open && !event.target.closest('#emotePanel, [data-emotes]')) emotes.toggle(false);
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && emotes.open) emotes.toggle(false); });
window.addEventListener('popstate', () => back.pressed());
// Como en una app: mantener pulsado no abre el menú del navegador
document.addEventListener('contextmenu', (event) => {
  if (window.matchMedia('(pointer: coarse)').matches && !event.target.closest('input')) event.preventDefault();
});
$('declineBtn').addEventListener('click', () => {
  const { back } = state.invite || {}; // si escribió el código, vuelve adonde estaba
  clearChallenge();
  if (back) back(); else renderHome();
});
$('copyBtn').addEventListener('click', () => copyLink($('linkField'), 'copied'));
$('inviteCopy').addEventListener('click', () => copyLink($('roomField'), 'inviteCopied'));
$('leaveBtn').addEventListener('click', () => { live.leave(); showScreen('home'); });
$('teamCopy').addEventListener('click', () => copyLink($('teamField'), 'inviteCopied'));
$('teamLeave').addEventListener('click', () => { live.leave(); showScreen('home'); });
[['teamStart', 'start_team'], ['teamSwitch', 'switch_team']].forEach(([id, action]) => $(id).addEventListener('click', async () => {
  $(id).disabled = true;
  try {
    await online.call(action, { p_game: state.game.id });
  } catch (error) {
    toast(t(['team_full', 'team_empty', 'melee_empty'].includes(error.message) ? error.message : 'friendError'));
  }
  live.poll();
}));
$('rematchBtn').addEventListener('click', requestRematch);
document.querySelectorAll('.power').forEach((button) => button.addEventListener('click', () => usePower(button.dataset.power)));
$('talent').addEventListener('click', () => talent.use());
powerTip.init();
// Al volver de WhatsApp, la sala se actualiza enseguida
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { // sin esto, la música seguiría sonando con el juego cerrado
    if (sound.ctx) sound.ctx.suspend().catch(() => {});
    updates.hiddenAt = Date.now();
    pocket.keep();
    if (online.user) online.call('step_away').catch(() => {}); // los amigos dejan de verlo en línea
    return;
  }
  updates.resume();
  if (sound.ctx && !sound.muted) sound.unlock();
  live.poll();
  social.poll();
  tourney.refresh();
  checkDiamonds();
});
$('againBtn').addEventListener('click', () => {
  if (state.game.tournament) { tourney.open(state.game.tournament); return; }
  if (state.challenge && !state.challenge.recorded && !state.game.friend) { startDuel(); return; } // repetir un reto por enlace
  if (state.game.live) live.stop();
  startMatch();
});
$('homeBtn').addEventListener('click', () => { if (state.game.live) live.leave(); clearChallenge(); showScreen('home'); });

$('introNext').addEventListener('click', introNext);
$('introSeal').addEventListener('click', introNext);
$('introSkip').addEventListener('click', () => $('intro').close());
$('introPlay').addEventListener('click', () => $('intro').close());
$('coachNext').addEventListener('click', () => coach.next());
$('coachSkip').addEventListener('click', () => coach.skip());
window.addEventListener('stage', fitUser);
document.fonts.ready.then(fitUser);
for (const type of ['stage', 'scroll']) window.addEventListener(type, () => { if (coach.step) coach.draw(); }, { capture: true, passive: true });
$('intro').addEventListener('close', () => { lessons.learn('intro'); showGift(); menu.tour(); });
$('howTo').addEventListener('click', () => (state.words ? tutorial.startWords() : tutorial.start()));

document.querySelectorAll('[data-earn]').forEach((button) => button.addEventListener('click', () => {
  $('earnDialog').showModal();
  renderEarn();
  $('earnList').scrollTop = 0;
}));
$('earnDialog').addEventListener('close', () => {
  if ($('earnDialog').returnValue === 'shop') openShop();
  $('earnDialog').returnValue = '';
});
['shopNav', 'homePurse', 'resultShop'].forEach((id) => $(id).addEventListener('click', () => {
  if (state.game && state.game.live) live.leave();
  openShop();
}));
['friendsNav', 'resultFriends'].forEach((id) => $(id).addEventListener('click', () => {
  if (state.game && state.game.live) live.leave();
  clearChallenge();
  openFriends();
}));
$('tourneyBtn').addEventListener('click', () => { sound.unlock(); tourney.openList(); });
pocket.init();
near.init();
realm.init();
campaign.init();
kingdom.init();
story.init();
fair.init();
mini.init();
mine.init();
books.init();
inbox.init();
alerts.init();
exchange.init();
globe.init();
album.init();
chat.start();
$('tourneysRetry').addEventListener('click', () => { if (online.status === 'failed') window.location.reload(); else tourney.refresh(); });
$('tourneyRetry').addEventListener('click', () => { if (online.status === 'failed') window.location.reload(); else tourney.refresh(); });
$('tourneysHome').addEventListener('click', () => showScreen('home'));
$('tourneyBack').addEventListener('click', () => tourney.openList());
$('tourneyNew').addEventListener('click', () => tourney.openForm());
$('tourneyCategory').addEventListener('change', () => tourney.drawSecond());
$('tourneyCancel').addEventListener('click', () => $('tourneyDialog').close());
$('tourneyForm').addEventListener('submit', (event) => { event.preventDefault(); tourney.create(); });
$('tourneyAmount').addEventListener('input', () => tourney.setAmount($('tourneyAmount').value));
document.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => tourney.step(Number(button.dataset.step))));
$('tourneyCodeForm').addEventListener('submit', (event) => { event.preventDefault(); tourney.byCode(); });
$('tourneyGo').addEventListener('click', () => { sound.unlock(); tourney.go(); });
$('tourneySignIn').addEventListener('click', signIn);
$('tourneyCopy').addEventListener('click', () => copyLink($('tourneyField'), 'copied'));
$('tourneyClose').addEventListener('click', () => tourney.close());
function categoryOption(category) {
  const option = document.createElement('option');
  option.value = option.dataset.cat = category;
  return option;
}
$('boardCategory').append(...Object.keys(COUNTRIES).map(categoryOption));
if (myCountry) $('moreCountries').before(categoryPlate(myCountry));
$('moreCountries').addEventListener('click', () => {
  const plates = Object.keys(COUNTRIES).filter((country) => country !== myCountry).map((country) => categoryPlate(country));
  $('moreCountries').replaceWith(...plates);
  themes.pick(themes.picked);
  plates[0].querySelector('input').focus();
});
const wordThemes = document.createElement('optgroup');
wordThemes.dataset.group = 'words';
wordThemes.append(...CATEGORIES.filter((category) => category.startsWith('words')).map(categoryOption));
$('tourneyCategory').append(...CATEGORIES.filter((category) => !category.startsWith('words')).map(categoryOption), wordThemes);
$('friendsRetry').addEventListener('click', () => { if (online.status === 'failed') window.location.reload(); else social.poll(); });
$('friendsHome').addEventListener('click', () => showScreen('home'));
$('friendsPickName').addEventListener('click', openRanking);
$('codeCopy').addEventListener('click', () => copyLink($('codeField'), 'codeCopied'));
$('addForm').addEventListener('submit', (event) => {
  event.preventDefault();
  $('addInput').blur(); // que el teclado del teléfono no tape los resultados
  finder.run();
});
$('addInput').addEventListener('input', () => finder.type());
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-friend]');
  if (button) social.ask(button.dataset.friend, button.dataset.name);
});
$('duelCancel').addEventListener('click', () => $('duelDialog').close());
$('duelPairToggle').addEventListener('change', (event) => { state.duelJoin = event.target.checked ? '' : null; renderDuelDialog(); });
$('duelRaid').addEventListener('click', () => {
  $('duelDialog').close();
  kingdom.raidFriend(state.duelFriend.name);
});
$('duelLive').addEventListener('click', duelLive);
$('duelSave').addEventListener('click', () => { $('duelDialog').close(); leaveDuel(state.duelFriend, state.duelCategory); });
$('duelChange').addEventListener('click', () => pickDuelTheme(null));
$('lobbySave').addEventListener('click', () => leaveDuel(state.room.invited, state.room.category));
$('callAccept').addEventListener('click', () => acceptChallenge(social.call));
$('callDecline').addEventListener('click', () => $('callDialog').close('declined'));
$('callDialog').addEventListener('cancel', (event) => { event.preventDefault(); $('callDialog').close('declined'); });
$('callDialog').addEventListener('close', () => {
  if ($('callDialog').returnValue !== 'declined') return;
  $('callDialog').returnValue = '';
  social.declined = social.call.id;
  online.call('decline_challenge', { p_id: social.call.id }, 1).catch(() => {});
});
$('shopRetry').addEventListener('click', openShop);
$('shopHome').addEventListener('click', () => showScreen('home'));
$('rankNav').addEventListener('click', openRanking);
$('homeAccount').addEventListener('click', openRanking);
$('homeRetry').addEventListener('click', () => { if (pocket.on) pocket.look(true); else window.location.reload(); });
$('saveRanking').addEventListener('click', openRanking);
$('rankHome').addEventListener('click', () => showScreen('home'));
$('boardRetry').addEventListener('click', loadBoard);
$('boardModes').append(...Object.entries({ all: 'trophy', trivia: 'general', words: 'scroll', conquest: 'conquest', kingdom: 'fort', story: 'story', minis: 'fair' }).map(([mode, icon]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.mode = mode;
  const image = symbol(icon);
  image.setAttribute('class', ['conquest', 'fort'].includes(icon) ? 'icon solid' : 'icon');
  button.append(image, document.createElement('span'));
  button.addEventListener('click', () => { state.board.mode = mode; loadBoard(); });
  return button;
}));
$('weekBtn').addEventListener('click', () => { state.board.weekly = true; loadBoard(); });
$('allTimeBtn').addEventListener('click', () => { state.board.weekly = false; loadBoard(); });
$('boardCategory').addEventListener('change', (event) => { state.board.category = event.target.value; loadBoard(); });
document.querySelectorAll('.btn-google').forEach((button) => button.addEventListener('click', signIn));
$('nickForm').addEventListener('submit', submitNickname);
$('nickCancel').addEventListener('click', () => { state.editingNick = false; state.nickError = ''; renderRanking(); });
$('photoChange').addEventListener('click', () => {
  openShop();
  const section = document.querySelector('[data-kind=avatar]');
  if (section) section.scrollIntoView();
});
blow.init();
roster.init();
document.querySelectorAll('[data-share]').forEach((button) => button.addEventListener('click', () => {
  if (button.getAttribute('aria-disabled') === 'true') return;
  bet.choose(Number(button.dataset.share));
}));
$('nickChange').addEventListener('click', () => { state.editingNick = true; $('nickInput').value = online.nickname; renderRanking(); $('nickInput').focus(); });
$('signOut').addEventListener('click', signOut);
$('deleteAccount').addEventListener('click', deleteAccount);

// Teclado: 1-4 o A-D para responder; en «Pergamino Roto», las letras
document.addEventListener('keydown', (event) => {
  if (state.screen !== 'game' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toUpperCase();
  if (!$('wordBoard').hidden) {
    if (key === 'BACKSPACE') words.remove();
    else if (key.length === 1) words.type(key);
    return;
  }
  const position = LETTERS.includes(key) ? LETTERS.indexOf(key) : ['1', '2', '3', '4'].indexOf(key);
  if (position >= 0) { sound.unlock(); answer(position); }
});

/* ---------- 15. Arranque ---------- */
(function init() {
  const params = new URLSearchParams(window.location.search);
  const lang = languages.pick(params.get('idioma'), store.get('lang'), navigator.language || 'es');
  state.lang = TEXT[lang] ? lang : 'en';
  render();
  const spoken = TEXT[lang] || Promise.race([languages.load(lang), new Promise((_, reject) => setTimeout(reject, 8000))])
    .then(() => { state.lang = lang; render(); loading.tip(); }).catch(() => {}); // sin él, el juego sigue en inglés
  if (returnToApp(params)) return;
  // Al volver de Google no se busca: recargar perdería la entrada
  const canUpdate = 'serviceWorker' in navigator && window.location.protocol === 'https:' && !params.has('code') && !params.has('error');
  loading.start(Promise.all([canUpdate && updates.start(window.location.href), spoken]));
  loading.finished.then(() => {
    if (store.get('fresh') === '1') { store.set('fresh', ''); toast(t('updated')); }
    showGift();
    menu.tour();
  });
  offerApp(params);
  connect(params).finally(() => { state.linking = false; menu.tour(); alerts.sync(); });
  if (params.has('ir')) alerts.go(params.get('ir')); // se abrió tocando un aviso
})();
