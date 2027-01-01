/* Avisos en el teléfono (`alerts`), solo en la app de Android: window.ParchmentAlerts lo pone Alerts.java y sus respuestas llegan a
   window.alertEvent. Aquí están los textos, qué avisos quiere el jugador y los recordatorios, que se calculan al salir del juego; la app
   los muestra (Notifier.java). Las novedades salen de public.device_news. Se carga antes que script.js. */
'use strict';

const ALERT_TEXT = {
  es: {
    alertTitle: 'Avisos en el teléfono',
    alertStateOn: 'Activados', alertStateOff: 'Apagados',
    alertFriends: 'Amigos y retos', alertFriendsHelp: 'Retos, resultados y solicitudes de amistad',
    alertRealm: 'Mi reino', alertRealmHelp: 'Ataques, obras terminadas y cosechas listas',
    alertNews: 'Racha y premios', alertNewsHelp: 'Tu racha, las misiones del día y los premios que recibes',
    alertBlocked: 'Los avisos de ParchmentBlitz están apagados en los ajustes de tu teléfono.',
    alertAllow: 'Activar avisos', alertSettings: 'Abrir ajustes',
    alertAskTitle: '¿Te aviso?',
    alertAskText: 'Si un amigo te reta, atacan tu reino o terminan tus obras, te lo cuento en tu teléfono aunque el juego esté cerrado.',
    alertAskNote: 'Lo cambias cuando quieras en «Mensajes».',
    alertYes: 'Sí, avísame', alertLater: 'Ahora no',
    alertOn: '¡Hecho! Te avisaré.',
    pushDare: '¡{name} te reta!', pushDareText: 'Supera sus {score} puntos.',
    pushLive: '{name} te invita a jugar ahora', pushLiveText: 'Entra, que te está esperando.',
    pushMissed: '{name} te invitó a jugar en vivo', pushMissedText: 'No estabas. Mándale tú un reto.',
    pushWin: '¡Superaste a {name}!', pushWinText: 'Ya jugó tu reto y no pudo contigo.',
    pushLose: '{name} superó tu reto', pushLoseText: 'Entra a pedirle la revancha.',
    pushTie: 'Empataste con {name}', pushTieText: 'Ya jugó tu reto. Toca desempatar.',
    pushRequest: 'Nueva solicitud de amistad', pushRequestText: '{name} quiere jugar contigo.',
    pushFriend: '¡{name} y tú ya son amigos!', pushFriendText: 'Mándale tu primer reto.',
    pushPage: '{name} te pide ayuda', pushPageText: 'Le faltan trozos de una lámina de la Biblioteca perdida.',
    pushPlate: '¡Lámina terminada!', pushPlateText: '{name} puso el último trozo y ya tienes tu premio.',
    pushAttack: '¡{name} saqueó tu reino!', pushAttackText: 'Mira los daños y prepara tu revancha.',
    pushHeld: '¡Tu reino resistió!', pushHeldText: '{name} te atacó y tu guardián no cedió.',
    pushHelp: '{name} ayudó a tu reino', pushHelpText: 'Pasa por el suyo y devuélvele el favor.',
    pushFire: '¡Fuego en tu reino!', pushFireText: 'Hay algo dañado. Repáralo para que vuelva a trabajar.',
    pushPlague: '¡Llegó una plaga a tu reino!', pushPlagueText: 'Hay algo dañado. Cúralo para que vuelva a trabajar.',
    pushNotice: 'Tienes un mensaje nuevo', pushNoticeText: 'Entra a ver qué te trajeron.',
    pushGuardian: '¡Llegó un guardián nuevo!', pushGuardianText: 'Conócelo en «Misiones» y gánatelo.',
    pushFighter: '¡Llegó un gladiador nuevo!', pushFighterText: 'Ya te espera en la tienda.',
    pushBuilt: '¡Obra terminada!', pushBuiltText: 'Ya está en pie: {what}.',
    pushBuiltMany: '¡Obras terminadas!', pushBuiltManyText: 'Ya hay {n} construcciones nuevas en pie en tu reino.',
    pushHarvest: 'Tu reino está listo para recoger', pushHarvestText: 'Tus comercios y granjas ya terminaron.',
    pushStreak: 'Llevas {n} días seguidos', pushStreakText: 'Juega hoy para no perder tu racha.',
    pushDaily: 'Hay misiones nuevas', pushDailyText: 'Las 5 de hoy te esperan, con sus premios.',
    pushAway: 'Tu reino te extraña', pushAwayText: 'Tus rivales siguen sumando puntos. ¿Una partida rápida?'
  },
  en: {
    alertTitle: 'Phone notifications',
    alertStateOn: 'On', alertStateOff: 'Off',
    alertFriends: 'Friends and challenges', alertFriendsHelp: 'Challenges, results and friend requests',
    alertRealm: 'My kingdom', alertRealmHelp: 'Attacks, finished buildings and harvests',
    alertNews: 'Streak and rewards', alertNewsHelp: 'Your streak, today’s missions and the rewards you get',
    alertBlocked: 'ParchmentBlitz notifications are turned off in your phone’s settings.',
    alertAllow: 'Turn on', alertSettings: 'Open settings',
    alertAskTitle: 'Shall I let you know?',
    alertAskText: 'If a friend challenges you, your kingdom is attacked or your buildings are finished, I’ll tell you on your phone, even with the game closed.',
    alertAskNote: 'You can change this anytime in “Messages”.',
    alertYes: 'Yes, tell me', alertLater: 'Not now',
    alertOn: 'Done! I’ll let you know.',
    pushDare: '{name} challenges you!', pushDareText: 'Beat {score} points.',
    pushLive: '{name} invites you to play now', pushLiveText: 'Come in, they are waiting for you.',
    pushMissed: '{name} invited you to play live', pushMissedText: 'You were away. Send a challenge back.',
    pushWin: 'You beat {name}!', pushWinText: 'They played your challenge and couldn’t top you.',
    pushLose: '{name} beat your challenge', pushLoseText: 'Come and ask for a rematch.',
    pushTie: 'You tied with {name}', pushTieText: 'They played your challenge. Time for a tiebreaker.',
    pushRequest: 'New friend request', pushRequestText: '{name} wants to play with you.',
    pushFriend: 'You and {name} are now friends!', pushFriendText: 'Send your first challenge.',
    pushPage: '{name} asks for your help', pushPageText: 'A plate from the Lost Library is missing some pieces.',
    pushPlate: 'Plate finished!', pushPlateText: '{name} placed the last piece and your reward is here.',
    pushAttack: '{name} raided your kingdom!', pushAttackText: 'Check the damage and plan your revenge.',
    pushHeld: 'Your kingdom held out!', pushHeldText: '{name} attacked you and your guardian stood firm.',
    pushHelp: '{name} helped your kingdom', pushHelpText: 'Visit theirs and return the favor.',
    pushFire: 'Fire in your kingdom!', pushFireText: 'Something is damaged. Repair it to get it working again.',
    pushPlague: 'A plague has reached your kingdom!', pushPlagueText: 'Something is damaged. Cure it to get it working again.',
    pushNotice: 'You have a new message', pushNoticeText: 'Come and see what you got.',
    pushGuardian: 'A new guardian has arrived!', pushGuardianText: 'Meet them in “Missions” and win them over.',
    pushFighter: 'A new gladiator has arrived!', pushFighterText: 'Out now in the shop.',
    pushBuilt: 'Building finished!', pushBuiltText: 'Now standing: {what}.',
    pushBuiltMany: 'Buildings finished!', pushBuiltManyText: '{n} new buildings are standing in your kingdom.',
    pushHarvest: 'Your kingdom is ready to collect', pushHarvestText: 'Your shops and farms are done.',
    pushStreak: '{n} days in a row', pushStreakText: 'Play today to keep your streak.',
    pushDaily: 'New missions are here', pushDailyText: 'Today’s 5 are waiting, with their rewards.',
    pushAway: 'Your kingdom misses you', pushAwayText: 'Your rivals keep scoring. A quick game?'
  }
};

/* Cada aviso: su texto, en qué grupo va, a dónde lleva al tocarlo y su dibujo (de los que vienen dentro de la app). */
const ALERT_KINDS = {
  dare: ['Dare', 'friends', 'inbox', 'reino/knight-cara'],
  live: ['Live', 'friends', 'friends', 'reino/bard-cara'],
  missed: ['Missed', 'friends', 'inbox', 'reino/bard-cara'],
  win: ['Win', 'friends', 'inbox', 'tienda/emote_king'],
  lose: ['Lose', 'friends', 'inbox', 'tienda/emote_knight'],
  tie: ['Tie', 'friends', 'inbox', 'reino/jester-cara'],
  request: ['Request', 'friends', 'inbox', 'reino/bard-cara'],
  friend: ['Friend', 'friends', 'friends', 'reino/bard-cara'],
  page: ['Page', 'friends', 'inbox', 'tienda/scroll_gold'],
  plate: ['Plate', 'friends', 'inbox', 'tienda/scroll_gold'],
  attack: ['Attack', 'realm', 'inbox', 'reino/war'],
  held: ['Held', 'realm', 'inbox', 'reino/soldier-cara'],
  help: ['Help', 'realm', 'kingdom', 'reino/castle'],
  fire: ['Fire', 'realm', 'kingdom', 'reino/soldier-cara'],
  plague: ['Plague', 'realm', 'kingdom', 'reino/soldier-cara'],
  notice: ['Notice', 'news', 'inbox', 'tienda/effect_coins'],
  guardian: ['Guardian', 'news', 'guards', 'tienda/rank_10'],
  fighter: ['Fighter', 'news', 'fighters', 'tienda/rank_10'],
  built: ['Built', 'realm', 'kingdom', 'reino/castle'],
  builtMany: ['BuiltMany', 'realm', 'kingdom', 'reino/castle'],
  harvest: ['Harvest', 'realm', 'kingdom', 'reino/grain'],
  streak: ['Streak', 'news', 'home', 'tienda/power_saver'],
  daily: ['Daily', 'news', 'missions', 'reino/archer-cara'],
  away: ['Away', 'news', 'home', 'reino/knight-cara']
};
const ALERT_TOPICS = ['friends', 'realm', 'news'];

const alerts = {
  EVERY: 30,      // minutos entre consulta y consulta, sin aviso al instante
  EVERY_PUSH: 360, // y con él, por si se perdiera alguno
  /* Proyecto de Firebase, para avisar al instante: { project, app, key, sender }. Son datos públicos; la llave para enviar
     está en el secreto FCM_KEY de Supabase (ver supabase/functions/avisar). null: solo se pregunta cada media hora. */
  PUSH: null,
  entered: Date.now(), // cuándo se contó la visita de hoy
  waiting: '',         // a dónde lleva el aviso que abrió el juego

  get bridge() { return window.ParchmentAlerts || null; },
  get state() { return this.bridge ? this.bridge.state() : 'off'; },
  /** Lo que quiere saber: todo, hasta que apague algo. */
  get wants() {
    let saved = {};
    try { saved = JSON.parse(store.get('alerts')) || {}; } catch { /* dañado: todo encendido */ }
    return Object.fromEntries(ALERT_TOPICS.map((id) => [id, saved[id] !== false]));
  },
  get isOn() { return this.state === 'on' && Object.values(this.wants).some(Boolean); },

  /** Un aviso con su texto. Lo que va entre llaves y no se sabe aquí ({name}) lo pone la app. */
  make(kind, vars = {}) {
    const [key, channel, go, pic] = ALERT_KINDS[kind];
    const fill = (text) => text.replace(/\{(\w+)\}/g, (hole, name) => (name in vars ? vars[name] : hole));
    const words = TEXT[state.lang];
    return { channel, title: fill(words['push' + key]), text: fill(words['push' + key + 'Text']), go, pic: pic + '.webp' };
  },

  /** Deja el teléfono al día: con qué cuenta, qué quiere saber y en qué idioma. */
  async sync() {
    const { bridge, wants } = this;
    if (!bridge || !online.user || pocket.on) return;
    if (!Object.values(wants).some(Boolean)) { this.leave(); return; }
    if (this.state !== 'on') return;
    try {
      await online.call('save_device', { p_key: bridge.key(), p_friends: wants.friends, p_realm: wants.realm, p_news: wants.news }, 1);
    } catch { return; } // en la próxima visita
    bridge.setUp(JSON.stringify({
      url: ONLINE_CONFIG.URL, apikey: ONLINE_CONFIG.KEY, every: this.PUSH ? this.EVERY_PUSH : this.EVERY, push: this.PUSH,
      channels: ALERT_TOPICS.map((id) => ({ id, name: t({ friends: 'alertFriends', realm: 'alertRealm', news: 'alertNews' }[id]), strong: id === 'friends' })),
      texts: Object.fromEntries(Object.keys(ALERT_KINDS).map((kind) => [kind, this.make(kind)]))
    }));
    this.plan();
  },

  /** Sin avisos: los apagó o sale de la cuenta. */
  leave() {
    if (!this.bridge) return;
    online.call('forget_device', { p_key: this.bridge.key() }, 1).catch(() => {});
    this.bridge.stop();
  },

  /* ---- Recordatorios ---- */
  /** Al salir del juego: qué recordar y cuándo. La ciudad solo se cambia si se vio en esta visita. */
  plan() {
    if (!this.bridge || !online.user || !this.isOn) return;
    const { wants } = this;
    this.bridge.plan('days', JSON.stringify(wants.news ? this.days() : []));
    if (!wants.realm) this.bridge.plan('city', '[]');
    else if (kingdom.mine && kingdom.mine.buildings) this.bridge.plan('city', JSON.stringify(this.city()));
  },

  /** La racha de mañana y, si no vuelve, las misiones y un saludo. today: no sale si ya entró ese día desde otro sitio. */
  days() {
    const DAY = 86400000;
    const end = (Math.floor(this.entered / DAY) + 2) * DAY; // los días de la racha cambian a las 0:00 UTC
    const first = new Date(end - 4 * 3600000);              // que quede tiempo para jugar
    if (first.getHours() < 9) { first.setDate(first.getDate() - 1); first.setHours(20, 0, 0, 0); } else if (first.getHours() > 20) first.setHours(20, 0, 0, 0);
    const { streak = 0 } = online.wallet || {};
    const at = (days) => new Date(first).setDate(first.getDate() + days);
    return [
      { id: 'days1', at: at(0), until: end, ...(streak > 1 ? this.make('streak', { n: streak }) : this.make('daily')) },
      { id: 'days2', at: at(2), ...this.make('daily') },
      { id: 'days3', at: at(6), ...this.make('away') }
    ].map((one) => ({ ...one, today: true })).filter((one) => one.at > Date.now());
  },

  /** Las obras que terminan (juntas, si es casi a la vez) y cuándo estará todo listo para recoger. */
  city() {
    const { mine } = kingdom;
    const works = mine.buildings.map((data) => ({ kind: data.k, left: kingdom.left(data, 'work') || 0 })).filter(({ left }) => left > 120).sort((a, b) => a.left - b.left);
    const groups = [];
    works.forEach((work) => {
      const last = groups[groups.length - 1];
      if (last && work.left - last[last.length - 1].left < 1800) last.push(work); else groups.push([work]);
    });
    const list = groups.slice(0, 3).map((group, i) => ({ id: 'built' + i, at: this.awake(group[group.length - 1].left),
      ...(group.length > 1 ? this.make('builtMany', { n: group.length }) : this.make('built', { what: kingdom.what(group[0].kind) })) }));
    const crops = mine.buildings.filter((data) => !data.harm && !kingdom.left(data, 'work') && kingdom.left(data, 'left') > 0 && (kingdom.plan(data.k).kind === 'farm' || mine.gold_left > 0));
    const last = Math.max(0, ...crops.map((data) => kingdom.left(data, 'left')));
    if (last > 600) list.push({ id: 'harvest', at: this.awake(last), ...this.make('harvest') });
    return list;
  },

  /** Dentro de tantos segundos, pero nunca de madrugada. */
  awake(seconds) {
    const date = new Date(Date.now() + seconds * 1000);
    if (date.getHours() > 21) date.setDate(date.getDate() + 1);
    if (date.getHours() > 21 || date.getHours() < 8) date.setHours(8, 30, 0, 0);
    return date.getTime();
  },

  /* ---- Al tocar un aviso ---- */
  /** Espera a que el juego esté listo. En plena partida no se mueve de donde está. */
  async go(to) {
    this.waiting = to;
    await loading.finished;
    for (let i = 0; i < 60 && online.status === 'loading'; i++) await new Promise((resolve) => setTimeout(resolve, 250));
    if (this.waiting !== to) return;
    this.waiting = '';
    if (new URLSearchParams(window.location.search).has('ir')) history.replaceState(null, '', window.location.pathname); // que al recargar no vuelva
    if (!online.user || !online.nickname || pocket.on || social.playing || (state.game && state.game.siege)) return;
    document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
    const roads = { inbox: () => inbox.open(), friends: () => openFriends(), kingdom: () => kingdom.open(), missions: () => missions.open(),
      guards: () => missions.open('guards'), fighters: () => kingdom.shop('fighter'), home: () => showScreen('home') };
    if (roads[to]) roads[to]();
  },

  /* ---- Pedir permiso ---- */
  /** En el inicio, cuando ya jugó: explica para qué sirven antes de que pregunte el teléfono. Como mucho dos veces. */
  offer() {
    const dialog = $('alertDialog');
    const [times = 0, last = 0] = (store.get('alertsAsked') || '').split(',').map(Number);
    if (!this.bridge || !online.user || !online.nickname || !online.wallet || pocket.on || times > 1 || Date.now() - last < 7 * 86400000) return;
    if (!loading.done || state.screen !== 'home' || state.phase === 'loading' || coach.step || this.waiting || state.challenge || state.invite || document.querySelector('dialog[open]')) return;
    if (!(state.game || online.wallet.level > 1) || lessons.seen('menu') < lessons.latest('menu') || online.gifts.length || this.state !== 'ask') return;
    store.set('alertsAsked', [times + 1, Date.now()].join());
    dialog.showModal();
  },

  hear(event) {
    if (event.type === 'go') this.go(event.to);
    if (event.type !== 'state') return;
    if (this.asking) {
      this.asking = false;
      if (event.state === 'on') toast(t('alertOn'));
    }
    if (event.state !== this.known) { this.known = event.state; this.sync(); }
    this.draw();
  },

  ask() {
    sound.click();
    this.asking = true;
    if (this.state === 'off') this.bridge.settings(); else this.bridge.ask();
  },

  /* ---- Ajustes, en «Mensajes» ---- */
  draw() {
    $('alertBox').hidden = !this.bridge || !online.user;
    if ($('alertBox').hidden) return;
    const { state: now, wants } = this;
    $('alertState').textContent = t(this.isOn ? 'alertStateOn' : 'alertStateOff');
    $('alertBlocked').hidden = now !== 'off';
    $('alertAllow').hidden = now === 'on';
    $('alertAllow').textContent = t(now === 'off' ? 'alertSettings' : 'alertAllow');
    document.querySelectorAll('[data-alert]').forEach((input) => { input.checked = now === 'on' && wants[input.dataset.alert]; input.disabled = now !== 'on'; });
  },

  init() {
    window.alertEvent = (event) => this.hear(event);
    if (!this.bridge) return;
    this.known = this.state;
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.plan(); });
    document.querySelectorAll('[data-alert]').forEach((input) => input.addEventListener('change', () => {
      sound.click();
      store.set('alerts', JSON.stringify({ ...this.wants, [input.dataset.alert]: input.checked }));
      this.draw();
      this.sync();
    }));
    $('alertAllow').addEventListener('click', () => this.ask());
    $('alertYes').addEventListener('click', () => { $('alertDialog').close(); this.ask(); });
    $('alertLater').addEventListener('click', () => $('alertDialog').close());
  }
};
