'use strict';

/* =========================================================
   ParchmentBlitz · lógica del juego
   ========================================================= */

/* ---------- 1. Configuración ---------- */
const CONFIG = {
  // Dirección pública del juego, p. ej. 'https://midominio.com/'.
  // Vacía: los enlaces de reto usan la dirección donde esté abierta la página.
  SITE_URL: '',
  QUESTIONS_PER_DUEL: 7,
  SECONDS: 10,
  HURRY_SECONDS: 3,
  BASE_POINTS: 100,      // igual que en supabase/schema.sql
  POINTS_PER_SECOND: 10,
  FEEDBACK_MS: 2400,
  EXTRA_SECONDS: 5,      // comodín de tiempo
  FREEZE_SECONDS: 3,     // el reloj se detiene al usar cualquier comodín
  POLL_MS: 900,          // cada cuánto se consulta la sala en vivo
  LOST_MS: 25000,        // sin conexión durante este tiempo se abandona la sala
  MAX_NAME: 18
};
const MAX_SCORE = CONFIG.QUESTIONS_PER_DUEL * (CONFIG.BASE_POINTS + CONFIG.SECONDS * CONFIG.POINTS_PER_SECOND);
const CATEGORIES = ['general', 'history', 'geography', 'science'];
const LETTERS = ['A', 'B', 'C', 'D'];

/* ---------- 2. Preguntas ----------
   Están en el servidor (tabla private.questions), junto con las respuestas,
   para que nadie pueda verlas aquí. */

/* ---------- 3. Textos de la interfaz ---------- */
const TEXT = {
  es: {
    pageTitle: 'ParchmentBlitz · Duelo de trivia contra el reloj',
    language: 'Idioma',
    ad: 'Publicidad',
    tagline: 'Un duelo de saber contra el reloj',
    categoryLabel: 'Elige tu campo de batalla',
    start: 'Iniciar Duelo',
    accept: 'Aceptar el Duelo',
    decline: 'Rechazar el reto y jugar por mi cuenta',
    account: 'Mi cuenta',
    playAs: 'Juegas como {name}',
    signedIn: 'Sesión iniciada',
    rulesChallenge: 'Este duelo no es en vivo: {name} ya jugó. Tú respondes las mismas 7 preguntas e intentas superar su puntaje.',
    shareHelp: 'Tu rival juega cuando abra el enlace, con las mismas 7 preguntas.',
    rules: '7 preguntas, 10 segundos cada una. Cuanto antes aciertes, más puntos ganas. Puedes usar cada comodín una vez por partida.',
    challengeTitle: 'Te llaman a duelo',
    challenge: '¡{name} te desafía a superar sus {score} puntos en {category}!',
    muteOn: 'Silenciar sonido',
    muteOff: 'Activar sonido',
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
    shareText: '⚔️ ¡{name} te desafía en ParchmentBlitz! Supera sus {score} puntos en {category}. ¿Aceptas el duelo?',
    win: '¡{name} gana el duelo!',
    tie: '¡Duelo empatado!',
    winDetail: 'Has superado a {rival} por {diff} puntos.',
    loseDetail: 'Te faltaron {diff} puntos para igualar a {rival}.',
    tieDetail: 'Ninguno cede. Habrá que batirse de nuevo.',
    ranking: 'Ranking',
    shop: 'Tienda',
    goShop: 'Ir a la tienda',
    shopTitle: 'Tienda del reino',
    shopInvite: 'Entra con tu cuenta para ganar monedas, comprar y guardar tus comodines. Recibirás 3 de cada tipo de regalo.',
    shopError: 'No se pudo cargar la tienda.',
    shopHelp: 'Ganas 1 moneda por cada acierto en partidas normales. Te faltan {n} aciertos para conseguir 25 diamantes.',
    diamondsSoon: 'Próximamente podrás comprar diamantes.',
    coins: '{n} monedas',
    coin: '1 moneda',
    diamonds: '{n} diamantes',
    kinds: { power: 'Comodines', title: 'Títulos', frame: 'Marcos para tu foto' },
    kindHelp: { power: 'Puedes usar uno de cada tipo por partida.', title: 'Se ven junto a tu nombre en el ranking.', frame: 'Se ven en el ranking y en los duelos.' },
    items: {
      time: ['+5 segundos', 'Más tiempo para responder'],
      half: ['50:50', 'Quita dos respuestas incorrectas'],
      chance: ['Doble oportunidad', 'Si fallas, eliges otra vez'],
      pack: ['Cofre de comodines', '5 de cada tipo'],
      title_scribe: ['Escriba Real'],
      title_keeper: ['Guardián del Reloj'],
      title_sage: ['Sabio del Reino'],
      title_blitz: ['Rayo del Pergamino'],
      frame_bronze: ['Marco de bronce'],
      frame_emerald: ['Marco de esmeralda'],
      frame_gold: ['Marco de oro'],
      frame_fire: ['Marco de fuego']
    },
    have: 'Tienes {n}',
    equip: 'Usar',
    unequip: 'Quitar',
    buyConfirm: '¿Comprar «{item}» por {price}?',
    bought: 'Compra realizada',
    not_enough: 'No te alcanza todavía. ¡Sigue jugando!',
    buyError: 'No se pudo completar. Revisa tu saldo antes de volver a intentarlo.',
    no_powerups: 'Ya no te quedan comodines de este tipo.',
    claimNoPowers: 'No se pudo guardar el puntaje: usaste comodines que tu cuenta ya no tiene.',
    gift: '¡7 días seguidos! Regalo: {item}',
    earned: 'Ganaste {coins}',
    earnedBoth: 'Ganaste {coins} y {diamonds}',
    stock: '×{n}',
    howTo: 'Cómo se juega',
    introSkip: 'Saltar',
    introNext: 'Siguiente',
    introStart: 'A jugar',
    introOpen: 'Romper el sello',
    intro: [
      ['Vence al reloj', 'Responde 7 preguntas con 10 segundos para cada una. Cuanto más rápido aciertes, más puntos ganas.'],
      ['Usa tus comodines', '50:50, +5 segundos y Doble oportunidad. Al usar uno, el reloj se congela 3 segundos.'],
      ['Reta y conquista', 'Juega en vivo con un amigo, sube en el ranking y gana monedas para la tienda.']
    ],
    preparing: 'Preparando el duelo…',
    checking: 'Comprobando…',
    connectionLost: 'Se perdió la conexión y la partida no se pudo terminar.',
    saveFriendly: 'Los duelos por enlace son amistosos y no cuentan para el ranking.',
    saveDone: 'Puntaje guardado en el ranking global.',
    seeRanking: 'Ver ranking',
    google: 'Continuar con Google',
    orGuest: 'o juega como invitado',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'Escribe tu nombre',
    nameError: 'Escribe tu nombre para jugar.',
    live: 'Duelo en vivo con un amigo',
    joinRoom: 'Entrar a la sala',
    liveTitle: 'Duelo en vivo',
    liveInvite: '¡{name} te espera para un duelo en vivo de {category}!',
    rulesLive: 'Los dos responden las mismas 7 preguntas a la vez. Gana quien sume más puntos.',
    lobbyTitle: 'Sala de duelo',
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
    inviteText: '⚔️ ¡{name} te espera en ParchmentBlitz para un duelo EN VIVO de {category}! Entra ya:',
    room_unavailable: 'Esa sala ya no está disponible. Pide otro enlace o crea tu propia sala.',
    thinking: 'Pensando…',
    rivalHit: '✓ Acertó',
    rivalMiss: '✗ Falló',
    rivalGone: 'Sin conexión',
    waitAnswer: 'Esperando a {name}…',
    powers: 'Comodines',
    powerHalf: 'Quita dos',
    powerTime: 'Más tiempo',
    powerChance: 'Oportunidad',
    powerChanceTitle: 'Doble',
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
    saveLive: 'Los duelos en vivo son amistosos y no cuentan para el ranking.',
    saveInvite: 'Entra con tu cuenta para guardar este puntaje en el ranking global.',
    saveNoName: 'Puntaje guardado. Elige un nombre de usuario para aparecer en el ranking.',
    connecting: 'Conectando…',
    offline: 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
    startError: 'No se pudo iniciar el duelo. Inténtalo de nuevo.',
    rate_limit: 'Has jugado muchas partidas seguidas. Descansa un rato y vuelve.',
    signInError: 'No se pudo entrar. Inténtalo de nuevo.',
    boardTitle: 'Ranking global',
    boardHelp: 'Suma tu mejor partida de cada categoría.',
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
    nickChange: 'Cambiar nombre de usuario',
    nickHint: 'Después de este cambio tendrás que esperar 30 días para volver a cambiarlo.',
    nickWait: 'Podrás cambiar tu nombre de usuario a partir del {date}.',
    cancel: 'Cancelar',
    nickSaved: 'Nombre de usuario guardado',
    nickname_taken: 'Ese nombre de usuario ya está en uso. Prueba con otro.',
    nickname_length: 'El nombre de usuario debe tener entre 2 y 18 caracteres.',
    nickname_cooldown: 'Todavía no puedes volver a cambiar tu nombre de usuario.',
    nickError: 'No se pudo guardar el nombre de usuario. Inténtalo de nuevo.',
    signOut: 'Cerrar sesión',
    deleteAccount: 'Eliminar cuenta',
    deleteConfirm: '¿Eliminar tu cuenta, tu nombre de usuario y todos tus puntajes? No se puede deshacer.',
    deleted: 'Cuenta eliminada',
    deleteError: 'No se pudo eliminar la cuenta. Inténtalo de nuevo.',
    privacy: 'Privacidad',
    categories: { general: 'Cultura General', history: 'Historia Mundial', geography: 'Geografía', science: 'Ciencia y Misterios' },
    ranks: [
      ['Aprendiz', 'Todo gran sabio empezó barriendo la biblioteca.'],
      ['Escriba', 'Tu pluma ya conoce el camino de los libros.'],
      ['Erudito', 'Los consejeros del reino piden tu opinión.'],
      ['Gran Maestro', 'Hasta el reloj se inclina a tu paso.']
    ]
  },
  en: {
    pageTitle: 'ParchmentBlitz · Trivia duel against the clock',
    language: 'Language',
    ad: 'Advertisement',
    tagline: 'A duel of wits against the clock',
    categoryLabel: 'Choose your battlefield',
    start: 'Start Duel',
    accept: 'Accept the Duel',
    decline: 'Decline and play on my own',
    account: 'My account',
    playAs: 'You play as {name}',
    signedIn: 'Signed in',
    rulesChallenge: 'This duel is not live: {name} has already played. You answer the same 7 questions and try to beat their score.',
    shareHelp: 'Your rival plays when they open the link, with the same 7 questions.',
    rules: '7 questions, 10 seconds each. The sooner you get it right, the more you score. You can use each power-up once per game.',
    challengeTitle: 'You have been challenged',
    challenge: '{name} challenges you to beat their {score} points in {category}!',
    muteOn: 'Mute sound',
    muteOff: 'Turn sound on',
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
    shareText: '⚔️ {name} challenges you on ParchmentBlitz! Beat their {score} points in {category}. Do you accept the duel?',
    win: '{name} wins the duel!',
    tie: 'The duel is a draw!',
    winDetail: 'You beat {rival} by {diff} points.',
    loseDetail: 'You were {diff} points short of matching {rival}.',
    tieDetail: 'Neither yields. A rematch is in order.',
    ranking: 'Ranking',
    shop: 'Shop',
    goShop: 'Go to the shop',
    shopTitle: 'Kingdom shop',
    shopInvite: 'Sign in to earn coins, buy items and keep your power-ups. You will get 3 of each as a gift.',
    shopError: 'Could not load the shop.',
    shopHelp: 'You earn 1 coin per correct answer in normal games. {n} more correct answers until you get 25 diamonds.',
    diamondsSoon: 'Buying diamonds is coming soon.',
    coins: '{n} coins',
    coin: '1 coin',
    diamonds: '{n} diamonds',
    kinds: { power: 'Power-ups', title: 'Titles', frame: 'Frames for your photo' },
    kindHelp: { power: 'You can use one of each per game.', title: 'Shown next to your name in the ranking.', frame: 'Shown in the ranking and in duels.' },
    items: {
      time: ['+5 seconds', 'More time to answer'],
      half: ['50:50', 'Removes two wrong answers'],
      chance: ['Double Chance', 'If you miss, choose again'],
      pack: ['Power-up chest', '5 of each'],
      title_scribe: ['Royal Scribe'],
      title_keeper: ['Keeper of the Clock'],
      title_sage: ['Sage of the Realm'],
      title_blitz: ['Parchment Lightning'],
      frame_bronze: ['Bronze frame'],
      frame_emerald: ['Emerald frame'],
      frame_gold: ['Gold frame'],
      frame_fire: ['Fire frame']
    },
    have: 'You have {n}',
    equip: 'Use',
    unequip: 'Remove',
    buyConfirm: 'Buy “{item}” for {price}?',
    bought: 'Purchase complete',
    not_enough: 'Not enough yet. Keep playing!',
    buyError: 'Could not complete it. Check your balance before trying again.',
    no_powerups: 'You have none of these power-ups left.',
    claimNoPowers: 'The score could not be saved: you used power-ups your account no longer has.',
    gift: '7 days in a row! Gift: {item}',
    earned: 'You earned {coins}',
    earnedBoth: 'You earned {coins} and {diamonds}',
    stock: '×{n}',
    howTo: 'How to play',
    introSkip: 'Skip',
    introNext: 'Next',
    introStart: 'Play',
    introOpen: 'Break the seal',
    intro: [
      ['Beat the clock', 'Answer 7 questions with 10 seconds for each. The faster you get them right, the more points you earn.'],
      ['Use your power-ups', '50:50, +5 seconds and Double Chance. Using one freezes the clock for 3 seconds.'],
      ['Challenge and conquer', 'Play live with a friend, climb the ranking and earn coins for the shop.']
    ],
    preparing: 'Preparing the duel…',
    checking: 'Checking…',
    connectionLost: 'The connection was lost and the game could not be finished.',
    saveFriendly: 'Link duels are friendly and do not count towards the ranking.',
    saveDone: 'Score saved to the global ranking.',
    seeRanking: 'See ranking',
    google: 'Continue with Google',
    orGuest: 'or play as a guest',
    nameLabel: 'Your name',
    namePlaceholder: 'Enter your name',
    nameError: 'Enter your name to play.',
    live: 'Live duel with a friend',
    joinRoom: 'Enter the room',
    liveTitle: 'Live duel',
    liveInvite: '{name} is waiting for you in a live {category} duel!',
    rulesLive: 'You both answer the same 7 questions at the same time. The highest score wins.',
    lobbyTitle: 'Duel room',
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
    inviteText: '⚔️ {name} is waiting for you on ParchmentBlitz for a LIVE {category} duel! Join now:',
    room_unavailable: 'That room is no longer available. Ask for another link or create your own room.',
    thinking: 'Thinking…',
    rivalHit: '✓ Correct',
    rivalMiss: '✗ Wrong',
    rivalGone: 'Offline',
    waitAnswer: 'Waiting for {name}…',
    powers: 'Power-ups',
    powerHalf: 'Remove two',
    powerTime: 'More time',
    powerChance: 'Chance',
    powerChanceTitle: 'Double',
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
    saveLive: 'Live duels are friendly and do not count towards the ranking.',
    saveInvite: 'Sign in to save this score to the global ranking.',
    saveNoName: 'Score saved. Choose a username to appear in the ranking.',
    connecting: 'Connecting…',
    offline: 'Could not connect. Check your connection and try again.',
    startError: 'Could not start the duel. Please try again.',
    rate_limit: 'You have played many games in a row. Take a break and come back.',
    signInError: 'Could not sign in. Please try again.',
    boardTitle: 'Global ranking',
    boardHelp: 'Adds up your best game in each category.',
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
    nickChange: 'Change username',
    nickHint: 'After this change you will have to wait 30 days to change it again.',
    nickWait: 'You can change your username from {date}.',
    cancel: 'Cancel',
    nickSaved: 'Username saved',
    nickname_taken: 'That username is taken. Try another one.',
    nickname_length: 'The username must have 2 to 18 characters.',
    nickname_cooldown: 'You cannot change your username again yet.',
    nickError: 'Could not save the username. Please try again.',
    signOut: 'Sign out',
    deleteAccount: 'Delete account',
    deleteConfirm: 'Delete your account, username and all your scores? This cannot be undone.',
    deleted: 'Account deleted',
    deleteError: 'Could not delete the account. Please try again.',
    privacy: 'Privacy',
    categories: { general: 'General Knowledge', history: 'World History', geography: 'Geography', science: 'Science & Mysteries' },
    ranks: [
      ['Apprentice', 'Every great sage began by sweeping the library.'],
      ['Scribe', 'Your quill already knows its way around books.'],
      ['Scholar', 'The royal advisers ask for your opinion.'],
      ['Grandmaster', 'Even the clock bows as you pass.']
    ]
  }
};
const RANKS = [ // Puntaje mínimo de cada rango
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

function cleanName(raw) {
  // Elimina caracteres de control y marcas invisibles de dirección de texto
  const text = String(raw || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(text).slice(0, CONFIG.MAX_NAME).join('').trim();
}

/** Texto traducido con sustitución de {variables}. */
function t(key, vars = {}) {
  return TEXT[state.lang][key].replace(/\{(\w+)\}/g, (_, name) => vars[name]);
}
const categoryName = (id) => TEXT[state.lang].categories[id];

/* ---------- 5. Estado ---------- */
const state = {
  lang: 'es',
  screen: 'home',
  name: '',
  category: 'general',
  challenge: null,     // reto por enlace: { name, score, category, code }
  invite: null,        // invitación a una sala en vivo: { code, name, category }
  game: null,          // partida del servidor: { id, ranked, saved, live, shareCode }
  room: null,          // última respuesta de room_state durante un duelo en vivo
  used: {},            // comodines gastados: { half, time, chance }
  round: [],           // [{ es: {q, options}, en: {q, options}, correct, removed, extraTime, secondChance, firstChoice }]
  current: 0,
  score: 0,
  results: [],         // true / false por pregunta
  phase: 'idle',       // idle | loading | question | checking | answered
  outcome: null,       // { type: 'good'|'bad'|'timeout', chosen, points, second }
  nameError: '',       // clave de TEXT
  copyFallback: false,
  board: { status: 'loading', data: null, weekly: true, category: 'all' },
  editingNick: false,
  nickError: '',       // clave de TEXT
  earned: null,        // { coins, diamonds } ganados en la partida
  shop: 'idle',        // idle | loading | error
  buying: false
};

/* ---------- 6. Sonido (Web Audio API) ---------- */
const sound = {
  muted: store.get('muted') === '1',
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
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  },

  toggle() {
    this.muted = !this.muted;
    store.set('muted', this.muted ? '1' : '0');
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    if (!this.muted) { this.unlock(); this.click(); }
  },

  get ready() { return !this.muted && this.ctx; },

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

function render() {
  document.documentElement.lang = state.lang;
  document.title = t('pageTitle');
  document.body.classList.toggle('at-home', state.screen === 'home');

  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-cat]').forEach((el) => { el.textContent = categoryName(el.dataset.cat); });
  document.querySelectorAll('.lang-btn').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.lang === state.lang)));
  $('langGroup').setAttribute('aria-label', t('language'));
  renderSound();

  for (const name of ['home', 'lobby', 'game', 'results', 'ranking', 'shop']) $('screen-' + name).hidden = state.screen !== name;
  ({ home: renderHome, lobby: renderLobby, game: renderGame, results: renderResults, ranking: renderRanking, shop: renderShop })[state.screen]();
  if ($('intro').open) renderIntro();
}

function renderSound() {
  const label = t(sound.muted ? 'muteOff' : 'muteOn');
  $('soundBtn').setAttribute('aria-label', label);
  $('soundBtn').title = label;
  $('soundIcon').setAttribute('href', sound.muted ? '#icon-muted' : '#icon-sound');
}

/** Foto del jugador; sin foto (invitados) o si no carga, la inicial de su nombre. */
function setAvatar(el, name, url, frame) {
  el.dataset.frame = frame || '';
  const key = name + ' ' + (url || '');
  if (el.dataset.key === key) return el; // evita parpadeos al repintar
  el.dataset.key = key;
  el.textContent = (Array.from(name)[0] || '?').toUpperCase();
  if (url) {
    const image = new Image();
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('load', () => { if (el.dataset.key === key) el.append(image); });
    image.src = url;
  }
  return el;
}

const myFrame = () => (online.wallet ? online.wallet.frame : null);

function symbol(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'money');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#icon-' + id);
  svg.append(use);
  return svg;
}

function moneyText(currency, n) {
  return t(currency === 'coins' && n === 1 ? 'coin' : currency, { n });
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
  el.append(symbol(currency === 'coins' ? 'coin' : 'diamond'), text, label);
  return el;
}

function renderPurse(el) {
  const { wallet } = online;
  el.hidden = !wallet;
  if (wallet) el.replaceChildren(money('coins', wallet.coins), money('diamonds', wallet.diamonds));
}

function renderHome() {
  const { challenge, invite } = state;
  const ready = online.status === 'ready';
  const guest = !online.user;
  const loading = state.phase === 'loading';
  $('homeStatus').hidden = ready;
  $('homeStatus').textContent = ready ? '' : t(online.status === 'failed' ? 'offline' : 'connecting');
  $('homeRetry').hidden = online.status !== 'failed';
  $('homeSignIn').hidden = !ready || !guest;
  $('homeUser').hidden = !ready || !online.nickname;
  setAvatar($('homeAvatar'), online.nickname || '', online.avatar, myFrame());
  renderPurse($('homePurse'));
  $('homeSignedAs').textContent = online.nickname ? t('playAs', { name: online.nickname }) : '';
  $('nameField').hidden = !ready || Boolean(online.nickname);
  $('nameLabel').textContent = t(guest ? 'nameLabel' : 'nickLabel');
  $('playerName').placeholder = t(guest ? 'namePlaceholder' : 'nickPlaceholder');
  $('playerName').setAttribute('aria-invalid', String(Boolean(state.nameError)));
  $('nameError').textContent = state.nameError ? t(state.nameError) : '';
  $('categoryField').hidden = !ready || Boolean(challenge || invite);
  $('startBtn').hidden = !ready;
  $('startBtn').disabled = loading;
  $('startBtn').textContent = t(loading ? 'preparing' : invite ? 'joinRoom' : challenge ? 'accept' : 'start');
  $('liveBtn').hidden = !ready || Boolean(challenge || invite);
  $('liveBtn').disabled = loading;
  $('declineBtn').hidden = !challenge && !invite;
  $('rulesText').textContent = invite ? t('rulesLive') : challenge ? t('rulesChallenge', { name: challenge.name }) : t('rules');

  $('challengeBox').hidden = !challenge && !invite;
  $('challengeTitle').textContent = t(invite ? 'liveTitle' : 'challengeTitle');
  $('challengeText').textContent = invite ? t('liveInvite', { name: invite.name, category: categoryName(invite.category) })
    : challenge ? t('challenge', { name: challenge.name, score: challenge.score, category: categoryName(challenge.category) }) : '';
}

function renderLobby() {
  const { me, rival, phase, category, code } = state.room;
  const counting = phase === 'countdown';
  $('lobbyCat').textContent = categoryName(category);
  $('lobbyMyName').textContent = me.name;
  setAvatar($('lobbyMyAvatar'), me.name, me.avatar, me.frame);
  setAvatar($('lobbyRivalAvatar'), rival ? rival.name : '?', rival && rival.avatar, rival && rival.frame);
  $('lobbyRivalName').textContent = rival ? rival.name : t('emptySeat');
  $('lobbyRivalState').textContent = rival ? t(rival.online ? 'inRoom' : 'notInRoom') : '…';
  $('lobbyMe').classList.add('winner');
  $('lobbyRival').classList.toggle('winner', Boolean(rival && rival.online));
  $('lobbyRival').classList.toggle('empty', !rival);
  $('lobbyCount').textContent = counting ? Math.max(1, live.secondsToStart()) : 'VS';
  $('lobbyCount').classList.toggle('counting', counting);
  $('lobbyStatus').textContent = counting ? t('getReady') : rival ? t('waitReturn', { name: rival.name }) : t('waitRival');
  $('lobbyShare').hidden = Boolean(rival);
  $('leaveBtn').hidden = counting;
  const link = roomLink(code);
  const text = t('inviteText', { name: me.name, category: categoryName(category) });
  $('inviteBtn').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + link);
  $('roomField').value = link;
  $('roomField').hidden = !state.copyFallback;
}

function renderPips(list, results, current) {
  list.replaceChildren(...Array.from({ length: CONFIG.QUESTIONS_PER_DUEL }, (_, i) => {
    const pip = document.createElement('li');
    if (i < results.length) pip.className = results[i] ? 'hit' : 'miss';
    else if (i === current) pip.className = 'now';
    return pip;
  }));
}

/** Franja con lo que va haciendo el rival en un duelo en vivo. */
function renderRival() {
  const rival = state.room && state.room.rival;
  $('rivalBar').hidden = !rival;
  if (!rival) return;
  // La sala puede ir ya por la pregunta siguiente mientras aquí se ve la anterior
  const answered = rival.hits.length > state.current;
  const hit = rival.hits[state.current];
  $('rivalName').textContent = rival.name;
  setAvatar($('rivalAvatar'), rival.name, rival.avatar, rival.frame);
  $('rivalScore').textContent = rival.score;
  $('rivalState').textContent = t(answered ? (hit ? 'rivalHit' : 'rivalMiss') : rival.online ? 'thinking' : 'rivalGone');
  $('rivalState').className = 'rival-state' + (answered ? (hit ? ' good' : ' bad') : '');
  renderPips($('rivalPips'), rival.hits, state.current);
}

function renderGame() {
  const round = state.round[state.current];
  const question = round[state.lang];
  const total = CONFIG.QUESTIONS_PER_DUEL;
  const checking = state.phase === 'checking';
  const answered = state.phase === 'answered';
  const outcome = state.outcome;

  $('progressText').textContent = t('progress', { n: state.current + 1, total });
  $('scoreText').textContent = state.score;
  renderPips($('pips'), state.results, state.current);
  renderRival();

  $('questionCat').textContent = categoryName(state.category);
  $('questionText').textContent = question.q;

  document.querySelectorAll('.power').forEach((button) => {
    const kind = button.dataset.power;
    const active = Boolean({ half: round.removed, time: round.extraTime, chance: round.secondChance }[kind]);
    button.classList.toggle('is-on', active);
    button.setAttribute('aria-disabled', String(!canUsePower(kind)));
    const stock = button.querySelector('.stock');
    stock.hidden = !online.wallet;
    stock.textContent = online.wallet ? t('stock', { n: online.wallet.powers[kind] }) : '';
  });

  const room = state.room;
  const rivalChoice = answered && room && room.n === state.current + 1 && room.rival ? room.rival.choice : null;
  optionButtons.forEach(({ button, key, label, rival, letter }, i) => {
    const isCorrect = answered && i === round.correct;
    const isWrong = round.firstChoice === i || (answered && !isCorrect && outcome.chosen === i);
    label.textContent = question.options[i];
    key.textContent = isCorrect ? '✓' : isWrong ? '✗' : letter;
    button.classList.toggle('is-correct', isCorrect);
    button.classList.toggle('is-wrong', isWrong);
    const removed = Boolean(round.removed && round.removed.includes(i));
    rival.hidden = rivalChoice !== i;
    rival.textContent = rivalChoice === i ? room.rival.name : '';
    button.classList.toggle('is-chosen', checking && outcome.chosen === i);
    button.classList.toggle('is-removed', removed);
    button.setAttribute('aria-disabled', String(answered || checking || removed || isWrong));
  });

  const feedback = $('feedback');
  const retrying = Number.isInteger(round.firstChoice);
  feedback.className = 'feedback' + (answered ? (outcome.type === 'good' ? ' good' : ' bad') : retrying ? ' bad' : '');
  const waiting = answered && room && room.phase === 'question' && room.rival && room.rival.hits.length <= state.current;
  feedback.textContent = answered
    ? t(outcome.second && outcome.type === 'good' ? 'goodSecond' : outcome.type,
      { points: outcome.points, base: CONFIG.BASE_POINTS, bonus: outcome.points - CONFIG.BASE_POINTS })
      + (waiting ? ' · ' + t('waitAnswer', { name: room.rival.name }) : '')
    : checking ? t('checking') : retrying ? t('chanceRetry') : round.secondChance ? t('chanceOn') : '';
}

function renderResults() {
  const hits = state.results.filter(Boolean).length;
  const total = state.results.length;
  const rank = RANKS.filter((r) => state.score >= r.min).length - 1;
  const [title, line] = TEXT[state.lang].ranks[rank];

  $('rankSeal').textContent = RANKS[rank].numeral;
  $('resultName').textContent = state.name + ' · ' + categoryName(state.category);
  $('rankText').textContent = title;
  $('rankLine').textContent = line;
  $('resultScore').textContent = state.score;
  $('resultAccuracy').textContent = Math.round((hits / total) * 100) + '%';
  $('resultHits').textContent = hits + '/' + total;

  const link = challengeLink();
  $('shareBtn').href = 'https://wa.me/?text=' + encodeURIComponent(shareText() + '\n' + link);
  $('linkField').value = link;
  $('linkField').hidden = !state.copyFallback;

  const { live: isLive, ranked, saved } = state.game;
  const { earned } = state;
  $('earned').hidden = !earned || !earned.coins;
  if (earned && earned.coins) {
    const vars = { coins: moneyText('coins', earned.coins), diamonds: moneyText('diamonds', earned.diamonds) };
    $('earned').textContent = t(earned.diamonds ? 'earnedBoth' : 'earned', vars);
    $('earned').prepend(symbol('coin'));
  }
  $('saveText').textContent = t(isLive ? 'saveLive' : !ranked ? 'saveFriendly' : saved ? 'saveDone' : 'saveInvite');
  $('saveSignIn').hidden = !ranked || saved;
  $('saveRanking').hidden = isLive || (ranked && !saved);
  $('shareBox').hidden = isLive;
  $('againBtn').hidden = isLive;
  $('rematchBox').hidden = !isLive;
  if (isLive) renderRematch();

  const rival = isLive ? state.room.rival : state.challenge;
  $('duelBox').hidden = !rival;
  if (!rival) return;
  const diff = state.score - rival.score;
  $('duelTitle').textContent = diff === 0 ? t('tie') : t('win', { name: diff > 0 ? state.name : rival.name });
  $('duelDetail').textContent = t(diff === 0 ? 'tieDetail' : diff > 0 ? 'winDetail' : 'loseDetail', { rival: rival.name, diff: Math.abs(diff) });
  $('duelMyName').textContent = state.name;
  setAvatar($('duelMyAvatar'), state.name, online.avatar, myFrame());
  setAvatar($('duelRivalAvatar'), rival.name, rival.avatar, rival.frame);
  $('duelMyScore').textContent = state.score;
  $('duelRivalName').textContent = rival.name;
  $('duelRivalScore').textContent = rival.score;
  $('shieldMe').classList.toggle('winner', diff > 0);
  $('shieldRival').classList.toggle('winner', diff < 0);
}

function renderRematch() {
  const { me, rival } = state.room;
  const vars = { name: rival.name };
  $('rematchText').textContent = !rival.online ? t('rematchGone', vars)
    : me.rematch ? t('rematchWait', vars) : rival.rematch ? t('rematchAsked', vars) : '';
  $('rematchBtn').textContent = t(me.rematch ? 'rematchSent' : rival.rematch ? 'rematchAccept' : 'rematch');
  $('rematchBtn').disabled = me.rematch || !rival.online;
}

function renderRanking() {
  const { status, data, weekly, category } = state.board;
  $('weekBtn').setAttribute('aria-pressed', String(weekly));
  $('allTimeBtn').setAttribute('aria-pressed', String(!weekly));
  $('boardCategory').value = category;
  $('boardHelp').hidden = category !== 'all';

  const top = data ? data.top : [];
  const message = status === 'loading' ? 'boardLoading' : status === 'error' ? 'boardError' : top.length ? '' : 'boardEmpty';
  $('boardMessage').textContent = message ? t(message) : '';
  $('boardRetry').hidden = status !== 'error';
  $('boardList').hidden = Boolean(message);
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
    if (row.title && TEXT[state.lang].items[row.title]) {
      const title = document.createElement('small');
      title.textContent = TEXT[state.lang].items[row.title][0];
      item.querySelector('.nick').append(title);
    }
    return item;
  }));

  const signedIn = Boolean(online.user);
  const askNick = signedIn && (!online.nickname || state.editingNick);
  $('accountGuest').hidden = signedIn || online.status !== 'ready';
  $('nickForm').hidden = !askNick;
  $('accountUser').hidden = !signedIn;
  $('signedAs').textContent = online.nickname ? t('signedAs', { name: online.nickname }) : '';
  const waiting = online.canChangeAt && online.canChangeAt > new Date();
  $('nickChange').hidden = askNick || Boolean(waiting);
  $('nickWait').hidden = !waiting;
  $('nickWait').textContent = waiting
    ? t('nickWait', { date: online.canChangeAt.toLocaleDateString(state.lang, { day: 'numeric', month: 'long', year: 'numeric' }) }) : '';
  $('nickHint').hidden = !online.nickname; // la primera vez no hay espera
  $('nickCancel').hidden = !online.nickname;
  $('nickInput').placeholder = t('nickPlaceholder');
  $('nickError').textContent = state.nickError ? t(state.nickError) : '';
  $('nickInput').setAttribute('aria-invalid', String(Boolean(state.nickError)));
}

function renderShop() {
  const { wallet, items, user } = online;
  const loading = state.shop === 'loading' || online.status === 'loading';
  const failed = !loading && !items.length;
  renderPurse($('shopPurse'));
  $('shopNote').textContent = wallet ? t('shopHelp', { n: wallet.to_diamonds }) : '';
  $('shopGuest').hidden = Boolean(user) || online.status !== 'ready';
  $('shopMessage').textContent = items.length ? '' : t(loading ? 'connecting' : 'shopError');
  $('shopRetry').hidden = !failed;
  $('shopSoon').hidden = !items.length;

  $('shopList').replaceChildren(...['power', 'title', 'frame'].filter(() => items.length).map((kind) => {
    const section = document.createElement('section');
    section.className = 'parchment shop-group';
    const heading = document.createElement('h3');
    heading.textContent = TEXT[state.lang].kinds[kind];
    const help = document.createElement('p');
    help.textContent = TEXT[state.lang].kindHelp[kind];
    const list = document.createElement('ul');
    list.append(...items.filter((item) => item.kind === kind).map(shopItem));
    section.append(heading, help, list);
    return section;
  }));
}

function shopItem(item) {
  const { wallet } = online;
  const [name, detail] = TEXT[state.lang].items[item.id] || [item.id];
  const row = document.createElement('li');
  if (item.kind === 'frame') { // vista previa con la foto del jugador
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    row.append(setAvatar(avatar, online.nickname || 'P', online.avatar, item.id));
  }
  const info = document.createElement('div');
  info.className = 'shop-info';
  const title = document.createElement('strong');
  title.textContent = name;
  info.append(title);
  const stock = wallet && item.id in wallet.powers ? t('have', { n: wallet.powers[item.id] }) : '';
  if (detail || stock) {
    const small = document.createElement('small');
    small.textContent = [detail, stock].filter(Boolean).join(' · ');
    info.append(small);
  }

  const actions = document.createElement('div');
  actions.className = 'shop-actions';
  const button = (content, label, action, enough = true) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'buy' + (enough ? '' : ' short');
    el.setAttribute('aria-label', label);
    el.append(content);
    el.disabled = !wallet || state.buying;
    el.addEventListener('click', action);
    actions.append(el);
  };
  if (wallet && wallet.owned.includes(item.id)) {
    const text = t(wallet[item.kind] === item.id ? 'unequip' : 'equip');
    button(text, text + ': ' + name, () => shopCall('equip_item', { p_item: item.id }));
  } else {
    for (const currency of ['coins', 'diamonds']) {
      if (!item[currency]) continue;
      const price = moneyText(currency, item[currency]);
      const enough = !wallet || wallet[currency] >= item[currency];
      button(money(currency, item[currency]), name + ': ' + price, () => {
        if (!enough) toast(t('not_enough'));
        else if (window.confirm(t('buyConfirm', { item: name, price }))) shopCall('buy_item', { p_item: item.id, p_currency: currency }, 'bought');
      }, enough);
    }
  }
  row.append(info, actions);
  return row;
}

function showScreen(name) {
  state.screen = name;
  render();
  window.scrollTo(0, 0);
}

/* ---------- 8. Reloj ----------
   El plazo lo fija un setTimeout (sigue corriendo con la pestaña oculta);
   requestAnimationFrame solo dibuja la mecha y marca el tic-tac.          */
const clock = {
  deadline: 0, frozenUntil: 0, limit: CONFIG.SECONDS, onEnd: null, timeoutId: 0, frameId: 0, nextTick: 0,

  /** left: segundos que quedan (menos del límite al volver a un duelo en vivo). */
  start(onEnd, left = CONFIG.SECONDS, limit = CONFIG.SECONDS) {
    this.stop();
    this.limit = limit;
    this.onEnd = onEnd;
    this.frozenUntil = 0;
    this.deadline = performance.now() + left * 1000;
    this.nextTick = 5;
    $('timer').classList.remove('stopped');
    this.timeoutId = setTimeout(onEnd, left * 1000);
    const loop = () => { this.draw(); this.frameId = requestAnimationFrame(loop); };
    loop();
  },

  /** Suma (o devuelve, si es negativo) segundos al reloj en marcha. */
  extend(seconds) {
    this.limit += seconds;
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
  },

  stop() {
    clearTimeout(this.timeoutId);
    cancelAnimationFrame(this.frameId);
    $('timer').classList.add('stopped');
  },

  get frozen() { return performance.now() < this.frozenUntil; },

  remaining() { return Math.max(0, (this.deadline - Math.max(performance.now(), this.frozenUntil)) / 1000); },

  draw() {
    const left = this.remaining();
    $('timer').classList.toggle('frozen', this.frozen);
    $('timer').style.setProperty('--left', (left / this.limit).toFixed(4));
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

async function startDuel() {
  if (state.phase === 'loading') return;
  clearTimeout(advanceId);
  state.phase = 'loading';
  render();

  let game;
  let first;
  try {
    const code = state.challenge ? state.challenge.code : null;
    game = await online.call('start_game', { p_category: state.category, p_code: code });
    first = await online.call('next_question', { p_game: game.id }, 1);
  } catch (error) {
    state.phase = 'idle';
    showScreen('home');
    toast(t(error.message === 'rate_limit' ? 'rate_limit' : 'startError'));
    return;
  }
  // El servidor conoce el puntaje y el nombre reales del retador; los de la URL se pueden manipular
  if (state.challenge && game.rival_score !== null) {
    state.challenge.score = game.rival_score;
    if (game.rival_name) state.challenge.name = game.rival_name;
    state.challenge.avatar = game.rival_avatar;
    state.challenge.frame = game.rival_frame;
  }

  state.game = { id: game.id, ranked: game.ranked, saved: game.saved, live: false, shareCode: null };
  resetDuel();
  state.round = [first];
  showScreen('game');
  beginQuestion();
}

function resetDuel() {
  state.round = [];
  state.current = 0;
  state.score = 0;
  state.results = [];
  state.used = {};
  state.earned = { coins: 0, diamonds: 0 };
  state.outcome = null;
  state.copyFallback = false;
}

function beginQuestion(left, limit) {
  state.phase = 'question';
  state.outcome = null;
  renderGame();
  $('questionText').focus({ preventScroll: true });
  clock.start(() => finishQuestion(null), left, limit);
}

function answer(position) {
  const { removed, firstChoice } = state.round[state.current] || {};
  if (state.phase !== 'question' || firstChoice === position || (removed && removed.includes(position))) return;
  finishQuestion(clock.remaining() > 0 ? position : null);
}

let powerRequest = Promise.resolve();

function canUsePower(kind) {
  const round = state.round[state.current];
  if (state.phase !== 'question' || state.used[kind]) return false;
  if (online.wallet && !online.wallet.powers[kind]) return false;
  // Juntos en la misma pregunta asegurarían el acierto
  return !((kind === 'half' && round.secondChance) || (kind === 'chance' && (round.removed || round.halving)));
}

/** Usa un comodín en la pregunta actual. */
function usePower(kind) {
  if (!canUsePower(kind)) {
    if (state.phase === 'question' && !state.used[kind] && online.wallet && !online.wallet.powers[kind]) toast(t('no_powerups'));
    return;
  }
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
  renderGame();
  const request = online.call('use_powerup', { p_game: state.game.id, p_n: n, p_kind: kind }, 1).then((result) => {
    if (kind === 'half') round.removed = result.removed;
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
    toast(t(error.message === 'no_powerups' ? 'no_powerups' : 'powerError'));
  }).then(() => { if (state.screen === 'game') renderGame(); });
  powerRequest = Promise.all([powerRequest, request]);
}

/** position: opción elegida (0-3), o null si se agotó el tiempo. */
async function finishQuestion(position) {
  if (state.phase !== 'question') return;
  const left = clock.remaining();
  const elapsed = Math.round((clock.limit - left) * 1000);
  const { game, current } = state;
  clock.draw();
  clock.stop();

  state.phase = 'checking';
  state.outcome = { chosen: position };
  renderGame();
  let result;
  try {
    await powerRequest; // el comodín debe llegar al servidor antes que la respuesta
    result = await online.call('answer_question', {
      p_game: game.id, p_n: current + 1, p_choice: position, p_elapsed_ms: elapsed
    }, 2);
  } catch {
    if (!game.live) abortDuel(); // en vivo, la sala se pone al día sola
    return;
  }
  // En vivo, la sala pudo cerrar la pregunta antes de llegar esta respuesta
  if (state.game !== game || state.current !== current || state.phase !== 'checking') return;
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
  state.score += result.points;
  state.results.push(result.points > 0);
  if (online.wallet && result.coins) {
    online.wallet.coins += result.coins;
    online.wallet.diamonds += result.diamonds;
    state.earned.coins += result.coins;
    state.earned.diamonds += result.diamonds;
  }
  showOutcome(result, position);
  if (!game.live) advanceId = setTimeout(nextStep, CONFIG.FEEDBACK_MS);
}

/** Muestra si la respuesta fue correcta. */
function showOutcome({ points, correct, timed_out: timedOut, second }, chosen) {
  state.round[state.current].correct = correct;
  state.outcome = { type: points > 0 ? 'good' : timedOut ? 'timeout' : 'bad', chosen, points, second };
  state.phase = 'answered';
  if (points > 0) sound.success(); else sound.error();
  renderGame();
}

function abortDuel() {
  state.phase = 'idle';
  showScreen('home');
  toast(t('connectionLost'));
}

async function nextStep() {
  if (state.current + 1 < CONFIG.QUESTIONS_PER_DUEL) {
    try {
      state.round.push(await online.call('next_question', { p_game: state.game.id }, 2));
    } catch {
      abortDuel();
      return;
    }
    state.current++;
    beginQuestion();
    return;
  }
  state.phase = 'idle';
  showScreen('results');
  $(state.challenge ? 'duelTitle' : 'rankText').focus({ preventScroll: true });
}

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

  enter(id) {
    clearTimeout(advanceId);
    state.game = { id, ranked: false, saved: false, live: true, shareCode: null };
    state.room = null;
    resetDuel();
    state.current = -1;
    state.phase = 'loading';
    store.set('room', id);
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
  },

  leave() {
    if (!state.game) return;
    online.call('leave_room', { p_game: state.game.id }).catch(() => {});
    this.stop();
  },

  async poll() {
    if (this.busy || !state.game || !state.game.live) return;
    clearTimeout(this.timerId);
    this.busy = true;
    const { game } = state;
    let wait = CONFIG.POLL_MS;
    try {
      const room = await online.call('room_state', { p_game: game.id });
      if (state.game === game) {
        this.lastOk = performance.now();
        this.apply(room);
        if (room.phase === 'countdown') wait = Math.min(wait, room.starts_in + 20);
        if (room.phase === 'finished') wait *= 3;
        // Con la página oculta no se empieza un duelo; se consulta de nuevo al volver
        if (document.hidden && ['lobby', 'finished'].includes(room.phase)) wait = 0;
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

    if (phase === 'lobby' || (phase === 'countdown' && n === 1)) {
      if (state.current !== -1) { resetDuel(); state.current = -1; } // revancha
      state.phase = 'loading';
      this.countdown(room);
      if (state.screen === 'lobby') renderLobby(); else showScreen('lobby');
      return;
    }
    clearInterval(this.countId);

    if (phase === 'finished') {
      state.score = me.score;
      state.results = me.hits;
      state.phase = 'idle';
      if (state.screen === 'results') { renderResults(); return; }
      showScreen('results');
      $('duelTitle').focus({ preventScroll: true });
      return;
    }
    if (phase === 'countdown') { // breve pausa entre preguntas
      if (state.screen === 'game') renderRival();
      return;
    }

    if (state.current !== n - 1) {
      state.current = n - 1;
      state.score = me.score;
      state.results = me.hits;
      state.used = me.used;
      state.round[n - 1] = { ...room.question, removed: me.removed, extraTime: me.extra_time, secondChance: me.second_chance, firstChoice: me.first_choice };
      const limit = CONFIG.SECONDS + (me.extra_time ? CONFIG.EXTRA_SECONDS : 0);
      state.phase = 'checking';
      state.outcome = { chosen: me.choice };
      if (state.screen !== 'game') showScreen('game');
      if (!me.answered) beginQuestion(Math.max(0, limit - me.elapsed / 1000), limit);
    }
    // Ya respondida según el servidor: al volver a la sala o si se agotó el tiempo sin conexión
    if (me.answered && state.phase !== 'answered') {
      clock.stop();
      state.score = me.score;
      state.results = me.hits;
      showOutcome(me, me.choice);
      return;
    }
    renderGame();
  },

  countdown(room) {
    clearInterval(this.countId);
    if (room.phase !== 'countdown') return;
    this.startsAt = performance.now() + room.starts_in;
    let shown = 0;
    this.countId = setInterval(() => {
      const left = this.secondsToStart();
      if (left === shown || left < 1 || state.screen !== 'lobby') return;
      shown = left;
      renderLobby();
      sound.tick(left % 2 === 0);
    }, 100);
  }
};

function roomLink(code) {
  const url = pageUrl();
  url.search = new URLSearchParams({ sala: code, idioma: state.lang }).toString();
  return url.href;
}

/** Crea una sala o entra en la de la invitación. */
async function startLive() {
  if (state.phase === 'loading') return;
  state.phase = 'loading';
  renderHome();
  try {
    const { invite } = state;
    const room = invite
      ? await online.call('join_room', { p_code: invite.code, p_name: state.name })
      : await online.call('create_room', { p_category: state.category, p_name: state.name });
    clearChallenge();
    await live.enter(room.id);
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
    await online.call('room_rematch', { p_game: state.game.id }, 1);
  } catch { /* la siguiente consulta deja el botón como corresponda */ }
  live.poll();
}

/** Comprueba la invitación de la URL y averigua quién invita. */
async function loadInvite(code) {
  try {
    const info = await online.call('room_info', { p_code: code }, 2);
    if (info) state.invite = { code, name: info.host, category: info.category };
    else {
      clearChallenge();
      toast(t('room_unavailable'));
    }
  } catch {
    toast(t('offline'));
  }
  if (state.screen === 'home') renderHome();
}

function readInvite(params) {
  const code = params.get('sala') || '';
  return /^[0-9a-f]{8}$/.test(code) ? code : '';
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
    puntos: state.score,
    categoria: state.category,
    idioma: state.lang
  });
  // Con este código, el rival recibe las mismas preguntas
  if (state.game.shareCode) params.set('duelo', state.game.shareCode);
  url.search = params.toString();
  return url.href;
}

function shareText() {
  return t('shareText', { name: state.name, score: state.score, category: categoryName(state.category) });
}

/** Lee el reto de la URL; devuelve null si falta algo o no es válido. */
function readChallenge(params) {
  const name = cleanName(params.get('retador'));
  const points = params.get('puntos') || '';
  const category = params.get('categoria');
  if (!name || !/^\d{1,4}$/.test(points) || Number(points) > MAX_SCORE || !CATEGORIES.includes(category)) return null;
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
    ['retador', 'puntos', 'categoria', 'idioma', 'duelo', 'sala'].forEach((key) => url.searchParams.delete(key));
    history.replaceState(null, '', url);
  } catch { /* no permitido en algunos contextos file:// */ }
}

/* ---------- 12. Cuenta y ranking ---------- */
let boardRequest = 0;

async function loadBoard() {
  const request = ++boardRequest;
  const { weekly, category } = state.board;
  Object.assign(state.board, { status: 'loading', data: null });
  if (state.screen === 'ranking') renderRanking();
  let result;
  try {
    const data = await online.call('leaderboard', { p_category: category === 'all' ? null : category, p_weekly: weekly }, 1);
    result = { status: 'ready', data };
  } catch {
    result = { status: 'error', data: null };
  }
  if (request !== boardRequest) return; // ya se pidió otra tabla
  Object.assign(state.board, result);
  if (state.screen === 'ranking') renderRanking();
}

function openRanking() {
  state.editingNick = false;
  state.nickError = '';
  $('nickInput').value = online.nickname || cleanName(store.get('name'));
  showScreen('ranking');
  $('boardTitle').focus({ preventScroll: true });
  loadBoard();
}

/* Tienda */
async function openShop() {
  state.shop = 'loading';
  showScreen('shop');
  $('shopTitle').focus({ preventScroll: true });
  try { await online.loadShop(); } catch { /* se muestra lo último que se cargó */ }
  state.shop = 'idle';
  if (state.screen === 'shop') renderShop();
  announceGift();
}

/** Compra o pone un artículo. No se reintenta sola para no comprar dos veces. */
async function shopCall(name, args, done) {
  if (state.buying) return;
  state.buying = true;
  renderShop();
  try {
    online.wallet = await online.call(name, args);
    if (done) { toast(t(done)); sound.success(); }
  } catch (error) {
    toast(t(error.message === 'not_enough' ? 'not_enough' : 'buyError'));
    await online.loadShop().catch(() => {}); // pudo completarse aunque fallara la respuesta
  }
  state.buying = false;
  if (state.screen === 'shop') renderShop();
}

function announceGift() {
  if (!online.gift) return;
  toast(t('gift', { item: TEXT[state.lang].items[online.gift][0] }));
  online.gift = null;
}

async function signIn() {
  // La página se recarga al volver de Google: se recuerda dónde estaba el jugador
  store.set('returnTo', state.screen);
  store.set('challenge', state.screen === 'home' && (state.challenge || state.invite) ? window.location.search : '');
  // La partida del invitado se guardará en su cuenta al volver
  if (state.screen === 'results' && state.game.ranked && !state.game.saved) store.set('pending', state.game.id);
  try {
    await online.signIn(pageUrl().href);
  } catch {
    toast(t('signInError'));
  }
}

/** Guarda el nombre de usuario. Devuelve '' o la clave del error. */
async function saveUsername(raw) {
  try {
    await online.call('set_nickname', { p_nickname: cleanName(raw) });
    await online.loadProfile();
    return '';
  } catch (error) {
    return ['nickname_taken', 'nickname_length', 'nickname_cooldown'].includes(error.message) ? error.message : 'nickError';
  }
}

async function submitNickname(event) {
  event.preventDefault();
  $('nickSave').disabled = true;
  state.nickError = await saveUsername($('nickInput').value);
  $('nickSave').disabled = false;
  if (!state.nickError) {
    state.editingNick = false;
    toast(t('nickSaved'));
    loadBoard(); // la tabla ya muestra el nombre nuevo
  }
  renderRanking();
}

async function signOut() {
  await online.signOut();
  openRanking();
}

async function deleteAccount() {
  if (!window.confirm(t('deleteConfirm'))) return;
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
  renderHome();

  await online.init();
  if (!$('playerName').value) $('playerName').value = cleanName(store.get('name'));
  render();
  if (online.status !== 'ready') return;
  if (!returning) announceGift();

  // Duelo en vivo a medias: la página se recargó o el móvil la cerró
  const roomId = store.get('room');
  if (roomId) {
    const room = await online.call('room_state', { p_game: roomId }, 2).catch(() => null);
    if (room && room.phase !== 'finished' && (!inviteCode || inviteCode === room.code)) {
      clearChallenge();
      live.enter(roomId);
      return;
    }
    store.set('room', '');
  }
  if (inviteCode) await loadInvite(inviteCode);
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
  if (saved) online.loadShop().then(render).catch(() => {}); // monedas ganadas y comodines gastados
  if (saved || store.get('returnTo') === 'ranking') openRanking();
  else if (store.get('returnTo') === 'shop') openShop();
  else if (!online.nickname) $('playerName').focus();
  toast(t(noPowers ? 'claimNoPowers' : !saved ? 'signedIn' : online.nickname ? 'saveDone' : 'saveNoName'));
}

/* ---------- 13. Introducción ----------
   La primera vez se rompe el sello y se explican las reglas. Después, solo
   una animación breve al abrir el juego. No aparece si se llega por un reto,
   una invitación o al volver de Google. */
const INTRO_ART = ['#icon-intro-clock', '#icon-intro-powers', '#icon-intro-duel'];
const intro = { page: -1, timerId: 0 }; // -1: pergamino cerrado

function renderIntro() {
  const { page } = intro;
  const pages = TEXT[state.lang].intro;
  const splash = $('intro').classList.contains('splash');
  $('intro').classList.toggle('is-open', page >= 0);
  $('introTitle').textContent = page < 0 ? 'ParchmentBlitz' : pages[page][0];
  $('introText').textContent = page < 0 ? '' : pages[page][1];
  $('introArt').dataset.page = page;
  $('introArt').innerHTML = page < 0 ? '' : `<svg><use href="${INTRO_ART[page]}"/></svg>`;
  $('introSeal').setAttribute('aria-label', t('introOpen'));
  $('introNext').textContent = t(page < 0 ? 'introOpen' : page < pages.length - 1 ? 'introNext' : 'introStart');
  $('introNext').hidden = $('introPips').hidden = $('introSkip').hidden = splash;
  $('introPips').replaceChildren(...pages.map((_, i) => {
    const pip = document.createElement('li');
    if (i === page) pip.className = 'now';
    return pip;
  }));
}

function openIntro({ splash = false, page = -1 } = {}) {
  if (!$('intro').showModal) return; // navegadores muy antiguos
  intro.page = page;
  $('intro').classList.toggle('splash', splash);
  renderIntro();
  $('intro').showModal();
  if (splash) intro.timerId = setTimeout(() => $('intro').close(), 1900);
  else $('introNext').focus();
}

function introNext() {
  if ($('intro').classList.contains('splash') || intro.page === TEXT[state.lang].intro.length - 1) {
    $('intro').close();
    return;
  }
  intro.page++;
  renderIntro();
  $('introTitle').focus({ preventScroll: true });
}

function startIntro(params) {
  if (['code', 'error', 'sala', 'retador'].some((key) => params.has(key)) || store.get('room')) return;
  if (store.get('intro') !== '1') { openIntro(); return; }
  try { // una vez por visita, no en cada recarga
    if (sessionStorage.getItem('parchmentblitz.splash')) return;
    sessionStorage.setItem('parchmentblitz.splash', '1');
  } catch { return; }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) openIntro({ splash: true });
}

/* ---------- 14. Eventos ---------- */
document.addEventListener('pointerdown', () => sound.unlock());
document.addEventListener('click', (event) => {
  sound.unlock();
  const target = event.target.closest('button, a, .category input');
  if (target && target.id !== 'soundBtn' && !target.classList.contains('option')) sound.click();
});

document.querySelectorAll('.lang-btn').forEach((button) => {
  button.addEventListener('click', () => {
    state.lang = button.dataset.lang;
    store.set('lang', state.lang);
    render();
  });
});

$('soundBtn').addEventListener('click', () => { sound.toggle(); renderSound(); });

$('playerName').addEventListener('input', () => {
  if (state.nameError) { state.nameError = ''; renderHome(); }
});

function showNameError(key) {
  state.nameError = key;
  renderHome();
  $('playerName').focus();
}

$('startForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if ($('startBtn').disabled || online.status !== 'ready') return;
  sound.unlock();
  const isLive = Boolean(state.invite) || event.submitter === $('liveBtn');
  const typed = cleanName($('playerName').value);
  if (!online.user) {
    if (!typed) {
      showNameError('nameError');
      return;
    }
    store.set('name', typed);
  } else if (!online.nickname) { // primera partida con cuenta: reserva el nombre de usuario
    $('startBtn').disabled = true;
    const error = await saveUsername(typed);
    if (error) {
      showNameError(error);
      return;
    }
  }
  state.name = online.nickname || typed;
  state.category = state.challenge ? state.challenge.category
    : document.querySelector('input[name="category"]:checked').value;
  if (isLive) startLive(); else startDuel();
});

$('declineBtn').addEventListener('click', () => { clearChallenge(); renderHome(); });
$('copyBtn').addEventListener('click', () => copyLink($('linkField'), 'copied'));
$('inviteCopy').addEventListener('click', () => copyLink($('roomField'), 'inviteCopied'));
$('leaveBtn').addEventListener('click', () => { live.leave(); showScreen('home'); });
$('rematchBtn').addEventListener('click', requestRematch);
document.querySelectorAll('.power').forEach((button) => button.addEventListener('click', () => usePower(button.dataset.power)));
// Al volver de WhatsApp, la sala se actualiza enseguida
document.addEventListener('visibilitychange', () => { if (!document.hidden) live.poll(); });
$('againBtn').addEventListener('click', startDuel);
$('homeBtn').addEventListener('click', () => { if (state.game.live) live.leave(); clearChallenge(); showScreen('home'); });

$('introNext').addEventListener('click', introNext);
$('introSeal').addEventListener('click', introNext);
$('introSkip').addEventListener('click', () => $('intro').close());
$('intro').addEventListener('click', () => { if ($('intro').classList.contains('splash')) $('intro').close(); });
$('intro').addEventListener('close', () => { clearTimeout(intro.timerId); store.set('intro', '1'); try { sessionStorage.setItem('parchmentblitz.splash', '1'); } catch { /* sin almacenamiento */ } });
$('howTo').addEventListener('click', () => openIntro({ page: 0 }));

['shopNav', 'homePurse', 'resultShop'].forEach((id) => $(id).addEventListener('click', () => {
  if (state.game && state.game.live) live.leave();
  openShop();
}));
$('shopRetry').addEventListener('click', openShop);
$('shopHome').addEventListener('click', () => showScreen('home'));
$('rankNav').addEventListener('click', openRanking);
$('homeAccount').addEventListener('click', openRanking);
$('homeRetry').addEventListener('click', () => window.location.reload());
$('saveRanking').addEventListener('click', openRanking);
$('rankHome').addEventListener('click', () => showScreen('home'));
$('boardRetry').addEventListener('click', loadBoard);
$('weekBtn').addEventListener('click', () => { state.board.weekly = true; loadBoard(); });
$('allTimeBtn').addEventListener('click', () => { state.board.weekly = false; loadBoard(); });
$('boardCategory').addEventListener('change', (event) => { state.board.category = event.target.value; loadBoard(); });
document.querySelectorAll('.btn-google').forEach((button) => button.addEventListener('click', signIn));
$('nickForm').addEventListener('submit', submitNickname);
$('nickCancel').addEventListener('click', () => { state.editingNick = false; state.nickError = ''; renderRanking(); });
$('nickChange').addEventListener('click', () => { state.editingNick = true; $('nickInput').value = online.nickname; renderRanking(); $('nickInput').focus(); });
$('signOut').addEventListener('click', signOut);
$('deleteAccount').addEventListener('click', deleteAccount);

// Teclado: 1-4 o A-D para responder
document.addEventListener('keydown', (event) => {
  if (state.screen !== 'game' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toUpperCase();
  const position = LETTERS.includes(key) ? LETTERS.indexOf(key) : ['1', '2', '3', '4'].indexOf(key);
  if (position >= 0) { sound.unlock(); answer(position); }
});

/* ---------- 15. Arranque ---------- */
(function init() {
  const params = new URLSearchParams(window.location.search);
  const browserLang = (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
  state.lang = [params.get('idioma'), store.get('lang'), browserLang].find((lang) => lang === 'es' || lang === 'en');
  render();
  startIntro(params);
  connect(params);
  if ('serviceWorker' in navigator && window.location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
