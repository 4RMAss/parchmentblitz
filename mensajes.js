/* «Mensajes» (`inbox`): la lista de todo lo que le pasó al jugador (retos, amistades, ataques, premios), que arma el servidor en private.inbox con lo
   que ya guarda. Y la casa de cambio de la tienda (`exchange`), solo de la divisa más cara a la siguiente: el tipo está en private.rates.
   Se carga antes que script.js. */
'use strict';

const INBOX_TEXT = {
  es: {
    inbox: 'Mensajes',
    inboxInvite: 'Entra con tu cuenta para recibir aquí los retos de tus amigos, los ataques a tu reino y tus premios.',
    inboxNone: 'Aún no tienes mensajes. Aquí llegarán los retos de tus amigos, los ataques a tu reino y tus premios.',
    inboxError: 'No se pudieron cargar tus mensajes. Revisa tu conexión.',
    inboxNew: 'nuevo',
    inboxCount: 'Mensajes: {n} sin leer',
    msgDare: '{name} te reta a superar sus {score} puntos',
    msgMissed: '{name} te invitó a jugar en vivo',
    msgWin: '¡Superaste a {name}!', msgLose: '{name} superó tu reto', msgTie: 'Empataste con {name}',
    msgFriend: '¡{name} y tú ya son amigos!',
    msgGuard: 'Nuevo guardián: {name}', msgGuardHint: 'Gánatelo en Misiones',
    msgFighter: 'Nuevo gladiador: {name}', msgFighterHint: 'Ya está en la tienda',
    msgCity: 'Ver mi reino',
    see: 'Ver',
    exchange: 'Casa de cambio',
    exchangeHint: 'Solo de la divisa más cara a la siguiente. El cambista se queda una parte.',
    swapGive: 'Entregas', swapGet: 'Recibes',
    swapRate: 'En la tienda, {price} equivale a {worth}. El cambista te da {get}.',
    swapLess: 'Menos', swapMore: 'Más', swapAmount: 'Cuánto entregas',
    swapGo: 'Cambiar', swapNone: 'Para este cambio necesitas al menos {price}.',
    swapDone: 'Recibiste {n}',
    swapFail: 'No se pudo completar el cambio. Revisa tu saldo antes de volver a intentarlo.',
    rubies: '{n} rubíes', ruby: '1 rubí', diamond: '1 diamante',
    rubyNote: 'La divisa más valiosa. Llega en regalos y eventos especiales, y pronto también a la venta.',
    tutMenuInbox: 'En «Mensajes» queda todo lo que te pasa: los retos de tus amigos, los ataques a tu reino y tus premios.'
  },
  en: {
    inbox: 'Messages',
    inboxInvite: 'Sign in to get your friends’ challenges, attacks on your kingdom and your rewards here.',
    inboxNone: 'No messages yet. Your friends’ challenges, attacks on your kingdom and your rewards will arrive here.',
    inboxError: 'Your messages could not be loaded. Check your connection.',
    inboxNew: 'new',
    inboxCount: 'Messages: {n} unread',
    msgDare: '{name} challenges you to beat {score} points',
    msgMissed: '{name} invited you to play live',
    msgWin: 'You beat {name}!', msgLose: '{name} beat your challenge', msgTie: 'You tied with {name}',
    msgFriend: 'You and {name} are now friends!',
    msgGuard: 'New guardian: {name}', msgGuardHint: 'Win it in Missions',
    msgFighter: 'New gladiator: {name}', msgFighterHint: 'Out now in the shop',
    msgCity: 'See my kingdom',
    see: 'See',
    exchange: 'Money changer',
    exchangeHint: 'Only from the more valuable currency to the next one. The changer keeps a part.',
    swapGive: 'You give', swapGet: 'You get',
    swapRate: 'In the shop, {price} is worth {worth}. The changer gives you {get}.',
    swapLess: 'Less', swapMore: 'More', swapAmount: 'How much you give',
    swapGo: 'Exchange', swapNone: 'For this exchange you need at least {price}.',
    swapDone: 'You got {n}',
    swapFail: 'The exchange could not be completed. Check your balance before trying again.',
    rubies: '{n} rubies', ruby: '1 ruby', diamond: '1 diamond',
    rubyNote: 'The most valuable currency. It comes in gifts and special events, and soon it will be on sale too.',
    tutMenuInbox: '“Messages” keeps everything that happens to you: your friends’ challenges, attacks on your kingdom and your rewards.'
  }
};

const inbox = {
  list: null, // null: aún no se ha leído
  failed: false,

  open() {
    this.list = null;
    showScreen('inbox');
    $('inboxTitle').focus({ preventScroll: true });
    this.load();
  },

  async load() {
    if (!online.user) return;
    const fresh = new Set((this.list || []).filter((one) => one.new).map((one) => this.key(one))); // lo nuevo sigue marcado mientras se mira
    try {
      const list = await online.call('get_inbox', {}, 1);
      list.forEach((one) => { one.new = one.new || fresh.has(this.key(one)); });
      this.list = list;
      this.failed = false;
      if (online.friends) online.friends.inbox = 0;
    } catch { this.failed = true; }
    if (state.screen === 'inbox') render();
  },

  key: (one) => [one.what, one.id, one.code, one.kind, one.kingdom, one.mine, one.es && one.es.join()].join('|'),

  /** Cuántos hay sin leer, junto al botón. */
  badge() {
    const n = (online.user && online.friends && online.friends.inbox) || 0;
    $('inboxBadge').hidden = !n;
    $('inboxBadge').textContent = n > 99 ? '99+' : n;
    $('inboxNav').setAttribute('aria-label', n ? t('inboxCount', { n }) : t('inbox'));
  },

  draw() {
    const { list, failed } = this;
    const { user, status } = online;
    $('inboxGuest').hidden = Boolean(user) || status !== 'ready';
    $('inboxMessage').textContent = failed && !list ? t('inboxError') : !user && status === 'ready' ? '' : !list ? t('connecting') : list.length ? '' : t('inboxNone');
    $('inboxRetry').hidden = !failed || Boolean(list);
    $('inboxCard').hidden = !list || !list.length;
    if (list) $('inboxList').replaceChildren(...list.map((one) => this.row(one)));
  },

  row(one) {
    const { title, lines = [], pic, buttons = [], prize } = this.read(one);
    const row = document.createElement('li');
    row.classList.toggle('is-new', one.new);
    const info = Object.assign(document.createElement('div'), { className: 'shop-info' });
    info.append(Object.assign(document.createElement('strong'), { textContent: title }));
    if (one.new) info.firstChild.append(Object.assign(document.createElement('em'), { className: 'msg-new', textContent: t('inboxNew') }));
    info.append(Object.assign(document.createElement('small'), { textContent: [...lines, kingdom.ago(one.ago)].filter(Boolean).join(' · ') }));
    const gains = Object.entries(prize || {}).filter(([currency, n]) => n && MONEY_ICONS[currency]);
    if (gains.length) {
      const purse = Object.assign(document.createElement('div'), { className: 'msg-prize' });
      purse.append(...gains.map(([currency, n]) => money(currency, n)));
      info.append(purse);
    }
    const actions = Object.assign(document.createElement('div'), { className: 'shop-actions' });
    actions.append(...buttons.filter(Boolean).map(([text, action, isQuiet]) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'buy' + (isQuiet ? ' quiet' : ''), textContent: text, disabled: social.acting });
      button.setAttribute('aria-label', text + ': ' + title);
      button.addEventListener('click', action);
      return button;
    }));
    row.append(pic, info);
    if (actions.children.length) row.append(actions);
    return row;
  },

  /** Qué dice cada mensaje, con qué dibujo y qué se puede hacer con él. */
  read(one) {
    const { name, code } = one;
    const act = (rpc, args) => async () => { await social.act(rpc, args); this.load(); };
    const friend = () => (online.friends && online.friends.friends || []).find((person) => person.code === code);
    const dare = friend() && [t('challengeBtn'), () => openDuelDialog(friend())];
    const category = one.category && categoryName(one.category);
    const face = () => setAvatar(Object.assign(document.createElement('span'), { className: 'avatar' }), name, one.avatar, one.frame);
    const art = (src) => { const chip = Object.assign(document.createElement('span'), { className: 'chip art' }); chip.append(Object.assign(new Image(), { src, alt: '' })); return chip; };
    const sign = (id) => { const chip = Object.assign(document.createElement('span'), { className: 'chip msg-sign' }); chip.append(symbol(id)); return chip; };
    const icon = (id) => Object.assign(kingdom.pic(id), { className: 'city-pic msg-pic' });
    const city = [t('msgCity'), () => kingdom.open(), true];
    switch (one.what) {
      case 'dare': return { title: t('msgDare', { name, score: one.score }), lines: [category], pic: face(), buttons: [
        [t('play'), () => acceptChallenge({ id: one.id, live: false, category: one.category, name })], [t('reject'), act('decline_challenge', { p_id: one.id }), true]] };
      case 'missed': return { title: t('msgMissed', { name }), lines: [category], pic: face(), buttons: [dare] };
      case 'duel': return { title: t(one.mine > one.theirs ? 'msgWin' : one.mine < one.theirs ? 'msgLose' : 'msgTie', { name }), lines: [t('resultLine', { ...one, category })], pic: face(),
        prize: { silver: one.silver, coins: one.coins }, buttons: [dare] };
      case 'request': return { title: t('newRequest', { name }), pic: face(), buttons: [
        [t('acceptFriend'), act('friend_action', { p_code: code, p_action: 'accept' })], [t('reject'), act('friend_action', { p_code: code, p_action: 'remove' }), true]] };
      case 'friend': return { title: t('msgFriend', { name }), pic: face(), buttons: [dare] };
      case 'attack': return { title: t(one.won ? 'logAttackWon' : 'logAttackLost', { name: name || '—' }), pic: icon('war'),
        lines: [kingdom.landName(one.land), one.gold > 0 && t('logGold', { n: '−' + one.gold }), one.burned > 0 && t('logBurned', { n: one.burned })],
        buttons: [one.open ? [t('revenge'), () => this.visit(one.kingdom)] : city] };
      case 'help': case 'fire': case 'plague': {
        const what = kingdom.what(one.kind);
        return { title: t({ help: 'logHelp', fire: 'logFire', plague: 'logPlague' }[one.what], { name: name || '—', what }), pic: icon({ fire: 'bucket', plague: 'plague' }[one.what] || one.kind), buttons: [city] };
      }
      case 'page': return { title: t('msgPage', { name }), lines: [books.name(one.plate), !one.open && t('msgPageClosed')], pic: face(), buttons: [one.open && [t('msgPageGo'), () => books.join(one.id)]] };
      case 'plate': return { title: t('msgPlate', { name: name || '—' }), lines: [books.name(one.plate)], pic: sign('scroll'), prize: one.prize, buttons: [[t('see'), () => books.open(), true]] };
      case 'offline': return { title: t('msgOffline'), pic: sign('coin'), prize: one.prize };
      case 'fighter': return { title: t('msgFighter', { name: roster.label(one.id)[0] }), lines: [t('msgFighterHint')], pic: art(fighterArt(one.id)), buttons: [[t('see'), () => kingdom.shop('fighter')]] };
      case 'guardian': return { title: t('msgGuard', { name: TEXT[state.lang].items[one.id][0] }), lines: [t('msgGuardHint')], pic: art(artUrl('guard_' + one.id)), buttons: [[t('see'), () => missions.open('guards')]] };
      case 'gift': {
        const [title, text] = TEXT[state.lang].gifts[one.id] || TEXT[state.lang].gifts.answer;
        const [single, many] = TEXT[state.lang].yearCount;
        return { title, lines: [text.replace('{years}', one.years === 1 ? single : many.replace('{n}', one.years))], pic: art(artUrl('power_answer')), prize: one.prize };
      }
      default: {
        const { level } = one;
        const [title, text] = level ? [t('levelNew', { n: level.to }), ''] : said(one);
        const medal = Object.assign(document.createElement('span'), { className: 'chip msg-level', textContent: level ? level.to : '' });
        return { title, lines: [text], pic: level ? medal : sign(one.prize ? MONEY_ICONS[Object.keys(one.prize)[0]] : 'letter'), prize: level || one.prize };
      }
    }
  },

  /** De la lista a la ciudad de quien atacó. */
  async visit(id) {
    await kingdom.open();
    if (state.screen === 'kingdom' && kingdom.mine && kingdom.mine.settled) kingdom.see(id);
  },

  init() {
    $('inboxNav').addEventListener('click', () => {
      if (state.game && state.game.live) live.leave();
      clearChallenge();
      this.open();
    });
    $('inboxRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('inboxHome').addEventListener('click', () => showScreen('home'));
  }
};

const exchange = {
  from: 'diamonds',
  amount: 0,
  busy: false,

  get rate() { return online.rates.find(({ source }) => source === this.from); },
  /** Lo más que se puede entregar, en múltiplos del tipo de cambio. */
  get most() { return Math.min(100000, Math.floor(online.wallet[this.from] / this.rate.give) * this.rate.give); },

  open() {
    if (!online.wallet || !online.rates || !$('exchangeDialog').showModal) return;
    this.pick((online.rates.find(({ source, give }) => online.wallet[source] >= give) || online.rates[1]).source);
    $('exchangeDialog').showModal();
  },

  pick(from) {
    this.from = from;
    this.amount = Math.max(this.rate.give, Math.floor(this.most / 2 / this.rate.give) * this.rate.give);
    this.draw();
  },

  set(amount) {
    const { give } = this.rate;
    this.amount = Math.max(give, Math.min(this.most || give, Math.round(amount / give) * give));
    this.draw();
  },

  draw() {
    if (!online.wallet || !online.rates) return;
    const { from, amount, rate, most, busy } = this;
    $('swapTabs').replaceChildren(...online.rates.map(({ source, target }) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', disabled: busy });
      button.append(symbol(MONEY_ICONS[source]), '→', symbol(MONEY_ICONS[target]));
      button.setAttribute('aria-label', [source, target].map((id) => TEXT[state.lang].earnNames[id]).join(' → '));
      button.setAttribute('aria-pressed', String(source === from));
      button.addEventListener('click', () => { sound.click(); this.pick(source); });
      return button;
    }));
    $('swapGive').replaceChildren(money(from, amount));
    $('swapGet').replaceChildren(money(rate.target, amount / rate.give * rate.get));
    const range = $('swapRange');
    Object.assign(range, { min: rate.give, max: Math.max(rate.give, most), step: rate.give, value: amount, disabled: busy || most <= rate.give });
    range.setAttribute('aria-valuetext', moneyText(from, amount));
    $('swapLess').disabled = busy || amount <= rate.give;
    $('swapMore').disabled = busy || amount >= most;
    $('swapNote').textContent = most ? t('swapRate', { price: moneyText(from, rate.give), worth: moneyText(rate.target, rate.worth), get: moneyText(rate.target, rate.get) })
      : t('swapNone', { price: moneyText(from, rate.give) });
    $('swapGo').disabled = busy || !most;
  },

  /** No se reintenta sola, para no cambiar dos veces. */
  async go() {
    if (this.busy || !this.most) return;
    const { from, amount, rate } = this;
    this.busy = true;
    this.draw();
    try {
      online.wallet = await online.call('exchange_money', { p_from: from, p_amount: amount });
      toast(t('swapDone', { n: moneyText(rate.target, amount / rate.give * rate.get) }));
      sound.success();
    } catch (error) {
      toast(t(error.message === 'not_enough' ? 'not_enough' : 'swapFail'));
      await online.loadShop().catch(() => {}); // pudo completarse aunque fallara la respuesta
    }
    this.busy = false;
    if (state.screen === 'shop') renderShop();
    this.pick(from);
  },

  init() {
    $('exchangeOpen').addEventListener('click', () => this.open());
    $('swapRange').addEventListener('input', (event) => this.set(Number(event.target.value)));
    $('swapLess').addEventListener('click', () => { sound.click(); this.set(this.amount - this.rate.give); });
    $('swapMore').addEventListener('click', () => { sound.click(); this.set(this.amount + this.rate.give); });
    $('swapGo').addEventListener('click', () => this.go());
  }
};
