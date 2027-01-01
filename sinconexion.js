'use strict';

/* =========================================================
   ParchmentBlitz · jugar sin internet
   «pocket» hace de servidor en el propio aparato, con las preguntas que se guardaron
   mientras había conexión, y «near» lleva las salas con amigos que están al lado
   (solo en la app, por Bluetooth o wifi). Las dos contestan a online.call con lo mismo
   que devuelven las funciones de supabase/schema.sql: así sirven las pantallas de siempre.
   ========================================================= */

const OFFLINE_TEXT = {
  es: {
    offHome: 'Sin internet. Puedes jugar Trivia y Pergamino Roto y ganar monedas; no cuentan para el ranking.',
    offBack: '¡Ya hay internet!',
    offJoin: 'Conectar',
    offNeeds: 'Para esto necesitas internet.',
    offNow: 'Te quedaste sin internet: sigues jugando sin conexión.',
    offEmpty: 'No hay conexión. Para jugar sin internet, entra antes una vez con tu cuenta: así se guardan las preguntas.',
    offSave: 'Partida sin conexión: las monedas llegan a tu cuenta cuando haya internet. No cuenta para el ranking.',
    offFull: 'Ya ganaste todo el oro que se puede en un día sin internet: {coins}. No cuenta para el ranking.',
    offTry: 'Partida de prueba: no da monedas ni cuenta para el ranking.',
    offPaid: 'Llegó lo que ganaste sin internet: {n}',
    msgOffline: 'Lo que ganaste sin internet',
    offRival: 'El Escriba es tu rival cuando no hay internet.',
    offSolo: 'Sin internet, hasta {coins} de oro y {silver} de plata al día, y el récord queda en este dispositivo.',
    near: 'Amigos cerca',
    nearHelp: 'Para jugar con quienes están a tu lado, sin internet: por Bluetooth o wifi. De 2 a 8 jugadores, todos contra todos.',
    nearHost: 'Crear sala',
    nearFind: 'Buscar sala',
    nearOpening: 'Abriendo la sala…',
    nearSearching: 'Buscando salas cerca… Tu amigo debe tocar «Crear sala».',
    nearFound: 'Toca la sala de tu amigo:',
    nearJoining: 'Entrando en la sala de {name}…',
    nearDenied: 'Falta el permiso para encontrar dispositivos cercanos. Acéptalo cuando el teléfono lo pregunte o actívalo en los ajustes de la app.',
    nearRadio: 'Enciende el Bluetooth y el wifi del teléfono (no hace falta que el wifi tenga internet) y vuelve a probar.',
    nearPlace: 'Enciende la ubicación del teléfono y vuelve a probar: tu versión de Android la pide para buscar dispositivos cercanos.',
    nearFail: 'No se pudo conectar. Acerca los teléfonos y vuelve a probar. (Código {code})',
    nearLost: 'Se perdió la conexión con la sala.',
    nearFull: 'Esa sala está llena.',
    nearBegun: 'Esa partida ya empezó.',
    nearLobby: 'Tus amigos deben abrir la app, entrar en Trivia o Pergamino Roto y tocar «Amigos cerca» y «Buscar sala».',
    tutMenuOffline: 'Ahora también puedes jugar sin internet: Trivia y Pergamino Roto se guardan solos para cuando no tengas conexión.',
    tutMenuNear: 'Ahora también puedes jugar sin internet, solo o con amigos que estén a tu lado: entra en Trivia y toca «Amigos cerca».',
    tutOff1: 'Te quedaste sin internet, ¡pero el juego sigue! En Trivia y Pergamino Roto te espera el Escriba, y también están Supervivencia y 60 segundos.',
    tutOff2: 'Lo que ganes aquí, hasta {coins} de oro y {silver} de plata al día, llega a tu cuenta cuando vuelva la conexión. Estas partidas no cuentan para el ranking.',
    tutNear1: 'Con «Amigos cerca» juegas con quienes están a tu lado, sin internet: los teléfonos se hablan por Bluetooth o wifi.',
    tutNear2: 'Uno elige el tema y toca «Crear sala». Los demás tocan «Buscar sala» y entran en la suya. Pueden ser hasta 8.',
    tutNear3: 'El teléfono pedirá permiso para encontrar dispositivos cercanos (algunos lo llaman «ubicación», pero el juego no la usa): acéptalo. Ganas monedas, que llegan a tu cuenta cuando haya internet; no cuentan para el ranking.'
  },
  en: {
    offHome: 'No internet. You can play Trivia and Torn Scroll and earn coins; they do not count towards the ranking.',
    offBack: 'You are back online!',
    offJoin: 'Connect',
    offNeeds: 'You need internet for this.',
    offNow: 'You lost your connection: you keep playing offline.',
    offEmpty: 'No connection. To play offline, sign in once with your account first: that is when the questions are saved.',
    offSave: 'Offline game: the coins reach your account once there is internet. It does not count towards the ranking.',
    offFull: 'You have earned all the gold you can get in one day without internet: {coins}. It does not count towards the ranking.',
    offTry: 'Test game: it gives no coins and does not count towards the ranking.',
    offPaid: 'What you earned offline has arrived: {n}',
    msgOffline: 'What you earned offline',
    offRival: 'The Scribe is your rival when there is no internet.',
    offSolo: 'Offline, up to {coins} gold and {silver} silver a day, and the record stays on this device.',
    near: 'Friends nearby',
    nearHelp: 'To play with people next to you, without internet: over Bluetooth or Wi-Fi. 2 to 8 players, free for all.',
    nearHost: 'Create room',
    nearFind: 'Find room',
    nearOpening: 'Opening the room…',
    nearSearching: 'Looking for rooms nearby… Your friend must tap “Create room”.',
    nearFound: 'Tap your friend’s room:',
    nearJoining: 'Joining {name}’s room…',
    nearDenied: 'The permission to find nearby devices is missing. Accept it when your phone asks, or turn it on in the app settings.',
    nearRadio: 'Turn on your phone’s Bluetooth and Wi-Fi (the Wi-Fi does not need internet) and try again.',
    nearPlace: 'Turn on your phone’s location and try again: your Android version needs it to look for nearby devices.',
    nearFail: 'Could not connect. Bring the phones closer and try again. (Code {code})',
    nearLost: 'The connection to the room was lost.',
    nearFull: 'That room is full.',
    nearBegun: 'That game has already started.',
    nearLobby: 'Your friends must open the app, go to Trivia or Torn Scroll and tap “Friends nearby” and “Find room”.',
    tutMenuOffline: 'You can now play without internet too: Trivia and Torn Scroll are saved for when you have no connection.',
    tutMenuNear: 'You can now play without internet too, alone or with friends next to you: go to Trivia and tap “Friends nearby”.',
    tutOff1: 'You lost your internet, but the game goes on! The Scribe awaits you in Trivia and Torn Scroll, and Survival and 60 seconds are there too.',
    tutOff2: 'What you earn here, up to {coins} gold and {silver} silver a day, reaches your account when the connection returns. These games do not count towards the ranking.',
    tutNear1: 'With “Friends nearby” you play with people next to you, without internet: the phones talk over Bluetooth or Wi-Fi.',
    tutNear2: 'One player picks the theme and taps “Create room”. The others tap “Find room” and join it. Up to 8 can play.',
    tutNear3: 'Your phone will ask for permission to find nearby devices (some call it “location”, but the game does not use it): accept it. You earn coins, which reach your account once there is internet; they do not count towards the ranking.'
  }
};

/* ---------- Las reglas, como en supabase/schema.sql ---------- */
const RULES = {
  REVEAL: 3000,   // para ver las respuestas de todos
  PAUSE: 1200,    // entre preguntas, en una sala
  STRIKE: 8000,   // para elegir el golpe antes de la 2 y la 5, en una sala (private.strike_ms)
  AWAY: 8000,     // sin noticias de alguien durante este tiempo, no se le espera

  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
    return out;
  },

  /** private.plain: mayúsculas y sin tildes, salvo la Ñ. */
  plain(word) { return word.toUpperCase().replace(/[À-ÖØ-Ý]/g, (letter) => (letter === 'Ñ' ? letter : letter.normalize('NFD')[0])); },

  /** private.spare_tiles: de dónde salen las fichas que sobran. */
  spare(word, lang) {
    if (/[가-힣]/.test(word)) return '가나다라마바사아자하고노도로모보소오조호구누두루무부수우주기니디리미비시이지트스드그크프르대해제세';
    if (/[ぁ-ん]/.test(word)) return 'あいうえおかきくけこさしすせそたちつてとなにのはひふまみむめもやゆよらりるれろわん';
    if (/[ァ-ヶ]/.test(word)) return 'アイウエオカキクケコサシスセソタチツテトナニノハヒフマミムメモヤユヨラリルレロワンー';
    if (/[一-龥]/.test(word)) return '大山水火人天地王城花木金石月星马龙海风雨云光明心书门中东南西北小长白黑红国家日田车手目鱼鸟林河江';
    return lang === 'en' ? 'AEIOURSTNLCDMPBGHFWKY' : 'AEIOURSTNLCDMPBGVFHJ';
  },

  /** round: { item, words, order, tiles, strong… }. item: la pregunta del paquete. */
  round(item, words) {
    return { item, words, order: words ? null : this.shuffle([0, 1, 2, 3]), tiles: {}, strong: null };
  },

  tiles(round, lang) {
    if (!round.tiles[lang]) {
      const word = this.plain(round.item[lang].o[0]);
      const size = (word.length < 6 ? 8 : word.length < 9 ? 10 : 12) - word.length;
      const extra = this.shuffle([...new Set(this.spare(word, lang))].filter((letter) => !word.includes(letter))).slice(0, Math.max(0, size));
      round.tiles[lang] = { word, bank: this.shuffle([...word, ...extra]).join('') };
    }
    return round.tiles[lang];
  },

  /** Lo más que se gana en un día sin internet: private.offline_most. */
  MOST: { coins: 500, silver: 1000 },
  GOLD: 3,        // por acierto en Trivia
  WIN_GOLD: 10,   // private.win_gold
  /** private.tile_silver: plata por letra; en otras escrituras las palabras tienen menos letras. */
  tile(word) { return /[ぁ-んァ-ヶ]/.test(word) ? 1 : /[一-龥]/.test(word) ? 3 : /[가-힣]/.test(word) ? 2 : 1; },

  /** Casillas vacías cuando han pasado ms: las letras aparecen desde el final. */
  gaps(word, ms) { return word.length - Math.max(0, Math.min(Math.floor(word.length / 2), Math.floor((ms - 10000) / 4000) + 1)); },

  langs(item) { return Object.keys(item).filter((key) => item[key] && item[key].o); },

  /** private.question_json */
  question(round, n, ms = 0) {
    const out = { n, strong: Boolean(round.strong), shift: 0, rushed_by: null, shielded: null };
    this.langs(round.item).forEach((lang) => {
      const { q, o } = round.item[lang];
      if (!round.words) { out[lang] = { q, options: round.order.map((i) => o[i]) }; return; }
      const { word, bank } = this.tiles(round, lang);
      const gaps = this.gaps(word, ms);
      out[lang] = { q, options: [], hint: null, bank, shown: [...word].map((letter, i) => (i < gaps ? '_' : letter)).join('') };
    });
    return out;
  },

  /** Dos opciones que no son. */
  wrong(round) { return this.shuffle([0, 1, 2, 3].filter((i) => round.order[i])).slice(0, 2); },

  /** ¿Le queda un uso cargado de su habilidad activa? */
  isCharged(rounds, kind) {
    return !TALENTS[kind].passive && rounds.filter((round) => round.skill).length < Math.min(talent.uses(kind), Math.floor(rounds.filter((round) => round.points).length / talent.HITS));
  },

  word(item) { return Object.fromEntries(this.langs(item).map((lang) => [lang, item[lang].o[0]])); },

  /** private.word_hit: la palabra que acertó, o ''. */
  match(item, text) { return this.langs(item).flatMap((lang) => item[lang].o).map((word) => this.plain(word)).find((word) => word === this.plain(text)) || ''; },

  limit(round) { return (round.words ? CONFIG.WORD_SECONDS : CONFIG.SECONDS) * 1000; },
  /** Lo que se para el reloj con una habilidad activa. */
  free(round) { return ((TALENTS[round.skill] || {}).seconds || 0) * 1000; },

  /** Corrige una respuesta y la apunta en la pregunta. Da false si es una palabra que aún se puede volver a intentar. */
  judge(round, { choice, text, elapsed, limit = this.limit(round) }) {
    const correct = round.words ? null : round.order.indexOf(0);
    const late = (round.words ? typeof text !== 'string' : !Number.isInteger(choice)) || elapsed >= limit;
    const word = round.words && !late ? this.match(round.item, text) : '';
    const hit = !late && (round.words ? Boolean(word) : choice === correct);
    if (round.words && !hit && !late && text !== '') return false;
    const left = Math.max(0, Math.min(limit - elapsed, this.limit(round)));
    const speed = 100 + 10 * Math.ceil(left / (round.words ? 2500 : 1000));
    const gaps = this.gaps(word, elapsed - 1000); // las que puso el jugador; la última letra tarda en verse
    const whole = hit && gaps === word.length && round.words;
    Object.assign(round, { answered: true, whole, letters: hit && round.words ? gaps * (whole ? 2 : 1) * this.tile(word) : 0, hit, correct, late, speed, seconds: elapsed / 1000, choice: Number.isInteger(choice) ? choice : null, points: hit ? speed * (round.strong ? 2 : 1) : 0 });
    return true;
  },

  /** Macario marca dos: cuenta la segunda si es la buena. */
  pick(round, choice, text) { return !round.words && /^[0-3]$/.test(text) && Number(text) === round.order.indexOf(0) ? Number(text) : choice; },

  stake(score, share) { return share === 100 ? score : Math.floor(score * share / 1000) * 10; }
};

/* ---------- Jugar solo ---------- */
const pocket = {
  on: false,        // se está jugando sin internet
  isBack: false,    // ya volvió
  games: new Map(),
  timerId: 0,
  seenAt: 0,

  read(key) { try { return JSON.parse(store.get(key)); } catch { return null; } },

  /** Quién jugó aquí por última vez con su cuenta: { id, name, photo, wallet }. */
  get me() { return this.read('offMe'); },

  /** Las preguntas guardadas: { user, at, lang, list }. */
  get pack() {
    if (this.saved === undefined) this.saved = this.read('offPack');
    return this.saved;
  },

  /** Cuándo salió cada una sin internet: { id: momento }. */
  get used() {
    if (!this.spent) this.spent = this.read('offUsed') || {};
    return this.spent;
  },

  owns(id) { return typeof id === 'string' && id.startsWith('local:'); },
  /** ¿Es una partida sin servidor, sola o con amigos cerca? */
  hosts(game) { return Boolean(game) && (this.owns(game.id) || near.owns(game.id)); },

  /** Con cada lectura de la tienda, lo que hace falta para reconocer al jugador sin internet. */
  keep() {
    const { user, nickname, wallet } = online;
    if (this.on || !user || !nickname || !wallet) return;
    store.set('offMe', JSON.stringify({ id: user.id, name: nickname, photo: (user.user_metadata || {}).avatar_url || '', wallet }));
  },

  /* ---------- Las monedas ----------
     Se apuntan en el aparato, con un tope por día, y el servidor las paga cuando vuelve internet (public.claim_offline). */
  /** Lo ganado cada día: [{ id, user, day, coins, silver, paid: { coins, silver } }]. paid: lo que ya cobró. */
  get purse() { return this.read('offPurse') || []; },

  today(user = (online.user || {}).id) {
    const day = new Date().toISOString().slice(0, 10);
    return this.purse.find((one) => one.user === user && one.day === day) || { id: this.serial(), user, day, coins: 0, silver: 0, paid: { coins: 0, silver: 0 } };
  },

  /** Un uuid; crypto.randomUUID falta en los WebView viejos. */
  serial() { return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)); },

  /** Lo que falta por cobrar de un jugador. */
  owed(user) { return this.purse.filter((one) => one.user === user && (one.coins > one.paid.coins || one.silver > one.paid.silver)); },

  isFull() { return this.today().coins >= RULES.MOST.coins; },

  /** Apunta lo ganado y dice cuánto cabe en el día. */
  earn(gain) {
    const today = this.today();
    const won = {};
    for (const currency in RULES.MOST) {
      won[currency] = Math.max(0, Math.min(Math.floor(gain[currency]) || 0, RULES.MOST[currency] - today[currency]));
      today[currency] += won[currency];
    }
    if (won.coins || won.silver) store.set('offPurse', JSON.stringify([...this.purse.filter(({ id }) => id !== today.id), today]));
    return won;
  },

  /** Con internet, cobra lo apuntado. Repetirlo no paga dos veces: el servidor recuerda lo que ya pagó de cada día. */
  async claim() {
    if (this.on || this.claiming || online.status !== 'ready' || !online.user) return;
    const owed = this.owed(online.user.id);
    if (!owed.length) return;
    this.claiming = true;
    const { coins = Infinity, silver = Infinity } = online.wallet || {};
    const had = { coins, silver };
    try {
      const wallet = await online.call('claim_offline', { p_purses: owed.map(({ id, day, coins, silver }) => ({ id, day, coins, silver })) }, 2);
      const { day } = this.today();
      const list = this.purse.map((one) => {
        const sent = owed.find(({ id }) => id === one.id);
        return sent ? { ...one, paid: { coins: sent.coins, silver: sent.silver } } : one; // si mientras tanto ganó más, se cobrará la próxima vez
      });
      store.set('offPurse', JSON.stringify(list.filter((one) => one.day === day || one.coins > one.paid.coins || one.silver > one.paid.silver)));
      const won = ['coins', 'silver'].filter((currency) => wallet[currency] > had[currency]).map((currency) => moneyText(currency, wallet[currency] - had[currency]));
      online.wallet = wallet;
      this.keep();
      render();
      if (won.length) toast(t('offPaid', { n: won.join(' · ') }));
    } catch { /* sigue apuntado: se intentará la próxima vez */ }
    this.claiming = false;
  },

  forget() {
    ['offMe', 'offPack', 'offUsed'].forEach((key) => store.set(key, ''));
    this.saved = null;
    this.spent = null;
  },

  /** Descarga las preguntas si faltan, si se gastaron, si son viejas o si cambió el idioma. */
  async fill() {
    if (this.on || this.filling || online.status !== 'ready' || !online.user || !online.nickname) return;
    this.keep();
    const { pack } = this;
    const mine = pack && pack.user === online.user.id;
    const lang = TEXT[state.lang] && !['es', 'en'].includes(state.lang) ? state.lang : '';
    const isWorn = mine && (Object.keys(this.used).length >= 120 || Date.now() - pack.saved > 30 * 864e5);
    if (mine && (!lang || pack.lang === lang) && (!isWorn || Date.now() - pack.asked < 432e5)) return;
    this.filling = true;
    try {
      const data = await online.call('offline_pack', { p_new: Boolean(isWorn) }, 1);
      if (online.user && !this.on) {
        if (!mine || data.at !== pack.at) { this.spent = {}; store.set('offUsed', '{}'); }
        this.saved = { user: online.user.id, at: data.at, lang: data.lang, list: data.list, saved: mine && data.at === pack.at ? pack.saved : Date.now(), asked: Date.now() };
        store.set('offPack', JSON.stringify(this.saved));
        this.warm();
      }
    } catch { /* se intentará la próxima vez */ }
    this.filling = false;
  },

  /** Deja guardados los dibujos que hacen falta (los guarda sw.js). */
  warm() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    const { mine } = arena;
    const { day, guise } = FIGHTERS[mine];
    const art = ['fondo', 'habilidades', ...(day || near.bridge ? ['meses', 'fantasmas'] : []), ...(guise ? [guise, 'figura-' + guise] : []), ...new Set([mine, 'lion', 'trident', 'mace', 'blades'].flatMap((id) => [id, id + '2', 'figura-' + id]))].map(arenaArt);
    const { avatar, frame, shield } = online.wallet || {};
    const looks = ['avatar_wizard', avatar, frame, shield, ...(near.bridge ? [...Object.keys(EMOTES), ...SHOP_ART] : [])].map((id) => id && artUrl(id)).filter(Boolean); // con amigos cerca se ven los de cada uno
    const menus = Array.from(document.querySelectorAll('#screen-home img[src]'), (image) => image.src);
    const guides = ['soldier', 'knight', 'sorceress'].flatMap((id) => [figureUrl(id), figureUrl(id + '-cara')]); // quienes explican el juego
    [...menus, ...art, ...guides, ...looks, `arena/habilidad-${mine}.webp?${TALENT_ART}`].reduce((before, url) => before.then(() => fetch(url)).catch(() => {}), Promise.resolve());
  },

  /** Al abrir el juego sin internet (o si tarda demasiado). Se cumple si se empieza a jugar sin conexión. */
  late() {
    return new Promise((resolve) => {
      setTimeout(() => { if (online.status === 'loading' && this.open()) resolve(); }, navigator.onLine === false ? 0 : 7000);
    });
  },

  /** Pasa a jugar sin internet. Da false si todavía no se guardó nada. */
  open() {
    if (this.on) return true;
    const { me, pack } = this;
    if (!me || !pack || pack.user !== me.id || !pack.list) return false;
    this.on = true;
    this.isBack = false;
    const owed = (currency) => this.owed(me.id).reduce((sum, one) => sum + one[currency] - one.paid[currency], me.wallet[currency]);
    Object.assign(online, { status: 'offline', user: { id: me.id, user_metadata: { avatar_url: me.photo } }, nickname: me.name, wallet: { ...me.wallet, coins: owed('coins'), silver: owed('silver'), powers: {}, unlimited: false, scroll: '' } });
    missions.data = null;
    document.documentElement.classList.add('is-offline');
    clearInterval(this.timerId);
    this.timerId = setInterval(() => this.look(), 20000);
    render();
    return true;
  },

  /** ¿Volvió internet? asked: lo pidió el jugador. */
  async look(asked) {
    if (!this.on || this.looking || (!asked && (document.hidden || this.isBack))) return;
    this.looking = true;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    const isBack = await fetch(ONLINE_CONFIG.URL + '/auth/v1/health', { headers: { apikey: ONLINE_CONFIG.KEY }, cache: 'no-store', signal: stop.signal }).then((r) => r.ok, () => false);
    clearTimeout(timer);
    this.looking = false;
    if (asked && isBack) { window.location.reload(); return; }
    if (asked) toast(t('offline'));
    this.isBack = isBack;
    if (state.screen === 'home') render();
    this.leave();
  },

  /** Con el juego en el menú y sin nada a medias, vuelve a conectarse solo. */
  leave() {
    if (!this.isBack || state.screen !== 'home' || state.menu || state.phase !== 'idle' || document.hidden || coach.step || document.querySelector('dialog[open]')) return;
    if (Date.now() - Number(store.get('offBack')) < 120000) return; // si no llegó a conectarse, que no se recargue sin parar
    store.set('offBack', String(Date.now()));
    window.location.reload();
  },

  /** Se cortó la conexión con el juego abierto. */
  check() {
    if (this.on || navigator.onLine !== false || online.status !== 'ready' || state.screen !== 'home' || state.phase !== 'idle' || document.hidden) return;
    if (this.open()) { toast(t('offNow')); this.greet(); }
  },

  /** La primera vez, qué se puede hacer. */
  greet() {
    const left = () => state.screen !== 'home' || Boolean(state.menu);
    lessons.teach('offline', async () => {
      lessons.learn('offline');
      const gone = coach.begin(left);
      await null;
      await coach.say('tutOff1', '#homeModes');
      if (gone()) return;
      await coach.say('tutOff2', '#homeStatus', { next: 'tutMenuGo', last: true, vars: RULES.MOST });
      stage.top();
    }, left);
  },

  init() {
    window.addEventListener('offline', () => setTimeout(() => this.check(), 4000)); // al pasar de wifi a datos dura un momento
    window.addEventListener('online', () => { this.look(); this.claim(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.look(); });
    // Lo que no se puede usar se ve apagado y, al tocarlo, dice por qué
    document.addEventListener('click', (event) => {
      if (!this.on || !event.target.closest('[data-net]')) return;
      event.preventDefault();
      event.stopPropagation();
      toast(t('offNeeds'));
    }, true);
  },

  /* ---------- Las preguntas ---------- */
  /** Partes de una categoría, como private.parts. */
  parts(category) {
    const list = (/^words_/.test(category) ? category.slice(6) : category).split('+');
    return /^words_/.test(category) ? list.map((id) => 'words_' + id) : list;
  },

  /** Las de un tema: primero las que no han salido y luego las que hace más tiempo que salieron. */
  pool(part) {
    const fits = part === 'words' ? (c) => c.startsWith('words_') : part === 'any' ? (c) => !c.startsWith('words_') : (c) => c === part;
    return RULES.shuffle(this.pack.list.filter((item) => fits(item.c))).sort((a, b) => (this.used[a.i] || 0) - (this.used[b.i] || 0));
  },

  /** La del golpe fuerte: de las más difíciles del tema, que no haya salido. */
  hard(part, asked) { return RULES.shuffle(this.pool(part).filter((item) => !asked.includes(item)).sort((a, b) => b.l - a.l).slice(0, 6))[0]; },

  /** Baltasar cambia la pregunta por otra del tema que elige, igual de difícil y con el reloj de nuevo. */
  swap({ item, strong }, part, asked) {
    const [other] = /^(words|any$)/.test(part) ? [] : this.pool(part).filter((one) => !asked.includes(one)).sort((a, b) => Math.abs(a.l - item.l) - Math.abs(b.l - item.l));
    if (!other) throw new Error('bad_category');
    this.note(other);
    return Object.assign(RULES.round(other, false), { strong, served: performance.now() });
  },

  /** Las de una partida; la última, de las más difíciles. */
  deal(category) {
    const parts = this.parts(category);
    const words = category.startsWith('words');
    const share = gameLength(category) / parts.length;
    const pools = parts.map((part) => this.pool(part).slice(0, 14));
    const [hard] = RULES.shuffle(pools.flat().sort((a, b) => b.l - a.l).slice(0, 4));
    const easy = pools.flatMap((pool) => pool.filter((item) => item !== hard).slice(0, share - (pool.includes(hard) ? 1 : 0)));
    if (!hard || easy.length + 1 < gameLength(category)) throw new Error('no_questions');
    return [...RULES.shuffle(easy), hard].map((item) => RULES.round(item, words));
  },

  note(item) {
    this.used[item.i] = Date.now();
    store.set('offUsed', JSON.stringify(this.used));
  },

  /* ---------- El duelo contra el Escriba ---------- */
  /** Lo que hará el rival: se decide antes, como en una partida ya jugada. */
  rival(rounds, words) {
    const limit = words ? CONFIG.WORD_SECONDS : CONFIG.SECONDS;
    const strong = rounds.length && !words ? [2, 5].filter(() => Math.random() < 0.4) : [];
    const times = [];
    const points = rounds.map((round, i) => {
      const chance = [0.85, 0.68, 0.5][round.item.l - 1] - (words ? 0.12 : 0);
      const seconds = (words ? 6 : 2) + Math.random() * (words ? 13 : 5.5) + round.item.l * 0.4;
      times.push(Math.round(seconds * 1000));
      if (Math.random() >= chance) return 0;
      return (100 + 10 * Math.ceil((limit - seconds) / (words ? 2.5 : 1))) * (strong.includes(i + 1) ? 2 : 1);
    });
    const fighter = RULES.shuffle(Object.keys(FIGHTERS).filter((id) => id !== arena.mine && !FIGHTERS[id].day))[0];
    const list = words || !TALENTS[fighter].passive ? [] : [2, 5].filter((n) => points[n - 1]).map((n) => { // su habilidad continua
      const third = Math.round(points[n - 1] / 3);
      if (fighter === 'mace') points[n - 1] += third;
      return { n, kind: fighter, spared: 0, stolen: fighter === 'blades' ? third : 0 };
    });
    const before = points.slice(0, -1).reduce((sum, value) => sum + value, 0);
    const bet = RULES.stake(before, [0, 25, 25, 50, 50, 100][Math.floor(Math.random() * 6)]);
    const bet_points = points[points.length - 1] ? bet : -bet;
    return {
      name: t('scribe'), recorded: true, tutor: true, bot: true, code: null, contact: null, category: state.category, times, points, strong, bet, bet_points,
      score: before + points[points.length - 1] + bet_points, avatar: 'avatar_wizard', frame: '', shield: '',
      fighter, skill: list.length ? { n: list[list.length - 1].n, kind: fighter, spared: 0, list } : null
    };
  },

  /** trying: el gladiador que prueba el creador (roster.tryOut). */
  duel(trying = '') {
    if (!this.pack) { toast(t('offNeeds')); return; }
    let game;
    try { game = { id: 'local:' + Date.now(), words: state.category.startsWith('words'), rounds: this.deal(state.category), score: 0, bet: null, trying }; } catch {
      state.phase = 'idle';
      showScreen('home');
      toast(t('offNeeds'));
      return;
    }
    this.games.clear();
    this.games.set(game.id, game);
    const rival = this.rival(game.rounds, game.words);
    state.phase = 'idle';
    startDuel(async () => {
      state.challenge = rival;
      return { id: game.id, ranked: false, saved: false, trying };
    }, 'home');
  },

  /* ---------- Las funciones del servidor ---------- */
  async call(name, args) {
    const own = this.API[name];
    if (!own) throw Object.assign(new Error('offline'), { lost: true });
    return own.call(this, args);
  },

  game(id) {
    const game = this.games.get(id);
    if (!game) throw new Error('game_not_found');
    return game;
  },

  /** Lo que ha pasado desde que se vio la pregunta. */
  elapsed(round, said = 0) { return Math.max(said || 0, 0, performance.now() - round.served - 1500 - RULES.free(round)); },

  API: {
    next_question({ p_game }) {
      const { rounds } = this.game(p_game);
      const i = rounds.findIndex((round) => !round.answered);
      const round = rounds[i];
      const wait = i || round.served ? 0 : 3000;
      if (!round.served) { round.served = performance.now() + wait; this.note(round.item); }
      return { ...RULES.question(round, i + 1), starts_in: wait };
    },

    answer_question({ p_game, p_n, p_choice, p_elapsed_ms, p_text }) {
      const game = this.game(p_game);
      const round = game.rounds[p_n - 1];
      if (!round.answered) {
        if (!RULES.judge(round, { choice: RULES.pick(round, p_choice, p_text), text: p_text, elapsed: this.elapsed(round, p_elapsed_ms) })) return { retry: true };
        Object.assign(round, talent.reckon(round.hit, round.points, round.speed, round.seconds));
        round.points += round.bonus;
        game.score += round.points + round.spared;
        const theft = talent.at(talent.list(state.challenge.skill), p_n); // Gemina no quita más de lo que lleva
        round.taken = theft && theft.stolen ? Math.min(theft.stolen, Math.max(0, game.score - talent.lost())) : 0;
        const isLast = p_n === game.rounds.length;
        if (isLast) game.betPoints = (game.bet || 0) * (round.points ? 1 : -1);
        const won = isLast && Math.max(0, game.score + game.betPoints - talent.lost() - round.taken) > state.challenge.score;
        round.gain = this.earn(game.trying ? {} : { coins: (!round.hit ? 0 : !game.words ? RULES.GOLD : round.whole ? 3 : 1) + (won ? RULES.WIN_GOLD : 0), silver: round.letters });
      }
      return {
        correct: round.correct, points: round.points, bonus: round.bonus, spared: round.spared, stolen: round.stolen, taken: round.taken, skill: round.skill, timed_out: round.late, second: false, flame: 0,
        word: game.words ? RULES.word(round.item) : null, letters: round.gain.silver, gold: 3, whole: round.whole, letter_silver: round.gain.silver, coins: round.gain.coins, silver: 0,
        score: game.score, bet_points: p_n === game.rounds.length ? game.betPoints : 0, share_code: null
      };
    },

    word_letters({ p_id, p_n }) {
      const game = this.game(p_id);
      const round = game.run ? game.round : game.rounds[p_n - 1];
      return RULES.question(round, p_n, performance.now() - round.served);
    },

    /** Con el golpe fuerte, la pregunta es más difícil. */
    choose_strike({ p_game, p_n, p_strong }) {
      const game = this.game(p_game);
      const round = game.rounds[p_n - 1];
      if (round.strong === null && !round.served) {
        const hard = p_strong && this.hard(round.item.c, game.rounds.map(({ item }) => item));
        if (hard) game.rounds[p_n - 1] = RULES.round(hard, false);
        game.rounds[p_n - 1].strong = p_strong;
      }
      return p_strong;
    },

    place_bet({ p_game, p_share }) {
      const game = this.game(p_game);
      if (game.bet === null) game.bet = RULES.stake(duelPoints(), p_share);
      return game.bet;
    },

    use_skill({ p_game, p_n, p_category }) {
      const { rounds } = this.game(p_game);
      const { mine } = arena;
      const out = {};
      if (!rounds[p_n - 1].skill) {
        if (!RULES.isCharged(rounds, mine)) throw new Error('skill_unavailable');
        if (mine === 'magus') {
          rounds[p_n - 1] = this.swap(rounds[p_n - 1], p_category, rounds.map(({ item }) => item));
          out.question = RULES.question(rounds[p_n - 1], p_n);
        }
        const round = rounds[p_n - 1];
        if (mine === 'clover') out.removed = RULES.wrong(round);
        if (mine === 'lantern') out.rival = this.haunt(p_n + 1);
        round.skill = mine;
      }
      return { ...out, list: rounds.flatMap((other, i) => (other.skill ? [{ n: i + 1, kind: other.skill, spared: other.spared || 0, stolen: 0, haunts: other.skill === 'lantern' }] : [])) };
    },

    choose_fighter() {},

    /* Supervivencia y contrarreloj */
    start_run({ p_mode, p_words }) {
      const game = { id: 'local:' + Date.now(), run: true, mode: p_mode, words: p_words, n: 0, score: 0, asked: new Set(), left: p_mode === 'sprint' ? 60000 : p_words ? 25000 : 10000, coins: 0, silver: 0 };
      this.games.clear();
      this.games.set(game.id, game);
      return { id: game.id, left: game.left, best: this.best(solo.key(p_mode, p_words)), grand: 0, question: this.nextRun(game, 3000), starts_in: 3000 };
    },

    answer_run({ p_run, p_n, p_choice, p_elapsed_ms, p_text }) {
      const game = this.game(p_run);
      if (game.last && game.last.n === p_n) return game.last;
      const { round, mode, words } = game;
      if (!RULES.judge(round, { choice: p_choice, text: p_text, elapsed: this.elapsed(round, p_elapsed_ms), limit: game.left })) return { retry: true };
      const { hit, late, whole, letters } = round;
      let prize = 0;
      let gain = { coins: 0, silver: 0 };
      if (mode === 'sprint') game.left = late ? 0 : Math.max(0, game.left - this.elapsed(round, p_elapsed_ms) + (hit ? (words ? 8000 : 2000) : -3000));
      else if (!hit) game.left = 0;
      if (hit) {
        const key = solo.key(mode, words);
        game.score++;
        if (game.score > this.best(key)) store.set('offBest-' + key, String(game.score));
        if (mode === 'survival') prize = (GOALS.find(([hits]) => hits === game.score) || [])[1] || 0;
        gain = this.earn({ coins: (whole ? 3 : 1) + prize, silver: letters });
        game.coins += gain.coins;
        game.silver += gain.silver;
      }
      game.last = {
        n: p_n, correct: round.correct, hit, timed_out: late, score: game.score, left: game.left, question: game.left > 0 ? this.nextRun(game, mode === 'sprint' ? 800 : 1300) : null,
        word: words ? RULES.word(round.item) : null, letters: gain.silver, whole, silver: game.silver, prize: Math.min(prize, gain.coins), gems: 0, coins: game.coins
      };
      return game.last;
    },

    get_records() { return Object.fromEntries(['survival', 'survival_words', 'sprint', 'sprint_words'].map((key) => [key, this.best(key)])); }
  },

  /** private.haunt: el rival responde a ciegas la pregunta n y, si la había acertado, solo la conserva una de cada cuatro veces. */
  haunt(n) {
    const { points: had, bet, bet_points: won, score } = state.challenge;
    const points = [...had];
    if (points[n - 1] && Math.random() < 0.75) points[n - 1] = 0;
    const isLast = n === points.length;
    return { points, bet: isLast ? 0 : bet, score: score - had[n - 1] + points[n - 1] - (isLast ? won : 0) };
  },

  best(key) { return Number(store.get('offBest-' + key)) || 0; },

  /** En supervivencia, cada vez más difíciles. */
  nextRun(game, pause) {
    const level = game.n < 10 ? 1 : game.n < 25 ? 2 : 3;
    const list = this.pool(game.words ? 'words' : 'any').filter((item) => !game.asked.has(item.i));
    const fresh = list.slice(0, Math.max(40, Math.ceil(list.length / 3)));
    const item = game.mode === 'survival' ? fresh.sort((a, b) => Math.abs(a.l - level) - Math.abs(b.l - level))[0] : fresh[Math.floor(Math.random() * Math.min(20, fresh.length))];
    if (!item) return null;
    game.asked.add(item.i);
    game.n++;
    this.note(item);
    game.round = Object.assign(RULES.round(item, game.words), { served: performance.now() + pause });
    return RULES.question(game.round, game.n);
  }
};

/* ---------- Con amigos que están al lado ----------
   Un teléfono crea la sala y hace de servidor de todos; los demás le piden las cosas
   como si fuera internet. window.ParchmentNear lo pone la app de Android (Near.java) y
   sus avisos llegan a window.nearEvent. */
const near = {
  SEATS: 8,
  room: null,        // en el teléfono que la creó
  host: '',          // en los demás: por dónde se habla con él
  step: '',          // lo que se ve en el diálogo: '', 'opening', 'searching', 'joining'
  found: new Map(),  // salas a la vista: canal → nombre
  asked: new Map(),  // peticiones sin contestar
  serial: 0,

  get bridge() { return window.ParchmentNear || null; },
  owns(id) { return typeof id === 'string' && id.startsWith('near:'); },

  /** Desde Trivia o Pergamino Roto. */
  async open() {
    if (!await readyName()) return;
    const left = () => state.screen !== 'home' || !state.menu;
    await lessons.teach('near', async () => {
      lessons.learn('near');
      const gone = coach.begin(left);
      await null;
      await coach.say('tutNear1', '#nearBtn');
      if (gone()) return;
      await coach.say('tutNear2', '#categoryField');
      if (gone()) return;
      await coach.say('tutNear3', '#nearBtn', { next: 'tutMenuGo', last: true });
    }, left);
    if (left()) return;
    this.show('');
    if (!$('nearDialog').open) $('nearDialog').showModal();
  },

  show(step, message = '') {
    this.step = step;
    this.message = message;
    clearTimeout(this.timer);
    // Si el teléfono no contesta, se avisa; al abrir hay que dar tiempo a leer el permiso
    if (['opening', 'joining'].includes(step)) this.timer = setTimeout(() => { if (this.step === step) this.hear({ type: 'error', code: 'T' }); }, step === 'opening' ? 60000 : 30000);
    this.draw();
  },

  draw() {
    const { step } = this;
    const rooms = [...this.found];
    $('nearText').textContent = this.message ? t(...[].concat(this.message)) : step === 'joining' ? t('nearJoining', { name: this.joining }) : t({ opening: 'nearOpening', searching: rooms.length ? 'nearFound' : 'nearSearching' }[step] || 'nearHelp');
    $('nearText').classList.toggle('is-waiting', Boolean(step) && !(step === 'searching' && rooms.length));
    $('nearActions').hidden = Boolean(step);
    $('nearRooms').hidden = step !== 'searching' || !rooms.length;
    $('nearRooms').replaceChildren(...rooms.map(([id, name]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = name;
      button.addEventListener('click', () => this.join(id, name));
      const item = document.createElement('li');
      item.append(button);
      return item;
    }));
  },

  async create() {
    sound.unlock();
    this.stop();
    this.show('opening');
    if (!pocket.pack) await pocket.fill();
    if (this.step !== 'opening') return;
    if (!pocket.pack) { this.show('', 'offline'); return; }
    this.bridge.host(state.name);
  },

  search() {
    sound.unlock();
    this.stop();
    this.found.clear();
    this.show('searching');
    this.bridge.search(state.name);
  },

  join(id, name) {
    sound.click();
    this.joining = name;
    this.show('joining');
    this.bridge.join(id, state.name);
  },

  /** Cierra la conexión. */
  stop() {
    this.room = null;
    this.host = '';
    this.asked.forEach(({ fail }) => fail(new Error('room_not_found')));
    this.asked.clear();
    if (this.bridge) this.bridge.stop();
  },

  cancel() {
    if (this.step) this.stop();
    this.step = '';
    this.message = '';
  },

  /** Solo dibujos de la tienda: lo que llega de otro teléfono puede ser cualquier cosa. */
  art(id) { return typeof id === 'string' && SHOP_ART.has(id) ? id : ''; },

  card() {
    const { wallet } = online;
    return { name: state.name, avatar: (wallet && wallet.avatar) || '', frame: myFrame() || '', shield: myShield() || '', fighter: arena.mine };
  },

  /** Avisos de la app. */
  hear(event) {
    const { type, id, name, text, code } = event;
    if (type === 'hosting' && this.step === 'opening') {
      this.room = new NearRoom(chosenCategory(), this.card());
      this.enter();
    } else if (type === 'hosting' && !this.room) this.bridge.stop(); // contestó tarde: ya se había cerrado el aviso
    else if (type === 'found') { this.found.set(id, cleanName(name) || '?'); if (this.step === 'searching') this.draw(); }
    else if (type === 'lost') { this.found.delete(id); if (this.step === 'searching') this.draw(); }
    else if (type === 'joined' && this.step === 'joining') {
      this.host = id;
      this.ask('near_join', this.card()).then(() => this.enter(), (error) => {
        this.stop();
        this.show('', { near_full: 'nearFull', near_begun: 'nearBegun' }[error.message] || ['nearFail', { code: 'J' }]);
      });
    } else if (type === 'data') this.receive(id, text);
    else if (type === 'gone') {
      if (this.room) this.room.away(id);
      else if (id === this.host) this.drop();
    } else if (type === 'error' && this.step) {
      const wasJoining = this.step === 'joining';
      this.stop();
      this.show('', { denied: 'nearDenied', radio: 'nearRadio', place: 'nearPlace' }[code] || ['nearFail', { code: (wasJoining ? 'J' : 'S') + code }]);
    }
  },

  enter() {
    this.step = '';
    $('nearDialog').close();
    live.enter('near:' + (this.room ? 'host' : 'guest'), true);
  },

  /** Se cortó la conexión con quien creó la sala. */
  drop() {
    this.stop();
    if (!state.game || !this.owns(state.game.id)) return;
    if (state.room && state.room.phase === 'finished') state.room.players.forEach((player) => { player.online = player.me; }); // se quedan los resultados a la vista
    else { live.stop(); showScreen('home'); }
    toast(t('nearLost'));
  },

  /* ---------- Las funciones del servidor ---------- */
  async call(name, args) {
    if (this.room) {
      if (name === 'leave_team') { this.stop(); return null; }
      const answer = this.room.run(name, 'host', args);
      if (name === 'start_team') this.bridge.close(); // ya no entra nadie más
      if (name === 'team_again') this.bridge.host(state.name);
      return answer;
    }
    if (!this.host) {
      if (name === 'team_state' && state.room && state.room.phase === 'finished') return state.room;
      throw new Error('room_not_found');
    }
    if (name === 'team_state') {
      const room = await this.ask(name, args);
      room.players.forEach((player) => ['avatar', 'frame', 'shield'].forEach((key) => { player[key] = this.art(player[key]); }));
      return room;
    }
    if (name !== 'leave_team') return this.ask(name, args);
    this.ask(name, args).catch(() => {});
    setTimeout(() => { if (!state.game || !this.owns(state.game.id)) this.stop(); }, 400); // que llegue a salir el aviso
    return null;
  },

  /** Pide algo al teléfono que creó la sala. */
  ask(name, args) {
    const n = ++this.serial;
    this.bridge.send(this.host, JSON.stringify({ n, name, args }));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.asked.delete(n); reject(Object.assign(new Error('late'), { lost: true })); }, 6000);
      const end = (how) => (value) => { clearTimeout(timer); this.asked.delete(n); how(value); };
      this.asked.set(n, { done: end(resolve), fail: end(reject) });
    });
  },

  receive(id, text) {
    let message;
    try { message = JSON.parse(text); } catch { return; }
    if (!message || typeof message !== 'object') return;
    if (this.room && typeof message.name === 'string') {
      const answer = { n: message.n };
      try { answer.data = this.room.run(message.name, id, message.args || {}); } catch (error) { answer.error = error.message; }
      this.bridge.send(id, JSON.stringify(answer));
    } else if (id === this.host && this.asked.has(message.n)) {
      const { done, fail } = this.asked.get(message.n);
      if (message.error) fail(new Error(message.error)); else done(message.data === undefined ? null : message.data);
    }
  },

  init() {
    window.nearEvent = (event) => this.hear(event);
    $('nearBtn').addEventListener('click', () => { sound.unlock(); this.open(); });
    $('nearCreate').addEventListener('click', () => this.create());
    $('nearSearch').addEventListener('click', () => this.search());
    $('nearDialog').addEventListener('close', () => this.cancel());
    if (this.bridge) this.bridge.stop(); // de antes de recargar la página
  }
};

/** Una sala en el teléfono de quien la creó: todos contra todos, como private.team_rooms. hasArena: pelean los gladiadores, con su golpe y su habilidad. */
class NearRoom {
  constructor(category, card) {
    Object.assign(this, { category, hasArena: !category.startsWith('words'), n: 0, startsAt: 0, closedAt: 0, finished: false, players: [], base: [] });
    this.add('host', card);
  }

  add(id, { name, avatar, frame, shield, fighter }) {
    this.players.push({ id, name: cleanName(name) || '?', avatar: near.art(avatar), frame: near.art(frame), shield: near.art(shield), fighter: Object.keys(FIGHTERS).includes(fighter) ? fighter : 'lion', score: 0, rounds: [], seen: performance.now(), gone: false, emote: null });
  }

  away(id) {
    const player = this.players.find((other) => other.id === id);
    if (!player) return;
    player.gone = true;
    if (!this.n) this.players = this.players.filter((other) => other !== player);
  }

  /** Lo que pide cada teléfono. id: por qué canal llega, que ya dice quién es. */
  run(name, id, args) {
    const isHost = id === 'host';
    if (name === 'near_join') {
      if (this.n) throw new Error('near_begun');
      if (this.players.length >= near.SEATS) throw new Error('near_full');
      this.away(id);
      this.add(id, args);
      return true;
    }
    const player = this.players.find((other) => other.id === id);
    if (!player) throw new Error('room_not_found');
    if (name === 'leave_team') { this.away(id); return null; }
    if (name === 'team_state') return this.state(player);
    if (name === 'answer_question') return this.answer(player, args);
    if (name === 'choose_strike') return this.strike(player, args);
    if (name === 'use_skill') return this.useSkill(player, args);
    if (name === 'send_emote') { if (EMOTES[args.p_emote]) player.emote = { id: args.p_emote, at: performance.now() + this.players.indexOf(player) / 10 }; return null; }
    if (isHost && name === 'start_team') return this.start();
    if (isHost && name === 'team_again') return this.again();
    throw new Error('offline');
  }

  start() {
    if (this.n) return;
    if (this.players.length < 2) throw new Error('melee_empty');
    this.base = pocket.deal(this.category);
    this.players.forEach((player) => Object.assign(player, { score: 0, rounds: this.base.map((round) => ({ ...round })) }));
    Object.assign(this, { n: 1, startsAt: performance.now() + 4000, closedAt: 0 });
  }

  again() {
    if (!this.finished) return;
    this.players = this.players.filter((player) => !player.gone);
    this.players.forEach((player) => Object.assign(player, { score: 0, rounds: [] }));
    Object.assign(this, { n: 0, finished: false });
  }

  /** Lo que gana cada uno al terminar, como private.pay_game. */
  prize(player) {
    const hits = player.rounds.filter(({ hit }) => hit);
    const silver = hits.reduce((sum, round) => sum + (round.words ? round.letters : 3), 0);
    const isWinner = this.players.every((other) => other === player || this.net(other) < this.net(player));
    return { coins: hits.length + 2 * hits.filter(({ whole }) => whole).length, silver: silver + (isWinner ? 10 : 0) };
  }

  isDone(player, now) {
    const round = player.rounds[this.n - 1];
    return round.answered || this.isAway(player, now) || now > (round.served || this.startsAt) + RULES.limit(round) + RULES.free(round) + 2500;
  }

  isAway(player, now) { return player.gone || now - player.seen > RULES.AWAY; }

  /** ¿Toca elegir golpe? Hasta que empieza la pausa de antes de la pregunta. */
  isChoosing(now) { return this.hasArena && !this.closedAt && talent.isStrike(this.n) && now < this.startsAt - RULES.PAUSE; }

  /** Lo que haya cambiado con el tiempo, como al principio de public.team_state. */
  turn(now) {
    if (!this.n || this.finished) return;
    if (this.isChoosing(now)) { // si ya eligieron todos los que siguen ahí, no se espera más
      if (this.players.every((player) => player.rounds[this.n - 1].strong !== null || this.isAway(player, now))) this.startsAt = now + RULES.PAUSE;
    } else if (!this.closedAt) {
      if (now < this.startsAt || !this.players.every((player) => this.isDone(player, now))) return;
      this.players.forEach((player) => {
        const round = player.rounds[this.n - 1];
        if (round.answered) return;
        RULES.judge(round, { choice: null, elapsed: RULES.limit(round) });
        this.settle(player, round);
      });
      this.cleave();
      this.closedAt = now;
    } else if (now >= this.closedAt + RULES.REVEAL + (this.players.length > 2 ? 1000 : 0)) { // más, para que se vea la pelea entera
      if (this.n === this.base.length) this.finished = true;
      else Object.assign(this, { n: this.n + 1, startsAt: now + RULES.PAUSE + (this.hasArena && talent.isStrike(this.n + 1) ? RULES.STRIKE : 0), closedAt: 0 });
    }
  }

  /** Todas las preguntas que ya tocaron a alguien en esta sala. */
  get asked() { return [...this.base, ...this.players.flatMap(({ rounds }) => rounds)].map(({ item }) => item); }

  /** Golpe normal o fuerte, como public.choose_strike: la difícil es la misma para todos los que se arriesgan. */
  strike(player, { p_n, p_strong }) {
    const now = performance.now();
    const round = player.rounds[p_n - 1];
    if (round && round.strong !== null) return round.strong;
    if (!round || p_n !== this.n || !this.hasArena || !talent.isStrike(p_n) || this.closedAt || now >= this.startsAt - 700) throw new Error('strike_closed');
    const same = this.players.map(({ rounds }) => rounds[p_n - 1]).find((other) => other && other.strong);
    const hard = p_strong && (same ? same.item : pocket.hard(round.item.c, this.asked));
    if (hard) { player.rounds[p_n - 1] = RULES.round(hard, false); pocket.note(hard); }
    player.rounds[p_n - 1].strong = Boolean(p_strong);
    return Boolean(p_strong);
  }

  /** Una habilidad activa, como public.use_skill. */
  useSkill(player, { p_n, p_category }) {
    const { rounds, fighter } = player;
    const out = {};
    if (!rounds[p_n - 1] || !rounds[p_n - 1].skill) { // si no, es que se pidió dos veces
      if (!this.hasArena || p_n !== this.n || !rounds[p_n - 1].served || rounds[p_n - 1].answered || !RULES.isCharged(rounds, fighter)) throw new Error('skill_unavailable');
      if (fighter === 'magus') {
        rounds[p_n - 1] = pocket.swap(rounds[p_n - 1], String(p_category), this.asked);
        out.question = RULES.question(rounds[p_n - 1], p_n);
      }
      if (fighter === 'clover') out.removed = rounds[p_n - 1].removed = RULES.wrong(rounds[p_n - 1]);
      rounds[p_n - 1].skill = fighter;
    }
    return { ...this.skills(player), ...out };
  }

  /** Las que lleva usadas, como private.skill_json. */
  skills({ rounds }) {
    const list = rounds.flatMap(({ skill, spared = 0, stolen = 0, victim }, i) => (skill ? [{ n: i + 1, kind: skill, spared, stolen, ...(stolen && { victim }) }] : []));
    return list.length ? { n: list[list.length - 1].n, kind: list[0].kind, spared: list.reduce((sum, use) => sum + use.spared, 0), list } : null;
  }

  /** Lo que le han quitado a un jugador, como private.lost, y lo que le queda. */
  lost(player) {
    const seat = this.players.indexOf(player);
    return this.players.flatMap(({ rounds }) => rounds).reduce((sum, { victim, stolen }) => sum + (victim === seat ? stolen : 0), 0);
  }

  net(player) { return player.score - this.lost(player); }

  /** Al cerrar la pregunta, como private.cleave: Gemina le quita su tercio al rival que va primero. */
  cleave() {
    if (!this.hasArena || !talent.isStrike(this.n)) return;
    this.players.forEach((thief) => {
      const round = thief.rounds[this.n - 1];
      if (thief.fighter !== 'blades' || !round.points) return;
      const [prey] = this.players.filter((player) => player !== thief).sort((a, b) => this.net(b) - this.net(a));
      const stolen = Math.min(Math.round(round.points / 3), this.net(prey));
      if (stolen) Object.assign(round, { skill: 'blades', stolen, victim: this.players.indexOf(prey) });
    });
  }

  /** Ya se sabe si acertó: lo que pone su habilidad y los puntos. La de Gemina espera a que respondan todos (cleave). */
  settle(player, round, isDouble = false) {
    const { rounds, fighter } = player;
    const i = rounds.indexOf(round);
    if (this.hasArena && fighter !== 'blades' && (TALENTS[fighter].passive ? talent.acts(fighter, i + 1) : round.skill)) {
      const hits = rounds.slice(0, i).map(({ points }) => points > 0);
      const { bonus, spared, skill } = talent.effect(fighter, { isHit: round.hit, points: round.points, speed: round.speed, seconds: round.seconds, before: hits.filter(Boolean).length, row: i - 1 - hits.lastIndexOf(false), isDouble });
      Object.assign(round, { bonus, spared, skill, points: round.points + bonus });
    }
    player.score += round.points + (round.spared || 0);
  }

  state(me) {
    const now = performance.now();
    Object.assign(me, { seen: now, gone: false });
    this.turn(now);
    const phase = this.finished ? 'finished' : !this.n ? 'lobby' : this.closedAt ? 'reveal' : now < this.startsAt ? 'countdown' : 'question';
    const round = me.rounds[this.n - 1] || null;
    if (phase === 'question' && !round.served) {
      round.served = now;
      if (me.id === 'host') pocket.note(round.item);
    }
    const elapsed = round && round.served ? Math.max(0, now - round.served - RULES.free(round)) : 0;
    const isChoosing = phase === 'countdown' && this.isChoosing(now);
    const isSeen = ['question', 'reveal'].includes(phase);
    const answered = Boolean(round && round.answered);
    return {
      phase, code: '', category: this.category, melee: true, n: this.n, chat: null, talents: this.hasArena, starts_in: Math.max(0, Math.round(this.startsAt - now)),
      strike: isChoosing ? this.choices(round, now) : null,
      question: isSeen ? RULES.question(round, this.n, elapsed) : null,
      me: {
        name: me.name, team: 0, host: me.id === 'host', score: this.net(me), total: me.score, lost: this.lost(me), scroll: '', bet: null, bet_points: 0,
        hits: me.rounds.filter((other) => other.answered).map((other) => other.points > 0), ...(phase === 'finished' ? this.prize(me) : { silver: 0, coins: 0 }),
        answered, choice: answered ? round.choice : null, points: answered ? round.points : null, bonus: answered && round.bonus || 0, spared: answered && round.spared || 0, stolen: answered && round.stolen || 0, timed_out: answered && round.late, skill: this.skills(me),
        removed: (round && round.removed) || null, extra_time: false, second_chance: false, first_choice: null, second: false, revealed: null, elapsed: Math.round(elapsed),
        correct: answered ? round.correct : null, word: answered && round.words ? RULES.word(round.item) : null, place: null, used: {}
      },
      scores: [0, 0], invited: null, run: null,
      players: this.players.map((player) => ({
        name: player.name, team: 0, me: player === me, host: player.id === 'host', avatar: player.avatar, frame: player.frame, shield: player.shield, contact: null, score: this.net(player),
        answered: Boolean(player.rounds[this.n - 1] && player.rounds[this.n - 1].answered), pin: null, online: !this.isAway(player, now), emote: player.emote,
        fighter: player.fighter, skill: this.skills(player), strong: isSeen && Boolean(player.rounds[this.n - 1].strong), hits: player.rounds.filter((other) => other.answered).map((other) => other.points > 0), points: player.rounds[this.n - 1] && player.rounds[this.n - 1].answered ? player.rounds[this.n - 1].points : null
      }))
    };
  }

  /** Para elegir golpe: lo que queda, lo que eligió él y cuántos lo han hecho ya. */
  choices({ strong }, now) {
    const rounds = this.players.filter((player) => !player.gone).map((player) => player.rounds[this.n - 1]);
    return { left: Math.round(this.startsAt - RULES.PAUSE - now), mine: strong, ready: rounds.filter((round) => round.strong !== null).length, of: rounds.length };
  }

  answer(player, { p_n, p_choice, p_elapsed_ms, p_text }) {
    const round = player.rounds[p_n - 1];
    if (!round || !round.served) throw new Error('not_served');
    if (!round.answered) {
      const elapsed = pocket.elapsed(round, Number(p_elapsed_ms));
      const isDouble = player.fighter === 'skull' && talent.isStrike(p_n) && /^[0-3]$/.test(p_text);
      if (!RULES.judge(round, { choice: isDouble ? RULES.pick(round, p_choice, p_text) : p_choice, text: p_text, elapsed })) return { retry: true };
      this.settle(player, round, isDouble);
    }
    return {
      correct: round.correct, points: round.points, bonus: round.bonus || 0, spared: round.spared || 0, stolen: 0, skill: round.skill || null, timed_out: round.late, second: false, flame: 0, word: round.words ? RULES.word(round.item) : null,
      letters: round.letters, gold: 3, whole: round.whole, letter_silver: 0, coins: 0, silver: 0, score: player.score, bet_points: 0, share_code: null
    };
  }
}
