/* Los doce gladiadores que salen uno cada mes: cuándo actúa la habilidad de cada uno (TALENTS) y cómo se ve en la Arena. Mientras cargan, les flota
   alrededor lo suyo (`halo`); las activas tienen su lanzamiento (`cast_…`) y las continuas acompañan al golpe (`bless_…`). Los dibujos están en
   arena/meses.webp. También está aquí `topics`, la ventana para elegir el tema de la pregunta de Baltasar.
   Las reglas las lleva el servidor (supabase/schema.sql) y los textos, habilidades.js. Se carga después de habilidades.js y antes que script.js. */
'use strict';

/** Trozos de arena/meses.webp: x, y, ancho y alto. */
const MONTH_PIECES = {
  star: [4, 4, 230, 230], crown: [240, 4, 230, 202], clover: [476, 4, 206, 230], shoe: [688, 4, 137, 143], mask: [4, 240, 230, 185], ballr: [240, 240, 143, 143], ballg: [389, 240, 143, 143],
  bally: [538, 240, 143, 143], log: [687, 240, 230, 144], wheat: [4, 431, 115, 230], heart: [125, 431, 230, 218], arrowheart: [361, 431, 230, 170], rose: [597, 431, 230, 224],
  petal: [833, 431, 97, 143], leaf: [4, 667, 143, 136], sun: [153, 667, 230, 208], banner: [389, 667, 181, 230], grapes: [576, 667, 175, 230], pumpkin: [757, 667, 230, 223],
  ghost: [4, 903, 230, 226], ghost2: [240, 903, 216, 230], skull: [462, 903, 230, 228], marigold: [698, 903, 143, 143], gift: [4, 1139, 230, 228], coal: [240, 1139, 230, 207], flake: [476, 1139, 127, 143]
};

/** float: lo que le flota alrededor. */
Object.entries({
  magus: { uses: 1, seconds: 1.5, told: true, color: '#ffd24a', float: ['star', 'crown', 'star'] },
  clover: { seconds: 1.5, color: '#7fe05a', float: ['clover', 'shoe', 'clover'] },
  harlequin: { seconds: 1.5, color: '#ffb84a', float: ['ballr', 'ballg', 'bally'] },
  ember: { seconds: 1.5, color: '#ff7a2a', float: [] },
  harvest: { seconds: 1.5, color: '#ffd75a', float: ['wheat', 'wheat', 'wheat'] },
  lantern: { seconds: 1.5, told: true, color: '#7ff0e2', float: ['ghost2', 'pumpkin', 'ghost'] },
  valentine: { passive: true, when: 'all', color: '#ff6e86', float: ['heart', 'heart', 'heart'] },
  bloom: { passive: true, when: 'all', color: '#ff9cc4', float: ['rose', 'petal', 'rose'] },
  banner: { passive: true, when: 'last', color: '#ffc94a', float: ['sun'] },
  vine: { passive: true, when: 'last', color: '#b47aff', float: ['grapes', 'leaf', 'grapes'] },
  skull: { passive: true, byHand: true, when: 'strike', color: '#ff9d3a', float: ['marigold', 'skull', 'marigold'] },
  frost: { passive: true, when: 'strike', color: '#9fdcff', float: ['flake', 'gift', 'flake'] }
}).forEach(([id, talent]) => { TALENTS[id] = { ...talent, hold: TALENTS[FIGHTERS[id].look || id].hold }; });

Object.assign(ArenaScene.prototype, {
  /** Los dibujos de los meses solo se piden si pelea uno de ellos. */
  month(name, x, y, high, look) {
    if (this.monthly === null) {
      this.monthly = 'loading';
      motor.load('arena/meses.webp?v=1').then((image) => { this.monthly = this.stage.picture(image, { mips: true }); }, () => { this.monthly = null; });
    }
    if (!this.monthly || this.monthly === 'loading') return;
    const from = MONTH_PIECES[name];
    this.stage.sprite(this.monthly, x, y, high * from[2] / from[3], high, { from, ...look });
  },

  /** Lluvia de piezas desde un punto. */
  shower(names, x, y, how) {
    const list = [names].flat();
    list.forEach((name) => {
      const draw = (part, px, py, size, turn, alpha) => this.month(name, px, py, size * 2, { turn, alpha });
      this.stage.spray(x, y, { add: 0, grow: 0.8, spin: 5, ...how, many: Math.ceil((how.many || 12) / list.length), draw });
    });
  },

  /** Una pieza grande que aparece, se queda y se va. at(k): cuánto se mueve, en tamaños de un gladiador. */
  vision(name, x, y, high, { life = 0.9, at = () => [0, 0], turn = () => 0, back = false, flip = false } = {}) {
    this.act(life, (k) => {
      const pop = Math.min(1, k / 0.18);
      const size = high * (1 - (1 - pop) ** 3) * (1 + 0.12 * Math.sin(Math.min(1, k / 0.3) * Math.PI));
      const [dx, dy] = at(k);
      const alpha = Math.min(1, (1 - k) * 4);
      this.stage.glow(x + dx * this.tall, y + dy * this.tall, high * 0.85, '#fff0b8', 0.3 * alpha);
      this.month(name, x + dx * this.tall, y + dy * this.tall, size, { alpha, turn: turn(k), flip });
    }, back);
  },

  /** Lo que les gira alrededor: las piezas pasan por detrás y por delante. */
  halo(f, step, isBack) {
    if (f.level < 0.05 || f.pose === 'fallen') return;
    const { stage, tall, floor } = this;
    const { color, float } = TALENTS[f.kind];
    const { time } = stage;
    const pulse = 0.5 + 0.5 * Math.sin(time * (f.isReady ? 5 : 2.4) + f.seed);
    if (isBack) {
      stage.oval(f.x, floor, tall * (0.3 + 0.28 * f.level), tall * (0.06 + 0.05 * f.level), color, { alpha: (0.24 + 0.2 * pulse) * f.level, soft: tall * 0.12, add: 0.6 });
      if (f.isReady) stage.glow(f.x, floor - tall * 0.5, tall * (0.72 + 0.08 * pulse), color, 0.28 + 0.1 * pulse);
    }
    if (f.kind === 'ember') { // le arde el suelo
      if (!isBack && Math.random() < step * (f.isReady ? 34 : 14 * f.level)) this.flame(f.x + (Math.random() - 0.5) * tall * 0.95, floor - tall * 0.03, tall * (f.isReady ? 0.17 : 0.1));
      return;
    }
    float.forEach((name, i) => {
      const a = time * 1.5 * f.way + i / float.length * Math.PI * 2;
      const depth = Math.sin(a);
      if (depth < 0 !== isBack) return;
      const [x, y] = [f.x + Math.cos(a) * tall * 0.56, floor - tall * (0.5 + 0.08 * Math.sin(time * 2 + i * 2)) + depth * tall * 0.13];
      const size = tall * (f.kind === 'harvest' ? 0.3 : 0.2) * (0.86 + 0.14 * depth);
      this.month(name, x, y, size, { alpha: Math.min(1, f.level * 1.5) * (depth < 0 ? 0.75 : 1), turn: Math.sin(time * 1.7 + i) * 0.22 });
    });
    if (!isBack && f.isReady && Math.random() < step * 12) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.7, floor - tall * 0.05, { many: 1, color, speed: tall * 0.45, angle: -Math.PI / 2, open: 0.7, fall: -tall * 0.3, life: 0.9, size: tall * 0.045 });
  },

  /** Lo salva su habilidad: Baco, sus uvas; Arlequín, la broma. */
  cushion(f, note) {
    const { tall, floor } = this;
    const { float, color } = TALENTS[f.kind];
    this.flare(f.home, floor - tall * 0.5, tall * 1.1, color);
    if (float) this.shower([...new Set(float)], f.home, floor - tall * 0.55, { many: 12, speed: tall * 1.7, angle: -Math.PI / 2, open: 3.4, fall: tall * 3, life: 1, size: tall * 0.09 });
    if (note) this.notes.push({ text: note, x: f.home, y: floor - tall * 1.08, age: -0.12, color: '#ffd75e', size: tall * 0.2 });
  },

  /** Valerio le regala puntos a quien acertó: un corazón cruza la arena. */
  give(from, to, n) {
    const { tall, floor } = this;
    this.act(0.8, (k) => {
      const on = Math.min(1, k / 0.75);
      this.month('heart', from.home + (to.home - from.home) * on, floor - tall * (0.6 + 0.55 * Math.sin(on * Math.PI)), tall * (0.3 - 0.06 * on), { alpha: Math.min(1, (1 - k) * 5), turn: Math.sin(k * 16) * 0.2 });
    });
    this.tally(from, n, 0.1);
    this.tally(to, -n, 0.6);
  },

  /* ---- Las activas ---- */
  /** Baltasar: la estrella sale sobre su corona y vuela hasta la pregunta. */
  async cast_magus(f, turn) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'cheer', still: true, flat: 0.94 });
    stage.go(f, { flat: 1 }, 0.3, { how: 'back' });
    [660, 880, 1175, 1568].forEach((freq, i) => sound.tone(freq, { delay: i * 0.1, length: 0.5, volume: 0.12 }));
    const [x, y] = [f.x, Math.max(tall * 0.3, floor - tall * 1.18)];
    const goal = arena.is() && f === this.me ? talent.target('questionText') : { x: stage.width / 2, y: -tall * 0.3 };
    this.act(1.35, (k, step) => {
      const grow = 1 - (1 - Math.min(1, k / 0.25)) ** 3;
      const go = Math.max(0, (k - 0.55) / 0.45) ** 2;
      const [px, py] = [x + (goal.x - x) * go, y + (goal.y - y) * go - Math.sin(go * Math.PI) * tall * 0.2];
      const size = tall * (0.62 * grow + 0.3 * go);
      const alpha = Math.min(1, (1 - k) * 6);
      for (let i = 0; i < 8; i++) { // rayos
        const a = i / 8 * Math.PI * 2 + stage.time * 0.8;
        stage.path([[px, py], [px + Math.cos(a) * size * 1.5, py + Math.sin(a) * size * 1.5]], (u) => size * 0.09 * (1 - u), '#ffe9a0', { alpha: 0.45 * alpha * grow, add: 0.7 });
      }
      stage.glow(px, py, size * 1.5, '#ffd24a', 0.5 * alpha);
      this.month('star', px, py, size, { alpha, turn: Math.sin(k * 9) * 0.12 });
      if (go > 0 && Math.random() < step * 90) stage.spray(px, py, { many: 1, color: '#fff0b0', speed: tall * 0.5, life: 0.8, size: tall * 0.07 });
    });
    await this.wait(0.72);
    if (turn !== this.turn) return;
    f.pose = 'strike';
    arena.swish();
    await this.wait(0.5);
  },

  /** Patricio: un trébol enorme que se deshace en tréboles pequeños. */
  async cast_clover(f, turn) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'cheer', still: true });
    [523, 659, 784, 1047, 1319].forEach((freq, i) => sound.tone(freq, { delay: i * 0.07, length: 0.3, volume: 0.13 }));
    const [x, y] = [f.x + f.way * tall * 0.2, Math.max(tall * 0.5, floor - tall * 0.95)];
    this.vision('clover', x, y, tall * 0.95, { life: 0.8, turn: (k) => (1 - Math.min(1, k * 2)) * 5 * f.way });
    this.shower(['clover', 'shoe'], f.x, floor - tall * 0.1, { many: 10, speed: tall * 1.6, angle: -Math.PI / 2, open: 1.6, fall: tall * 1.4, life: 1.3, size: tall * 0.08 });
    await this.wait(0.72);
    if (turn !== this.turn) return;
    this.flare(x, y, tall * 1.3, '#a8ff7a');
    this.shower('clover', x, y, { many: 14, speed: tall * 2.6, open: Math.PI * 2, fall: tall * 1.2, drag: 1.2, life: 1, size: tall * 0.09, grow: 0.5 });
    arena.swish();
    await this.wait(0.35);
  },

  /** Arlequín: hace malabares y revienta la feria. */
  async cast_harlequin(f, turn) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'guard', still: true });
    const balls = ['ballr', 'ballg', 'bally', 'ballr', 'ballg'];
    this.act(1.05, (k) => {
      balls.forEach((name, i) => {
        const u = (k * 2.4 + i / balls.length) % 1;
        const side = (Math.floor(k * 2.4 + i / balls.length) % 2 ? -1 : 1) * f.way;
        const alpha = Math.min(1, k * 8, (1 - k) * 8);
        this.month(name, f.x + side * tall * 0.42 * (1 - 2 * u), floor - tall * (0.62 + 0.75 * Math.sin(u * Math.PI)), tall * 0.24, { alpha, turn: k * 9 + i });
      });
    });
    [784, 988, 1175, 988, 1319].forEach((freq, i) => sound.tone(freq, { type: 'square', delay: i * 0.15, length: 0.12, volume: 0.045 }));
    await this.wait(0.95);
    if (turn !== this.turn) return;
    f.pose = 'cheer';
    const [x, y] = [f.x + f.way * tall * 0.1, floor - tall * 1.05];
    this.vision('mask', x, Math.max(tall * 0.35, y), tall * 0.62, { life: 0.8, turn: (k) => Math.sin(k * 22) * 0.18 });
    const paper = (part, px, py, size, turn2, alpha) => stage.box(px, py, size, size * 0.55, 1, part.color, { turn: turn2, alpha });
    ['#e84a4a', '#ffd65c', '#3fae6a', '#4f8fe6'].forEach((color) => stage.spray(x, y, { many: 12, color, speed: tall * 2.6, angle: -Math.PI / 2, open: 2.6, fall: tall * 2.4, drag: 1.1, life: 1.3, size: tall * 0.08, grow: 0.9, spin: 12, add: 0, draw: paper }));
    sound.knock(900, 0.8, 0.08);
    await this.wait(0.55);
  },

  /** Ignacio: prende la hoguera y la salta. */
  async cast_ember(f, turn) {
    const { stage, tall, floor } = this;
    const at = f.x + f.way * tall * 0.05;
    arena.roar(1.2, 0.5, 300, 900);
    this.act(1.3, (k, step) => {
      const alpha = Math.min(1, k * 8, (1 - k) * 5);
      this.month('log', at, floor - tall * 0.03, tall * 0.26, { alpha });
      stage.glow(at, floor - tall * 0.3, tall * (0.9 + 0.1 * Math.sin(k * 60)), '#ff7a1e', 0.5 * alpha);
      if (Math.random() < step * 120 * alpha) this.flame(at + (Math.random() - 0.5) * tall * 0.5, floor - tall * 0.12, tall * (0.2 + 0.16 * Math.random()));
    });
    Object.assign(f, { pose: 'guard', still: true, flat: 0.86 });
    stage.go(f, { flat: 1 }, 0.25);
    await this.wait(0.35);
    if (turn !== this.turn) return;
    f.pose = 'cheer';
    arena.swish();
    await stage.go(f, { lift: Math.min(tall * 0.75, Math.max(tall * 0.2, floor - tall * 1.05)) }, 0.3, { how: 'out' });
    if (turn !== this.turn) return;
    stage.spray(f.x, floor - tall * 0.5, { many: 26, color: '#ffb04a', speed: tall * 2, angle: -Math.PI / 2, open: 2.2, fall: tall * 0.6, life: 0.9, size: tall * 0.06 });
    await stage.go(f, { lift: 0 }, 0.24, { how: 'in' });
    if (turn !== this.turn) return;
    this.puff(f.x, 6);
    this.shake = 0.25;
    sound.knock(300, 0.8, 0.1);
    f.pose = 'guard';
    await this.wait(0.25);
  },

  /** Ceres: brota un trigal a su alrededor y lo siega de un golpe. */
  async cast_harvest(f, turn) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'cheer', still: true });
    [392, 494, 587, 784].forEach((freq, i) => sound.tone(freq, { delay: i * 0.12, length: 0.6, volume: 0.13 }));
    const stalks = [-0.72, -0.5, -0.28, -0.08, 0.14, 0.36, 0.58, 0.8];
    let cut = 0;
    this.act(1.3, (k) => {
      stalks.forEach((far, i) => {
        const up = Math.max(0, Math.min(1, k * 5 - i * 0.18));
        const high = tall * (0.62 + 0.16 * Math.sin(i * 2.3)) * (1 - (1 - up) ** 3);
        const fly = cut ? (k - cut) * 3 : 0;
        if (high > 2) this.month('wheat', f.x + far * tall * (1 + fly * 0.6), floor - high * 0.5 - fly * tall * 0.9, high, { turn: Math.sin(stage.time * 3 + i) * 0.09 + fly * 5 * (i % 2 ? 1 : -1), alpha: Math.min(1, (1 - k) * 4) });
      });
      stage.oval(f.x, floor, tall * 0.95, tall * 0.16, '#ffd75a', { alpha: 0.35 * Math.min(1, (1 - k) * 3), soft: tall * 0.2, add: 0.7 });
      if (this.reaped && !cut) cut = k;
    });
    this.reaped = false;
    await this.wait(0.72);
    if (turn !== this.turn) return;
    this.reaped = true;
    f.pose = 'strike';
    arena.swish();
    this.marks.push({ swing: 'cut', x: f.x + f.way * tall * 0.2, y: floor - tall * 0.4, way: f.way, size: tall * 1.5, age: 0, life: 0.3, color: '#ffe9a0' });
    stage.spray(f.x, floor - tall * 0.4, { many: 26, color: '#ffd75a', speed: tall * 1.9, angle: -Math.PI / 2, open: 3, fall: tall * 1.5, life: 1, size: tall * 0.05 });
    await this.wait(0.45);
  },

  /** Jack: la calabaza se enciende y salen los espíritus hacia el rival. */
  async cast_lantern(f, turn) {
    const { stage, tall, floor } = this;
    const b = f === this.me ? this.foe : this.me;
    Object.assign(f, { pose: 'cheer', still: true });
    const [x, y] = [f.x + f.way * tall * 0.36, floor - tall * 0.55];
    this.vision('pumpkin', x, y, tall * 0.6, { life: 1.5, turn: (k) => Math.sin(k * 14) * 0.1 });
    this.act(1.5, (k) => stage.glow(x, y, tall * (0.8 + 0.12 * Math.sin(k * 50)), '#ff9a2a', 0.5 * Math.min(1, (1 - k) * 4)));
    sound.tone(392, { type: 'sine', length: 1.3, volume: 0.16, slideTo: 233 });
    sound.tone(587, { type: 'sine', delay: 0.25, length: 1.1, volume: 0.1, slideTo: 330 });
    arena.roar(1.4, 0.3, 700, 300);
    await this.wait(0.4);
    if (turn !== this.turn) return;
    f.pose = 'strike';
    [0, 1, 2, 3].forEach((i) => {
      this.act(1.15, (k) => {
        const on = Math.min(1, k / 0.8);
        const [gx, gy] = [x + (b.home - x) * on, y + (floor - tall * (0.4 + 0.18 * i) - y) * on - Math.sin(on * Math.PI) * tall * (0.3 + 0.12 * i) + Math.sin(k * 14 + i) * tall * 0.05];
        const alpha = 0.92 * Math.min(1, k * 7, (1 - k) * 4);
        stage.glow(gx, gy, tall * 0.4, '#8ff5e8', 0.35 * alpha);
        this.month(i % 2 ? 'ghost' : 'ghost2', gx, gy, tall * (0.34 + 0.12 * on), { alpha, flip: f.way < 0, turn: Math.sin(k * 10 + i) * 0.16 });
      });
      this.acts[this.acts.length - 1].age = -i * 0.12;
    });
    await this.wait(0.95);
  },

  /* ---- Las continuas: a es quien la lleva y how, lo que hizo con ella ---- */
  /** Valerio: aciertan los dos, y a los dos les suben corazones. */
  bless_valentine(a, b) {
    const { tall, floor } = this;
    [a, b].forEach((f) => this.shower('heart', f.home, floor - tall * 0.3, { many: 7, speed: tall * 0.9, angle: -Math.PI / 2, open: 1.3, fall: -tall * 0.2, life: 1.3, size: tall * 0.08, spin: 1, late: 0.4 }));
    this.vision('arrowheart', a.home, Math.max(tall * 0.3, floor - tall * 1.2), tall * 0.46, { life: 0.95 });
  },

  /** Flora: pétalos a su alrededor. */
  bless_bloom(a) {
    const { tall, floor } = this;
    this.shower(['petal', 'rose', 'leaf'], a.home, floor - tall * 0.5, { many: 18, speed: tall * 1.6, open: Math.PI * 2, fall: tall * 0.7, drag: 1.2, life: 1.4, size: tall * 0.075 });
  },

  /** Líbera: sale el sol detrás de ella y ondea su estandarte. */
  bless_banner(a) {
    const { stage, tall, floor } = this;
    const [x, y] = [a.home, Math.max(tall * 0.55, floor - tall * 0.85)];
    this.act(1.5, (k) => {
      const alpha = Math.min(1, k * 5, (1 - k) * 3);
      for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2 + k * 0.9;
        stage.path([[x, y], [x + Math.cos(angle) * tall * 1.6, y + Math.sin(angle) * tall * 1.6]], (u) => tall * 0.13 * u, i % 2 ? '#ffd75a' : '#fff0b0', { alpha: 0.4 * alpha, add: 0.6 });
      }
    }, true);
    this.vision('sun', x, y, tall * 1.15, { life: 1.5, back: true, turn: (k) => k * 0.8 });
    this.vision('banner', x - a.way * tall * 0.5, floor - tall * 0.8, tall * 1.05, { life: 1.4, flip: a.way < 0, turn: (k) => Math.sin(k * 12) * 0.08 });
    [523, 659, 784, 1047].forEach((freq, i) => sound.tone(freq, { type: 'triangle', delay: i * 0.12, length: 0.35, volume: 0.16 }));
  },

  /** Macario: la calavera aparece detrás, entre flores de cempasúchil. */
  bless_skull(a) {
    const { tall, floor } = this;
    this.vision('skull', a.home, Math.max(tall * 0.55, floor - tall * 0.95), tall * 0.95, { life: 1.1, back: true, turn: (k) => Math.sin(k * 10) * 0.08 });
    this.shower('marigold', a.home, floor - tall * 0.2, { many: 14, speed: tall * 1.7, angle: -Math.PI / 2, open: 2.2, fall: tall * 2, life: 1.2, size: tall * 0.09 });
    sound.tone(330, { type: 'triangle', length: 0.5, volume: 0.14, slideTo: 494 });
  },

  /** Nevio: nieva, y a su rival le cae carbón o un regalo. */
  bless_frost(a, b, { stolen = 0 }) {
    const { stage, tall, floor } = this;
    this.shower('flake', a.home, floor - tall * 1.1, { many: 16, speed: tall * 0.9, angle: Math.PI / 2, open: 3, fall: tall * 0.6, life: 1.5, size: tall * 0.07, late: 0.4 });
    if (!stolen) return;
    const isCoal = stolen > 0;
    this.act(1.1, (k) => {
      const down = Math.min(1, k / 0.42) ** 2;
      const [x, y] = [b.home, floor - tall * (1.9 - 1.0 * down) - Math.max(0, Math.sin((k - 0.42) * 12)) * tall * 0.12 * (k > 0.42 ? 1 - k : 0)];
      stage.glow(x, y, tall * 0.6, isCoal ? '#ff7a2a' : '#ffe08a', 0.35 * Math.min(1, (1 - k) * 4));
      this.month(isCoal ? 'coal' : 'gift', x, y, tall * 0.48, { alpha: Math.min(1, k * 9, (1 - k) * 4), turn: (1 - down) * 1.2 });
    });
    setTimeout(() => { if (isCoal) sound.knock(260, 0.9, 0.12); else [1047, 1319, 1568].forEach((freq, i) => sound.tone(freq, { delay: i * 0.07, length: 0.3, volume: 0.12 })); }, 460);
  }
});

/* La ventana de Baltasar: el tema de la pregunta nueva. El reloj sigue mientras se elige; cerrarla no gasta la habilidad. */
const topics = {
  timerId: 0,

  open() {
    const dialog = $('themeDialog');
    if (dialog.open) return;
    const { game, current } = state;
    $('themeGrid').replaceChildren(...THEMES.map((id) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-small', textContent: categoryName(id) });
      button.dataset.topic = id;
      button.addEventListener('click', () => { sound.click(); this.close(); if (state.game === game && state.current === current) talent.use(id); });
      return button;
    }));
    const count = () => {
      if (state.game !== game || state.current !== current || state.phase !== 'question') { this.close(); return; }
      $('themeCount').textContent = Math.ceil(clock.remaining());
    };
    dialog.showModal();
    clearInterval(this.timerId);
    this.timerId = setInterval(count, 200);
    count();
  },

  close() {
    clearInterval(this.timerId);
    if ($('themeDialog').open) $('themeDialog').close();
  }
};
