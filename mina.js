/* «Mina de plata», una modalidad de Trivia: se paga por bajar 20 niveles de preguntas cada vez más difíciles. Entre uno y otro, el jugador sube con el
   pozo o arriesga por el siguiente; si no lo pasa, lo pierde todo. `mine` es la pantalla y `MineScene`, el túnel, que se dibuja con motor.js.
   Las preguntas, el pozo y los cobros están en el servidor (supabase/schema.sql); cada nivel se juega como un asalto (`siege`, en reinos.js).
   Se carga antes que script.js. */
'use strict';

const MINE_TEXT = {
  es: {
    mine: 'Mina de plata',
    mineCard: '20 niveles y un pozo que crece',
    mineCardBest: 'Récord: nivel {n}',
    mineCardPot: 'Te esperan {n} de plata',
    mineLoading: 'Encendiendo los faroles…',
    mineError: 'No se pudo entrar en la mina. Revisa tu conexión.',
    mineRule: 'Acierta 3 de 5 para pasar. En el 20, las 5.',
    mineLadder: 'Premio de cada nivel',
    mineRow: 'Nivel {n}: {prize} de plata; pozo, {pot}',
    mineRowDone: 'superado',
    mineRowNext: 'el siguiente',
    mineRowBest: 'tu récord',
    mineHello: '¡Bienvenido a la mina!',
    mineHelloText: 'Cada nivel que pases suma su premio al pozo. Sube con todo cuando quieras: si fallas un nivel, pierdes el pozo entero.',
    mineBack: '¿Otra bajada?',
    mineBackText: 'Tu récord es el nivel {n}. A ver si hoy llegas más hondo.',
    mineEnter: 'Bajar',
    mineHalf: 'Nivel {n} a medias',
    mineHalfText: 'La pregunta que tenías delante cuenta como fallo.',
    mineResume: 'Seguir',
    minePassed: '¡Nivel {n} superado!',
    mineRecord: '¡Nivel {n}, tu nuevo récord!',
    mineWaiting: 'El pozo te espera',
    mineChoice: 'Llevas {pot} de plata en el pozo. ¿Subes con todo o bajas a sumar {next} más?',
    mineLast: 'Llevas {pot} de plata. En el fondo hay {next} más, pero tienes que acertar las 5.',
    mineDown: 'Bajar al {n}',
    mineDownFor: '+{n} al pozo',
    mineUp: 'Subir',
    mineUpWith: 'con {n}',
    mineLost: 'La mina se derrumbó',
    mineLostText: 'Acertaste {n} de las {need} que hacían falta.',
    mineScroll: '+{n} por el Pergamino de la Plata',
    mineLeft: 'Saliste antes de terminar el nivel.',
    mineLostPot: 'Perdiste los {n} de plata del pozo.',
    mineOut: '¡Arriba con {n} de plata!',
    mineOutText: 'Llegaste al nivel {n}.',
    mineDone: '¡Llegaste al fondo!',
    mineDoneText: 'Nadie baja más hondo. {n} de plata para ti.',
    minePoints: '+{n} puntos',
    mineAgain: 'Bajar otra vez',
    mineOffline: 'No se pudo conectar. Inténtalo de nuevo.',
    mineLevel: 'Nivel {n} de la mina',
    mineStake: 'En juego: {n} de plata',
    mineFor: '+{n} de plata al pozo',
    mineNeed: 'Acierta {need} de {total}',
    mineNeedAll: 'Acierta las {total}',
    quitMine: '¿Salir de la mina? Pierdes este nivel y el pozo.',
    mineLearn: 'Cómo se juega',
    miner: 'Minero',
    tutMine1: 'Aquí se baja nivel a nivel. En cada uno hay 5 preguntas, cada vez más difíciles, y pasas con 3 aciertos.',
    tutMine2: 'Este es el premio de cada nivel. Todos se van sumando en tu pozo.',
    tutMine3: 'Entre nivel y nivel tú decides: subir y cobrar, o seguir bajando. ¡Si fallas, lo pierdes todo!',
    tutMenuMine: 'Nuevo: en Trivia se abrió la Mina de plata. Baja, llena la carreta y sube antes de que se derrumbe.'
  },
  en: {
    mine: 'Silver Mine',
    mineCard: '20 levels and a growing pot',
    mineCardBest: 'Record: level {n}',
    mineCardPot: '{n} silver waiting for you',
    mineLoading: 'Lighting the lanterns…',
    mineError: 'The mine could not be opened. Check your connection.',
    mineRule: 'Get 3 of 5 right to pass. On level 20, all 5.',
    mineLadder: 'Prize for each level',
    mineRow: 'Level {n}: {prize} silver; pot, {pot}',
    mineRowDone: 'passed',
    mineRowNext: 'next',
    mineRowBest: 'your record',
    mineHello: 'Welcome to the mine!',
    mineHelloText: 'Every level you pass adds its prize to the pot. Come up with all of it whenever you like: fail a level and you lose the whole pot.',
    mineBack: 'Going down again?',
    mineBackText: 'Your record is level {n}. Let’s see if you can go deeper today.',
    mineEnter: 'Go down',
    mineHalf: 'Level {n} unfinished',
    mineHalfText: 'The question you had in front of you counts as a miss.',
    mineResume: 'Carry on',
    minePassed: 'Level {n} passed!',
    mineRecord: 'Level {n}, your new record!',
    mineWaiting: 'Your pot is waiting',
    mineChoice: 'You have {pot} silver in the pot. Come up with all of it, or go down to add {next} more?',
    mineLast: 'You have {pot} silver. There are {next} more at the bottom, but you must get all 5 right.',
    mineDown: 'Down to {n}',
    mineDownFor: '+{n} to the pot',
    mineUp: 'Come up',
    mineUpWith: 'with {n}',
    mineLost: 'The mine caved in',
    mineLostText: 'You got {n} right and needed {need}.',
    mineScroll: '+{n} from the Scroll of Silver',
    mineLeft: 'You left before finishing the level.',
    mineLostPot: 'You lost the {n} silver in the pot.',
    mineOut: 'Up with {n} silver!',
    mineOutText: 'You reached level {n}.',
    mineDone: 'You reached the bottom!',
    mineDoneText: 'Nobody goes deeper. {n} silver for you.',
    minePoints: '+{n} points',
    mineAgain: 'Go down again',
    mineOffline: 'Could not connect. Please try again.',
    mineLevel: 'Mine level {n}',
    mineStake: 'At stake: {n} silver',
    mineFor: '+{n} silver to the pot',
    mineNeed: 'Get {need} of {total} right',
    mineNeedAll: 'Get all {total} right',
    quitMine: 'Leave the mine? You lose this level and the pot.',
    mineLearn: 'How to play',
    miner: 'Miner',
    tutMine1: 'Here you go down level by level. Each one has 5 questions, harder every time, and you pass with 3 right.',
    tutMine2: 'This is the prize for each level. They all add up in your pot.',
    tutMine3: 'Between levels you choose: come up and collect, or keep going down. Fail and you lose it all!',
    tutMenuMine: 'New: the Silver Mine has opened in Trivia. Go down, fill the cart and come up before it caves in.'
  }
};

const MINE_ART = 'v=1';

/** El túnel: el minero, la carreta con lo que lleva el pozo y los faroles. Las medidas del fondo y de las piezas van en píxeles de su imagen. */
class MineScene {
  static BACK = [2560, 1440];
  static LAMPS = [[290, 405], [2262, 400]];
  static VEINS = [[340, 700], [420, 590], [745, 905], [1830, 640], [2250, 600], [255, 1060], [1880, 560], [690, 790]];
  static HOLE = [1270, 640];
  /** Dónde está cada pieza en piezas.webp. */
  static PIECES = { empty: [5, 6, 673, 499], some: [714, 5, 620, 502], full: [1424, 5, 566, 502], chest: [50, 517, 582, 502], sack: [800, 1029, 447, 502],
    miner: [1501, 1029, 412, 502], glad: [112, 1541, 458, 502], sad: [812, 1541, 424, 502], fall: [1370, 1554, 673, 475] };

  constructor(stage, back, pieces) {
    Object.assign(this, { stage, back, pieces, mood: 'miner', load: 'empty', bits: [], shake: 0, spot: null, pile: { rise: 1 }, away: { far: 0 } });
    this.motes = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), size: 1 + Math.random() * 1.8, pace: 0.4 + Math.random(), late: Math.random() * 9 }));
  }

  /** mood: 'miner', 'glad' o 'sad'; load: lo que hay a su lado. */
  set(mood, load) {
    Object.assign(this, { mood, load, bits: [], shake: 0, pile: { rise: 1 }, away: { far: 0 } });
    this.stage.parts.length = 0;
  }

  place(x, y, wide, high) { this.spot = { x, y, wide, high }; }

  /** Tamaños según el hueco: el minero a la izquierda y la carreta a la derecha, sobre los raíles. */
  get sizes() {
    const { x, y, wide, high } = this.spot;
    const tall = Math.min(high, wide / 2.05, 330);
    const middle = x + wide / 2;
    return { tall, floor: y + high - 3, miner: middle - tall * 0.56, cart: middle + tall * 0.42 };
  }

  /** Plata que cae en la carreta. */
  fill(many) {
    const { tall, floor, cart } = this.sizes;
    for (let i = 0; i < many; i++) {
      this.bits.push({ coin: true, x: cart + (Math.random() - 0.5) * tall * 0.55, y: -20 - i * tall * 0.13, vx: 0, vy: tall * 0.6, end: floor - tall * 0.6, turn: Math.random() * 6, size: tall * 0.045 });
    }
  }

  /** Monedas que saltan del saco o del cofre. */
  burst(many) {
    const { tall, floor, cart } = this.sizes;
    for (let i = 0; i < many; i++) {
      this.bits.push({ coin: true, x: cart, y: floor - tall * 0.62, vx: (Math.random() - 0.5) * tall * 1.8, vy: -tall * (1.1 + Math.random()), end: floor, turn: Math.random() * 6, size: tall * 0.042, late: i * 0.03 });
    }
  }

  /** El derrumbe: tiembla todo y caen piedras. */
  collapse() {
    const { tall, floor, cart } = this.sizes;
    this.shake = 0.9;
    this.pile = { rise: 0 };
    this.stage.go(this.pile, { rise: 1 }, 0.45, { how: 'out', late: 0.35 });
    for (let i = 0; i < 16; i++) this.bits.push({ x: cart + (Math.random() - 0.5) * tall * 1.5, y: -30 - Math.random() * tall, vx: 0, vy: tall * 0.8, end: floor, turn: Math.random() * 6, size: tall * (0.03 + Math.random() * 0.05), late: Math.random() * 0.5 });
    const puff = (part, x, y, size, turn, alpha) => this.stage.disc(x, y, size / 2, '#b9a48e', { alpha: alpha * 0.3, soft: size * 0.7 });
    this.stage.spray(cart, floor - tall * 0.12, { many: 22, speed: tall * 1.5, angle: -Math.PI / 2, open: 3, drag: 1.6, life: 1.6, size: tall * 0.26, grow: 2.2, late: 0.4, draw: puff });
  }

  /** Bajan por el túnel hasta que no se ven. */
  dive() { return this.stage.go(this.away, { far: 1 }, 0.75, { how: 'in' }); }
  rise() { return this.stage.go(this.away, { far: 0 }, 0.4, { how: 'out' }); }

  piece(name, x, floor, high, look) {
    const from = MineScene.PIECES[name];
    this.stage.sprite(this.pieces, x, floor - high / 2, high * from[2] / from[3], high, { from, ...look });
  }

  coin({ x, y, turn, size }) {
    const { stage } = this;
    const thin = Math.max(0.18, Math.abs(Math.cos(turn)));
    stage.oval(x, y, size * 1.18 * thin + 1, size * 1.18 + 1, '#2a1c14');
    stage.oval(x, y, size * thin, size, '#a9b3bc');
    stage.oval(x, y, size * 0.68 * thin, size * 0.68, '#eef3f6');
  }

  paint(step) {
    const { stage, away: { far } } = this;
    const { width, height, time } = stage;
    const [bw, bh] = MineScene.BACK;
    const zoom = Math.max(width / bw, height / bh);
    // En vertical, el túnel queda en el centro; el suelo, siempre a la vista
    const [left, top] = [(width - bw * zoom) / 2, height - bh * zoom];
    const at = ([x, y]) => [left + x * zoom, top + y * zoom];
    stage.save();
    if (this.shake > 0) {
      this.shake -= step;
      const force = 9 * Math.max(0, this.shake);
      stage.translate(Math.sin(time * 71) * force, Math.cos(time * 57) * force);
    }
    const [hx, hy] = at(MineScene.HOLE);
    if (far) { stage.translate(hx, hy); stage.grow(1 + far * 1.1); stage.translate(-hx, -hy); }
    stage.sprite(this.back, left + bw * zoom / 2, top + bh * zoom / 2, bw * zoom + (this.shake > 0 ? 24 : 0), bh * zoom + (this.shake > 0 ? 24 : 0));
    MineScene.LAMPS.forEach((lamp, i) => { // la llama tiembla
      const [x, y] = at(lamp);
      const flame = 0.8 + 0.12 * Math.sin(time * 7.3 + i * 2) + 0.08 * Math.sin(time * 17.1 + i * 5);
      stage.glow(x, y, 330 * zoom * flame, '#ff9d3c', 0.2 * flame);
      stage.glow(x, y, 120 * zoom, '#ffd78a', 0.3 * flame);
    });
    MineScene.VEINS.forEach((vein, i) => { // destellos en la plata
      const light = Math.max(0, Math.sin(time * 0.9 + i * 2.4)) ** 14;
      if (light < 0.03) return;
      const [x, y] = at(vein);
      const long = 34 * zoom * light + 3;
      stage.glow(x, y, long * 1.2, '#dcecff', 0.6 * light);
      stage.line(x - long, y, x + long, y, 1.3, '#ffffff', { alpha: light, add: 1 });
      stage.line(x, y - long, x, y + long, 1.3, '#ffffff', { alpha: light, add: 1 });
    });
    this.motes.forEach(({ x, y, size, pace, late }) => {
      const drift = (y - time * 0.012 * pace) % 1;
      stage.disc((x + Math.sin(time * 0.3 * pace + late) * 0.02) * width, (drift < 0 ? drift + 1 : drift) * height, size, '#ffd9a0', { alpha: 0.12 + 0.14 * Math.sin(time * pace + late) ** 2, soft: size, add: 1 });
    });
    if (this.spot) this.people(step, far, hx, hy);
    stage.restore();
    if (far) stage.box(width / 2, height / 2, width + 4, height + 4, 0, '#0b0705', { alpha: Math.min(1, far * 1.15) });
  }

  people(step, far, hx, hy) {
    const { stage, mood, load } = this;
    const { time } = stage;
    const { tall, floor, miner, cart } = this.sizes;
    const isFall = load === 'fall';
    stage.save();
    if (far) { // se van hacia el fondo
      const x = miner + (cart - miner) / 2;
      stage.translate((hx - x) * far, (hy - floor) * far * 0.8);
      stage.translate(x, floor); stage.grow(1 - far * 0.72); stage.translate(-x, -floor);
    }
    const jump = mood === 'glad' ? Math.abs(Math.sin(time * 4.2)) : 0;
    stage.oval(miner, floor - tall * 0.02, tall * (0.32 - jump * 0.08), tall * 0.05, '#000', { alpha: 0.34, soft: 8 });
    stage.oval(cart, floor - tall * 0.05, tall * 0.52, tall * 0.07, '#000', { alpha: 0.34, soft: 10 });
    const bump = far ? Math.sin(time * 40) * tall * 0.008 : 0;
    const high = tall * { empty: 0.8, some: 0.84, full: 0.88, chest: 0.86, sack: 0.8, fall: 0.86 }[load];
    if (isFall) this.piece('fall', cart, floor + (1 - this.pile.rise) * tall * 0.25, high, { alpha: this.pile.rise });
    else this.piece(load, cart, floor + bump, high);
    // Respira; al celebrar, salta y se aplasta al caer
    const breath = mood === 'glad' ? 1 + 0.05 * (jump - 0.5) : 1 + Math.sin(time * (mood === 'sad' ? 1.5 : 2.3)) * 0.012;
    const lift = jump * tall * 0.08;
    stage.save();
    stage.translate(miner, floor - lift);
    stage.turn(mood === 'miner' ? Math.sin(time * 1.15) * 0.018 : 0);
    stage.grow(2 - breath, breath);
    this.piece(mood, 0, 0, tall * { miner: 1, sad: 0.94, glad: 0.92 }[mood]);
    if (mood === 'miner') stage.glow(tall * 0.31, -tall * 0.45, tall * (0.34 + 0.02 * Math.sin(time * 9)), '#ffb14a', 0.3);
    stage.restore();
    this.bits = this.bits.filter((bit) => {
      if (bit.late > 0) { bit.late -= step; return true; }
      bit.vy += tall * 5.5 * step;
      bit.x += bit.vx * step;
      bit.y += bit.vy * step;
      bit.turn += step * 9;
      if (bit.y > bit.end && bit.vy > 0) {
        if (bit.coin && !bit.vx) { stage.spray(bit.x, bit.end, { many: 4, color: '#e6f2ff', speed: tall * 0.5, angle: -Math.PI / 2, open: 2, life: 0.4, size: 4 }); return false; }
        if (bit.bounced) return false;
        Object.assign(bit, { bounced: true, vy: -bit.vy * 0.35, y: bit.end });
      }
      if (bit.coin) this.coin(bit);
      else {
        stage.save();
        stage.translate(bit.x, bit.y);
        stage.turn(bit.turn * 0.4);
        stage.box(0, 0, bit.size * 2.2, bit.size * 1.8, bit.size * 0.5, '#1d1512');
        stage.box(0, 0, bit.size * 2.2 - 3, bit.size * 1.8 - 3, bit.size * 0.42, '#7d7873');
        stage.box(-bit.size * 0.2, -bit.size * 0.3, bit.size * 1.1, bit.size * 0.7, bit.size * 0.3, '#a39d96');
        stage.restore();
      }
      return true;
    });
    stage.drawParts(step);
    stage.restore();
  }
}

const mine = {
  owner: '',      // de quién es lo guardado
  data: null,     // última respuesta de get_mine: { price, pots, best, run: null o { level, halfway } }
  over: null,     // cómo acabó lo último: { kind: 'pass', 'lost', 'out' o 'done', … }
  failed: false,
  isBusy: false,  // esperando al servidor: no se puede salir ni volver a tocar
  scene: null,
  loading: null,
  shown: '',      // lo que se ve en el túnel

  /** Plata del pozo al superar un nivel: la suma de los premios hasta ahí. */
  pot(level) { return level ? this.data.pots[level - 1] : 0; },
  /** Lo que suma cada nivel. */
  prize(level) { return this.pot(level) - this.pot(level - 1); },
  number(n) { return Number(n).toLocaleString(state.lang); },

  async open() {
    if (!await readyName()) return;
    if (this.owner !== online.user.id) this.data = null; // entró otra cuenta
    this.owner = online.user.id;
    this.over = null;
    this.enter();
    $('mineHead').focus({ preventScroll: true });
    await this.load();
    if (state.screen === 'mine' && this.data) lessons.teach('mine', () => this.tour(), () => state.screen !== 'mine');
  },

  async load() {
    this.failed = false;
    try { this.take(await online.call('get_mine', {}, 1)); } catch { this.failed = !this.data; }
    if (state.screen === 'mine') render();
  },

  take(data) {
    this.data = data;
    this.note();
  },

  /** Para el cuadro de Trivia, sin volver a preguntar. */
  note() {
    const { best, run } = this.data;
    online.mine = { best, pot: run && run.level ? this.pot(run.level) : null };
  },

  /** Botón del menú de Trivia. */
  drawCard() {
    const { best = 0, pot = null } = (online.user && online.mine) || {};
    $('mineHint').textContent = pot ? t('mineCardPot', { n: this.number(pot) }) : best ? t('mineCardBest', { n: best }) : t('mineCard');
    $('mineOpen').classList.toggle('is-waiting', Boolean(pot));
  },

  /* ---- El túnel ---- */
  art() {
    if (!motor.works) return Promise.reject(new Error('webgl'));
    this.loading = this.loading || (async () => {
      const [back, pieces] = await Promise.all(['fondo', 'piezas'].map((name) => motor.load(`mina/${name}.webp?${MINE_ART}`)));
      const stage = new motor.Stage($('mineCanvas'), { sharp: 3, most: 2.8e6, alpha: false });
      const still = window.matchMedia('(prefers-reduced-motion: reduce)');
      stage.calm = () => still.matches && !this.isFresh;
      this.scene = new MineScene(stage, stage.picture(back), stage.picture(pieces, { mips: true }));
    })().catch((error) => { this.loading = null; throw error; });
    return this.loading;
  },

  enter() {
    clearChallenge();
    this.shown = '';
    showScreen('mine');
    this.art().then(() => {
      if (state.screen !== 'mine') return;
      this.look();
      this.scene.stage.start((step) => this.paint(step));
    }, () => $('mineBox').classList.add('is-flat')); // sin motor gráfico, el fondo quieto
  },

  paint(step) {
    const { scene } = this;
    const { stage } = scene;
    if (state.screen !== 'mine') { stage.stop(); return; }
    this.isFresh = false;
    const [box, spot] = [$('mineBox'), $('mineSpot')];
    const size = [stage.width, stage.height, spot.offsetLeft, spot.offsetTop, spot.offsetWidth, spot.offsetHeight].join();
    if (size !== this.size) {
      this.size = size;
      const [kx, ky] = [stage.width / box.clientWidth, stage.height / box.clientHeight];
      scene.place(spot.offsetLeft * kx, spot.offsetTop * ky, spot.offsetWidth * kx, spot.offsetHeight * ky);
      if (this.late) { this.late(); this.late = null; }
    }
    scene.paint(step);
  },

  /** Pone el túnel según cómo va la bajada. */
  look() {
    const { scene, data, over } = this;
    if (!scene || !data) return;
    const level = over && over.kind !== 'pass' ? 0 : data.run ? data.run.level : 0;
    const kind = over ? over.kind : '';
    const load = kind === 'lost' ? 'fall' : kind === 'done' ? 'chest' : kind === 'out' ? 'sack' : level >= 10 ? 'full' : level ? 'some' : 'empty';
    const mood = kind === 'lost' ? 'sad' : kind ? 'glad' : 'miner';
    const key = [kind, load, mood, level].join();
    if (key === this.shown) return;
    this.shown = key;
    this.isFresh = true;
    scene.set(mood, load);
    const act = () => (kind === 'lost' ? scene.collapse() : kind === 'pass' ? scene.fill(7 + Math.round(level * 0.8)) : kind ? scene.burst(kind === 'done' ? 60 : 24) : null);
    if (scene.spot) act(); else this.late = act; // todavía no se sabe dónde cae cada cosa
  },

  /* ---- La pantalla ---- */
  draw() {
    const { data, over, failed, isBusy } = this;
    const { wallet } = online;
    $('mineWallet').hidden = !wallet;
    if (wallet) $('mineWallet').replaceChildren(money('silver', wallet.silver));
    $('mineSide').hidden = !data;
    $('mineRetry').hidden = !failed;
    $('mineDown').hidden = !data;
    const run = data && data.run;
    const hasPot = Boolean(run && run.level && !run.halfway);
    $('mineUp').hidden = !hasPot;
    if (!data) {
      $('mineTitle').textContent = t('mine');
      $('mineText').textContent = t(failed ? 'mineError' : 'mineLoading');
      $('mineLines').hidden = true;
      return;
    }
    const [title, text, lines = []] = this.words();
    $('mineTitle').textContent = title;
    $('mineText').textContent = text;
    $('mineLines').hidden = !lines.length;
    $('mineLines').textContent = lines.join(' · ');
    const small = (content) => { const el = document.createElement('small'); el.append(content); return el; };
    const next = run ? run.level + 1 : 1;
    const label = !run ? t(over ? 'mineAgain' : 'mineEnter') : run.halfway || !run.level ? t('mineResume') : t('mineDown', { n: next });
    $('mineDown').replaceChildren(label, small(!run ? money('silver', data.price) : t('mineDownFor', { n: this.number(this.prize(next)) })));
    $('mineDown').classList.toggle('short', !run && Boolean(wallet) && wallet.silver < data.price);
    $('mineUp').replaceChildren(t('mineUp'), small(t('mineUpWith', { n: this.number(this.pot(run ? run.level : 0)) })));
    $('mineDown').disabled = $('mineUp').disabled = isBusy;
    this.drawLadder();
    this.look();
  },

  /** Lo que dice el minero: [título, texto, detalles]. */
  words() {
    const { data: { run, best }, over } = this;
    const say = (n) => this.number(n);
    if (over && over.kind === 'lost') return [t('mineLost'), over.need ? t('mineLostText', { n: over.hits, need: over.need }) : t('mineLeft'), [over.lost && t('mineLostPot', { n: say(over.lost) }), over.points && t('minePoints', { n: say(over.points) })].filter(Boolean)];
    if (over && over.kind === 'out') return [t('mineOut', { n: say(over.silver) }), t('mineOutText', { n: over.level }), [over.extra && t('mineScroll', { n: say(over.extra) }), t('minePoints', { n: say(over.points) })].filter(Boolean)];
    if (over && over.kind === 'done') return [t('mineDone'), t('mineDoneText', { n: say(over.silver) }), [over.extra && t('mineScroll', { n: say(over.extra) }), t('minePoints', { n: say(over.points) })].filter(Boolean)];
    if (run && (run.halfway || !run.level)) return [t('mineHalf', { n: run.level + 1 }), run.halfway ? t('mineHalfText') : ''];
    if (run) {
      const isLast = run.level + 1 === this.data.pots.length;
      return [over ? t(over.record ? 'mineRecord' : 'minePassed', { n: run.level }) : t('mineWaiting'), t(isLast ? 'mineLast' : 'mineChoice', { pot: say(this.pot(run.level)), next: say(this.prize(run.level + 1)) })];
    }
    return best ? [t('mineBack'), t('mineBackText', { n: best })] : [t('mineHello'), t('mineHelloText')];
  },

  drawLadder() {
    const { data: { pots, run, best }, over } = this;
    const level = run ? run.level : over && over.kind !== 'lost' ? over.level : 0;
    $('mineLadder').replaceChildren(...pots.map((pot, i) => {
      const n = i + 1;
      const row = document.createElement('li');
      const isNext = Boolean(run) && n === level + 1;
      row.className = [n < level && 'is-done', n === level && 'is-pot', isNext && 'is-next', n === best && 'is-best'].filter(Boolean).join(' ');
      row.setAttribute('aria-label', [t('mineRow', { n, prize: this.number(this.prize(n)), pot: this.number(pot) }), n <= level && t('mineRowDone'), isNext && t('mineRowNext'), n === best && t('mineRowBest')].filter(Boolean).join(', '));
      row.append(Object.assign(document.createElement('b'), { textContent: n }), Object.assign(document.createElement('span'), { textContent: '+' + this.number(this.prize(n)) }), symbol('silver'));
      return row;
    }));
  },

  /* ---- Bajar y subir ---- */
  async down() {
    const { data, isBusy } = this;
    if (isBusy || !data || state.phase === 'loading') return;
    const isNew = !data.run;
    sound.unlock();
    if (isNew && online.wallet && online.wallet.silver < data.price) { toast(t('not_enough')); return; }
    this.isBusy = true;
    render();
    this.rumble();
    const dive = this.scene && this.scene.spot ? Promise.race([this.scene.dive(), new Promise((done) => { setTimeout(done, 900); })]) : null; // con la pestaña oculta, el motor no avanza
    let got = null;
    try { got = await online.call('dig_mine', { p_enter: isNew }, 2); } catch (error) { toast(t(['not_enough', 'rate_limit'].includes(error.message) ? error.message : 'mineOffline')); }
    if (got && !got.end) await dive;
    this.isBusy = false;
    if (state.screen !== 'mine') return;
    if (!got) {
      if (this.scene) this.scene.rise();
      this.load();
      return;
    }
    if (online.wallet && Number.isFinite(got.silver)) online.wallet.silver = got.silver;
    if (got.end) { this.settle({ hits: got.score, need: 3 }, got.end); this.shown = ''; render(); return; }
    data.run = { level: got.at - 1, halfway: true };
    this.over = null;
    siege.enter(got, { kind: 'mine', level: got.at, need: got.need, total: got.total });
  },

  async up() {
    const { data } = this;
    if (this.isBusy || !data || !data.run) return;
    this.isBusy = true;
    sound.unlock();
    render();
    let end = null;
    try { end = await online.call('leave_mine', {}, 2); } catch { toast(t('mineOffline')); }
    this.isBusy = false;
    if (!end) { this.load(); return; }
    this.settle({}, { ...end, won: true, isOut: true });
    if (state.screen === 'mine') render();
  },

  /** Apunta cómo acabó un nivel o la bajada. */
  settle({ hits = 0, need = 0 }, end) {
    const { data } = this;
    const { wallet } = online;
    const kind = !end.won ? 'lost' : end.isOut ? 'out' : end.done ? 'done' : 'pass';
    this.over = { ...end, kind, hits, need };
    data.best = Math.max(data.best, end.level || 0);
    data.run = kind === 'pass' ? { level: end.level, halfway: false } : null;
    this.note();
    missions.dirty = true;
    if (wallet && kind !== 'pass') {
      wallet.silver += end.silver || 0;
      if (Number.isFinite(wallet.points)) wallet.points += end.points || 0;
    }
    if (kind === 'pass') { sound.success(); this.clink(6); return; }
    music.ending(kind === 'lost' ? 'derrota' : 'victoria');
    if (kind === 'lost') this.rumble(1.6); else this.clink(kind === 'done' ? 14 : 8);
    if (kind === 'done') celebrate(wallet && wallet.effect);
  },

  /** La plata al caer. */
  clink(many) { for (let i = 0; i < many; i++) sound.tone(1900 + (i * 397) % 900, { type: 'sine', delay: 0.35 + i * 0.075, length: 0.16, volume: 0.07 }); },
  rumble(force = 1) {
    sound.tone(74, { length: 0.9 * force, volume: 0.4 * force, slideTo: 38 });
    sound.knock(240, force, 0.4 * force);
  },

  /* ---- Lo que pide la partida ---- */
  headline({ level }) {
    const pot = this.pot(level - 1);
    return t('mineLevel', { n: level }) + ' · ' + (pot ? t('mineStake', { n: this.number(pot) }) : t('mineFor', { n: this.number(this.prize(level)) }));
  },

  ready({ level, need, total }) {
    return { scene: 's', art: figureUrl('miner'), big: figureUrl('grande/miner'), life: 'miner', kicker: t('mine'), title: t('miniLevel', { n: level }),
      note: t(need === total ? 'mineNeedAll' : 'mineNeed', { need, total }) + ' · ' + t('mineFor', { n: this.number(this.prize(level)) }) };
  },

  finish(info, end, hits) {
    if (end) this.settle({ ...info, hits }, end);
    siege.close();
  },

  /** Al acabar un nivel, o al dejarlo a medias. */
  async back() {
    const { data, over } = this;
    missions.dirty = true;
    this.enter();
    if (over || !data) return;
    const { run } = data;
    await this.load(); // lo dejó: a ver qué dice el servidor
    if (run && this.data && !this.data.run && !this.over) {
      this.over = { kind: 'lost', lost: this.pot(run.level), hits: 0, need: 0, points: 0 };
      this.rumble(1.6);
      if (state.screen === 'mine') render();
    }
  },

  /** Botón de atrás: vuelve al menú de Trivia. */
  leave() {
    if (this.isBusy) return;
    this.over = null;
    if (this.scene) this.scene.stage.stop();
    menu.set('trivia');
    showScreen('home');
    stage.top();
    $('mineOpen').focus({ preventScroll: true });
  },

  async tour() {
    lessons.learn('mine');
    const gone = coach.begin(() => state.screen !== 'mine');
    await null;
    await coach.say('tutMine1', '#mineDown');
    if (gone()) return;
    await coach.say('tutMine2', '#mineLadder');
    if (gone()) return;
    await coach.say('tutMine3', '#mineSide', { next: 'tutMenuGo', last: true });
  },

  init() {
    $('mineOpen').addEventListener('click', () => this.open());
    $('mineRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('mineHome').addEventListener('click', () => this.leave());
    $('mineLearn').addEventListener('click', () => { if (this.data && !this.isBusy) this.tour(); });
    $('mineDown').addEventListener('click', () => this.down());
    $('mineUp').addEventListener('click', () => this.up());
  }
};
