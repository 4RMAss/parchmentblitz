/* «Minijuegos»: una feria con tres juegos de 30 niveles contra una vela. `fair` es la pantalla para elegir juego y nivel; `mini`, la partida, y las
   tres clases, cada tablero, que se dibuja con motor.js. Los tableros, la comprobación y los premios están en el servidor (supabase/schema.sql).
   Se carga antes que script.js. */
'use strict';

const FAIR_TEXT = {
  es: {
    fair: 'Minijuegos',
    fairCard: 'Memoria, cuerdas y caminos contra la vela',
    fairStars: '★ {n} de {total}',
    fairLoading: 'Montando la feria…',
    fairError: 'No se pudo cargar la feria. Revisa tu conexión.',
    fairNoDraw: 'Este dispositivo no puede dibujar los minijuegos.',
    fairGames: {
      memory: ['Memoria', 'Encuentra las parejas de cartas'],
      ropes: ['Desenredar', 'Mueve los anillos hasta que ninguna cuerda se cruce'],
      paths: ['Unir caminos', 'Une cada color con el suyo sin cruzar los caminos']
    },
    fairAt: 'Nivel {n} de {total}',
    fairDone: 'Niveles completos',
    fairLevels: 'Niveles de {game}',
    fairChest: 'Con las {total} estrellas se abre su cofre: 100 de oro y 2 diamantes.',
    fairChestOpen: '¡Cofre abierto! Tienes las {total} estrellas.',
    fairBack: 'Volver',
    fairLearn: 'Cómo se juega',
    miniLevel: 'Nivel {n}',
    miniStars: '{n} de 3 estrellas',
    miniBest: 'Tu mejor tiempo: {time}',
    miniLocked: 'Bloqueado. Primero supera el nivel {n}.',
    miniNote: '3 estrellas en {time} o menos',
    miniLeft: 'Quedan {n} segundos',
    miniReset: 'Volver a empezar',
    miniQuit: '¿Dejar este nivel? Podrás empezarlo otra vez cuando quieras.',
    miniLeave: 'Salir',
    miniSkip: 'Saltar',
    miniWon: '¡Superado!',
    miniPerfect: '¡Perfecto!',
    miniLost: 'Se apagó la vela',
    miniLostText: 'Casi lo tenías. Inténtalo otra vez.',
    miniTime: 'Terminaste en {time}.',
    miniRecord: '¡Es tu mejor tiempo!',
    miniFaster: 'Con {time} o menos ganas {n} estrellas.',
    miniChest: '¡Abriste el cofre de {game}!',
    miniSaving: 'Guardando…',
    miniSaveError: 'No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.',
    miniRefused: 'El servidor no pudo confirmar este nivel. Juégalo otra vez.',
    miniNext: 'Siguiente nivel',
    miniAgain: 'Repetir',
    miniBack: 'Ver niveles',
    miniSeconds: '{n} s',
    miniStartError: 'No se pudo empezar. Revisa tu conexión.',
    miniBoard: { memory: 'Tablero de cartas', ropes: 'Anillos unidos con cuerdas', paths: 'Tablero de caminos' },
    learnMemory: 'Toca dos cartas. Si son iguales, se quedan descubiertas. ¡Encuentra todas las parejas!',
    learnRopes: 'Arrastra los anillos. Cuando ninguna cuerda se cruce con otra, todas se vuelven doradas.',
    learnPaths: 'Desliza el dedo desde un color hasta el otro igual. Los caminos no se pueden cruzar.',
    learnDone: '¡Así se hace! Ahora, contra la vela.',
    tutFair1: '¡Bienvenido a la feria! Aquí hay tres juegos con 30 niveles cada uno. Elige el que quieras.',
    tutFair2: 'Cuanto antes termines, más estrellas. Cada estrella nueva da plata, y las 90 de un juego abren su cofre.',
    tutMenuFair: 'Nuevo: en la feria hay tres minijuegos. Gana estrellas antes de que se apague la vela.'
  },
  en: {
    fair: 'Minigames',
    fairCard: 'Memory, ropes and paths against the candle',
    fairStars: '★ {n} of {total}',
    fairLoading: 'Setting up the fair…',
    fairError: 'The fair could not load. Check your connection.',
    fairNoDraw: 'This device cannot draw the minigames.',
    fairGames: {
      memory: ['Memory', 'Find the matching cards'],
      ropes: ['Untangle', 'Move the rings until no ropes cross'],
      paths: ['Join the Paths', 'Join each color to its match without crossing paths']
    },
    fairAt: 'Level {n} of {total}',
    fairDone: 'All levels done',
    fairLevels: '{game} levels',
    fairChest: 'All {total} stars open its chest: 100 gold and 2 diamonds.',
    fairChestOpen: 'Chest open! You have all {total} stars.',
    fairBack: 'Back',
    fairLearn: 'How to play',
    miniLevel: 'Level {n}',
    miniStars: '{n} of 3 stars',
    miniBest: 'Your best time: {time}',
    miniLocked: 'Locked. Beat level {n} first.',
    miniNote: '3 stars in {time} or less',
    miniLeft: '{n} seconds left',
    miniReset: 'Start over',
    miniQuit: 'Leave this level? You can start it again any time.',
    miniLeave: 'Leave',
    miniSkip: 'Skip',
    miniWon: 'Level beaten!',
    miniPerfect: 'Perfect!',
    miniLost: 'The candle went out',
    miniLostText: 'You almost had it. Try again.',
    miniTime: 'You finished in {time}.',
    miniRecord: 'That is your best time!',
    miniFaster: 'Finish in {time} or less for {n} stars.',
    miniChest: 'You opened the {game} chest!',
    miniSaving: 'Saving…',
    miniSaveError: 'It could not be saved. Check your connection and try again.',
    miniRefused: 'The server could not confirm this level. Play it again.',
    miniNext: 'Next level',
    miniAgain: 'Play again',
    miniBack: 'See levels',
    miniSeconds: '{n} s',
    miniStartError: 'It could not start. Check your connection.',
    miniBoard: { memory: 'Card board', ropes: 'Rings tied with ropes', paths: 'Path board' },
    learnMemory: 'Tap two cards. If they match, they stay face up. Find every pair!',
    learnRopes: 'Drag the rings. When no ropes cross each other, they all turn golden.',
    learnPaths: 'Slide your finger from one color to its match. Paths cannot cross.',
    learnDone: 'That is how it is done! Now, against the candle.',
    tutFair1: 'Welcome to the fair! There are three games here with 30 levels each. Pick the one you like.',
    tutFair2: 'The sooner you finish, the more stars. Each new star gives silver, and all 90 stars of a game open its chest.',
    tutMenuFair: 'New: there are three minigames at the fair. Win stars before the candle goes out.'
  }
};

const FAIR_GAMES = ['memory', 'ropes', 'paths'];
const FAIR_ART = 'v=1'; // si cambia algo de juegos/, hay que subirla: los dispositivos lo guardan
/** Dónde está cada pieza en juegos/piezas.webp: x, y, ancho y alto. */
const FAIR_PIECES = { back: [4, 4, 280, 384], front: [288, 4, 280, 384], ring: [572, 4, 220, 220], gold: [796, 4, 220, 220], disc: [1020, 4, 256, 256] };

/* ---------- La feria: elegir juego y nivel ---------- */
const fair = {
  owner: '',     // de quién es lo guardado
  data: null,    // última respuesta de get_minis: { levels, games: { juego: { open, stars, best } } }
  failed: false,
  game: '',      // el elegido; '' con los tres a la vista

  name(game) { return TEXT[state.lang].fairGames[game][0]; },
  stars(game, n) { return (this.data && this.data.games[game].stars[n]) || 0; },
  sum(game) { return Object.values(this.data.games[game].stars).reduce((sum, n) => sum + n, 0); },
  /** Nivel que toca: el primero sin superar. */
  current(game) {
    for (let n = 1; n <= this.data.levels; n++) if (!this.stars(game, n)) return n;
    return this.data.levels;
  },
  time(seconds) { return t('miniSeconds', { n: Number(seconds.toFixed(1)).toLocaleString(state.lang) }); },

  async open() {
    if (!await readyName()) return;
    if (this.owner !== online.user.id) this.data = null; // entró otra cuenta
    this.owner = online.user.id;
    this.game = '';
    showScreen('fair');
    $('fairHead').focus({ preventScroll: true });
    await this.load();
    if (state.screen !== 'fair' || !this.data) return;
    lessons.teach('fair', () => this.tour(), () => state.screen !== 'fair');
  },

  async load() {
    this.failed = false;
    try { this.take(await online.call('get_minis', {}, 1)); } catch { this.failed = !this.data; }
    if (state.screen === 'fair') render();
  },

  take(data) {
    this.data = data;
    online.minis = { stars: FAIR_GAMES.reduce((sum, game) => sum + this.sum(game), 0), total: FAIR_GAMES.length * data.levels * 3 };
  },

  /** Cuadro del menú principal. */
  drawCard() {
    const data = online.minis;
    const started = Boolean(online.user && data && data.stars);
    $('fairHint').hidden = started;
    $('fairStats').hidden = !started;
    if (started) $('fairStats').textContent = t('fairStars', { n: data.stars, total: data.total });
  },

  draw() {
    const { data, game } = this;
    const canDraw = motor.works;
    $('fairMessage').textContent = !canDraw ? t('fairNoDraw') : data ? '' : t(this.failed ? 'fairError' : 'fairLoading');
    $('fairRetry').hidden = !this.failed || !canDraw;
    $('fairHead').textContent = data && game ? this.name(game) : t('fair');
    $('fairGames').hidden = !data || !canDraw || Boolean(game);
    $('fairLevels').hidden = !data || !canDraw || !game;
    if (!data || !canDraw) return;
    if (game) this.drawLevels(); else this.drawGames();
  },

  drawGames() {
    $('fairGames').replaceChildren(...FAIR_GAMES.map((game) => {
      const [name, about] = TEXT[state.lang].fairGames[game];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'fair-game';
      card.dataset.game = game;
      const art = Object.assign(new Image(), { src: `juegos/${game}.webp?${FAIR_ART}`, alt: '', width: 480, height: 270 });
      const levels = this.data.levels;
      const done = Object.keys(this.data.games[game].stars).length;
      const line = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
      card.append(art, line('strong', name), line('span', about), line('em', (done >= levels ? t('fairDone') : t('fairAt', { n: done + 1, total: levels })) + ' · ★ ' + this.sum(game)));
      card.addEventListener('click', () => { if (!coach.step || coach.step.action) this.pick(game); });
      return card;
    }));
  },

  drawLevels() {
    const { data, game } = this;
    const { open, best } = data.games[game];
    const current = this.current(game);
    const total = data.levels * 3;
    const have = this.sum(game);
    $('fairChest').replaceChildren(symbol('chest'), `★ ${have} / ${total}`);
    $('fairChest').classList.toggle('is-open', have === total);
    $('fairChestText').textContent = t(have === total ? 'fairChestOpen' : 'fairChest', { total });
    $('fairGrid').setAttribute('aria-label', t('fairLevels', { game: this.name(game) }));
    $('fairGrid').replaceChildren(...Array.from({ length: data.levels }, (_, i) => {
      const n = i + 1;
      const stars = this.stars(game, n);
      const locked = n > open;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'fair-level';
      button.dataset.level = n;
      button.classList.toggle('is-done', stars > 0);
      button.classList.toggle('is-now', n === current && !stars && !locked);
      button.classList.toggle('is-locked', locked);
      button.setAttribute('aria-disabled', String(locked));
      button.setAttribute('aria-label', [t('miniLevel', { n }), locked ? t('miniLocked', { n: n - 1 }) : stars ? t('miniStars', { n: stars }) : '', best[n] ? t('miniBest', { time: this.time(best[n] / 1000) }) : ''].filter(Boolean).join('. '));
      button.append(locked ? symbol('lock') : Object.assign(document.createElement('b'), { textContent: n }), story.starRow(locked ? -1 : stars));
      button.addEventListener('click', () => { if (locked) toast(t('miniLocked', { n: n - 1 })); else mini.play(game, n); });
      return button;
    }));
  },

  /** Entra en un juego. La primera vez, con una práctica sin reloj. */
  pick(game) {
    this.game = game;
    mini.load();
    if (lessons.ready && !lessons.seen(game)) mini.practice(game); else this.show(game);
  },

  /** Los niveles de un juego, con el que toca a la vista. */
  show(game) {
    this.game = game;
    showScreen('fair');
    if (!this.data) return;
    const now = $('fairGrid').querySelector(`[data-level="${mini.level && mini.game === game ? mini.level : this.current(game)}"]`);
    if (now) now.focus({ preventScroll: true });
  },

  /** Botón de atrás. true si se sale de la pantalla. */
  back() {
    if (!this.game) return true;
    this.game = '';
    mini.level = 0;
    showScreen('fair');
    return false;
  },

  /** Tutorial, sobre la feria de verdad. */
  async tour() {
    lessons.learn('fair');
    const gone = coach.begin(() => state.screen !== 'fair');
    await null;
    await coach.say('tutFair1', '#fairGames');
    if (gone()) return;
    await coach.say('tutFair2', '.fair-game em', { next: 'tutMenuGo', last: true });
  },

  init() {
    $('fairOpen').addEventListener('click', () => this.open());
    $('fairRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('fairHome').addEventListener('click', () => { if (this.back()) showScreen('home'); });
    $('fairLearn').addEventListener('click', () => mini.practice(this.game));
  }
};

/* ---------- Tableros ----------
   Cada uno recibe el sitio donde cabe (layout), los toques en píxeles y dibuja con el motor. Al resolverse llama a table.win(prueba). */

/** «Memoria». Las cartas van en filas; `flips` guarda el orden en que se volvieron: es la prueba. */
class MemoryBoard {
  constructor({ board: { deck }, level }, table) {
    Object.assign(this, { table, flips: [], open: [], wait: 0, age: 0, deck });
    const faces = Array.from({ length: 15 }, (_, i) => i).sort(() => Math.random() - 0.5);
    const set = level % 4 * 15; // guardianes, edificios, criaturas y objetos, o tesoros
    this.cards = deck.map((pair, i) => ({ i, pair, face: set + faces[pair], turn: 0, isOpen: false, isDone: false, glow: 0, x: 0, y: 0 }));
  }

  layout({ x, y, width, height }) {
    const n = this.cards.length;
    let best = null;
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const high = Math.min(height / rows, width / cols / 0.73) * (n % cols ? 0.9 : 1);
      if (!best || high > best.high) best = { cols, rows, high };
    }
    const { cols, rows, high } = best;
    this.high = Math.min(high * 0.93, 230);
    this.wide = this.high * 0.73;
    const [stepX, stepY] = [Math.min(width / cols, this.wide * 1.16), Math.min(height / rows, this.high * 1.1)];
    this.cards.forEach((card, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      card.x = x + width / 2 + (i % cols - (inRow - 1) / 2) * stepX;
      card.y = y + height / 2 + (row - (rows - 1) / 2) * stepY;
    });
    this.from = [x + width / 2, y + height + this.high];
  }

  close() { this.open.forEach((card) => { card.isOpen = false; }); this.open = []; this.wait = 0; }

  tap(spot) {
    const card = this.cards.find(({ x, y }) => Math.abs(spot.x - x) < this.wide * 0.56 && Math.abs(spot.y - y) < this.high * 0.54);
    if (!card || card.isDone || card.isOpen) return;
    if (this.open.length === 2) this.close(); // sin esperar a que se tapen
    card.isOpen = true;
    this.open.push(card);
    this.flips.push(card.i);
    sound.knock(1500, 0.7, 0.04);
    if (this.open.length < 2) return;
    const [a, b] = this.open;
    if (a.pair !== b.pair) { this.wait = 0.85; return; }
    a.isDone = b.isDone = true;
    this.open = [];
    this.table.cheer([a, b], this.cards.filter((one) => one.isDone).length / 2);
    if (this.cards.every((one) => one.isDone)) this.table.win({ flips: this.flips });
  }

  draw(stage, step, art) {
    this.age += step;
    if (this.wait > 0 && (this.wait -= step) <= 0) this.close();
    const size = 1.02;
    for (const card of this.cards) {
      const up = card.isOpen || card.isDone;
      card.turn += Math.max(-step * 5, Math.min(step * 5, (up ? 1 : 0) - card.turn));
      card.glow += ((card.isDone ? 1 : 0) - card.glow) * Math.min(1, step * 5);
      const come = motor.ease.out(Math.max(0, Math.min(1, (this.age - card.i * 0.03) / 0.35)));
      const [x, y] = [this.from[0] + (card.x - this.from[0]) * come, this.from[1] + (card.y - this.from[1]) * come];
      const lift = Math.sin(card.turn * Math.PI);
      const wide = this.wide * Math.max(0.03, Math.abs(Math.cos(card.turn * Math.PI))) * size;
      stage.box(x, y + 4 + lift * 5, wide * 0.98, this.high * 0.98, 10, '#120a05', { alpha: 0.42, soft: 8 + lift * 6 });
      if (card.glow > 0.02) stage.box(x, y, this.wide + 5, this.high + 5, 9, '#ffd45e', { alpha: card.glow * 0.8, soft: 7 });
      stage.sprite(art.pieces, x, y - lift * 7, wide, this.high * size, { from: FAIR_PIECES[card.turn < 0.5 ? 'back' : 'front'] });
      if (card.turn >= 0.5) {
        const face = this.wide * 0.86;
        stage.sprite(art.cards, x, y - lift * 7, face * wide / this.wide, face, { from: [card.face % 10 * 256, Math.floor(card.face / 10) * 256, 256, 256] });
      }
    }
  }
}

/** «Desenredar». El tablero mide 1000 × 560 y en vertical se gira. Una cuerda está libre si no toca a ninguna otra, salvo en su anillo. */
class RopesBoard {
  constructor({ board: { ropes, at } }, table) {
    Object.assign(this, { table, start: at, held: null, age: 0, done: 0 });
    this.nodes = at.map(([x, y], i) => ({ i, x, y, gold: 0, big: 0 }));
    this.ropes = ropes.map(([a, b]) => ({ a: this.nodes[a], b: this.nodes[b], isFree: false, gold: 0 }));
    this.check();
  }

  static near(p, a, b) { // distancia de un punto a una cuerda
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
  }
  static side(a, b, c) { return Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)); }
  /** ¿Se tocan? El servidor admite 12 de separación; aquí se piden 14, para no quedar en el límite. */
  static clash(r, s) {
    const { near, side } = RopesBoard;
    const shared = r.a === s.a || r.a === s.b ? r.a : r.b === s.a || r.b === s.b ? r.b : null;
    if (shared) return near(shared === r.a ? r.b : r.a, s.a, s.b) < 14 || near(shared === s.a ? s.b : s.a, r.a, r.b) < 14;
    if (side(r.a, r.b, s.a) * side(r.a, r.b, s.b) < 0 && side(s.a, s.b, r.a) * side(s.a, s.b, r.b) < 0) return true;
    return Math.min(near(r.a, s.a, s.b), near(r.b, s.a, s.b), near(s.a, r.a, r.b), near(s.b, r.a, r.b)) < 14;
  }

  check() {
    const { ropes } = this;
    const before = ropes.filter((rope) => rope.isFree).length;
    ropes.forEach((rope) => { rope.isFree = true; });
    for (let i = 0; i < ropes.length; i++) {
      for (let j = i + 1; j < ropes.length; j++) if (RopesBoard.clash(ropes[i], ropes[j])) ropes[i].isFree = ropes[j].isFree = false;
    }
    this.nodes.forEach((node) => { node.isFree = ropes.every((rope) => rope.isFree || (rope.a !== node && rope.b !== node)); });
    return ropes.filter((rope) => rope.isFree).length - before;
  }

  layout({ x, y, width, height }) {
    this.isTall = Math.min(width / 560, height / 1000) > Math.min(width / 1000, height / 560);
    const [wide, high] = this.isTall ? [560, 1000] : [1000, 560];
    this.ring = Math.max(32, Math.min(56, Math.min(width / wide, height / high) * 74));
    const room = this.ring + 6; // los anillos del borde, enteros
    this.scale = Math.min((width - room) / wide, (height - room) / high);
    this.left = x + (width - wide * this.scale) / 2;
    this.top = y + (height - high * this.scale) / 2;
  }
  place(node) { return this.isTall ? [this.left + node.y * this.scale, this.top + node.x * this.scale] : [this.left + node.x * this.scale, this.top + node.y * this.scale]; }

  down(spot) {
    let best = Math.max(30, this.ring * 0.85);
    for (const node of this.nodes) {
      const [x, y] = this.place(node);
      const far = Math.hypot(spot.x - x, spot.y - y);
      if (far < best) { best = far; this.held = node; this.grab = [spot.x - x, spot.y - y]; }
    }
    if (this.held) sound.knock(900, 0.6, 0.04);
  }
  move(spot) {
    const { held } = this;
    if (!held) return;
    const [x, y] = [(spot.x - this.grab[0] - this.left) / this.scale, (spot.y - this.grab[1] - this.top) / this.scale];
    const [across, along] = this.isTall ? [y, x] : [x, y];
    held.x = Math.round(Math.max(0, Math.min(1000, across)));
    held.y = Math.round(Math.max(0, Math.min(560, along)));
    this.check();
  }
  up() {
    if (!this.held) return;
    this.held = null;
    this.check();
    const free = this.ropes.filter((rope) => rope.isFree).length;
    if (free === this.ropes.length) {
      this.table.cheer(this.nodes.map((node) => { const [x, y] = this.place(node); return { x, y }; }), 6);
      this.table.win({ at: this.nodes.map(({ x, y }) => [x, y]) });
    } else if (free > this.done) sound.tone(523, { length: 0.12, volume: 0.14, slideTo: 660 }); else sound.knock(500, 0.5, 0.05);
    this.done = free;
  }

  reset() { this.nodes.forEach((node, i) => { [node.x, node.y] = this.start[i]; }); this.held = null; this.check(); }

  draw(stage, step, art) {
    const speed = Math.min(1, step * 9);
    const { ring } = this;
    const thick = Math.max(6, ring * 0.19);
    for (const isTop of [false, true]) { // las libres, encima
      for (const rope of this.ropes) {
        if (rope.isFree !== isTop) continue;
        rope.gold += ((rope.isFree ? 1 : 0) - rope.gold) * speed;
        let [[x1, y1], [x2, y2]] = [this.place(rope.a), this.place(rope.b)];
        const far = Math.hypot(x2 - x1, y2 - y1);
        if (far < ring * 0.9) continue;
        const [ux, uy] = [(x2 - x1) / far, (y2 - y1) / far];
        const gap = ring * 0.4;
        [x1, y1, x2, y2] = [x1 + ux * gap, y1 + uy * gap, x2 - ux * gap, y2 - uy * gap];
        const turn = Math.atan2(uy, ux);
        stage.line(x1 + 1, y1 + 5, x2 + 1, y2 + 5, thick, '#0d0603', { alpha: 0.3 });
        stage.line(x1, y1, x2, y2, thick + 3, '#2b140a');
        stage.line(x1, y1, x2, y2, thick, motor.mix('#a33b26', '#dca63c', rope.gold));
        const dark = motor.mix('#5e1a10', '#8a5a14', rope.gold);
        const twist = thick * 1.05;
        const turns = Math.floor((far - 2 * gap) / twist);
        for (let k = 0; k <= turns; k++) stage.box(x1 + ux * (k + 0.2) * twist, y1 + uy * (k + 0.2) * twist, thick * 1.05, 1.8, 0.9, dark, { turn: turn + 1.05, alpha: 0.75 });
      }
    }
    for (const node of this.nodes) {
      const [x, y] = this.place(node);
      node.gold += ((node.isFree ? 1 : 0) - node.gold) * speed;
      node.big += ((node === this.held ? 1 : 0) - node.big) * Math.min(1, step * 14);
      const size = ring * (1 + node.big * 0.22);
      if (node.big > 0.05) stage.disc(x, y, size * 0.72, '#ffe08a', { alpha: node.big * 0.3 });
      stage.disc(x + 1, y + 4, size * 0.5, '#0d0603', { alpha: 0.4, ring: size * 0.17, soft: 5 });
      stage.sprite(art.pieces, x, y, size, size, { from: FAIR_PIECES.ring });
      if (node.gold > 0.02) stage.sprite(art.pieces, x, y, size, size, { from: FAIR_PIECES.gold, alpha: node.gold });
    }
  }
}

/** «Unir caminos». Una cuadrícula con dos puntos de cada color; en vertical se gira. Al pasar por encima de otro camino, ese se corta. */
class PathsBoard {
  constructor({ board: { w, h, pairs } }, table) {
    Object.assign(this, { table, w, h, pairs, paths: pairs.map(() => []), held: -1, joined: 0 });
    this.shine = pairs.map(() => 0);
  }

  static COLORS = ['#c9302c', '#2f6fd0', '#e6ae1f', '#3c9a48', '#8d4ec2', '#e8742a', '#1fa3a3', '#d85a9b'];

  layout({ x, y, width, height }) {
    this.isTall = Math.min(width / this.h, height / this.w) > Math.min(width / this.w, height / this.h);
    const [cols, rows] = this.isTall ? [this.h, this.w] : [this.w, this.h];
    this.size = Math.min((width - 14) / cols, (height - 14) / rows, 96);
    Object.assign(this, { cols, rows, left: x + (width - cols * this.size) / 2, top: y + (height - rows * this.size) / 2 });
  }
  /** Columna y fila de una casilla tal como se ve, y al revés. */
  spotOf(cell) {
    const [cx, cy] = [cell % this.w, Math.floor(cell / this.w)];
    const [col, row] = this.isTall ? [cy, cx] : [cx, cy];
    return [this.left + (col + 0.5) * this.size, this.top + (row + 0.5) * this.size];
  }
  cellAt({ x, y }) {
    const [col, row] = [Math.floor((x - this.left) / this.size), Math.floor((y - this.top) / this.size)];
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return -1;
    return this.isTall ? col * this.w + row : row * this.w + col;
  }
  isJoined(i) { const path = this.paths[i]; return path.length > 1 && this.pairs[i].includes(path[path.length - 1]); }

  down(spot) {
    const cell = this.cellAt(spot);
    if (cell < 0) return;
    const tip = this.pairs.findIndex((pair) => pair.includes(cell));
    if (tip >= 0) { // empieza de nuevo desde ese punto
      this.paths[tip] = [cell];
      this.held = tip;
    } else {
      this.held = this.paths.findIndex((path) => path.includes(cell));
      if (this.held < 0) return;
      this.paths[this.held].length = this.paths[this.held].indexOf(cell) + 1;
    }
    sound.knock(1100, 0.5, 0.04);
  }

  /** Lleva el camino a la casilla vecina. false si no se puede. */
  step(cell) {
    const i = this.held;
    const path = this.paths[i];
    const old = path.indexOf(cell);
    if (old >= 0) { path.length = old + 1; return true; } // retrocede
    if (this.isJoined(i) || this.pairs.some((pair, k) => k !== i && pair.includes(cell))) return false;
    this.paths.forEach((other, k) => { const at = k === i ? -1 : other.indexOf(cell); if (at >= 0) { other.length = at; sound.knock(420, 0.5, 0.05); } });
    path.push(cell);
    if (!this.isJoined(i)) { sound.knock(1700 + path.length * 40, 0.28, 0.025); return true; }
    const [x, y] = this.spotOf(cell);
    const [a, b] = this.spotOf(path[0]);
    const joined = this.paths.filter((_, k) => this.isJoined(k)).length;
    this.table.cheer([{ x, y }, { x: a, y: b }], joined, PathsBoard.COLORS[i]);
    if (joined === this.pairs.length) {
      this.held = -1;
      this.table.win({ paths: this.paths.map((one, k) => (one[0] === this.pairs[k][0] ? one : [...one].reverse())) });
    }
    return true;
  }

  move(spot) {
    for (let guard = 0; this.held >= 0 && guard < 40; guard++) {
      const path = this.paths[this.held];
      const last = path[path.length - 1];
      const [x, y] = this.spotOf(last);
      const [dx, dy] = [(spot.x - x) / this.size, (spot.y - y) / this.size];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.55) return;
      const [alongX, alongY] = this.isTall ? [this.w, 1] : [1, this.w]; // lo que cambia la casilla al ir a la derecha y hacia abajo
      const inX = (Math.floor((x - this.left) / this.size) + Math.sign(dx));
      const inY = (Math.floor((y - this.top) / this.size) + Math.sign(dy));
      const ways = [[Math.abs(dx), last + Math.sign(dx) * alongX, inX >= 0 && inX < this.cols], [Math.abs(dy), last + Math.sign(dy) * alongY, inY >= 0 && inY < this.rows]]
        .filter(([far, , isIn]) => far >= 0.55 && isIn).sort((a, b) => b[0] - a[0]);
      if (!ways.some(([, cell]) => this.step(cell))) return;
    }
  }
  up() { this.held = -1; }

  reset() { this.paths = this.pairs.map(() => []); this.held = -1; }

  draw(stage, step, art) {
    const { size, cols, rows, left, top } = this;
    const [midX, midY] = [left + cols * size / 2, top + rows * size / 2];
    stage.box(midX, midY + 5, cols * size + 14, rows * size + 14, 12, '#0d0603', { alpha: 0.45, soft: 10 });
    stage.box(midX, midY, cols * size + 14, rows * size + 14, 12, '#7a4c22');
    stage.box(midX, midY, cols * size + 6, rows * size + 6, 8, '#3f2612');
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) stage.box(left + (col + 0.5) * size, top + (row + 0.5) * size, size - 2, size - 2, 6, (row + col) % 2 ? '#e6cf9a' : '#efdcae');
    }
    this.paths.forEach((path, i) => {
      const color = PathsBoard.COLORS[i];
      this.shine[i] += ((this.isJoined(i) ? 1 : 0) - this.shine[i]) * Math.min(1, step * 6);
      if (path.length) path.forEach((cell) => { const [x, y] = this.spotOf(cell); stage.box(x, y, size - 2, size - 2, 6, color, { alpha: 0.2 + this.shine[i] * 0.12 }); });
      const runs = []; // tramos rectos
      path.map((cell) => this.spotOf(cell)).forEach((spot, k, list) => {
        if (!k) return;
        const run = runs[runs.length - 1];
        const way = spot[0] === list[k - 1][0] ? 'y' : 'x';
        if (run && run.way === way) run.to = spot; else runs.push({ way, from: list[k - 1], to: spot });
      });
      const wide = size * 0.36;
      runs.forEach(({ from, to }) => stage.line(...from, ...to, wide + 4, motor.mix(color, '#1a0d06', 0.72)));
      runs.forEach(({ from, to }) => stage.line(...from, ...to, wide, color));
      runs.forEach(({ from, to }) => stage.line(...from, ...to, wide * 0.28, motor.mix(color, '#fff6dc', 0.55), { alpha: 0.75 }));
      if (i === this.held && path.length) { const [x, y] = this.spotOf(path[path.length - 1]); stage.disc(x, y, size * 0.34, color); stage.disc(x, y, size * 0.52, '#fff6dc', { alpha: 0.35, ring: 3 }); }
    });
    this.pairs.forEach((pair, i) => pair.forEach((cell) => {
      const [x, y] = this.spotOf(cell);
      const wide = size * (0.9 + 0.05 * Math.sin(stage.time * 5) * this.shine[i]);
      if (this.shine[i] > 0.02) stage.disc(x, y, size * 0.5, '#ffd45e', { alpha: this.shine[i] * 0.7, soft: 8 });
      stage.sprite(art.pieces, x, y, wide, wide, { from: FAIR_PIECES.disc });
      stage.disc(x, y, size * 0.31, motor.mix(PathsBoard.COLORS[i], '#1a0d06', 0.5));
      stage.disc(x, y, size * 0.29, PathsBoard.COLORS[i]);
      stage.sprite(art.emblems, x, y, size * 0.4, size * 0.4, { from: [i * 96, 0, 96, 96] });
    }));
  }
}

/* ---------- La partida ---------- */
const mini = {
  BOARDS: { memory: MemoryBoard, ropes: RopesBoard, paths: PathsBoard },
  /** Prácticas: tableros pequeños, sin reloj y sin servidor. */
  PRACTICE: {
    memory: { deck: [0, 1, 1, 0] },
    ropes: { at: [[180, 110], [820, 110], [820, 450], [180, 450]], ropes: [[0, 2], [2, 1], [1, 3], [3, 0]] },
    paths: { w: 4, h: 3, pairs: [[0, 8], [1, 11]] }
  },
  PLACES: { memory: '', ropes: 'h', paths: 'plain' }, // paisaje de la cuenta atrás
  /** Un emblema por color, para quien no los distinga: estrella, cruz, media luna, rombo, trébol, corona, corazón y rayo; en 24 × 24. */
  EMBLEMS: ['M12 2l3 6.700 7.200.800-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z', 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',
    'M15.500 2.500a10 10 0 1 0 5.800 14A8.300 8.300 0 0 1 15.500 2.500z', 'M12 1.500L20.500 12 12 22.500 3.500 12z',
    'M12 2a4.600 4.600 0 0 1 4.300 6.300 4.600 4.600 0 1 1-2.700 7.400L15.500 22h-7l1.900-6.300a4.600 4.600 0 1 1-2.700-7.400A4.600 4.600 0 0 1 12 2z', 'M2 6l5.200 4.500L12 3l4.800 7.500L22 6l-2 13H4z',
    'M12 21.500C4 15.500 1.800 11.500 1.800 8.300a5.300 5.300 0 0 1 10.200-2 5.300 5.300 0 0 1 10.200 2c0 3.200-2.200 7.200-10.200 13.200z', 'M14.500 1.500L4 13.500h6.500L8.500 22.500 20 9.500h-7z'],
  stage: null,
  art: null,      // dibujos cargados: { pieces, cards, emblems }
  loading: null,
  board: null,
  run: null,      // { id, game, level, board, times, starts_in } de la partida en marcha; en una práctica, sin id
  game: '', level: 0, // lo último que se jugó
  isOn: false,    // se puede tocar
  from: 0,        // cuándo empezó a correr la vela
  tickId: 0,
  isBusy: false,
  awake: 0, // segundos que faltan por dibujar: sin toques ni chispas, el tablero queda quieto y no se vuelve a dibujar

  wake() { this.awake = 1.7; },

  load() {
    this.loading = this.loading || (async () => {
      const [pieces, cards] = await Promise.all(['piezas', 'cartas'].map((name) => motor.load(`juegos/${name}.webp?${FAIR_ART}`)));
      const stage = this.stage = this.stage || new motor.Stage($('miniCanvas'), { sharp: 3, most: 2.6e6 });
      stage.calm = () => this.awake <= 0 && !stage.parts.length;
      const sheet = Object.assign(document.createElement('canvas'), { width: 96 * this.EMBLEMS.length, height: 96 });
      const pen = sheet.getContext('2d');
      pen.fillStyle = '#fff6dc';
      this.EMBLEMS.forEach((path, i) => { pen.setTransform(3.6, 0, 0, 3.6, i * 96 + 4.8, 4.8); pen.fill(new Path2D(path)); });
      this.art = { pieces: stage.picture(pieces), cards: stage.picture(cards), emblems: stage.picture(sheet) };
      const send = (name) => (spot) => { this.wake(); if (this.isOn && this.board && this.board[name] && spot) this.board[name](spot); };
      stage.touch({
        down: (spot) => { sound.unlock(); send('down')(spot); },
        move: (spot, event, isDown) => { if (isDown) send('move')(spot); },
        up: () => { this.wake(); if (this.board && this.board.up) this.board.up(); },
        tap: send('tap')
      });
    })().catch((error) => { this.loading = null; throw error; });
    this.loading.catch(() => {}); // se avisa al jugar
    return this.loading;
  },

  /* ---- Entrar ---- */
  async play(game, level) {
    if (this.isBusy) return;
    this.isBusy = true;
    sound.unlock();
    let data = null;
    const art = this.load().then(() => true, () => false);
    try { data = await online.call('start_mini', { p_game: game, p_level: level }, 2); } catch (error) { toast(error.message === 'level_locked' ? t('miniLocked', { n: level - 1 }) : t('miniStartError')); }
    this.isBusy = false;
    if (!data || !['fair', 'mini'].includes(state.screen)) return;
    const run = { ...data, game, level };
    this.enter(run);
    const isHere = () => this.run === run && state.screen === 'mini';
    const [went, drawn] = await Promise.all([starter.run(data.starts_in, {
      place: this.PLACES[game], art: `juegos/${game}.webp?${FAIR_ART}`, kicker: `${fair.name(game)} · ${t('miniLevel', { n: level })}`,
      title: TEXT[state.lang].fairGames[game][1], note: t('miniNote', { time: fair.time(data.times[0]) })
    }, isHere), art]);
    if (!went || !isHere()) return;
    if (!drawn) { toast(t('miniStartError')); this.leave(); return; }
    this.begin();
  },

  /** Primera vez en un juego, o al pedir cómo se juega. */
  async practice(game) {
    sound.unlock();
    const run = { game, level: 1, board: this.PRACTICE[game] };
    this.enter(run);
    try { await this.load(); } catch { if (this.run === run) { toast(t('miniStartError')); this.leave(); } return; }
    if (this.run === run && state.screen === 'mini') this.isOn = true;
  },

  enter(run) {
    clearInterval(this.tickId);
    this.wake();
    Object.assign(this, { run, game: run.game, level: run.id ? run.level : 0, isOn: false, board: new this.BOARDS[run.game](run, this), size: '', from: 0 });
    if ($('miniDialog').open) { this.stays = true; $('miniDialog').close(); }
    showScreen('mini');
    this.drawTime();
    this.loading.then(() => { if (this.run === run && state.screen === 'mini') this.stage.start((step) => this.paint(step)); }, () => {});
    $('miniQuit').focus({ preventScroll: true });
  },

  begin() {
    const { times: [three, two, all] } = this.run;
    this.wake();
    this.from = performance.now();
    this.isOn = true;
    const wick = $('miniWick');
    if (wick.animate) wick.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: all * 1000, fill: 'forwards' });
    let shown = all + 1;
    let stars = 3;
    this.tickId = setInterval(() => {
      const gone = (performance.now() - this.from) / 1000;
      const left = Math.max(0, Math.ceil(all - gone));
      if (left !== shown) { shown = left; $('miniLeft').textContent = left; if (left <= 5 && left && this.isOn) sound.tick(left <= 3); }
      const now = gone <= three ? 3 : gone <= two ? 2 : 1;
      if (now !== stars) { stars = now; $('miniTime').dataset.stars = now; }
      if (gone >= all && this.isOn) this.lose();
    }, 100);
  },

  /* ---- Pantalla ---- */
  draw() {
    const { run } = this;
    if (!run) return;
    const isReal = Boolean(run.id);
    $('miniBox').dataset.game = run.game;
    $('miniTitle').textContent = isReal ? `${fair.name(run.game)} · ${t('miniLevel', { n: run.level })}` : t('fairLearn');
    $('miniTime').hidden = !isReal;
    $('miniHint').hidden = isReal;
    if (!isReal) $('miniHintText').textContent = t('learn' + run.game[0].toUpperCase() + run.game.slice(1));
    $('miniQuit').setAttribute('aria-label', t(isReal ? 'miniLeave' : 'miniSkip'));
    $('miniSkip').hidden = isReal;
    $('miniReset').hidden = run.game === 'memory' || !isReal;
    $('miniCanvas').setAttribute('aria-label', TEXT[state.lang].miniBoard[run.game]);
    this.size = '';
    this.wake();
  },

  /** La vela, con una marca donde se pierde cada estrella. */
  drawTime() {
    const { times } = this.run;
    if (!times) return;
    const [three, two, all] = times;
    $('miniWick').getAnimations().forEach((move) => move.cancel());
    $('miniTime').dataset.stars = 3;
    $('miniLeft').textContent = all;
    $('miniMark3').style.left = (1 - three / all) * 100 + '%';
    $('miniMark2').style.left = (1 - two / all) * 100 + '%';
  },

  paint(step) {
    this.awake -= step;
    const { stage, board } = this;
    const size = stage.width + 'x' + stage.height;
    if (size !== this.size) { // el tablero, debajo de la barra
      this.size = size;
      const box = $('miniCanvas').getBoundingClientRect();
      const spot = $('miniSpot').getBoundingClientRect();
      const [kx, ky] = [stage.width / box.width, stage.height / box.height];
      board.layout({ x: (spot.left - box.left) * kx, y: (spot.top - box.top) * ky, width: spot.width * kx, height: spot.height * ky });
    }
    board.draw(stage, step, this.art);
    stage.drawParts(step);
  },

  /** Chispas y una nota más aguda cada vez. */
  cheer(spots, n, color = '#ffd45e') {
    const note = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n, 11) - 1] / 12);
    sound.tone(note, { length: 0.22, volume: 0.2 });
    sound.tone(note * 1.5, { delay: 0.07, length: 0.3, volume: 0.14 });
    if (effects.still.matches) return;
    spots.forEach(({ x, y }) => this.stage.spray(x, y, { many: Math.max(4, Math.round(26 / spots.length)), color, speed: 150, fall: 160, life: 0.7, size: 9 }));
  },

  /* ---- Final ---- */
  win(proof) {
    const { run } = this;
    this.isOn = false;
    clearInterval(this.tickId);
    if (!run.id) {
      lessons.learn(run.game);
      sound.success();
      toast(t('learnDone'));
      setTimeout(() => { if (this.run === run && state.screen === 'mini') this.leave(); }, 1100);
      return;
    }
    $('miniWick').getAnimations().forEach((move) => move.pause());
    run.proof = proof;
    run.ms = Math.round(performance.now() - this.from);
    this.finish(run, 700);
  },

  async finish(run, wait) {
    const isHere = () => this.run === run && state.screen === 'mini';
    let [end, refused] = [null, false];
    const pause = new Promise((done) => { setTimeout(done, wait); });
    try { end = await online.call('finish_mini', { p_id: run.id, p_ms: run.ms, p_proof: run.proof }, 3); } catch (error) { refused = ['not_solved', 'too_late', 'game_not_found'].includes(error.message); }
    await pause;
    if (end) this.pay(run, end);
    if (!isHere()) return;
    if (end) { this.showEnd(run, end); return; }
    this.fill('', t('miniSaveError'), 0);
    if (refused) $('miniTale').textContent = t('miniRefused');
    $('miniNext').hidden = refused;
    $('miniNext').textContent = t('retry');
    $('miniNext').onclick = () => { this.stays = true; $('miniDialog').close(); toast(t('miniSaving')); this.finish(run, 0); };
    this.openDialog();
  },

  /** Apunta lo ganado sin volver a preguntar al servidor. */
  pay({ game, level }, end) {
    const { wallet } = online;
    if (wallet) {
      wallet.coins += end.coins;
      wallet.silver += end.silver;
      wallet.diamonds += end.diamonds;
      if (Number.isFinite(wallet.points)) wallet.points += end.points;
    }
    if (!fair.data) return;
    const old = fair.data.games[game];
    const best = Math.min(end.ms, old.best[level] || Infinity);
    fair.take({ ...fair.data, games: { ...fair.data.games, [game]: { open: Math.max(old.open, Math.min(level + 1, fair.data.levels)), stars: { ...old.stars, [level]: end.best }, best: { ...old.best, [level]: best } } } });
  },

  lose() {
    this.isOn = false;
    clearInterval(this.tickId);
    if (this.board.up) this.board.held = this.game === 'paths' ? -1 : null;
    sound.error();
    music.ending('derrota');
    this.fill(t('miniLost'), t('miniLostText'), 0);
    $('miniNext').hidden = true;
    this.openDialog();
  },

  /** Lo común de los avisos del final. */
  fill(title, tale, stars) {
    const { game, level } = this.run;
    $('miniSeal').src = `juegos/${game}.webp?${FAIR_ART}`;
    $('miniKicker').textContent = `${fair.name(game)} · ${t('miniLevel', { n: level })}`;
    $('miniEnd').textContent = title;
    $('miniEnd').hidden = !title;
    $('miniTale').textContent = tale;
    $('miniStars').replaceChildren(...story.starRow(stars).children);
    $('miniStars').setAttribute('aria-label', t('miniStars', { n: stars }));
    $('miniStars').hidden = !title;
    $('miniPrize').hidden = true;
    $('miniLines').replaceChildren();
    $('miniNext').hidden = false;
  },

  showEnd(run, end) {
    const { game, level, times } = run;
    const { wallet } = online;
    music.ending('victoria');
    if (end.stars === 3) celebrate(wallet && wallet.effect);
    this.fill(t(end.stars === 3 ? 'miniPerfect' : 'miniWon'), t('miniTime', { time: fair.time(end.ms / 1000) }) + (end.record ? ' ' + t('miniRecord') : ''), end.stars);
    const lines = [end.chest && t('miniChest', { game: fair.name(game) }), end.points && t('siegePoints', { n: end.points }),
      end.stars < 3 && t('miniFaster', { time: fair.time(times[2 - end.stars]), n: end.stars + 1 })].filter(Boolean);
    $('miniLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    const prizes = [['silver', end.silver], ['coins', end.coins], ['diamonds', end.diamonds]].filter(([, n]) => n);
    $('miniPrize').hidden = !prizes.length;
    $('miniPrize').replaceChildren(...prizes.map(([currency, n]) => money(currency, n)));
    const isLast = level >= fair.data.levels;
    $('miniNext').hidden = isLast;
    $('miniNext').textContent = t('miniNext');
    $('miniNext').onclick = () => this.play(game, level + 1);
    this.openDialog();
  },

  openDialog() {
    this.stays = false;
    $('miniAgain').onclick = () => this.play(this.run.game, this.run.level);
    $('miniDialog').showModal();
    ($('miniNext').hidden ? $('miniAgain') : $('miniNext')).focus();
  },

  /** A los niveles del juego. */
  leave() {
    const { game } = this.run;
    if (!this.run.id) lessons.learn(game); // saltar la práctica también cuenta
    this.rest();
    fair.show(game);
  },

  /** La flecha, y el botón de atrás del teléfono. */
  async quit() {
    const { run } = this;
    if (!run) return;
    if (run.id && this.from && this.isOn && (!await ask(t('miniQuit')) || this.run !== run || state.screen !== 'mini' || $('miniDialog').open)) return;
    this.leave();
  },

  /** Al salir de la pantalla, nada sigue en marcha. */
  rest() {
    clearInterval(this.tickId);
    if (this.stage) this.stage.stop();
    Object.assign(this, { run: null, isOn: false });
  },

  init() {
    document.addEventListener('visibilitychange', () => this.wake());
    $('miniQuit').addEventListener('click', () => this.quit());
    $('miniSkip').addEventListener('click', () => this.quit());
    $('miniReset').addEventListener('click', () => { if (this.isOn && this.board.reset) { this.wake(); this.board.reset(); sound.click(); } });
    $('miniDialog').addEventListener('close', () => { if (!this.stays && state.screen === 'mini' && this.run) this.leave(); });
  }
};
