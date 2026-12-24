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
  BASE_POINTS: 100,
  POINTS_PER_SECOND: 10,
  FEEDBACK_MS: 2400,
  MAX_NAME: 18
};
const MAX_SCORE = CONFIG.QUESTIONS_PER_DUEL * (CONFIG.BASE_POINTS + CONFIG.SECONDS * CONFIG.POINTS_PER_SECOND);
const CATEGORIES = ['general', 'history', 'geography', 'science'];
const LETTERS = ['A', 'B', 'C', 'D'];

/* ---------- 2. Banco de preguntas sin conexión ----------
   Solo se usa si no hay conexión con el servidor. Las partidas con
   ranking reciben sus preguntas de Supabase.

   "answer" es la posición (0-3) de la opción correcta.
   IMPORTANTE: cada pregunta debe ocupar la misma posición, y tener sus
   opciones en el mismo orden, en "es" y en "en". Así se puede cambiar de
   idioma a mitad de una partida. Las opciones se barajan al jugar.        */
const QUESTIONS = {
  es: {
    general: [
      { q: '¿Cuántas teclas tiene un piano estándar?', options: ['76', '88', '92', '96'], answer: 1 },
      { q: '¿Quién pintó «La noche estrellada»?', options: ['Claude Monet', 'Pablo Picasso', 'Vincent van Gogh', 'Paul Cézanne'], answer: 2 },
      { q: '¿Quién escribió «Don Quijote de la Mancha»?', options: ['Miguel de Cervantes', 'Lope de Vega', 'Francisco de Quevedo', 'Calderón de la Barca'], answer: 0 },
      { q: '¿Cuántas casillas tiene un tablero de ajedrez?', options: ['48', '72', '81', '64'], answer: 3 },
      { q: '¿Qué idioma tiene más hablantes nativos en el mundo?', options: ['Inglés', 'Chino mandarín', 'Español', 'Hindi'], answer: 1 },
      { q: '¿Con qué instrumento se hizo célebre Niccolò Paganini?', options: ['El piano', 'La flauta', 'El violín', 'El arpa'], answer: 2 },
      { q: '¿Cuántos jugadores por equipo hay en la cancha en el voleibol de sala?', options: ['6', '5', '7', '8'], answer: 0 }
    ],
    history: [
      { q: '¿En qué año cayó el Imperio romano de Occidente?', options: ['410', '800', '1453', '476'], answer: 3 },
      { q: '¿Quién fue el primer emperador de Roma?', options: ['Julio César', 'Augusto', 'Nerón', 'Trajano'], answer: 1 },
      { q: '¿En qué año cayó el Muro de Berlín?', options: ['1989', '1979', '1985', '1991'], answer: 0 },
      { q: '¿En qué ciudad fue ejecutada Juana de Arco?', options: ['París', 'Orleans', 'Ruan', 'Reims'], answer: 2 },
      { q: '¿Qué civilización construyó Machu Picchu?', options: ['Maya', 'Azteca', 'Olmeca', 'Inca'], answer: 3 },
      { q: '¿Qué rey de Inglaterra selló la Carta Magna en 1215?', options: ['Enrique VIII', 'Juan sin Tierra', 'Ricardo Corazón de León', 'Guillermo el Conquistador'], answer: 1 },
      { q: '¿De qué faraón halló la tumba Howard Carter en 1922?', options: ['Ramsés II', 'Keops', 'Tutankamón', 'Akenatón'], answer: 2 }
    ],
    geography: [
      { q: '¿Cuál es la capital de Australia?', options: ['Sídney', 'Melbourne', 'Canberra', 'Perth'], answer: 2 },
      { q: '¿Cuál es el desierto cálido más grande del mundo?', options: ['Sahara', 'Gobi', 'Kalahari', 'Atacama'], answer: 0 },
      { q: '¿Cuál es el lago más profundo del mundo?', options: ['Tanganica', 'Superior', 'Victoria', 'Baikal'], answer: 3 },
      { q: '¿En qué cordillera se alza el Aconcagua?', options: ['Los Alpes', 'Los Andes', 'El Himalaya', 'Las Montañas Rocosas'], answer: 1 },
      { q: '¿Qué estrecho separa España de Marruecos?', options: ['Gibraltar', 'Bósforo', 'Ormuz', 'Magallanes'], answer: 0 },
      { q: '¿Qué río atraviesa la ciudad de Budapest?', options: ['Rin', 'Vístula', 'Danubio', 'Sena'], answer: 2 },
      { q: '¿Cuál es el país más pequeño del mundo?', options: ['Mónaco', 'San Marino', 'Nauru', 'Ciudad del Vaticano'], answer: 3 }
    ],
    science: [
      { q: '¿Cuál es el símbolo químico del oro?', options: ['Ag', 'Au', 'Go', 'Or'], answer: 1 },
      { q: '¿En qué planeta se encuentra la Gran Mancha Roja?', options: ['Marte', 'Saturno', 'Venus', 'Júpiter'], answer: 3 },
      { q: '¿Qué órgano del cuerpo produce la insulina?', options: ['Páncreas', 'Hígado', 'Riñón', 'Bazo'], answer: 0 },
      { q: '¿Cuántos huesos suele tener un ser humano adulto?', options: ['186', '226', '206', '256'], answer: 2 },
      { q: 'Según la leyenda, ¿en qué país habita el monstruo Nessie?', options: ['Irlanda', 'Escocia', 'Noruega', 'Islandia'], answer: 1 },
      { q: '¿En qué país se encuentran las enigmáticas líneas de Nazca?', options: ['México', 'Chile', 'Bolivia', 'Perú'], answer: 3 },
      { q: '¿Qué manuscrito medieval usa una escritura que nadie ha descifrado?', options: ['Manuscrito Voynich', 'Códice Gigas', 'Libro de Kells', 'Carmina Burana'], answer: 0 }
    ]
  },
  en: {
    general: [
      { q: 'How many keys does a standard piano have?', options: ['76', '88', '92', '96'], answer: 1 },
      { q: 'Who painted “The Starry Night”?', options: ['Claude Monet', 'Pablo Picasso', 'Vincent van Gogh', 'Paul Cézanne'], answer: 2 },
      { q: 'Who wrote “Don Quixote”?', options: ['Miguel de Cervantes', 'Lope de Vega', 'Francisco de Quevedo', 'Calderón de la Barca'], answer: 0 },
      { q: 'How many squares are there on a chessboard?', options: ['48', '72', '81', '64'], answer: 3 },
      { q: 'Which language has the most native speakers in the world?', options: ['English', 'Mandarin Chinese', 'Spanish', 'Hindi'], answer: 1 },
      { q: 'Which instrument made Niccolò Paganini famous?', options: ['Piano', 'Flute', 'Violin', 'Harp'], answer: 2 },
      { q: 'How many players per team are on court in indoor volleyball?', options: ['6', '5', '7', '8'], answer: 0 }
    ],
    history: [
      { q: 'In what year did the Western Roman Empire fall?', options: ['410', '800', '1453', '476'], answer: 3 },
      { q: 'Who was the first emperor of Rome?', options: ['Julius Caesar', 'Augustus', 'Nero', 'Trajan'], answer: 1 },
      { q: 'In what year did the Berlin Wall fall?', options: ['1989', '1979', '1985', '1991'], answer: 0 },
      { q: 'In which city was Joan of Arc executed?', options: ['Paris', 'Orléans', 'Rouen', 'Reims'], answer: 2 },
      { q: 'Which civilization built Machu Picchu?', options: ['Maya', 'Aztec', 'Olmec', 'Inca'], answer: 3 },
      { q: 'Which English king sealed Magna Carta in 1215?', options: ['Henry VIII', 'King John', 'Richard the Lionheart', 'William the Conqueror'], answer: 1 },
      { q: 'Which pharaoh’s tomb did Howard Carter find in 1922?', options: ['Ramesses II', 'Khufu', 'Tutankhamun', 'Akhenaten'], answer: 2 }
    ],
    geography: [
      { q: 'What is the capital of Australia?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2 },
      { q: 'What is the largest hot desert in the world?', options: ['Sahara', 'Gobi', 'Kalahari', 'Atacama'], answer: 0 },
      { q: 'What is the deepest lake in the world?', options: ['Tanganyika', 'Superior', 'Victoria', 'Baikal'], answer: 3 },
      { q: 'In which mountain range does Aconcagua rise?', options: ['The Alps', 'The Andes', 'The Himalayas', 'The Rocky Mountains'], answer: 1 },
      { q: 'Which strait separates Spain from Morocco?', options: ['Gibraltar', 'Bosporus', 'Hormuz', 'Magellan'], answer: 0 },
      { q: 'Which river flows through the city of Budapest?', options: ['Rhine', 'Vistula', 'Danube', 'Seine'], answer: 2 },
      { q: 'What is the smallest country in the world?', options: ['Monaco', 'San Marino', 'Nauru', 'Vatican City'], answer: 3 }
    ],
    science: [
      { q: 'What is the chemical symbol for gold?', options: ['Ag', 'Au', 'Go', 'Or'], answer: 1 },
      { q: 'On which planet is the Great Red Spot found?', options: ['Mars', 'Saturn', 'Venus', 'Jupiter'], answer: 3 },
      { q: 'Which organ of the body produces insulin?', options: ['Pancreas', 'Liver', 'Kidney', 'Spleen'], answer: 0 },
      { q: 'How many bones does an adult human usually have?', options: ['186', '226', '206', '256'], answer: 2 },
      { q: 'According to legend, in which country does the monster Nessie live?', options: ['Ireland', 'Scotland', 'Norway', 'Iceland'], answer: 1 },
      { q: 'In which country are the enigmatic Nazca Lines?', options: ['Mexico', 'Chile', 'Bolivia', 'Peru'], answer: 3 },
      { q: 'Which medieval manuscript uses a script nobody has deciphered?', options: ['Voynich Manuscript', 'Codex Gigas', 'Book of Kells', 'Carmina Burana'], answer: 0 }
    ]
  }
};

/* ---------- 3. Textos de la interfaz ---------- */
const TEXT = {
  es: {
    pageTitle: 'ParchmentBlitz · Duelo de trivia contra el reloj',
    language: 'Idioma',
    ad: 'Publicidad',
    tagline: 'Un duelo de saber contra el reloj',
    nameLabel: 'Tu apodo',
    namePlaceholder: 'Escribe tu apodo',
    nameError: 'Escribe un apodo para entrar al duelo.',
    categoryLabel: 'Elige tu campo de batalla',
    start: 'Iniciar Duelo',
    accept: 'Aceptar el Duelo',
    decline: 'Rechazar el reto y jugar por mi cuenta',
    orGuest: 'o juega como invitado',
    account: 'Mi cuenta',
    playAs: 'Juegas como {name}',
    signedIn: 'Sesión iniciada',
    rulesChallenge: 'Este duelo no es en vivo: {name} ya jugó. Tú respondes las mismas 7 preguntas e intentas superar su puntaje.',
    shareHelp: 'Tu rival juega cuando abra el enlace, con las mismas 7 preguntas.',
    rules: '7 preguntas, 10 segundos cada una. Cuanto antes aciertes, más puntos ganas.',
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
    preparing: 'Preparando el duelo…',
    checking: 'Comprobando…',
    connectionLost: 'Se perdió la conexión y la partida no se pudo terminar.',
    saveOffline: 'Partida sin conexión: no cuenta para el ranking.',
    saveFriendly: 'Los duelos por enlace son amistosos y no cuentan para el ranking.',
    saveInvite: 'Entra con tu cuenta para guardar este puntaje en el ranking global.',
    saveDone: 'Puntaje guardado en el ranking global.',
    saveNoName: 'Puntaje guardado. Elige un apodo para aparecer en el ranking.',
    seeRanking: 'Ver ranking',
    google: 'Continuar con Google',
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
    accountInvite: 'Entra para guardar tus puntajes. Solo se mostrará tu apodo.',
    signedAs: 'Compites como {name}',
    nickLabel: 'Apodo para el ranking',
    nickSave: 'Guardar apodo',
    nickChange: 'Cambiar apodo',
    nickSaved: 'Apodo guardado',
    nickname_taken: 'Ese apodo ya está en uso. Prueba con otro.',
    nickname_length: 'El apodo debe tener entre 2 y 18 caracteres.',
    nickError: 'No se pudo guardar el apodo. Inténtalo de nuevo.',
    signOut: 'Cerrar sesión',
    deleteAccount: 'Eliminar cuenta',
    deleteConfirm: '¿Eliminar tu cuenta, tu apodo y todos tus puntajes? No se puede deshacer.',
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
    nameLabel: 'Your nickname',
    namePlaceholder: 'Enter your nickname',
    nameError: 'Enter a nickname to join the duel.',
    categoryLabel: 'Choose your battlefield',
    start: 'Start Duel',
    accept: 'Accept the Duel',
    decline: 'Decline and play on my own',
    orGuest: 'or play as a guest',
    account: 'My account',
    playAs: 'You play as {name}',
    signedIn: 'Signed in',
    rulesChallenge: 'This duel is not live: {name} has already played. You answer the same 7 questions and try to beat their score.',
    shareHelp: 'Your rival plays when they open the link, with the same 7 questions.',
    rules: '7 questions, 10 seconds each. The sooner you get it right, the more you score.',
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
    preparing: 'Preparing the duel…',
    checking: 'Checking…',
    connectionLost: 'The connection was lost and the game could not be finished.',
    saveOffline: 'Offline game: it does not count towards the ranking.',
    saveFriendly: 'Link duels are friendly and do not count towards the ranking.',
    saveInvite: 'Sign in to save this score to the global ranking.',
    saveDone: 'Score saved to the global ranking.',
    saveNoName: 'Score saved. Choose a nickname to appear in the ranking.',
    seeRanking: 'See ranking',
    google: 'Continue with Google',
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
    accountInvite: 'Sign in to save your scores. Only your nickname is shown.',
    signedAs: 'You compete as {name}',
    nickLabel: 'Ranking nickname',
    nickSave: 'Save nickname',
    nickChange: 'Change nickname',
    nickSaved: 'Nickname saved',
    nickname_taken: 'That nickname is taken. Try another one.',
    nickname_length: 'The nickname must have 2 to 18 characters.',
    nickError: 'Could not save the nickname. Please try again.',
    signOut: 'Sign out',
    deleteAccount: 'Delete account',
    deleteConfirm: 'Delete your account, nickname and all your scores? This cannot be undone.',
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

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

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
  challenge: null,     // { name, score, category, code }
  game: null,          // partida del servidor: { id, ranked, saved, shareCode }; null si es sin conexión
  round: [],           // [{ es: {q, options}, en: {q, options}, correct }]
  current: 0,
  score: 0,
  results: [],         // true / false por pregunta
  phase: 'idle',       // idle | loading | question | checking | answered
  outcome: null,       // { type: 'good'|'bad'|'timeout', chosen, bonus }
  nameError: '',       // clave de TEXT
  copyFallback: false,
  board: { status: 'loading', data: null, weekly: true, category: 'all' },
  editingNick: false,
  nickError: ''        // clave de TEXT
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
  button.append(key, label);
  button.addEventListener('click', () => answer(i));
  $('options').append(button);
  return { button, key, label, letter };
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

  for (const name of ['home', 'game', 'results', 'ranking']) $('screen-' + name).hidden = state.screen !== name;
  ({ home: renderHome, game: renderGame, results: renderResults, ranking: renderRanking })[state.screen]();
}

function renderSound() {
  const label = t(sound.muted ? 'muteOff' : 'muteOn');
  $('soundBtn').setAttribute('aria-label', label);
  $('soundBtn').title = label;
  $('soundIcon').setAttribute('href', sound.muted ? '#icon-muted' : '#icon-sound');
}

function renderHome() {
  const duel = state.challenge;
  $('playerName').placeholder = t('namePlaceholder');
  $('playerName').setAttribute('aria-invalid', String(Boolean(state.nameError)));
  $('nameError').textContent = state.nameError ? t(state.nameError) : '';
  $('nameLabel').textContent = t(online.user ? 'nickLabel' : 'nameLabel');
  $('homeGuest').hidden = Boolean(online.user) || !online.canSignIn;
  $('homeUser').hidden = !online.nickname;
  $('nameField').hidden = Boolean(online.nickname);
  $('homeSignedAs').textContent = online.nickname ? t('playAs', { name: online.nickname }) : '';
  $('rulesText').textContent = duel ? t('rulesChallenge', { name: duel.name }) : t('rules');
  $('challengeBox').hidden = !duel;
  $('categoryField').hidden = Boolean(duel);
  $('declineBtn').hidden = !duel;
  $('startBtn').disabled = state.phase === 'loading';
  $('startBtn').textContent = t(state.phase === 'loading' ? 'preparing' : duel ? 'accept' : 'start');
  if (duel) {
    $('challengeText').textContent = t('challenge', { name: duel.name, score: duel.score, category: categoryName(duel.category) });
  }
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
  $('pips').replaceChildren(...Array.from({ length: total }, (_, i) => {
    const pip = document.createElement('li');
    if (i < state.results.length) pip.className = state.results[i] ? 'hit' : 'miss';
    else if (i === state.current) pip.className = 'now';
    return pip;
  }));

  $('questionCat').textContent = categoryName(state.category);
  $('questionText').textContent = question.q;

  optionButtons.forEach(({ button, key, label, letter }, i) => {
    const isCorrect = answered && i === round.correct;
    const isWrong = answered && !isCorrect && outcome.chosen === i;
    label.textContent = question.options[i];
    key.textContent = isCorrect ? '✓' : isWrong ? '✗' : letter;
    button.classList.toggle('is-correct', isCorrect);
    button.classList.toggle('is-wrong', isWrong);
    button.classList.toggle('is-chosen', checking && outcome.chosen === i);
    button.setAttribute('aria-disabled', String(answered || checking));
  });

  const feedback = $('feedback');
  feedback.className = 'feedback' + (answered ? (outcome.type === 'good' ? ' good' : ' bad') : '');
  feedback.textContent = answered
    ? t(outcome.type, { points: CONFIG.BASE_POINTS + outcome.bonus, base: CONFIG.BASE_POINTS, bonus: outcome.bonus })
    : checking ? t('checking') : '';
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

  renderSaveBox();

  const rival = state.challenge;
  $('duelBox').hidden = !rival;
  if (!rival) return;
  const diff = state.score - rival.score;
  $('duelTitle').textContent = diff === 0 ? t('tie') : t('win', { name: diff > 0 ? state.name : rival.name });
  $('duelDetail').textContent = t(diff === 0 ? 'tieDetail' : diff > 0 ? 'winDetail' : 'loseDetail', { rival: rival.name, diff: Math.abs(diff) });
  $('duelMyName').textContent = state.name;
  $('duelMyScore').textContent = state.score;
  $('duelRivalName').textContent = rival.name;
  $('duelRivalScore').textContent = rival.score;
  $('shieldMe').classList.toggle('winner', diff > 0);
  $('shieldRival').classList.toggle('winner', diff < 0);
}

function renderSaveBox() {
  const game = state.game;
  const message = !game ? 'saveOffline'
    : !game.ranked ? 'saveFriendly'
    : !game.saved ? 'saveInvite'
    : online.nickname ? 'saveDone' : 'saveNoName';
  $('saveText').textContent = t(message);
  $('saveSignIn').hidden = message !== 'saveInvite' || !online.canSignIn;
  $('saveRanking').hidden = message === 'saveInvite' && online.canSignIn;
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
    return item;
  }));

  const signedIn = Boolean(online.user);
  const askNick = signedIn && (!online.nickname || state.editingNick);
  $('accountGuest').hidden = signedIn || !online.canSignIn;
  $('nickForm').hidden = !askNick;
  $('accountUser').hidden = !signedIn;
  $('signedAs').textContent = online.nickname ? t('signedAs', { name: online.nickname }) : '';
  $('nickChange').hidden = askNick;
  $('nickError').textContent = state.nickError ? t(state.nickError) : '';
  $('nickInput').setAttribute('aria-invalid', String(Boolean(state.nickError)));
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
  deadline: 0, timeoutId: 0, frameId: 0, nextTick: 0,

  start(onEnd) {
    this.stop();
    this.deadline = performance.now() + CONFIG.SECONDS * 1000;
    this.nextTick = 5;
    $('timer').classList.remove('stopped');
    this.timeoutId = setTimeout(onEnd, CONFIG.SECONDS * 1000);
    const loop = () => { this.draw(); this.frameId = requestAnimationFrame(loop); };
    loop();
  },

  stop() {
    clearTimeout(this.timeoutId);
    cancelAnimationFrame(this.frameId);
    $('timer').classList.add('stopped');
  },

  remaining() { return Math.max(0, (this.deadline - performance.now()) / 1000); },

  draw() {
    const left = this.remaining();
    $('timer').style.setProperty('--left', (left / CONFIG.SECONDS).toFixed(4));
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

/** Partida con las preguntas incluidas en este archivo. */
function localRound(category) {
  const pick = (question, order) => ({ q: question.q, options: order.map((i) => question.options[i]) });
  return shuffle(QUESTIONS.es[category].map((_, i) => i)).slice(0, CONFIG.QUESTIONS_PER_DUEL).map((index) => {
    const order = shuffle([0, 1, 2, 3]);
    const es = QUESTIONS.es[category][index];
    return { es: pick(es, order), en: pick(QUESTIONS.en[category][index], order), correct: order.indexOf(es.answer) };
  });
}

async function startDuel() {
  if (state.phase === 'loading') return;
  clearTimeout(advanceId);
  state.phase = 'loading';
  render();

  let game = null;
  let round = null;
  try {
    const code = state.challenge ? state.challenge.code : null;
    game = await online.call('start_game', { p_category: state.category, p_code: code });
    round = [await online.call('next_question', { p_game: game.id }, 1)];
    // El servidor conoce el puntaje real del retador; el de la URL se puede manipular
    if (state.challenge && game.rival_score !== null) state.challenge.score = game.rival_score;
  } catch { // Sin conexión se juega igual, con las preguntas locales
    game = null;
    round = localRound(state.category);
  }

  state.game = game && { id: game.id, ranked: game.ranked, saved: game.saved, shareCode: null };
  state.round = round;
  state.current = 0;
  state.score = 0;
  state.results = [];
  state.copyFallback = false;
  state.outcome = null;
  showScreen('game');
  beginQuestion();
}

function beginQuestion() {
  state.phase = 'question';
  state.outcome = null;
  renderGame();
  $('questionText').focus({ preventScroll: true });
  clock.start(() => finishQuestion(null));
}

function answer(position) {
  if (state.phase !== 'question') return;
  finishQuestion(clock.remaining() > 0 ? position : null);
}

/** position: opción elegida (0-3), o null si se agotó el tiempo. */
async function finishQuestion(position) {
  if (state.phase !== 'question') return;
  // El bono usa el mismo número que muestra el reloj
  const left = clock.remaining();
  clock.draw();
  clock.stop();

  const round = state.round[state.current];
  let points = 0;
  let timedOut = position === null;
  if (state.game) {
    state.phase = 'checking';
    state.outcome = { chosen: position };
    renderGame();
    try {
      const result = await online.call('answer_question', {
        p_game: state.game.id, p_n: state.current + 1, p_choice: position,
        p_elapsed_ms: Math.round((CONFIG.SECONDS - left) * 1000)
      }, 2);
      round.correct = result.correct;
      points = result.points;
      timedOut = result.timed_out;
      state.game.shareCode = result.share_code;
    } catch {
      abortDuel();
      return;
    }
  } else if (position === round.correct) {
    points = CONFIG.BASE_POINTS + Math.ceil(left) * CONFIG.POINTS_PER_SECOND;
  }

  const isCorrect = points > 0;
  state.score += points;
  state.results.push(isCorrect);
  state.outcome = { type: isCorrect ? 'good' : timedOut ? 'timeout' : 'bad', chosen: position, bonus: points - CONFIG.BASE_POINTS };
  state.phase = 'answered';
  if (isCorrect) sound.success(); else sound.error();
  renderGame();

  advanceId = setTimeout(nextStep, CONFIG.FEEDBACK_MS);
}

function abortDuel() {
  state.phase = 'idle';
  showScreen('home');
  toast(t('connectionLost'));
}

async function nextStep() {
  if (state.current + 1 < CONFIG.QUESTIONS_PER_DUEL) {
    if (state.game) {
      try {
        state.round.push(await online.call('next_question', { p_game: state.game.id }, 2));
      } catch {
        abortDuel();
        return;
      }
    }
    state.current++;
    beginQuestion();
    return;
  }
  state.phase = 'idle';
  showScreen('results');
  $(state.challenge ? 'duelTitle' : 'rankText').focus({ preventScroll: true });
}

/* ---------- 10. Reto por enlace ---------- */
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
  if (state.game && state.game.shareCode) params.set('duelo', state.game.shareCode);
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

async function copyLink() {
  const link = challengeLink();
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
    renderResults();
    $('linkField').select();
  }
  toast(t(copied ? 'copied' : 'copyFailed'));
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
  // Quita el reto de la barra de direcciones para que no vuelva al recargar
  try {
    const url = new URL(window.location.href);
    ['retador', 'puntos', 'categoria', 'idioma', 'duelo'].forEach((key) => url.searchParams.delete(key));
    history.replaceState(null, '', url);
  } catch { /* no permitido en algunos contextos file:// */ }
}

/* ---------- 11. Cuenta y ranking ---------- */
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
  if (!$('nickInput').value) $('nickInput').value = online.nickname || cleanName(store.get('name'));
  showScreen('ranking');
  $('boardTitle').focus({ preventScroll: true });
  loadBoard();
}

async function signIn() {
  // La página se recarga al volver de Google: se recuerda qué partida guardar
  const { game } = state;
  const pending = state.screen === 'results' && game && game.ranked && !game.saved;
  store.set('pending', pending ? game.id : '');
  store.set('returnTo', state.screen === 'home' ? 'home' : 'ranking');
  store.set('challenge', state.screen === 'home' && state.challenge ? window.location.search : '');
  try {
    await online.signIn(pageUrl().href);
  } catch {
    toast(t('signInError'));
  }
}

async function saveNickname(event) {
  event.preventDefault();
  $('nickSave').disabled = true;
  try {
    online.setNickname(await online.call('set_nickname', { p_nickname: cleanName($('nickInput').value) }));
    $('nickInput').value = online.nickname;
    state.nickError = '';
    state.editingNick = false;
    toast(t('nickSaved'));
    loadBoard();
  } catch (error) {
    state.nickError = ['nickname_taken', 'nickname_length'].includes(error.message) ? error.message : 'nickError';
  }
  $('nickSave').disabled = false;
  renderRanking();
}

async function signOut() {
  await online.signOut();
  $('nickInput').value = '';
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

/** Al volver de Google: sigue donde estaba el jugador y guarda la partida pendiente. */
async function finishSignIn(returning, failed) {
  if (returning || failed) {
    // Recupera el reto que se estaba aceptando al ir a Google
    state.challenge = readChallenge(new URLSearchParams(store.get('challenge') || ''));
    store.set('challenge', '');
    renderHome();
  }
  await online.init().catch(() => {});
  if (state.screen === 'home') renderHome();
  if (!returning && !failed) return;
  if (!online.user) {
    toast(t('signInError'));
    return;
  }
  const pending = store.get('pending');
  store.set('pending', '');
  let saved = false;
  if (pending) saved = await online.call('claim_game', { p_game: pending }, 1).catch(() => false);
  if (state.screen !== 'home' || state.phase === 'loading') return; // ya empezó otra partida
  if (store.get('returnTo') === 'home') {
    toast(t('signedIn'));
    if (!online.nickname) $('playerName').focus();
    return;
  }
  openRanking();
  if (saved) toast(t(online.nickname ? 'saveDone' : 'saveNoName'));
}

/* ---------- 12. Eventos ---------- */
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
  if ($('startBtn').disabled) return;
  sound.unlock();
  let name = online.nickname || cleanName($('playerName').value);
  if (!name) {
    showNameError('nameError');
    return;
  }
  if (online.user && !online.nickname) { // primera partida con cuenta: reserva el apodo
    $('startBtn').disabled = true;
    try {
      name = await online.call('set_nickname', { p_nickname: name });
      online.setNickname(name);
    } catch (error) {
      if (['nickname_taken', 'nickname_length'].includes(error.message)) {
        showNameError(error.message);
        return;
      }
    }
  }
  state.name = name;
  store.set('name', name);
  state.category = state.challenge ? state.challenge.category
    : document.querySelector('input[name="category"]:checked').value;
  startDuel();
});

$('declineBtn').addEventListener('click', () => { clearChallenge(); renderHome(); });
$('copyBtn').addEventListener('click', copyLink);
$('againBtn').addEventListener('click', startDuel);
$('homeBtn').addEventListener('click', () => { clearChallenge(); showScreen('home'); });

$('rankNav').addEventListener('click', openRanking);
$('homeAccount').addEventListener('click', openRanking);
$('saveRanking').addEventListener('click', openRanking);
$('rankHome').addEventListener('click', () => showScreen('home'));
$('boardRetry').addEventListener('click', loadBoard);
$('weekBtn').addEventListener('click', () => { state.board.weekly = true; loadBoard(); });
$('allTimeBtn').addEventListener('click', () => { state.board.weekly = false; loadBoard(); });
$('boardCategory').addEventListener('change', (event) => { state.board.category = event.target.value; loadBoard(); });
document.querySelectorAll('.btn-google').forEach((button) => button.addEventListener('click', signIn));
$('nickForm').addEventListener('submit', saveNickname);
$('nickChange').addEventListener('click', () => { state.editingNick = true; renderRanking(); $('nickInput').focus(); });
$('signOut').addEventListener('click', signOut);
$('deleteAccount').addEventListener('click', deleteAccount);

// Teclado: 1-4 o A-D para responder
document.addEventListener('keydown', (event) => {
  if (state.screen !== 'game' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toUpperCase();
  const position = LETTERS.includes(key) ? LETTERS.indexOf(key) : ['1', '2', '3', '4'].indexOf(key);
  if (position >= 0) { sound.unlock(); answer(position); }
});

/* ---------- 13. Arranque ---------- */
(function init() {
  const params = new URLSearchParams(window.location.search);
  const browserLang = (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
  state.lang = [params.get('idioma'), store.get('lang'), browserLang].find((lang) => lang === 'es' || lang === 'en');
  state.challenge = readChallenge(params);
  $('playerName').value = cleanName(store.get('name'));
  render();
  finishSignIn(params.has('code'), params.has('error'));
})();
