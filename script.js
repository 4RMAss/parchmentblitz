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
    saveFriendly: 'Los duelos por enlace son amistosos y no cuentan para el ranking.',
    saveDone: 'Puntaje guardado en el ranking global.',
    seeRanking: 'Ver ranking',
    google: 'Continuar con Google',
    homeInvite: 'Entra con tu cuenta para jugar y competir en el ranking.',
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
    accountInvite: 'Entra para jugar y guardar tus puntajes. Solo se mostrará tu nombre de usuario.',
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
    saveFriendly: 'Link duels are friendly and do not count towards the ranking.',
    saveDone: 'Score saved to the global ranking.',
    seeRanking: 'See ranking',
    google: 'Continue with Google',
    homeInvite: 'Sign in to play and compete in the ranking.',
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
    accountInvite: 'Sign in to play and save your scores. Only your username is shown.',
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
  challenge: null,     // { name, score, category, code }
  game: null,          // partida del servidor: { id, ranked, shareCode }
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
  const canPlay = Boolean(online.user) && online.status === 'ready';
  $('homeStatus').hidden = canPlay;
  $('homeStatus').textContent = t({ loading: 'connecting', failed: 'offline', ready: 'homeInvite' }[online.status]);
  $('homeRetry').hidden = online.status !== 'failed';
  $('homeSignIn').hidden = canPlay || online.status !== 'ready';
  $('homeUser').hidden = !canPlay || !online.nickname;
  $('homeSignedAs').textContent = online.nickname ? t('playAs', { name: online.nickname }) : '';
  $('nameField').hidden = !canPlay || Boolean(online.nickname);
  $('playerName').placeholder = t('nickPlaceholder');
  $('playerName').setAttribute('aria-invalid', String(Boolean(state.nameError)));
  $('nameError').textContent = state.nameError ? t(state.nameError) : '';
  $('startBtn').hidden = !canPlay;
  $('rulesText').textContent = duel ? t('rulesChallenge', { name: duel.name }) : t('rules');
  $('challengeBox').hidden = !duel;
  $('categoryField').hidden = !canPlay || Boolean(duel);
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

  $('saveText').textContent = t(state.game.ranked ? 'saveDone' : 'saveFriendly');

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
  }

  state.game = { id: game.id, ranked: game.ranked, shareCode: null };
  state.round = [first];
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
  const left = clock.remaining();
  clock.draw();
  clock.stop();

  state.phase = 'checking';
  state.outcome = { chosen: position };
  renderGame();
  let result;
  try {
    result = await online.call('answer_question', {
      p_game: state.game.id, p_n: state.current + 1, p_choice: position,
      p_elapsed_ms: Math.round((CONFIG.SECONDS - left) * 1000)
    }, 2);
  } catch {
    abortDuel();
    return;
  }
  const { points } = result;
  state.round[state.current].correct = result.correct;
  state.game.shareCode = result.share_code;

  const isCorrect = points > 0;
  state.score += points;
  state.results.push(isCorrect);
  state.outcome = { type: isCorrect ? 'good' : result.timed_out ? 'timeout' : 'bad', chosen: position, bonus: points - CONFIG.BASE_POINTS };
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
  $('nickInput').value = online.nickname || '';
  showScreen('ranking');
  $('boardTitle').focus({ preventScroll: true });
  loadBoard();
}

async function signIn() {
  // La página se recarga al volver de Google: se recuerda dónde estaba el jugador
  store.set('returnTo', state.screen);
  store.set('challenge', state.screen === 'home' && state.challenge ? window.location.search : '');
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

/** Conecta con el servidor y, al volver de Google, sigue donde estaba el jugador. */
async function connect(returning, failed) {
  if (returning || failed) {
    // Recupera el reto que se estaba aceptando al ir a Google
    state.challenge = readChallenge(new URLSearchParams(store.get('challenge') || ''));
    store.set('challenge', '');
    renderHome();
  }
  await online.init();
  render();
  if (!returning && !failed) return;
  if (!online.user) {
    toast(t('signInError'));
    return;
  }
  if (store.get('returnTo') === 'ranking') openRanking();
  else if (!online.nickname) $('playerName').focus();
  toast(t('signedIn'));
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
  if ($('startBtn').disabled || !online.user) return;
  sound.unlock();
  if (!online.nickname) { // primera partida: reserva el nombre de usuario
    $('startBtn').disabled = true;
    const error = await saveUsername($('playerName').value);
    if (error) {
      showNameError(error);
      return;
    }
  }
  state.name = online.nickname;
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

/* ---------- 13. Arranque ---------- */
(function init() {
  const params = new URLSearchParams(window.location.search);
  const browserLang = (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
  state.lang = [params.get('idioma'), store.get('lang'), browserLang].find((lang) => lang === 'es' || lang === 'en');
  state.challenge = readChallenge(params);
  render();
  connect(params.has('code'), params.has('error'));
})();
