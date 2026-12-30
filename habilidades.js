/* Las habilidades de los gladiadores de la Arena. Activas (León y Tridente): cada dos aciertos cargan un uso, hasta dos por duelo, y las
   lanza el jugador. Continuas (Maza y Dos Espadas): actúan solas en las dos preguntas del golpe, si las acierta.
   Lo que hace cada una lo decide el servidor (public.use_skill y public.answer_question, en supabase/schema.sql); aquí están el botón (`talent`)
   y cómo se ve en el combate: la carga y la jugada de cada gladiador, que se añaden a ArenaScene. Cada uno tiene lo suyo:
   León, el escudo se enciende y sale rugiendo el león que lleva pintado; Tridente, le sube el agua a los pies y lanza la red al reloj;
   Maza, el suelo se agrieta y tiembla; Dos Espadas, se le encienden las hojas y da dos tajos cruzados.
   Se carga después de arena.js y antes que script.js. */
'use strict';

const TALENT_TEXT = {
  es: {
    talents: {
      lion: ['Escudo del León', 'Si aciertas la pregunta, sumas 50 puntos más; si fallas, te quedas con la mitad.'],
      trident: ['Red del Tridente', 'Para tu reloj 3 segundos. A tu rival no le afecta.'],
      mace: ['Terremoto', 'En las dos preguntas del golpe, si aciertas sumas un tercio más de lo que ganes.'],
      blades: ['Doble Tajo', 'En las dos preguntas del golpe, si aciertas le quitas a tu rival un tercio de lo que ganes. Los pierde de verdad: no puede apostarlos.']
    },
    talentOn: {
      lion: 'Escudo puesto: +50 si aciertas, la mitad si fallas.',
      trident: 'La red ha parado tu reloj 3 segundos.',
      mace: 'Terremoto: si aciertas, sumas un tercio más.',
      blades: 'Doble Tajo: si aciertas, {name} pierde un tercio de lo que ganes.',
      alone: 'Doble Tajo: si aciertas, sumas un tercio más.'
    },
    talentKinds: ['Habilidad activa', 'Habilidad continua'],
    talentWhen: 'Cada 2 aciertos cargan un uso, hasta 2 por duelo.',
    talentAuto: 'Actúa sola, no hay que tocar nada.',
    talentLeft: ['', 'Falta 1 acierto', 'Faltan 2 aciertos'],
    talentReady: '¡Habilidad lista!',
    talentSpent: 'Ya usaste la habilidad dos veces en este duelo.',
    talentBonus: '{name} +{n}',
    talentSpared: 'El escudo salvó {n} puntos',
    talentStolen: '{name}: le quitas {n}',
    talentLost: '{name} te quita {n}',
    talentRobbed: '{name} te quitó {n} puntos en este duelo.',
    tutTalent: 'La habilidad de tu gladiador es activa: cada dos aciertos cargan un uso, hasta dos por duelo. Hoy ya la tienes lista: {name}. {help} Toca aquí para usarla.',
    tutPassive: 'La habilidad de tu gladiador es continua: {name}. {help} Actúa sola: no tienes que tocar nada.',
    tutMenuTalent: 'Nuevo: cada gladiador tiene su habilidad en los duelos de Trivia. Los pergaminos ahora sirven en otros modos; la tienda dice en cuáles.',
    tutMenuKinds: 'Los gladiadores ya tienen nombre. Leo y Nerea usan una habilidad activa: cada dos aciertos cargan un uso, hasta dos por duelo. Martel y Gemina, una continua: actúa sola en las dos preguntas del golpe.',
    tutMenuBare: 'Cambio en Trivia: ya no hay comodines, manda la habilidad de tu gladiador. Tus comodines siguen guardados y sirven en Pergamino Roto y en Conquista.'
  },
  en: {
    talents: {
      lion: ['Lion’s Shield', 'If you get the question right, you score 50 more points; if you miss, you keep half.'],
      trident: ['Trident’s Net', 'Stops your clock for 3 seconds. Your rival’s keeps running.'],
      mace: ['Earthquake', 'On the two blow questions, a right answer earns you a third more.'],
      blades: ['Double Slash', 'On the two blow questions, a right answer takes a third of what you earn away from your rival. The points are really gone: they cannot be staked.']
    },
    talentOn: {
      lion: 'Shield up: +50 if you are right, half if you miss.',
      trident: 'The net has stopped your clock for 3 seconds.',
      mace: 'Earthquake: if you are right, you earn a third more.',
      blades: 'Double Slash: if you are right, {name} loses a third of what you earn.',
      alone: 'Double Slash: if you are right, you earn a third more.'
    },
    talentKinds: ['Active ability', 'Passive ability'],
    talentWhen: 'Every 2 right answers load one use, up to 2 per duel.',
    talentAuto: 'It works on its own; there is nothing to tap.',
    talentLeft: ['', '1 right answer to go', '2 right answers to go'],
    talentReady: 'Ability ready!',
    talentSpent: 'You already used your ability twice in this duel.',
    talentBonus: '{name} +{n}',
    talentSpared: 'The shield saved {n} points',
    talentStolen: '{name}: rival loses {n}',
    talentLost: '{name} costs you {n}',
    talentRobbed: '{name} took {n} points from you in this duel.',
    tutTalent: 'Your gladiator’s ability is active: every two right answers load one use, up to two per duel. Today it is ready: {name}. {help} Tap here to use it.',
    tutPassive: 'Your gladiator’s ability is passive: {name}. {help} It works on its own: there is nothing to tap.',
    tutMenuTalent: 'New: every gladiator has an ability in Trivia duels. Scrolls now work in other modes; the shop tells you which.',
    tutMenuKinds: 'The gladiators now have names. Leo and Nerea use an active ability: every two right answers load one use, up to two per duel. Martel and Gemina have a passive one: it works on its own on the two blow questions.',
    tutMenuBare: 'A change in Trivia: no more power-ups, your gladiator’s ability takes over. Your power-ups are safe and work in Torn Scroll and Conquest.'
  }
};

const TALENT_ART = 'v=1';
/** Trozos de arena/habilidades.webp: x, y, ancho y alto. */
const TALENT_PIECES = { lion: [4, 4, 366, 560], net: [384, 4, 560, 560], rocks: [[4, 580, 84, 84], [96, 580, 84, 84], [188, 580, 84, 84]], flames: [[284, 580, 100, 160], [392, 580, 100, 160], [500, 580, 100, 160]] };

/** seconds: lo que para el reloj una activa (como private.free_ms); passive: es continua. hold: dónde está su escudo o su arma en cada postura, en píxeles de su hoja. */
const TALENTS = {
  lion: { seconds: 1.5, color: '#ffc23d', hold: { guard: [[1165, 285]], run: [[699, 300]], strike: [[1583, 290]], cheer: [[306, 341]], hurt: [[314, 757]], fallen: [[734, 827]] } },
  trident: { seconds: 3, color: '#5cc4ff', hold: { guard: [[1290, 300]], run: [[1722, 270]], strike: [[300, 850]], cheer: [[290, 290]], hurt: [[960, 200]], fallen: [[540, 390]] } },
  mace: { passive: true, color: '#ff8a2e', hold: { guard: [[511, 66]], run: [[1034, 62]], strike: [[1800, 170]], cheer: [[62, 52]], hurt: [[68, 614]], fallen: [[554, 854]] } },
  blades: { passive: true, color: '#ff7a24', hold: { guard: [[438, 110], [822, 110]], run: [[968, 103], [1262, 124]], strike: [[1758, 145], [1634, 252]], cheer: [[41, 80], [387, 80]], hurt: [[21, 683], [476, 728]], fallen: [[765, 931], [890, 910]] } }
};

/** Grietas de un golpe en el centro, en un círculo de radio 1: ramas de puntos, y a qué distancia empieza cada una. */
const CRACKS = Array.from({ length: 8 }, (_, i) => {
  const branch = (angle, from, to, steps) => Array.from({ length: steps + 1 }, (_, j) => {
    const far = from + (to - from) * j / steps;
    const bend = angle + Math.sin(i * 7.3 + j * 2.6) * 0.2;
    return [Math.cos(bend) * far, Math.sin(bend) * far];
  });
  const angle = i / 8 * Math.PI * 2 + Math.sin(i * 5.1) * 0.2;
  const far = 0.72 + 0.28 * Math.abs(Math.sin(i * 3.7));
  return [{ from: 0.06, points: branch(angle, 0.06, far, 6) }, { from: 0.42, points: branch(angle + (i % 2 ? 0.34 : -0.34), 0.42, 0.4 + far * 0.44, 3) }];
}).flat();

Object.assign(ArenaScene.prototype, {
  /** Los dibujos de los lanzamientos: el león, la red y las piedras. */
  equip() {
    if (this.pieces) return;
    this.pieces = true;
    motor.load(`arena/habilidades.webp?${TALENT_ART}`).then((image) => { this.pieces = this.stage.picture(image, { mips: true }); }, () => { this.pieces = null; });
  },

  piece(from, x, y, wide, high, look) { if (this.pieces && this.pieces !== true) this.stage.sprite(this.pieces, x, y, wide, high, { from, ...look }); },

  /** Dónde tiene ahora mismo el escudo o las armas. */
  hold(f) {
    const { tall } = FIGHTERS[f.kind];
    const [x, y, , , foot, sole] = FIGHTERS[f.kind][f.pose];
    const size = this.tall / tall;
    return TALENTS[f.kind].hold[f.pose].map(([sx, sy]) => [f.x + f.face * (sx - x - foot) * size, this.floor - f.lift + (sy - y - sole) * size]);
  },

  /** Algo que se ve un momento. draw(k, step): k va de 0 a 1; back: por detrás de los gladiadores. */
  act(life, draw, back = false) { this.acts.push({ age: 0, life, draw, back }); },

  drawActs(step, back) {
    this.acts = this.acts.filter((act) => {
      if (act.back !== back) return true;
      act.age += step;
      if (act.age < 0) return true;
      const k = act.age / act.life;
      if (k < 1) act.draw(k, step);
      return k < 1;
    });
  },

  /** Un fogonazo. */
  flare(x, y, size, color) { this.act(0.28, (k) => this.stage.glow(x, y, size * (0.6 + 0.4 * k), color, 1 - k)); },

  /** Un nombre en grande a los pies de un gladiador, sin salirse. */
  shout(f, text, color = '#ffe28a') {
    const { stage, tall } = this;
    const look = { font: 'Cinzel, serif', weight: 900 };
    const wish = Math.max(15, Math.min(tall * 0.2, 34));
    const wide = stage.glyph(text, wish, look).wide;
    const size = wish * Math.min(1, stage.width * 0.94 / wide);
    const half = wide * size / wish / 2 + 6;
    this.notes.push({ text, x: Math.max(half, Math.min(stage.width - half, f.home)), y: Math.min(stage.height - size, this.floor + tall * 0.1), age: 0, color, size, swell: 0.02 });
  },

  /* ---- La carga ---- */
  /** f.charge: de 0 a 1; f.talent: la que tiene puesta en esta pregunta. */
  charge(f, step) {
    const goal = f.talent ? 1 : f.charge;
    f.level += (goal - f.level) * Math.min(1, step * 3.5);
    f.isReady = Boolean(f.talent) || f.charge >= 1;
  },

  /** Lo que se ve en el suelo y por detrás. */
  under(f, step) {
    if (!f.sheet || f.level < 0.02) return;
    const { stage, tall, floor } = this;
    const { time } = stage;
    const { level } = f;
    if (f.kind === 'lion' && f.isReady && !f.ward && this.tall > 70) { // el león del escudo, a punto de salir
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + f.seed);
      const high = Math.min(tall * 1.25, floor * 0.98);
      this.piece(TALENT_PIECES.lion, f.x - f.way * tall * 0.22, floor - high * 0.53, high * 0.654, high, { flip: f.way < 0, alpha: 0.12 + 0.12 * pulse, add: 0.7 });
    }
    if (f.kind === 'trident') { // el charco
      const wide = tall * (0.2 + 0.32 * level);
      stage.oval(f.x, floor + tall * 0.012, wide * 1.05, wide * 0.24, '#0a3f6e', { alpha: 0.6 * Math.min(1, level * 2), soft: tall * 0.05 });
      stage.oval(f.x, floor + tall * 0.006, wide * 0.94, wide * 0.2, '#2c93d8', { alpha: 0.62 * Math.min(1, level * 2), soft: tall * 0.03 });
      for (let i = 0; i < 3; i++) { // ondas
        const k = (time * 0.5 + i / 3) % 1;
        stage.oval(f.x, floor + tall * 0.006, wide * (0.25 + 0.68 * k), wide * (0.25 + 0.68 * k) * 0.21, '#bfe9ff', { alpha: (1 - k) * 0.75 * level, ring: tall * 0.013, soft: tall * 0.008 });
      }
    }
    if (f.kind === 'mace') this.cracks(f.x, tall * (0.3 + 0.55 * level), Math.min(1, level * 1.6), f.isReady ? 0.55 + 0.35 * Math.sin(time * 4 + f.seed) : level * 0.35);
  },

  /** Lo que se ve por delante. */
  over(f, step) {
    const { stage, tall, floor } = this;
    const { time } = stage;
    const { level } = f;
    if (f.ward > 0) this.ward(f);
    if (level < 0.02 || f.pose === 'fallen') return;
    const pulse = 0.5 + 0.5 * Math.sin(time * (f.isReady ? 6 : 2.4) + f.seed);
    const spots = this.hold(f);
    if (f.kind === 'lion') { // se enciende el escudo
      const [[x, y]] = spots;
      stage.glow(x, y, tall * (0.3 + 0.35 * level + 0.08 * pulse), '#ffb41f', (0.12 + 0.24 * level) * (f.isReady ? 0.85 + 0.15 * pulse : 0.75));
      if (f.pose === 'guard') {
        const size = tall / FIGHTERS.lion.tall;
        stage.sprite(f.sheet, x, y, 146 * size, 212 * size, { from: [1092, 179, 146, 212], flip: f.face < 0, alpha: level * (0.24 + 0.3 * pulse), add: 1 });
      }
      if (f.isReady && Math.random() < step * 16) stage.spray(x + (Math.random() - 0.5) * tall * 0.26, y + tall * 0.15, { many: 1, color: '#ffd45e', speed: tall * 0.45, angle: -Math.PI / 2, open: 0.7, fall: -tall * 0.4, life: 0.8, size: tall * 0.05 });
    }
    if (f.kind === 'trident') this.water(f, step);
    if (f.kind === 'mace') {
      const [[x, y]] = spots;
      if (f.isReady) stage.glow(x, y, tall * (0.42 + 0.08 * pulse), '#ff7a1e', 0.55 + 0.2 * pulse);
      if (f.isReady) { // piedras que se levantan del suelo
        TALENT_PIECES.rocks.forEach((rock, i) => {
          const side = tall * (0.085 + 0.02 * i);
          const at = [-0.42, 0.36, 0.05][i];
          this.piece(rock, f.x + tall * at, floor - tall * (0.13 + 0.05 * Math.sin(time * 2.2 + i * 2)) * Math.min(1, level * 1.2), side, side, { turn: Math.sin(time * 1.4 + i * 3) * 0.5 });
        });
      }
      if (Math.random() < step * (f.isReady ? 14 : 4) * level) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.9, floor, { many: 1, color: '#ff9a3c', speed: tall * 0.4, angle: -Math.PI / 2, open: 0.6, fall: -tall * 0.3, life: 0.7, size: tall * 0.045 });
    }
    if (f.kind === 'blades') {
      spots.forEach(([x, y]) => {
        stage.glow(x, y, tall * (0.2 + 0.26 * level), '#ff6a1c', (0.2 + 0.4 * level) * (0.8 + 0.2 * pulse));
        const many = step * (f.isReady ? 46 : 14 * level);
        if (Math.random() < many) this.flame(x + (Math.random() - 0.5) * tall * 0.1, y + (Math.random() - 0.4) * tall * 0.26, tall * (f.isReady ? 0.17 : 0.1));
      });
    }
  },

  /** Una llama que sube y se apaga. */
  flame(x, y, size) {
    const [wide, high] = [0.62, 1];
    const from = TALENT_PIECES.flames[Math.floor(Math.random() * 3)];
    const draw = (part, px, py, now, turn, alpha) => this.piece(from, px + Math.sin(part.age * 14 + part.x) * now * 0.08, py - now * 0.45, now * wide * 1.35, now * high * 1.35, { alpha, add: 0.25, turn: Math.sin(part.age * 14 + part.x) * 0.14 });
    this.stage.spray(x, y, { many: 1, speed: this.tall * 0.24, angle: -Math.PI / 2, open: 0.6, fall: -this.tall * 0.9, life: 0.46, size: size * 1.25, grow: 0.35, draw });
  },

  /** El agua que le sube por las piernas, girando: más alta con cada acierto. */
  water(f, step) {
    const { stage, tall } = this;
    const { level } = f;
    this.ribbons(f, tall * (0.1 + 0.3 * level + (f.isReady ? 0.04 * Math.sin(stage.time * 3) : 0)), tall * (0.18 + 0.16 * level), tall * 0.075, Math.min(1, level * 1.6) * 0.8, 3.2);
    if (f.isReady && Math.random() < step * 14) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.7, this.floor - tall * 0.1, { many: 1, color: '#a9e2ff', speed: tall * 0.9, angle: -Math.PI / 2, open: 0.9, fall: tall * 2.2, life: 0.7, size: tall * 0.045 });
  },

  /** Cintas de agua que giran a su alrededor. */
  ribbons(f, high, wide, thick, alpha, speed) {
    const { stage, floor } = this;
    for (let i = 0; i < 6; i++) {
      const line = Array.from({ length: 13 }, (_, j) => { const u = j / 12; const a = i * 1.047 + u * 3.4 + stage.time * speed * f.way; return [f.x + Math.cos(a) * wide * (1 - 0.3 * u), floor - u * high + Math.sin(a) * wide * 0.12]; });
      stage.path(line, (u) => thick * Math.sin((0.12 + u * 0.88) * Math.PI), ['#1f7fc8', '#49b4f0', '#9adcff'][i % 3], { alpha: alpha * 0.78 });
    }
  },

  /** Las grietas del suelo. hot: cuánto fuego se ve dentro. */
  cracks(x, far, alpha, hot) {
    const { stage, tall, floor } = this;
    const spot = ([px, py]) => [x + px * far, floor + tall * 0.012 + py * far * 0.3];
    const thick = Math.min(tall * 0.085, far * 0.075);
    CRACKS.forEach(({ points, from }) => {
      const line = points.map(spot);
      const taper = (part) => (u) => thick * part * (1 - (from + u * (1 - from)) * 0.9);
      stage.path(line.map(([px, py]) => [px, py + thick * 0.16]), taper(1.15), '#ffdca0', { alpha: alpha * 0.55 }); // el borde que da la luz
      stage.path(line, taper(1), '#241006', { alpha });
      if (hot > 0) stage.path(line, taper(0.34), '#ff4d0a', { alpha: alpha * Math.min(1, hot) * 0.9 });
    });
    if (hot > 0) stage.oval(x, floor, far * 0.7, far * 0.16, '#ff7a1e', { alpha: hot * 0.3 * alpha, soft: far * 0.5, add: 0.8 });
  },

  /** El Escudo del León puesto: una cúpula dorada. */
  ward(f) {
    const { stage, tall, floor } = this;
    const pulse = 0.5 + 0.5 * Math.sin(stage.time * 3.2);
    const [x, y, wide] = [f.x, floor - tall * 0.5, tall * 0.64 * (0.7 + 0.3 * f.ward)];
    stage.disc(x, y, wide, '#ffb92e', { alpha: f.ward * (0.14 + 0.05 * pulse), soft: tall * 0.1, add: 0.6 });
    stage.disc(x, y, wide, '#ffe08a', { alpha: f.ward * 0.85, ring: tall * 0.02, soft: tall * 0.012, add: 0.5 });
    const arc = Array.from({ length: 9 }, (_, i) => { const a = -2.5 + i / 8 * 0.9 + (f.way < 0 ? 1.35 : 0); return [x + Math.cos(a) * wide * 0.86, y + Math.sin(a) * wide * 0.86]; });
    stage.path(arc, (u) => tall * 0.035 * Math.sin(u * Math.PI), '#fffbe8', { alpha: f.ward * 0.8 });
  },

  /** El escudo se rompe al salvarlo de un fallo. */
  shatter(f, note) {
    if (!f.ward && !note) return;
    const { stage, tall, floor } = this;
    const shard = (part, x, y, size, turn, alpha) => stage.path([[x - Math.cos(turn) * size, y - Math.sin(turn) * size], [x + Math.cos(turn) * size, y + Math.sin(turn) * size]], (u) => size * 0.9 * (1 - u), part.color, { alpha });
    f.ward = 0;
    f.talent = '';
    f.charge = 0;
    ['#ffe9a0', '#ffc23d', '#d88a14'].forEach((color) => stage.spray(f.x + f.way * tall * 0.4, floor - tall * 0.5, { many: 12, color, speed: tall * 2.4, open: 5, fall: tall * 3.2, drag: 0.8, life: 0.9, size: tall * 0.08, grow: 0.7, spin: 9, add: 0, draw: shard }));
    arena.clang();
    if (note) this.notes.push({ text: note, x: f.home, y: floor - tall * 1.08, age: -0.12, color: '#ffd75e', size: tall * 0.2 });
  },

  /* ---- Las activas: el lanzamiento ---- */
  /** Los dos pueden usarla a la vez: se ven por turno. */
  perform(f, kind, target = null) {
    this.queue = (this.queue || Promise.resolve()).then(async () => {
      if (!f.sheet || f.talent !== kind || !this.wants(f)) return;
      const turn = ++this.turn;
      this.isBusy = this.isCasting = true;
      this.halt();
      this.front = f;
      Object.assign(f, { isRunning: false, face: f.way });
      this.shout(f, TEXT[state.lang].talents[kind][0]);
      const { sheet } = f;
      await this['cast_' + (f.kind || kind)](f, turn, target);
      this.isCasting = false;
      if (turn !== this.turn || f.sheet !== sheet) return;
      Object.assign(f, { pose: 'guard', still: false, lift: 0, face: f.way, isRunning: false });
      this.stage.go(f, { x: f.home }, 0.2);
      this.isBusy = false;
    }).catch(() => { this.isBusy = this.isCasting = false; });
  },

  /** León: sale el león del escudo, ruge y, al volver, deja una cúpula que lo protege. */
  async cast_lion(f, turn) {
    const { stage, tall, floor } = this;
    const [[sx, sy]] = this.hold(f);
    Object.assign(f, { pose: 'cheer', still: true, flat: 0.94 });
    stage.go(f, { flat: 1 }, 0.3, { how: 'back' });
    this.flare(sx, sy, tall * 1.1, '#ffd24a');
    const full = Math.min(tall * 1.7, floor * 0.98);
    this.act(1.3, (k, step) => {
      const grow = 1 - (1 - Math.min(1, k / 0.2)) ** 3;
      const end = Math.max(0, (k - 0.72) / 0.28);
      const roar = k > 0.24 && k < 0.72 ? 1 + 0.035 * Math.sin(k * 130) : 1;
      const high = full * (0.2 + 0.8 * grow) * roar * (1 - 0.78 * end ** 2);
      const goal = [f.x + f.way * tall * 0.3, floor - full * 0.53 + (full * 0.53 - tall * 0.42) * end];
      const [x, y] = [sx + (goal[0] - sx) * grow, sy + (goal[1] - sy) * grow];
      stage.glow(x, y, high * 1.15, '#ffb01f', 0.3 * (1 - end));
      this.piece(TALENT_PIECES.lion, x, y, high * 0.654, high, { flip: f.way < 0, alpha: Math.min(1, k * 14) });
      if (k > 0.22 && k < 0.6) this.piece(TALENT_PIECES.lion, x, y, high * 0.654, high, { flip: f.way < 0, alpha: 0.45 * Math.abs(Math.sin(k * 40)), add: 1 });
      if (Math.random() < step * 40) stage.spray(x + (Math.random() - 0.5) * high * 0.5, y + (Math.random() - 0.5) * high * 0.8, { many: 1, color: '#ffe08a', speed: tall * 0.5, life: 0.6, size: tall * 0.06 });
    });
    arena.clang();
    await this.wait(0.3);
    if (turn !== this.turn) return;
    arena.growl();
    this.shake = 0.5;
    const mouth = [f.x + f.way * tall * (0.3 + 0.12), floor - full * 0.83];
    [0, 0.11, 0.22, 0.33].forEach((late) => { // el rugido
      this.act(0.55, (k) => {
        const far = tall * (0.18 + 1.35 * k);
        const arc = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 1.5 + 0.12; return [mouth[0] + f.way * Math.cos(a) * far, mouth[1] + Math.sin(a) * far]; });
        stage.path(arc, (u) => tall * 0.075 * Math.sin(u * Math.PI) * (1 - k), '#ffe7a0', { alpha: (1 - k) * 0.95, add: 0.3 });
      });
      this.acts[this.acts.length - 1].age = -late;
    });
    stage.spray(mouth[0], mouth[1], { many: 22, color: '#ffcf5a', speed: tall * 2.6, angle: f.way > 0 ? 0.1 : Math.PI - 0.1, open: 1.3, drag: 1.4, life: 0.8, size: tall * 0.06 });
    await this.wait(0.62);
    if (turn !== this.turn) return;
    f.pose = 'guard';
    stage.go(f, { ward: 1 }, 0.32, { how: 'back' });
    arena.clang();
    await this.wait(0.34);
  },

  /** Tridente: la envuelve una ola y lanza la red. target(): dónde está el reloj, { x, y, size }; sin él, al suelo, delante. */
  async cast_trident(f, turn, target) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'guard', still: true });
    arena.splash();
    this.act(0.95, (k, step) => {
      const rise = Math.sin(Math.min(1, k * 1.7) * Math.PI / 2);
      const fade = Math.min(1, (1 - k) * 3);
      const high = tall * 1.02 * rise;
      this.ribbons(f, high, tall * 0.44, tall * 0.11, 0.8 * fade, 8);
      if (Math.random() < step * 70) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.8, floor - Math.random() * high, { many: 1, color: '#c9efff', speed: tall * 1.1, angle: -Math.PI / 2, open: 2.2, fall: tall * 3, life: 0.6, size: tall * 0.05 });
    });
    await this.wait(0.55);
    if (turn !== this.turn) return;
    f.pose = 'strike';
    f.flat = 0.9;
    stage.go(f, { flat: 1 }, 0.25, { how: 'back' });
    arena.swish();
    stage.spray(f.x + f.way * tall * 0.4, floor - tall * 0.55, { many: 24, color: '#8fd8ff', speed: tall * 2.4, angle: f.way > 0 ? -0.4 : Math.PI + 0.4, open: 1.2, fall: tall * 3.5, life: 0.7, size: tall * 0.055 });
    const [x0, y0] = [f.x + f.way * tall * 0.55, floor - tall * 0.62];
    const goal = (target && target()) || { x: f.home + f.way * tall * 1.15, y: floor - tall * 0.06, size: tall * 0.95, flat: 0.55 };
    this.act(1.35, (k) => {
      const go = Math.min(1, k / 0.3);
      const on = 1 - (1 - go) ** 2;
      const x = x0 + (goal.x - x0) * on;
      const y = y0 + (goal.y - y0) * on - Math.sin(on * Math.PI) * tall * 0.4;
      const size = goal.size * (0.18 + 0.92 * on - 0.16 * Math.max(0, Math.min(1, (k - 0.3) / 0.12)));
      const alpha = goal.out ? Math.min(1, (1 - k) * 2) : Math.min(1, (1 - k) * 5);
      stage.save();
      stage.translate(x, y);
      stage.grow(1, 1 + ((goal.flat || 1) - 1) * on);
      this.piece(TALENT_PIECES.net, 0, 0, size, size, { turn: (1 - on) * 5 * f.way, alpha });
      stage.restore();
    });
    await this.wait(0.42);
    if (turn !== this.turn) return;
    stage.spray(goal.x, goal.y, { many: 18, color: '#bfeaff', speed: tall * 1.3, angle: -Math.PI / 2, open: 2.8, fall: tall * 2.6, life: 0.6, size: tall * 0.05 });
    sound.knock(300, 0.7, 0.08);
    f.pose = 'guard';
    await this.wait(0.35);
  },

  /* ---- Las continuas: son el golpe mismo, cuando acierta ---- */
  /** Maza: salta sobre el rival, da el mazazo y tiembla la tierra. land(): lo que le pasa al otro. */
  async smite_mace(f, b, turn, land) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'cheer', still: true, flat: 0.88 });
    stage.go(f, { flat: 1 }, 0.2);
    arena.roar(0.4, 0.5, 120, 300);
    stage.go(f, { x: b.home - f.way * tall * 0.72 }, 0.42, { how: 'line' });
    await stage.go(f, { lift: Math.max(tall * 0.12, Math.min(tall * 0.45, floor - tall * 1.3)) }, 0.32, { how: 'out' });
    if (turn !== this.turn) return;
    f.pose = 'strike';
    await stage.go(f, { lift: 0 }, 0.1, { how: 'in' });
    if (turn !== this.turn) return;
    f.flat = 0.82;
    stage.go(f, { flat: 1 }, 0.35, { how: 'back' });
    this.quake(b.home, 1);
    land();
    await this.wait(0.62);
  },

  /** El suelo se abre: grietas con fuego, piedras y polvo. */
  quake(x, force) {
    const { stage, tall, floor } = this;
    const far = tall * 1.9 * force;
    this.act(1.5, (k) => {
      const open = 1 - (1 - Math.min(1, k / 0.12)) ** 3;
      this.cracks(x, far * open, Math.min(1, (1 - k) * 2.4), Math.max(0, 1.1 - k * 1.1));
    }, true);
    this.act(0.6, (k) => { // la onda que corre por el suelo
      const wide = tall * (0.2 + 1.9 * (1 - (1 - k) ** 2)) * force;
      stage.oval(x, floor, wide, wide * 0.2, '#ffd9a0', { alpha: (1 - k) * 0.8, ring: tall * 0.05 * (1 - k) + 1, soft: tall * 0.03 });
    }, true);
    this.flare(x, floor, tall * 1.7, '#ff9a3c');
    TALENT_PIECES.rocks.forEach((rock) => {
      const chunk = (part, px, py, size, turn, alpha) => this.piece(rock, px, Math.min(py, floor), size, size, { turn, alpha });
      stage.spray(x, floor - tall * 0.03, { many: 7, speed: tall * 3.9 * force, angle: -Math.PI / 2, open: 1.9, fall: tall * 6.5, life: 1.05, size: tall * 0.19, grow: 0.9, spin: 11, add: 0, draw: chunk });
    });
    stage.spray(x, floor, { many: 24, color: '#ff9a3c', speed: tall * 2.6, angle: -Math.PI / 2, open: 1.6, fall: tall * 3, life: 0.9, size: tall * 0.06 });
    for (let i = -2; i <= 2; i++) this.puff(x + i * tall * 0.35 * force, 5);
    this.shake = 0.9 * force;
    arena.boom();
  },

  /** Dos Espadas: carrera y dos tajos de fuego en cruz. */
  async smite_blades(f, b, turn, land) {
    const { stage, tall } = this;
    for (let i = 0; i < 12; i++) this.hold(f).forEach(([x, y]) => this.flame(x + (Math.random() - 0.5) * tall * 0.16, y + (Math.random() - 0.4) * tall * 0.4, tall * 0.2));
    arena.roar(0.45, 0.4, 700, 1800);
    Object.assign(f, { pose: 'run', isRunning: true, still: false });
    await stage.go(f, { x: b.home - f.way * tall * 0.62 }, Math.max(0.22, Math.min(0.4, Math.abs(b.home - f.x) / (tall * 7))), { how: 'in' });
    if (turn !== this.turn) return;
    for (const [i, tilt] of [-1, 1].entries()) {
      Object.assign(f, { pose: i ? 'cheer' : 'strike', still: true, isRunning: false, flat: 0.9 });
      stage.go(f, { flat: 1 }, 0.16, { how: 'back' });
      this.slash(b.home, this.floor - tall * 0.56, tilt, f.way, 1);
      arena.swish();
      sound.tone(i ? 1500 : 1150, { length: 0.16, volume: 0.12, slideTo: 420 });
      if (i) land(); else this.shake = 0.24;
      await this.wait(0.17);
      if (turn !== this.turn) return;
    }
    f.pose = 'strike';
    await this.wait(0.36);
  },

  /** Un tajo de fuego que se queda ardiendo un momento. tilt: hacia qué lado cae. */
  slash(x, y, tilt, way, force) {
    const { stage, tall } = this;
    const size = tall * 0.62 * force;
    const line = stage.curve(x - way * size, y - tilt * size * 0.8, x + way * size * 0.2, y - tilt * size * 0.05 - size * 0.22, x + way * size, y + tilt * size * 0.8, 16);
    this.act(0.75, (k, step) => {
      const shown = line.slice(0, Math.max(2, Math.ceil(line.length * Math.min(1, k / 0.13))));
      const thin = (u) => Math.sin(Math.min(1, u * 0.96 + 0.04) * Math.PI) * (1 - k * 0.75);
      stage.path(shown, (u) => size * 0.3 * thin(u), '#ff4a10', { alpha: 0.6 * (1 - k), add: 0.5 });
      stage.path(shown, (u) => size * 0.17 * thin(u), '#ffa52e', { alpha: 0.95 * (1 - k * k) });
      stage.path(shown, (u) => size * 0.075 * thin(u), '#fffbe0', { alpha: 1 - k * k });
      if (Math.random() < step * 60 * (1 - k)) { const [fx, fy] = shown[Math.floor(Math.random() * shown.length)]; this.flame(fx, fy, tall * 0.12); }
    });
  }
});

/** El botón de la habilidad y cuándo se puede usar. Las usadas van en listas de { n, kind, spared, stolen }: la del jugador, state.skills. */
const talent = {
  USES: 2,   // por duelo
  HITS: 2,   // aciertos que carga cada uso
  shown: '', // lo último que se anunció como listo

  /** ¿Vale en esta partida? Con amigos cerca no, y en la práctica una activa solo cuando se enseña. */
  allowed() {
    const { game } = state;
    return arena.is() && !near.owns(game.id) && (!game.tutorial || tutorial.lends || this.passive());
  },

  get kind() { return state.skills.length ? state.skills[0].kind : arena.mine; },
  get hits() { return state.game.tutorial ? this.HITS : state.results.filter(Boolean).length; },
  passive(kind = this.kind) { return Boolean(TALENTS[kind].passive); },

  /** Las que manda el servidor de una partida: { n, kind, spared, list }, o null. */
  list(used) { return used ? used.list || [used] : []; },
  /** Puntos que salvaron o quitaron hasta la pregunta n. */
  sum(list, what, n = Infinity) { return list.reduce((sum, use) => sum + (use.n <= n && use[what] || 0), 0); },
  at(list, n) { return list.find((use) => use.n === n); },

  /** Las preguntas del golpe, donde actúan las continuas (como private.strike_turn). */
  isStrike(n) { return state.game.tutorial ? n === 2 : (n === 2 || n === 5) && n <= duelLength(); },
  /** La que está puesta en la pregunta n. */
  live(list, kind, n) { return this.passive(kind) ? (this.isStrike(n) ? kind : '') : this.at(list, n) ? kind : ''; },

  /** Cuánto lleva cargado el próximo uso, de 0 a 1; hits: aciertos. */
  load(list, kind, hits) {
    if (this.passive(kind)) return 0.3;
    if (list.length >= this.USES) return 0;
    return Math.min(1, hits / this.HITS - list.length);
  },

  /** ¿Hay un rival al que quitarle puntos? */
  get hasRival() { const { room, challenge } = state; return room ? !room.players && Boolean(room.rival) : Boolean(challenge); },

  /** Por qué no se puede usar ahora; '' si se puede. */
  why() {
    const round = state.round[state.current];
    if (this.passive()) return 'auto';
    if (this.at(state.skills, state.current + 1)) return 'on';
    if (state.skills.length >= this.USES) return 'talentSpent';
    if (this.load(state.skills, this.kind, this.hits) < 1) return 'talentLeft';
    return state.phase !== 'question' || round.revealing || Number.isInteger(round.revealed) ? 'wait' : '';
  },

  /** Con cada cambio de la partida (renderGame). */
  draw(round) {
    const button = $('talent');
    const isShown = this.allowed() && !round.globe && !round.es.bank;
    button.hidden = !isShown;
    if (!isShown) return;
    const { kind, hits } = this;
    const isAuto = this.passive();
    const why = this.why();
    const isOn = Boolean(this.live(state.skills, kind, state.current + 1));
    const left = this.USES - state.skills.length;
    const isReady = !isAuto && !isOn && this.load(state.skills, kind, hits) === 1;
    const src = `arena/habilidad-${kind}.webp?${TALENT_ART}`;
    const image = button.querySelector('img');
    if (image.getAttribute('src') !== src) image.src = src;
    button.dataset.kind = kind;
    button.style.setProperty('--full', isAuto || isOn ? 0 : this.load(state.skills, kind, hits));
    button.classList.toggle('is-ready', isReady);
    button.classList.toggle('is-on', isOn);
    button.classList.toggle('is-auto', isAuto);
    button.classList.toggle('is-spent', why === 'talentSpent');
    button.querySelector('.stock').hidden = isAuto || !left;
    button.querySelector('.stock').textContent = '×' + left;
    button.setAttribute('aria-disabled', String(Boolean(why)));
    button.setAttribute('aria-label', [this.about()[0], this.kindName(), this.about()[1], this.stateText()].filter(Boolean).join('. '));
    const key = [state.game.id, left].join();
    if (isReady && this.shown !== key && !state.game.tutorial) {
      this.shown = key;
      [659, 880, 1319].forEach((freq, i) => sound.tone(freq, { delay: 0.45 + i * 0.09, length: 0.4, volume: 0.13 }));
    }
  },

  about() { return TEXT[state.lang].talents[this.kind]; },
  /** «Habilidad activa» o «Habilidad continua». */
  kindName(kind = this.kind) { return TEXT[state.lang].talentKinds[this.passive(kind) ? 1 : 0]; },
  stateText() {
    if (this.passive()) return '';
    if (state.skills.length >= this.USES) return t('talentSpent').replace(/\.$/, '');
    const missing = Math.max(0, this.HITS * (state.skills.length + 1) - this.hits);
    return missing ? TEXT[state.lang].talentLeft[missing] || '' : t('talentReady');
  },

  /** Lo que se lee al dejar el dedo sobre el botón. */
  tip() {
    const [name, help] = this.about();
    return [`${name} · ${this.kindName()}`, help + ' ' + (this.passive() ? t('talentAuto') : t('talentWhen') + ' ' + this.stateText())];
  },

  /** Aviso bajo la pregunta mientras está puesta. */
  note() {
    const kind = this.allowed() && this.live(state.skills, this.kind, state.current + 1);
    if (!kind) return '';
    const rival = kind === 'blades' && this.hasRival ? (state.room ? state.room.rival : state.challenge).name : '';
    return TEXT[state.lang].talentOn[kind === 'blades' && !rival ? 'alone' : kind].replace('{name}', rival);
  },

  /** Lo que sumó, salvó o quitó en esta respuesta, y lo que le quitó el rival. */
  outcome({ bonus, spared, stolen }) {
    const [name] = this.about();
    const lost = this.robbed();
    return [bonus ? t('talentBonus', { name, n: bonus }) : '', spared ? t('talentSpared', { n: spared }) : '', stolen ? t('talentStolen', { name, n: stolen }) : '',
      lost ? t('talentLost', { name: TEXT[state.lang].talents.blades[0], n: lost }) : ''].filter(Boolean).join(' · ');
  },

  /** Lo que el rival le quitó en la pregunta que se ve. */
  robbed() {
    const { room, challenge, current } = state;
    const use = this.at(this.list(room ? !room.players && room.rival && room.rival.skill : challenge && challenge.points && challenge.skill), current + 1);
    return use ? use.stolen || 0 : 0;
  },

  /** Lo que el rival le lleva quitado, hasta donde se ha visto. */
  lost() {
    const { room, challenge } = state;
    if (room) return room.players ? 0 : room.me.lost || 0;
    return challenge && challenge.points ? this.sum(this.list(challenge.skill), 'stolen', state.results.length) : 0;
  },

  /** Como private.rob: el rival grabado no puede apostar lo que pierde, así que su apuesta baja en la misma proporción. */
  rob({ score, points, bet = 0 }, stolen) {
    const last = points[points.length - 1] || 0;
    const sign = last > 0 ? 1 : -1;
    const base = Math.max(0, score - sign * bet - last);
    const left = Math.max(0, base - stolen);
    const stake = bet >= base ? left : Math.floor((bet * left) / base / 10) * 10;
    return { score: Math.max(0, left + last + sign * stake), bet: stake };
  },

  /** Ya se sabe qué hizo en la pregunta n: se apunta, y lo que quitó baja del puntaje y de la apuesta del rival grabado. */
  land({ bonus = 0, spared = 0, stolen = 0, rival = null }, n) {
    const use = this.at(state.skills, n);
    if (use) Object.assign(use, { spared, stolen });
    else if (this.passive() && (bonus || stolen)) state.skills.push({ n, kind: this.kind, spared, stolen });
    const { challenge } = state;
    if (!stolen || !challenge || state.room || !Number.isFinite(challenge.score)) return;
    if (!challenge.points) { challenge.score = Math.max(0, challenge.score - stolen); return; }
    const { score, bet: stake } = rival || this.rob(challenge, stolen);
    challenge.score = score;
    if (challenge.bet !== undefined) challenge.bet = stake;
    challenge.bet_points = score - challenge.points.reduce((sum, value) => sum + value, this.sum(this.list(challenge.skill), 'spared') - this.sum(state.skills, 'stolen'));
  },

  use() {
    const why = this.why();
    if (why) {
      const [name, help] = this.about();
      if (why === 'auto') toast(`${name}: ${help} ${t('talentAuto')}`);
      else if (why === 'talentLeft') toast(`${name}: ${t('talentWhen')} ${this.stateText()}.`);
      else if (why === 'talentSpent') toast(t(why));
      return;
    }
    const { kind } = this;
    const { seconds } = TALENTS[kind];
    const { game } = state;
    const n = state.current + 1;
    const before = state.skills;
    state.skills = [...before, { n, kind, spared: 0, stolen: 0 }];
    if (game.tutorial) {
      renderGame();
      coach.next();
      return;
    }
    clock.freeze(seconds);
    renderGame();
    const request = online.call('use_skill', { p_game: game.id, p_n: n }, 1).then((result) => {
      if (state.game === game) state.skills = this.list(result);
    }, () => {
      if (state.game !== game) return;
      state.skills = before;
      if (state.phase === 'question' && state.current + 1 === n) clock.freeze(-seconds);
      toast(t('powerError'));
    }).then(() => { if (state.game === game && state.screen === 'game') renderGame(); });
    powerRequest = Promise.all([powerRequest, request]);
  },

  /** En la práctica no hay servidor: lo que suma, salva o quita, como en public.answer_question. points: lo que vale la pregunta si acierta. */
  reckon(isHit, points) {
    const kind = this.allowed() ? this.live(state.skills, this.kind, state.current + 1) : '';
    const third = Math.round(points / 3);
    return { bonus: !isHit ? 0 : kind === 'lion' ? 50 : kind === 'mace' ? third : 0, spared: !isHit && kind === 'lion' ? Math.floor(points / 2) : 0, stolen: isHit && kind === 'blades' ? third : 0 };
  },

  /** Adónde va la red, en puntos de la escena: al reloj. Si no cae dentro de la escena, sale por arriba. */
  target() {
    const { scene } = arena;
    const { stage } = scene;
    const own = $('arena').getBoundingClientRect();
    const at = $('timer').getBoundingClientRect();
    const [x, y] = [(at.left + at.width / 2 - own.left) * stage.width / own.width, (at.top + at.height / 2 - own.top) * stage.height / own.height];
    if (y < 0 || y > stage.height) return { x: Math.max(0, Math.min(stage.width, x)), y: y < 0 ? -stage.height * 0.4 : stage.height * 1.5, size: scene.tall * 0.9, out: true };
    return { x, y, size: Math.max(90, Math.min(at.width * 0.5, 170)) };
  }
};
