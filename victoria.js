'use strict';

/* Efectos de victoria de la tienda: ocupan toda la pantalla, también por encima de la ventana del resultado.
   Los dibuja motor.js a la nitidez de cada pantalla. */

/** Dónde está cada dibujo en mapa/fiesta.webp: [x, y, ancho, alto]. */
const PARTY_ART = {
  chestOpen: [8, 8, 540, 575], pile: [558, 8, 830, 362], chest: [1398, 8, 530, 432], smoke: [558, 380, 430, 389],
  flameRight: [998, 380, 262, 453], flame: [1270, 450, 240, 383], flameLeft: [1520, 450, 270, 326], coin: [1800, 450, 208, 207],
  silver: [8, 593, 208, 207], rocket: [226, 593, 100, 406], gem: [336, 593, 170, 176]
};
/** Alto de cada postura del dragón en mapa/dragon_vuelo.webp; de ancho, 1024. */
const DRAGON_HIGH = 776;

/** Runas del círculo, en trazos [x1, y1, x2, y2] dentro de una casilla de 1,6 × 4. */
const RUNES = [
  [[0, 0, 0, 4], [0, 1, 1.5, 0], [0, 2, 1.5, 1]], [[0, 4, 0, 0], [0, 0, 1.5, 1], [1.5, 1, 1.5, 4]], [[0, 0, 0, 4], [0, 1, 1.2, 2], [1.2, 2, 0, 3]],
  [[0, 0, 0, 4], [0, 0, 1.5, 1], [0, 1, 1.5, 2]], [[0, 0, 0, 4], [0, 0, 1.3, 1], [1.3, 1, 0, 2], [0, 2, 1.4, 4]], [[1.3, 0.6, 0, 2], [0, 2, 1.3, 3.4]],
  [[0, 0.5, 1.6, 3.5], [1.6, 0.5, 0, 3.5]], [[0, 0, 0, 4], [0, 0, 1.3, 1], [1.3, 1, 0, 2]], [[0, 0, 0, 4], [1.5, 0, 1.5, 4], [0, 1.4, 1.5, 2.6]],
  [[0, 0, 0, 4], [0, 0, 1.3, 1], [1.3, 1, 0, 2], [0, 2, 1.3, 3], [1.3, 3, 0, 4]], [[0, 4, 0, 0], [1.6, 0, 1.6, 4], [0, 0, 1.6, 1.6], [1.6, 0, 0, 1.6]], [[0, 0.5, 0, 3.5], [1.6, 0.5, 1.6, 3.5], [0, 0.5, 1.6, 3.5], [1.6, 0.5, 0, 3.5]]
];

class EffectParty {
  /** Pide sus láminas. Da una promesa con ellas; se guardan para la próxima victoria. */
  static load(effect) {
    const names = { effect_dragon: ['fiesta', 'dragon_vuelo'], effect_banners: [], effect_runes: [] }[effect] || ['fiesta'];
    const loads = EffectParty.loads || (EffectParty.loads = {});
    return Promise.all(names.map((name) => {
      if (!loads[name]) (loads[name] = motor.load(mapUrl(name))).catch(() => { delete loads[name]; });
      return loads[name];
    }));
  }

  constructor(effect) {
    this.kind = effect.replace('effect_', '');
    this.canvas = Object.assign(document.createElement('canvas'), { className: 'sky', popover: 'manual' });
    this.canvas.dataset.effect = effect;
    this.canvas.setAttribute('aria-hidden', 'true');
    try { this.stage = new motor.Stage(this.canvas, { sharp: 3, most: 3.4e6, ownSize: false }); } catch { return; } // sin tarjeta gráfica no hay fiesta
    document.body.append(this.canvas);
    this.isFull = effects.on && effects.level > 1; // en un teléfono lento, la mitad de cosas
    this.time = 0;
    const born = performance.now();
    setTimeout(() => this.close(), 12000);
    EffectParty.load(effect).then((images) => { if (performance.now() - born < 6000) this.open(images); else this.close(); }, () => this.close());
  }

  open(images) {
    const { canvas, stage } = this;
    if (!canvas.isConnected) return;
    if (canvas.showPopover) canvas.showPopover(); // por encima de las ventanas abiertas
    if (!stage.fit(canvas.clientWidth, canvas.clientHeight)) { this.close(); return; }
    Object.assign(this, { width: stage.width, height: stage.height });
    this.unit = Math.max(0.8, Math.min(1.7, Math.min(this.width, this.height) / 390));
    [this.sheet, this.dragon] = images.map((image) => stage.picture(image, { mips: true }));
    this['start_' + this.kind]();
    stage.start((step) => {
      this.time += step;
      this['draw_' + this.kind](step);
      if (this.time > this.end) this.close();
    });
  }

  close() {
    if (!this.canvas.isConnected) return;
    this.canvas.remove();
    this.stage.close();
  }

  /** Lo que pasa una sola vez al llegar su momento. */
  once(at, name) {
    if (this.time < at || (this.done || (this.done = {}))[name]) return false;
    this.done[name] = true;
    return true;
  }

  /** Sube de 0 a 1 entre from y from + rise, y baja a 0 en los últimos fall segundos. */
  fade(from, rise, fall) { return Math.max(0, Math.min(1, (this.time - from) / rise, (this.end - this.time) / fall)); }

  /** Un dibujo de la lámina, centrado; wide: su ancho. */
  cell(name, x, y, wide, { squash = 1, tall = 1, ...look } = {}) {
    const from = PARTY_ART[name];
    this.stage.sprite(this.sheet, x, y, wide * squash, wide * from[3] / from[2] * tall, { ...look, from });
  }

  /** Un lienzo propio como imagen; paint dibuja en él, en unidades de la página. */
  paint(width, height, paint) {
    const sharp = Math.min(this.stage.scale, 1600 / Math.max(width, height));
    const sheet = Object.assign(document.createElement('canvas'), { width: Math.ceil(width * sharp), height: Math.ceil(height * sharp) });
    const pen = sheet.getContext('2d');
    pen.scale(sharp, sharp);
    pen.lineCap = pen.lineJoin = 'round';
    paint(pen);
    return this.stage.picture(sheet);
  }

  veil(color, alpha) { this.stage.box(this.width / 2, this.height / 2, this.width + 8, this.height + 8, 0, color, { alpha }); }

  /** Chispas: brillos con su punto blanco. */
  sparks(x, y, look) {
    const { stage } = this;
    stage.spray(x, y, {
      ...look, draw: (part, px, py, size, turn, alpha) => {
        stage.glow(px, py, size, part.color, alpha * Math.min(0.75, part.age * 5));
        stage.disc(px, py, size * 0.15, '#fffbe8', { alpha, add: 0.6 });
      }
    });
  }

  /** Haces de luz que giran detrás de algo. */
  rays(x, y, radius, color, alpha, many = 12) {
    const { stage, time } = this;
    if (!this.ray) {
      this.ray = this.paint(256, 96, (pen) => { // se abre y se apaga hacia la punta y hacia los bordes
        for (let i = 24; i > 0; i--) {
          const fade = pen.createLinearGradient(0, 0, 256, 0);
          [[0, 0.055], [0.35, 0.045], [1, 0]].forEach(([at, light]) => fade.addColorStop(at, `rgba(255, 255, 255, ${light})`));
          pen.fillStyle = fade;
          pen.beginPath();
          pen.moveTo(0, 48 - i * 0.12);
          pen.lineTo(256, 48 - i * 2);
          pen.lineTo(256, 48 + i * 2);
          pen.lineTo(0, 48 + i * 0.12);
          pen.fill();
        }
      });
    }
    for (let i = 0; i < many; i++) {
      const angle = Math.PI * 2 * i / many + time * 0.35;
      const far = radius * (0.72 + 0.28 * Math.sin(i * 2.4 + time * 1.7));
      stage.sprite(this.ray, x + Math.cos(angle) * far / 2, y + Math.sin(angle) * far / 2, far, radius * 0.34, { turn: angle, color, alpha, add: 1 });
    }
    stage.glow(x, y, radius * 0.75, color, alpha * 0.8);
  }

  /* ---- Lluvia de monedas: un cofre que revienta ---- */
  start_coins() {
    const { between } = effects;
    this.end = 5.4;
    this.coins = [];
    this.big = Math.min(200 * this.unit, this.width * 0.5, this.height * 0.4);
    for (let i = 0; i < (this.isFull ? 90 : 40); i++) this.toss(between(0, this.width), -30, between(-25, 25), between(40, 200), between(1.1, 3.3)); // la lluvia
  }

  toss(x, y, vx, vy, late) {
    const { between } = effects;
    const luck = Math.random();
    this.coins.push({ name: luck < 0.8 ? 'coin' : luck < 0.93 ? 'silver' : 'gem', x, y, vx, vy, age: -late, size: between(24, 40) * this.unit, turn: between(0, 6), spin: between(5, 11), hops: 0 });
  }

  draw_coins(step) {
    const { stage, time, big, width, height } = this;
    const { between } = effects;
    const x = width / 2;
    const chest = big * PARTY_ART.chest[3] / PARTY_ART.chest[2];
    const leave = Math.max(0, time - 4.5) ** 2 * big * 2.2; // al final todo baja y se va
    if (this.once(0.75, 'open')) {
      for (let i = 0; i < (this.isFull ? 64 : 30); i++) this.toss(x + between(-0.2, 0.2) * big, height - big * 0.5, between(-0.62, 0.62) * width, -between(0.8, 1.75) * Math.min(height, 640), i * 0.014);
      this.sparks(x, height - big * 0.6, { many: this.isFull ? 46 : 18, color: ['#ffd23e', '#ffe9a0', '#ffb428'], speed: 420 * this.unit, angle: -Math.PI / 2, open: 2.4, fall: 520, life: 1.1, size: 15 * this.unit });
      sound.knock(240, 0.8, 0.2);
      [0, 0.09, 0.2, 0.34, 0.5].forEach((delay, i) => sound.tone(1900 + i * 230, { type: 'sine', delay, length: 0.16, volume: 0.09 }));
    }
    const shine = this.fade(0.75, 0.25, 1.1);
    if (shine > 0) this.rays(x, height - big * 0.55, Math.min(width, height) * 0.95, '#ffc53a', shine * 0.55, this.isFull ? 14 : 8);
    [[0.12, 1.7], [0.88, 1.7], [0.3, 1.4], [0.7, 1.4], [0.5, 2]].forEach(([part, grow], i) => { // los montones crecen con lo que cae
      const up = Math.min(1, Math.max(0, (time - 1.1 - (i + 1) % 5 * 0.12) / 1.9));
      const wide = big * grow;
      const high = wide * PARTY_ART.pile[3] / PARTY_ART.pile[2];
      if (up) this.cell('pile', width * part, height + high * (0.55 - 0.95 * up * (2 - up)) + leave, wide);
    });
    const rise = Math.min(1, time / 0.4);
    const pop = 1 - (1 - rise) ** 3 + Math.sin(rise * Math.PI) * 0.12;
    const isOpen = time > 0.75;
    const jump = isOpen ? Math.max(0, Math.sin(Math.min(1, (time - 0.75) / 0.3) * Math.PI)) : 0;
    const shiver = !isOpen && time > 0.42 ? Math.sin(time * 75) * 0.05 : 0;
    const name = isOpen ? 'chestOpen' : 'chest';
    const high = big * PARTY_ART[name][3] / PARTY_ART[name][2];
    this.cell(name, x, height + chest * 1.05 * (1 - pop) - high / 2 + 4 - jump * big * 0.1 + leave, big, { turn: shiver, squash: 1 - jump * 0.06, tall: 1 + jump * 0.12 });
    if (isOpen) stage.glow(x, height - big * 0.72 + leave, big * 0.8, '#ffd23e', shine * (0.45 + 0.12 * Math.sin(time * 9)));
    this.coins = this.coins.filter((coin) => {
      coin.age += step;
      if (coin.age < 0) return true;
      coin.vy += 950 * step;
      coin.x += coin.vx * step;
      coin.y += coin.vy * step;
      coin.turn += coin.spin * step;
      const ground = height - coin.size * 0.4;
      if (coin.y > ground && coin.vy > 0 && coin.hops < 2) { // bota
        coin.y = ground;
        coin.vy *= -0.42;
        coin.vx *= 0.6;
        coin.hops++;
      }
      this.drawCoin(coin);
      return coin.y < height + 60;
    });
    if (isOpen && time < 4.4 && Math.random() < step * 22) this.twinkle(x + between(-0.45, 0.45) * big, height - big * between(0.3, 0.95), 19 * this.unit);
    stage.drawParts(step);
  }

  /** Un destello de cuatro puntas que aparece y se va. */
  twinkle(x, y, size, color = '#ffe9a0', late = 0) {
    const { stage } = this;
    stage.parts.push({
      x, y, vx: 0, vy: 0, fall: 0, drag: 0, age: -late, life: 0.55, size, grow: 1, turn: effects.between(-0.3, 0.3), spin: 1, color, draw: (part, px, py, _, turn) => {
        const far = Math.sin(Math.min(1, part.age / part.life) * Math.PI) * part.size;
        for (const angle of [turn, turn + Math.PI / 2]) {
          const [dx, dy] = [Math.cos(angle) * far, Math.sin(angle) * far];
          stage.path([[px - dx, py - dy], [px, py], [px + dx, py + dy]], (k) => (1 - Math.abs(k * 2 - 1)) * far * 0.2 + 0.2, '#fffbe8', { alpha: 0.95, add: 0.5 });
        }
        stage.glow(px, py, far * 0.9, part.color, 0.7);
      }
    });
  }

  /** Gira sobre sí misma: de canto se le ve el borde y, de frente, le pasa un brillo. */
  drawCoin({ name, x, y, size, turn }) {
    const { stage } = this;
    if (name === 'gem') { this.cell(name, x, y, size * 0.85, { turn: turn * 0.5 }); return; }
    const face = Math.cos(turn);
    const wide = Math.max(0.06, Math.abs(face));
    const [edge, dark] = name === 'coin' ? ['#b07c22', '#5d3c0f'] : ['#8f959b', '#474b50'];
    const thick = size * 0.1 * Math.sin(turn) * (face < 0 ? -1 : 1);
    stage.oval(x + thick, y, size * wide / 2, size / 2, dark);
    stage.oval(x + thick * 0.6, y, size * wide * 0.48, size * 0.48, edge);
    this.cell(name, x, y, size, { squash: wide });
    if (wide > 0.93) stage.glow(x - size * 0.16, y - size * 0.18, size * 0.5, '#fff6d0', (wide - 0.93) * 9);
  }

  /* ---- Fuegos artificiales: cada chispa va por su cuenta ---- */
  start_fireworks() {
    const { between } = effects;
    this.end = 5.6;
    this.booms = [];
    const { width, height } = this;
    const looks = [['#ff5a3c', '#ffd873'], ['#5ac8ff', '#ffffff'], ['#6fe08a', '#fff2a0'], ['#d68bff', '#ffc2f0'], ['#ffce4d', '#fff2c4']];
    const list = [[0.1, 0.28], [0.45, 0.72], [0.85, 0.5], [1.3, 0.18], [1.65, 0.84], [2.05, 0.4], [2.6, 0.2], [2.7, 0.8], [2.85, 0.5]];
    this.rockets = list.slice(0, this.isFull ? 9 : 6).map(([at, part], i) => ({
      at, x: width * (part + (0.5 - part) * 0.45), toX: width * part, toY: height * between(0.2, 0.42), life: between(0.55, 0.7), look: i === 8 ? looks[4] : looks[i % 4], kind: i === 8 ? 'willow' : ['ball', 'planet', 'double', 'palm'][i % 4],
      size: (i === 8 ? 250 : between(140, 180)) * this.unit * (width > height ? 1 : 0.9)
    }));
  }

  draw_fireworks(step) {
    const { stage, time, height, unit } = this;
    const { between } = effects;
    this.veil('#0e091a', 0.5 * this.fade(0, 0.33, 0.7)); // anochece un momento
    this.rockets = this.rockets.filter((rocket) => {
      const part = (time - rocket.at) / rocket.life;
      if (part < 0) return true;
      if (!rocket.isUp) { rocket.isUp = true; sound.tone(520, { type: 'sine', length: rocket.life, volume: 0.05, slideTo: 1500 }); }
      if (part >= 1) { this.boom(rocket); return false; }
      const up = 1 - (1 - part) ** 1.7;
      const x = rocket.x + (rocket.toX - rocket.x) * up;
      const y = height + 40 + (rocket.toY - height - 40) * up;
      const turn = Math.atan2(rocket.toX - rocket.x, height + 40 - rocket.toY);
      const tail = 40 * unit;
      const [tx, ty] = [x - Math.sin(turn) * tail, y + Math.cos(turn) * tail];
      stage.path([[tx - Math.sin(turn) * 70 * unit, ty + Math.cos(turn) * 70 * unit], [tx, ty]], (k) => 1 + k * 9 * unit, '#ffb03a', { alpha: 0.85, add: 0.7 });
      stage.glow(tx, ty, 34 * unit, '#ffd873', 0.9);
      this.cell('rocket', x, y, 24 * unit, { turn });
      this.sparks(tx, ty, { many: 2, color: ['#ffd873', '#ff9a3c'], speed: 60, angle: Math.PI / 2 + turn, open: 1, fall: 160, life: 0.5, size: between(8, 14) * unit });
      return true;
    });
    this.booms = this.booms.filter((boom) => {
      boom.age += step;
      if (boom.age < 0.16) stage.glow(boom.x, boom.y, boom.size * 2.2, '#fff3c4', 0.8 * (1 - boom.age / 0.16)); // fogonazo
      stage.glow(boom.x, boom.y, boom.size * 1.5, boom.look[0], 0.3 * Math.max(0, 1 - boom.age / 0.9));
      boom.stars.forEach((star) => this.drawStar(boom, star));
      return boom.age < boom.life;
    });
    stage.drawParts(step);
  }

  /** Dónde está una chispa a esa edad: sale fuerte, el aire la frena y luego cae. */
  static fly({ x, y, fall }, { vx, vy, drag }, age) {
    const far = (1 - Math.exp(-drag * age)) / drag;
    return [x + vx * far, y + vy * far + fall * age * age / 2];
  }

  drawStar(boom, star) {
    const { stage } = this;
    const part = boom.age / star.life;
    if (part >= 1) return;
    const [x, y] = EffectParty.fly(boom, star, boom.age);
    const alpha = Math.min(1, (1 - part) * 2.4) * (part > 0.55 ? 0.55 + 0.45 * Math.sin(boom.age * 34 + star.blink) : 1);
    const trail = [3, 2, 1, 0].map((i) => EffectParty.fly(boom, star, Math.max(0, boom.age - i * boom.trail * (0.35 + part * 0.65))));
    stage.path(trail, (k) => 0.3 + k * star.size, star.color, { alpha: alpha * 0.85, add: 0.75 });
    stage.glow(x, y, star.size * 3.6, star.color, alpha * 0.6);
    stage.disc(x, y, star.size * 0.52, '#fffdf0', { alpha });
  }

  boom({ toX: x, toY: y, size, look, kind }) {
    const { between, pick } = effects;
    const many = Math.round({ ball: 78, planet: 96, double: 96, palm: 28, willow: 88 }[kind] * (this.isFull ? 1 : 0.45));
    const drag = { willow: 1.7, palm: 1.6 }[kind] || 2.6;
    const boom = { x, y, size, look, age: 0, life: kind === 'willow' ? 2.4 : 1.7, fall: size * { willow: 0.42, palm: 0.5 }[kind] || size * 0.3, trail: { willow: 0.13, palm: 0.1 }[kind] || 0.055, stars: [] };
    const tilt = between(-0.6, 0.6);
    for (let i = 0; i < many; i++) {
      // Reparte las chispas por una esfera, que se ve plana: por eso hay más cerca del borde. El planeta lleva además un aro inclinado
      const isRing = kind === 'planet' && i % 2 === 0;
      const isInner = kind === 'double' && i % 3 === 0;
      const angle = Math.PI * 2 * i * (isRing ? 1 / many : 0.618) + between(-0.05, 0.05);
      const deep = between(-1, 1);
      const reach = isRing ? 1.25 : Math.sqrt(1 - deep * deep) * (isInner ? 0.45 : kind === 'planet' ? 0.62 : 1) * between(0.93, 1.04);
      let [dx, dy] = [Math.cos(angle) * reach, Math.sin(angle) * reach * (isRing ? 0.3 : 1)];
      if (isRing) [dx, dy] = [dx * Math.cos(tilt) - dy * Math.sin(tilt), dx * Math.sin(tilt) + dy * Math.cos(tilt)];
      const push = size * drag * 1.05;
      boom.stars.push({ vx: dx * push, vy: dy * push, drag, life: boom.life * between(0.72, 1), size: (kind === 'palm' ? 5 : between(2.4, 3.6)) * this.unit, color: isRing || isInner ? look[1] : kind === 'ball' ? pick(look) : look[0], blink: between(0, 6) });
    }
    this.booms.push(boom);
    sound.knock(130, 0.7, 0.4);
    sound.knock(2600, 0.14, 0.5);
  }

  /* ---- Aliento de dragón: cruza la pantalla y prende el suelo ---- */
  start_dragon() {
    this.end = 5.2;
    this.fires = [];
    this.big = Math.max(250, Math.min(this.width * 0.62, this.height * 0.95, 560));
    sound.tone(150, { type: 'sawtooth', length: 0.9, volume: 0.1, slideTo: 62, delay: 0.25 });
    sound.knock(120, 0.8, 0.9);
  }

  draw_dragon(step) {
    const { stage, time, width, height, big, unit } = this;
    const { between, pick } = effects;
    const flames = ['flame', 'flameLeft', 'flameRight'];
    // Entra deprisa, se frena para echar fuego y sale deprisa
    const part = time / 4.1;
    const way = part < 0.3 ? 0.42 * (1 - (1 - part / 0.3) ** 2) : part < 0.72 ? 0.42 + (part - 0.3) * 0.36 : 0.571 + ((part - 0.72) / 0.28) ** 2 * 0.6 + (part - 0.72) * 0.36;
    const x = -big * 0.6 + way * (width + big * 1.2) - (width < height ? big * 0.2 : 0);
    const y = height * (width < height ? 0.3 : 0.36) + Math.sin(time * 5.5) * big * 0.035 - (part > 0.72 ? ((part - 0.72) / 0.28) ** 2 * height * 0.3 : 0);
    const mouth = { x: x + big * 0.44, y: y + big * 0.05 };
    const isFire = time > 1.05 && time < 3.05;
    const heat = Math.max(0, Math.min(1, (time - 1.2) / 0.6, (4.9 - time) / 1.4));
    this.veil('#1c0b04', 0.34 * this.fade(0.1, 0.6, 0.8));
    if (heat) stage.oval(width / 2, height, width * 0.5, height * 0.2, '#ff6a1c', { alpha: heat * 0.34, soft: width * 0.42, add: 1 });
    if (this.once(1.05, 'fire')) { sound.knock(300, 0.8, 1.1); sound.knock(700, 0.3, 1.6); }
    if (isFire) {
      const many = Math.random() < step * (this.isFull ? 150 : 60) % 1 ? 1 : 0;
      for (let i = many + Math.floor(step * (this.isFull ? 150 : 60)); i > 0; i--) {
        const angle = (width < height ? 1.2 : 0.62) + Math.sin(time * 3.1) * 0.24 + between(-0.16, 0.16);
        const speed = between(0.75, 1.05) * Math.max(height * (width < height ? 0.75 : 1), width * 0.6);
        const name = pick(flames);
        stage.parts.push({
          x: mouth.x, y: mouth.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, fall: 0, drag: 0, age: 0, life: between(0.5, 0.85), size: 20 * unit, grow: 5.2, turn: angle + Math.PI / 2, spin: 0,
          draw: (spark, px, py, size, turn, alpha) => { stage.glow(px, py, size * 1.5, '#ff6a14', alpha * 0.09); this.cell(name, px, py, size, { turn, alpha }); }
        });
      }
      this.sparks(mouth.x, mouth.y, { many: 1, color: ['#ffd873', '#ff9a3c'], speed: height * 0.9, angle: width < height ? 1.2 : 0.62, open: 0.7, life: 0.9, size: 12 * unit });
    }
    // El suelo se va prendiendo por donde pasa el fuego
    const reach = isFire ? Math.min(1.05, (time - 1.45) / 1.35) : 0;
    const gap = (this.isFull ? 34 : 62) * unit;
    while (isFire && reach > 0 && this.fires.length * gap < reach * width) this.fires.push({ x: this.fires.length * gap + between(-6, 6), size: between(46, 82) * unit, at: time, life: between(1.5, 2.3), turn: Math.floor(between(0, 9)) });
    for (const { x: at, size, at: lit, life, turn } of this.fires) {
      const age = time - lit;
      if (age > life) continue;
      const high = Math.min(1, age * 4, (life - age) * 2);
      const tall = high * (0.94 + 0.12 * Math.sin(time * 12 + turn));
      const name = flames[Math.floor(time * 8 + turn) % 3];
      this.cell(name, at, height + 6 - size * PARTY_ART[name][3] / PARTY_ART[name][2] / 2 * tall, size, { alpha: Math.min(1, high * 1.4), tall });
      if (Math.random() < step * 1.6) this.sparks(at, height - size * 0.7, { many: 1, color: '#ffb03a', speed: 150, angle: -Math.PI / 2, open: 0.7, life: 1.3, size: 13 * unit });
    }
    stage.drawParts(step);
    const n = [0, 1, 2, 3, 2, 1][Math.floor(time * (isFire ? 9 : 12)) % 6]; // 2 × 2: alas arriba, medio arriba, al medio y abajo
    const [wide, high] = [1024, DRAGON_HIGH];
    if (isFire) stage.glow(mouth.x, mouth.y, big * 0.34, '#ff9a3c', 0.75);
    stage.sprite(this.dragon, x, y, big, big * high / wide, { turn: isFire ? 0.06 : part > 0.72 ? -0.16 : 0.02, from: [n % 2 * wide, Math.floor(n / 2) * high, wide, high] });
  }

  /* ---- Furia de la tormenta: nubes, lluvia y rayos ---- */
  start_storm() {
    const { between } = effects;
    this.end = 5.6;
    const { width, height, unit } = this;
    this.bolts = [];
    this.rings = [];
    const size = Math.max(150 * unit, width / 6);
    this.clouds = Array.from({ length: Math.ceil(width / size * 1.9) + 2 }, (_, i, all = Math.ceil(width / size * 1.9) + 2) => {
      const part = (i + 0.5) / all;
      return { x: width * part, y: height * between(0.0, 0.05) + (i % 2 ? size * 0.2 : 0), size: size * between(1.15, 1.6), name: 'smoke', deep: i % 2, from: part < 0.5 ? -1 : 1, turn: between(-0.5, 0.5), late: Math.abs(part - 0.5) * 0.3, sway: between(0, 6) };
    }).sort((a, b) => a.y - b.y);
    this.rain = Array.from({ length: this.isFull ? 110 : 45 }, () => ({ x: between(-0.1, 1.2), y: between(0, 1), far: between(0.5, 1) }));
    this.strikes = [[0.9, 0.24], [1.55, 0.78], [2.2, 0.42], [2.95, 0.5]].map(([at, part], i) => ({ at, x: width * part, isLast: i === 3 }));
  }

  /** Un rayo: una línea que se quiebra cada vez más, con ramas. */
  static bolt(x0, y0, x1, y1, rough, branch) {
    let points = [[x0, y0], [x1, y1]];
    for (let round = 0; round < 6; round++) {
      points = points.flatMap(([x, y], i) => {
        if (!i) return [[x, y]];
        const [px, py] = points[i - 1];
        const off = (Math.random() - 0.5) * rough / 1.85 ** round;
        const [dx, dy] = [x - px, y - py];
        const far = Math.hypot(dx, dy) || 1;
        return [[(px + x) / 2 - dy / far * off, (py + y) / 2 + dx / far * off], [x, y]];
      });
    }
    const list = [{ points, thick: 1 }];
    for (let i = 0; i < branch; i++) {
      const [x, y] = points[Math.floor(points.length * (0.2 + 0.6 * Math.random()))];
      const side = Math.random() < 0.5 ? -1 : 1;
      const far = (y1 - y0) * (0.16 + Math.random() * 0.2);
      list.push({ points: EffectParty.bolt(x, y, x + side * far * (0.6 + Math.random() * 0.6), y + far, rough * 0.4, 0)[0].points, thick: 0.45 });
    }
    return list;
  }

  strike({ x, isLast }) {
    const { height, width, unit } = this;
    const { between } = effects;
    const ground = height * 0.95;
    const starts = isLast ? [x - width * 0.28, x + width * 0.28, x] : [x + between(-0.1, 0.1) * width];
    starts.forEach((from) => this.bolts.push({ from, x, ground, age: 0, life: isLast ? 0.75 : 0.42, power: isLast ? 1.5 : 1, tick: 9 }));
    this.rings.push({ x, y: ground, age: 0, size: (isLast ? 520 : 240) * unit });
    this.sparks(x, ground, { many: (isLast ? 52 : 24) * (this.isFull ? 1 : 0.5), color: ['#7fb6ff', '#4f8dff', '#bfe0ff'], speed: (isLast ? 620 : 380) * unit, angle: -Math.PI / 2, open: 2.7, fall: 900, life: 0.9, size: 15 * unit });
    this.flash = isLast ? 0.34 : 0.22;
    sound.knock(2300, 0.45, 0.14);
    sound.knock(95, 1, isLast ? 1.9 : 1.1);
    sound.tone(70, { type: 'sawtooth', length: isLast ? 1.3 : 0.7, volume: 0.09, slideTo: 32 });
  }

  draw_storm(step) {
    const { stage, time, width, height, unit } = this;
    const dark = this.fade(0, 0.5, 0.9);
    this.veil('#0a1022', 0.62 * dark);
    this.strikes = this.strikes.filter((one) => { if (time < one.at) return true; this.strike(one); return false; });
    this.flash = Math.max(0, (this.flash || 0) - step * 1.5);
    if (this.flash) this.veil('#cfe2ff', this.flash);
    this.rain.forEach((drop) => {
      drop.y += step * 2.1 * drop.far;
      if (drop.y > 1.05) { drop.y -= 1.15; drop.x = effects.between(-0.1, 1.2); }
      const [x, y] = [(drop.x - drop.y * 0.12) * width, drop.y * height];
      const long = 34 * unit * drop.far;
      stage.path([[x + long * 0.2, y - long], [x, y]], (k) => 0.3 + k * 1.5 * drop.far * unit, '#b9d4ff', { alpha: 0.55 * drop.far * dark, add: 0.5 });
    });
    this.rings = this.rings.filter((ring) => {
      ring.age += step;
      const part = ring.age / 0.7;
      if (part >= 1) return false;
      const wide = ring.size * (0.2 + 0.8 * (1 - (1 - part) ** 3));
      stage.save();
      stage.translate(ring.x, ring.y);
      stage.grow(1, 0.26);
      stage.disc(0, 0, wide / 2, '#8fc1ff', { alpha: 0.3 * (1 - part), soft: wide * 0.4, add: 1 });
      stage.disc(0, 0, wide / 2, '#dcecff', { alpha: 1 - part, ring: 6 * unit * (1 - part) + 1, add: 0.6 });
      stage.restore();
      return true;
    });
    this.bolts = this.bolts.filter((bolt) => {
      bolt.age += step;
      bolt.tick += step;
      const left = 1 - bolt.age / bolt.life;
      if (left <= 0) return false;
      if (bolt.tick > 0.07) { bolt.tick = 0; bolt.lines = EffectParty.bolt(bolt.from, height * 0.06, bolt.x, bolt.ground, height * 0.34, this.isFull ? 5 : 2); } // tiembla
      const alpha = Math.min(1, left * 1.7) * (0.75 + 0.25 * Math.sin(bolt.age * 90));
      bolt.lines.forEach(({ points, thick }) => {
        const size = thick * bolt.power * unit;
        stage.path(points, 26 * size, '#2f6bff', { alpha: alpha * 0.13, add: 1 });
        stage.path(points, 13 * size, '#5a94ff', { alpha: alpha * 0.28, add: 1 });
        stage.path(points, 6.5 * size, '#a9cdff', { alpha: alpha * 0.75, add: 0.8 });
        stage.path(points, (k) => (3 - k * 0.9) * size, '#ffffff', { alpha });
      });
      stage.glow(bolt.x, bolt.ground, 170 * unit, '#6fa8ff', alpha * (bolt.power > 1 ? 0.34 : 0.75));
      stage.glow(bolt.from, height * 0.05, 260 * unit, '#7fa8ff', alpha * 0.6);
      return true;
    });
    stage.drawParts(step);
    const lit = Math.min(1, this.flash * 2.6);
    const tones = ['#7484ad', '#4c5a82'].map((color) => motor.mix(color, '#e6eeff', lit));
    this.clouds.forEach((cloud) => { // entran por los lados y al final se abren
      const into = Math.max(0, Math.min(1, (time - cloud.late) / 0.6));
      const out = Math.max(0, time - 4.5) ** 2 * width * 0.95;
      const x = cloud.x + cloud.from * ((1 - into) ** 3 * width * 0.8 + out) + Math.sin(time * 0.8 + cloud.sway) * 7 * unit;
      this.cell(cloud.name, x, cloud.y, cloud.size, { turn: cloud.turn, color: tones[cloud.deep] });
    });
  }

  /* ---- Estandartes reales: se despliegan entre trompetas, confeti y pétalos ---- */
  start_banners() {
    const { between } = effects;
    this.end = 5.8;
    const { width, height, unit } = this;
    const isWide = width > height;
    const high = Math.min(height * (isWide ? 0.62 : 0.36), 330 * unit);
    const wide = high * 0.56;
    const spots = isWide ? [[0.1, 0.8, 2], [0.29, 0.92, 1], [0.5, 1.08, 0], [0.71, 0.92, 1], [0.9, 0.8, 2]] : [[0.17, 0.86, 1], [0.5, 1.08, 0], [0.83, 0.86, 1]];
    const cloths = [0, 1, 2].map((i) => (spots.some(([, , kind]) => kind === i) ? this.paint(200, 357, (pen) => EffectParty.banner(pen, i)) : null));
    this.banners = spots.map(([part, grow, kind], i) => ({ x: width * part, wide: wide * grow, high: high * grow, cloth: cloths[kind], late: 0.15 + Math.abs(i - (spots.length - 1) / 2) * 0.16, sway: i * 1.3 }));
    this.trumpet = this.paint(320, 130, EffectParty.trumpet);
    const colors = ['#c93a2e', '#e8b93c', '#2f6fb0', '#3d8f57', '#f3e2b8', '#8d4fb0'];
    this.papers = Array.from({ length: this.isFull ? 130 : 55 }, (_, i) => ({ isPetal: i % 3 === 0, color: i % 3 === 0 ? ['#d8485a', '#f08a9a', '#b8283e'][i % 9 / 3] : colors[i % 6], late: between(0.7, 3.2), x: between(-0.05, 1.05) * width, y: -20, size: between(7, 13) * unit, fall: between(95, 180) * unit, sway: between(0, 6), spin: between(3, 8), turn: between(0, 6) }));
    const notes = [[0.45, 392, 0.12], [0.6, 392, 0.12], [0.75, 392, 0.12], [0.9, 523, 0.42], [1.36, 392, 0.18], [1.56, 523, 0.18], [1.76, 659, 0.7]]; // la fanfarria
    notes.forEach(([delay, freq, length]) => {
      sound.tone(freq, { type: 'sawtooth', delay, length: length + 0.12, volume: 0.07 });
      sound.tone(freq * 1.5, { type: 'triangle', delay, length: length + 0.12, volume: 0.06 });
      sound.tone(freq / 2, { type: 'triangle', delay, length: length + 0.12, volume: 0.09 });
    });
  }

  /** Pinceladas verticales de luz y de sombra, para que la tela parezca pintada a mano. */
  static brush(pen, width, height, many) {
    for (let i = 0; i < many; i++) {
      const [x, y, long] = [Math.random() * width, Math.random() * height, 8 + Math.random() * 46];
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + Math.random() * 5 - 2.5, y + long / 2, x + Math.random() * 4 - 2, y + long);
      pen.lineWidth = 0.8 + Math.random() * 3;
      pen.strokeStyle = Math.random() < 0.55 ? `rgba(30, 6, 0, ${0.05 + Math.random() * 0.1})` : `rgba(255, 226, 180, ${0.04 + Math.random() * 0.09})`;
      pen.stroke();
    }
  }

  /** Relieve: sombra por abajo a la derecha, luz por arriba a la izquierda y unas pinceladas. */
  static emboss(pen, path) {
    pen.save();
    pen.clip(path);
    for (const [dx, dy, color, width] of [[-2.5, -3, 'rgba(92, 48, 8, .55)', 7], [2, 2.4, 'rgba(255, 250, 214, .75)', 3.4]]) {
      pen.save();
      pen.translate(dx, dy);
      pen.lineWidth = width;
      pen.strokeStyle = color;
      pen.stroke(path);
      pen.restore();
    }
    pen.translate(-110, -110);
    EffectParty.brush(pen, 440, 230, 260);
    pen.restore();
  }

  /** Un estandarte de 200 × 357. kind: qué escudo lleva y de qué color es. */
  static banner(pen, kind) {
    const [light, base, deep] = [['#c8402f', '#a32519', '#6d130d'], ['#3a76b4', '#23568d', '#12335a'], ['#4b9560', '#2c7143', '#164627']][kind];
    const shape = (gap) => {
      pen.beginPath();
      pen.moveTo(12 + gap, 6);
      pen.lineTo(188 - gap, 6);
      pen.lineTo(188 - gap, 290 - gap);
      pen.lineTo(100, 346 - gap * 1.7);
      pen.lineTo(12 + gap, 290 - gap);
      pen.closePath();
    };
    const fill = pen.createLinearGradient(0, 0, 200, 0);
    [[0, deep], [0.18, base], [0.42, light], [0.62, base], [0.82, light], [1, deep]].forEach(([at, color]) => fill.addColorStop(at, color));
    shape(0);
    pen.fillStyle = fill;
    pen.fill();
    pen.save();
    pen.clip();
    EffectParty.brush(pen, 200, 350, 420);
    const shade = pen.createLinearGradient(0, 0, 0, 350); // sombra del palo y de la punta
    [[0, 'rgba(20, 4, 0, .5)'], [0.1, 'rgba(20, 4, 0, 0)'], [0.7, 'rgba(20, 4, 0, 0)'], [1, 'rgba(20, 4, 0, .38)']].forEach(([at, color]) => shade.addColorStop(at, color));
    pen.fillStyle = shade;
    pen.fillRect(0, 0, 200, 357);
    pen.restore();
    shape(0);
    pen.lineWidth = 6;
    pen.strokeStyle = '#2a140a';
    pen.stroke();
    const gold = pen.createLinearGradient(0, 0, 200, 340);
    [[0, '#fbe08a'], [0.35, '#d9a432'], [0.6, '#f7d873'], [1, '#a87420']].forEach(([at, color]) => gold.addColorStop(at, color));
    shape(12);
    pen.lineWidth = 9;
    pen.strokeStyle = '#2a140a';
    pen.stroke();
    pen.lineWidth = 5;
    pen.strokeStyle = gold;
    pen.stroke();
    for (let i = 0; i <= 14; i++) { // flecos
      const part = i / 14;
      const [x, y] = [14 + part * 172, part < 0.5 ? 291 + part * 2 * 55 : 346 - (part - 0.5) * 2 * 55];
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x, y + 9);
      pen.lineWidth = 7;
      pen.strokeStyle = '#2a140a';
      pen.stroke();
      pen.lineWidth = 4;
      pen.strokeStyle = gold;
      pen.stroke();
    }
    pen.save();
    pen.translate(100, 150);
    const draw = (path) => { pen.lineWidth = 6; pen.strokeStyle = '#2a140a'; pen.stroke(path); pen.fillStyle = gold; pen.fill(path); EffectParty.emboss(pen, path); };
    if (kind === 0) { // corona
      draw(new Path2D('M-52 34 L-60 -30 L-30 -4 L0 -50 L30 -4 L60 -30 L52 34 Z'));
      draw(new Path2D('M-54 40 h108 v18 h-108 Z'));
      [[-60, -36], [0, -57], [60, -36]].forEach(([x, y]) => { const path = new Path2D(); path.arc(x, y, 8, 0, 7); draw(path); });
      [[-28, '#5ac8ff'], [0, '#d8362a'], [28, '#5ac8ff']].forEach(([x, color]) => { pen.beginPath(); pen.ellipse(x, 17, 7, 9, 0, 0, 7); pen.fillStyle = color; pen.fill(); pen.lineWidth = 3; pen.strokeStyle = '#2a140a'; pen.stroke(); });
    } else if (kind === 1) { // flor de lis
      draw(new Path2D('M-10 18 C-26 40 -58 34 -56 6 C-54 -18 -24 -20 -22 0 C-34 -6 -42 6 -34 12 C-24 18 -16 6 -14 -4 Z'));
      draw(new Path2D('M10 18 C26 40 58 34 56 6 C54 -18 24 -20 22 0 C34 -6 42 6 34 12 C24 18 16 6 14 -4 Z'));
      draw(new Path2D('M0 -66 C24 -34 24 -8 10 18 L-10 18 C-24 -8 -24 -34 0 -66 Z'));
      draw(new Path2D('M-9 30 L9 30 L15 62 L0 74 L-15 62 Z'));
      draw(new Path2D('M-32 18 h64 v13 h-64 Z'));
    } else { // dos espadas
      [-1, 1].forEach((side) => {
        pen.save();
        pen.scale(side, 1);
        pen.rotate(0.62);
        draw(new Path2D('M-7 26 L-7 -56 L0 -72 L7 -56 L7 26 Z'));
        draw(new Path2D('M-24 26 h48 v10 h-48 Z'));
        draw(new Path2D('M-5 36 h10 v24 h-10 Z'));
        const path = new Path2D();
        path.arc(0, 66, 8, 0, 7);
        draw(path);
        pen.restore();
      });
    }
    pen.restore();
  }

  /** Una trompeta de heraldo de 320 × 130, mirando a la derecha. */
  static trumpet(pen) {
    const gold = pen.createLinearGradient(0, 30, 0, 100);
    [[0, '#fff0b0'], [0.3, '#e9b83f'], [0.6, '#c78a22'], [1, '#7d4f12']].forEach(([at, color]) => gold.addColorStop(at, color));
    const cloth = pen.createLinearGradient(80, 0, 190, 0);
    [[0, '#8c1d13'], [0.4, '#c8402f'], [1, '#8c1d13']].forEach(([at, color]) => cloth.addColorStop(at, color));
    const draw = (path, fill) => { pen.lineWidth = 7; pen.strokeStyle = '#2a140a'; pen.stroke(path); pen.fillStyle = fill; pen.fill(path); EffectParty.emboss(pen, path); };
    draw(new Path2D('M86 50 H190 V112 L172 100 L156 114 L138 100 L121 114 L104 100 L86 112 Z'), cloth);
    draw(new Path2D('M10 40 h12 v16 h-12 Z M22 43 L214 40 C250 38 278 28 300 8 L306 8 L306 88 L300 88 C278 68 250 58 214 56 L22 53 Z'), gold);
    [82, 190, 214].forEach((x) => draw(new Path2D(`M${x} 35 h9 v26 h-9 Z`), gold));
    draw(new Path2D('M300 5 h10 v86 h-10 Z'), gold);
  }

  draw_banners(step) {
    const { stage, time, width, height, unit } = this;
    this.veil('#1a0d06', 0.3 * this.fade(0, 0.4, 0.8));
    this.rays(width / 2, height * 0.1, Math.max(width, height) * 0.8, '#ffd873', 0.42 * this.fade(0.7, 0.6, 1), 14);
    const leave = Math.max(0, time - 4.9); // al final se recogen
    this.banners.forEach(({ x, wide, high, cloth, late, sway }) => {
      const age = time - late;
      if (age <= 0) return;
      const open = Math.min(1, age / 0.75);
      const drop = (open < 1 ? 1 - (1 - open) ** 3 : 1 + Math.sin((age - 0.75) * 9) * 0.03 * Math.exp((0.75 - age) * 2.4)) * Math.max(0, 1 - (leave / 0.55) ** 2);
      if (drop <= 0.01) return;
      const top = 12 * unit;
      const bend = (u, v) => {
        const wave = Math.sin(v * 5.2 - time * 4.4 + sway) * v;
        return [x + (u - 0.5) * wide * (1 - 0.05 * wave) + wave * wide * 0.05, top + v * high * drop + Math.sin(u * 6 + time * 3.6 + sway) * v * high * 0.012];
      };
      stage.box(x + wide * 0.05, top + high * drop * 0.46, wide * 0.92, high * drop * 0.86, 8, '#0c0502', { alpha: 0.42, soft: 26 * unit });
      stage.cloth(cloth, 6, 16, bend);
      for (let i = 1; i < 6; i++) { // pliegues de luz que bajan
        const v = (i / 6 + time * 0.12) % 1;
        const light = Math.cos(v * 5.2 - time * 4.4 + sway) * v;
        if (light > 0.1) stage.box(x + Math.sin(v * 5.2 - time * 4.4 + sway) * v * wide * 0.05, top + v * high * drop * 0.86, wide * 0.8, high * 0.05, 4, '#ffffff', { alpha: light * 0.14, soft: high * 0.1 });
      }
      stage.line(x - wide * 0.56, top, x + wide * 0.56, top, 11 * unit, '#2a140a');
      stage.line(x - wide * 0.55, top - 1, x + wide * 0.55, top - 1, 6.5 * unit, '#8a5a26');
      for (const side of [-1, 1]) { stage.disc(x + side * wide * 0.57, top, 9 * unit, '#2a140a'); stage.disc(x + side * wide * 0.57, top, 6.5 * unit, '#e9b83f'); }
    });
    // Las trompetas, una a cada lado, dan un respingo con cada nota
    const into = Math.min(1, Math.max(0, time / 0.4));
    const size = Math.min(width * 0.36, 250 * unit);
    const blow = [0.45, 0.6, 0.75, 0.9, 1.36, 1.56, 1.76].reduce((most, at) => Math.max(most, time > at ? Math.exp((at - time) * 7) : 0), 0);
    for (const side of [-1, 1]) {
      const far = (1 - (1 - into) ** 3) * size * 0.62 - size * 0.32 - Math.max(0, time - 3.6) ** 2 * size * 2;
      const [x, y] = [side < 0 ? far : width - far, height * 0.8];
      const turn = -0.5 - blow * 0.05;
      stage.save();
      stage.translate(x, y);
      stage.grow(-side * (1 + blow * 0.05), 1 + blow * 0.05);
      stage.sprite(this.trumpet, 0, 0, size, size * 130 / 320, { turn });
      stage.restore();
      const [mx, my] = [x - side * Math.cos(turn) * size * 0.5, y + Math.sin(turn) * size * 0.56];
      if (blow > 0.3 && time < 2.2) {
        stage.glow(mx, my, size * 0.6 * blow, '#ffe9a0', blow * 0.7);
        if (Math.random() < step * 26) this.sparks(mx, my, { many: 2, color: ['#ffd873', '#fff2c4'], speed: 330 * unit, angle: side < 0 ? turn : Math.PI - turn, open: 0.9, fall: 260, life: 0.9, size: 14 * unit });
      }
    }
    this.papers.forEach((paper) => {
      const age = time - paper.late;
      if (age < 0) return;
      const y = paper.y + age * paper.fall;
      const x = paper.x + Math.sin(age * 2.2 + paper.sway) * 22 * unit;
      const face = Math.cos(age * paper.spin + paper.sway);
      const alpha = Math.min(1, (this.end - time) * 1.6);
      const color = face < 0 ? motor.mix(paper.color, '#1a0d06', 0.28) : motor.mix(paper.color, '#ffffff', face * 0.22);
      stage.save();
      stage.translate(x, y);
      stage.turn(paper.turn + age * paper.spin * 0.3);
      stage.grow(1, Math.max(0.12, Math.abs(face)));
      if (paper.isPetal) stage.box(0, 0, paper.size * 1.25, paper.size * 0.95, paper.size * 0.46, color, { alpha }); else stage.box(0, 0, paper.size * 1.3, paper.size * 0.72, 1, color, { alpha });
      stage.restore();
    });
    stage.drawParts(step);
  }

  /* ---- Círculo de runas: gira en el suelo, levanta una columna de luz y estalla ---- */
  start_runes() {
    this.end = 5.4;
    const { width, height, unit } = this;
    this.big = Math.min(width * 0.86, height * 1.15, 560 * unit);
    this.floor = height * (width > height ? 0.8 : 0.72);
    this.outer = this.paint(400, 400, (pen) => EffectParty.circle(pen, true));
    this.inner = this.paint(400, 400, (pen) => EffectParty.circle(pen, false));
    this.signs = RUNES.map((rune) => this.paint(34, 58, (pen) => {
      pen.translate(8, 9);
      pen.shadowColor = '#4ad8ff';
      pen.shadowBlur = 9 * this.stage.scale;
      EffectParty.rune(pen, rune, 10, 5, '#eafcff');
      EffectParty.rune(pen, rune, 10, 3.4, '#ffffff');
    }));
    const { between } = effects;
    this.floats = Array.from({ length: this.isFull ? 26 : 12 }, (_, i) => ({ n: i % RUNES.length, angle: Math.PI * 2 * i / (this.isFull ? 26 : 12), late: between(0.9, 2.2), far: between(0.62, 1), up: between(0.34, 0.6), size: between(20, 30) * unit }));
    [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.96].forEach((delay, i) => sound.tone([294, 349, 440, 587, 698, 880, 1175][i], { type: 'sine', delay: 0.3 + delay * 1.6, length: 0.7, volume: 0.09 }));
    sound.tone(98, { type: 'triangle', length: 3.2, volume: 0.12, slideTo: 196 });
  }

  static rune(pen, rune, size, width, color) {
    pen.beginPath();
    rune.forEach(([x1, y1, x2, y2]) => { pen.moveTo(x1 * size, y1 * size); pen.lineTo(x2 * size, y2 * size); });
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  }

  /** Un anillo del círculo, de 400 × 400: el de fuera con las runas o el de dentro con la estrella. */
  static circle(pen, isOuter) {
    pen.translate(200, 200);
    const both = (draw) => { // primero el halo y encima el trazo fino
      pen.shadowColor = isOuter ? '#2fc6ff' : '#b06bff';
      pen.shadowBlur = 14;
      draw(isOuter ? '#7fe3ff' : '#cf9dff', 1.6);
      pen.shadowBlur = 0;
      draw('#f4fdff', 0.55);
    };
    const ring = (radius, thick) => both((color, grow) => { pen.beginPath(); pen.arc(0, 0, radius, 0, Math.PI * 2); pen.lineWidth = thick * grow; pen.strokeStyle = color; pen.stroke(); });
    if (isOuter) {
      ring(188, 3);
      ring(180, 1.4);
      ring(136, 2.4);
      for (let i = 0; i < 24; i++) {
        pen.save();
        pen.rotate(Math.PI * 2 * i / 24);
        pen.translate(-4.4, -174);
        both((color, grow) => EffectParty.rune(pen, RUNES[i % RUNES.length], 7.6, 2.4 * grow, color));
        pen.restore();
      }
      return;
    }
    ring(130, 1.6);
    const star = (many, radius, skip, turn, thick) => both((color, grow) => {
      pen.beginPath();
      for (let i = 0; i <= many; i++) pen.lineTo(Math.cos(turn + Math.PI * 2 * i * skip / many) * radius, Math.sin(turn + Math.PI * 2 * i * skip / many) * radius);
      pen.lineWidth = thick * grow;
      pen.strokeStyle = color;
      pen.stroke();
    });
    star(7, 128, 3, -Math.PI / 2, 2.2);
    ring(64, 2);
    star(8, 62, 3, 0, 1.4);
    ring(20, 2);
    for (let i = 0; i < 7; i++) { pen.save(); pen.rotate(Math.PI * 2 * (i + 0.5) / 7); pen.translate(0, -108); both((color, grow) => { pen.beginPath(); pen.arc(0, 0, 9, 0, 7); pen.lineWidth = 1.6 * grow; pen.strokeStyle = color; pen.stroke(); }); pen.restore(); }
  }

  draw_runes(step) {
    const { stage, time, width, height, big, floor, unit } = this;
    const x = width / 2;
    const flat = 0.36;
    const dim = this.fade(0, 0.5, 0.8);
    this.veil('#0c0820', 0.52 * dim);
    const isOver = time > 3.55;
    const into = Math.min(1, time / 0.9);
    const grow = (1 - (1 - into) ** 3) * (isOver ? 1 + (time - 3.55) * 0.9 : 1);
    const alpha = Math.min(1, time * 2) * (isOver ? Math.max(0, 1 - (time - 3.55) / 0.9) : 1);
    const ring = (picture, y, size, turn, light) => {
      if (light <= 0.01) return;
      stage.save();
      stage.translate(x, y);
      stage.grow(1, flat);
      stage.sprite(picture, 0, 0, size, size, { turn, alpha: light, add: 0.55 });
      stage.restore();
    };
    stage.oval(x, floor, big * 0.42 * grow, big * 0.42 * flat * grow, '#3b6bff', { alpha: 0.42 * alpha, soft: big * 0.5, add: 1 });
    ring(this.outer, floor, big * grow, time * 0.7, alpha);
    ring(this.inner, floor, big * grow, -time * 1.1, alpha);
    // La columna de luz
    const beam = Math.max(0, Math.min(1, (time - 0.9) / 0.6)) * (isOver ? Math.max(0, 1 - (time - 3.55) / 0.5) : 1);
    if (beam) {
      const pulse = 0.9 + 0.1 * Math.sin(time * 21);
      [[0.62, '#2f5bff', 0.2], [0.4, '#39b6ff', 0.26], [0.2, '#a8ecff', 0.42], [0.07, '#ffffff', 0.85]].forEach(([wide, color, light]) => {
        const size = big * wide * pulse * beam;
        stage.box(x, floor / 2 - 30, size, floor + 60 + size * flat, size * 0.3, color, { alpha: light * beam, soft: size * 0.6, add: 1 });
      });
      for (let i = 0; i < 3; i++) { // anillos que suben
        const part = (time * 0.55 + i / 3) % 1;
        ring(this.outer, floor - part * floor * 0.95, big * (0.74 - part * 0.2), time * 1.5 + i * 2, beam * Math.sin(part * Math.PI) * 0.75);
      }
      if (Math.random() < step * (this.isFull ? 60 : 24)) this.sparks(x + effects.between(-0.45, 0.45) * big, floor + effects.between(-0.12, 0.12) * big, { many: 1, color: ['#7fe3ff', '#cf9dff', '#ffffff'], speed: 330 * unit, angle: -Math.PI / 2, open: 0.1, life: 1.5, size: 16 * unit });
    }
    // Las runas se despegan del suelo, dan vueltas y al final van al centro
    const heart = floor - height * 0.36;
    this.floats.forEach((one) => {
      const age = time - one.late;
      if (age < 0 || time > 3.6) return;
      const up = Math.min(1, age / 1.1);
      const join = Math.max(0, Math.min(1, (time - 3) / 0.55)) ** 2;
      const angle = one.angle + time * 1.25 + join * 3;
      const far = big * 0.46 * one.far * (1 - join);
      const rise = height * one.up * (1 - (1 - up) ** 2);
      const px = x + Math.cos(angle) * far;
      const py = (floor + Math.sin(angle) * far * flat - rise) * (1 - join) + heart * join;
      const near = 0.75 + 0.25 * Math.sin(angle);
      stage.glow(px, py, one.size * 2, '#4ad8ff', 0.35 * up * near);
      stage.sprite(this.signs[one.n], px, py, one.size * near, one.size * near * 58 / 34, { alpha: up * near });
    });
    if (time > 2.9 && time < 3.75) stage.glow(x, heart, big * 0.42 * Math.min(1, (time - 2.9) / 0.6), '#a8e4ff', 0.75 * Math.min(1, (3.75 - time) * 5));
    if (this.once(3.55, 'burst')) {
      this.sparks(x, heart, { many: this.isFull ? 110 : 44, color: ['#7fe3ff', '#cf9dff', '#ffffff', '#ffd873'], speed: 760 * unit, drag: 1.7, fall: 180, life: 1.7, size: 16 * unit });
      for (let i = 0; i < (this.isFull ? 14 : 6); i++) this.twinkle(x + effects.between(-0.45, 0.45) * width, heart + effects.between(-0.35, 0.4) * height, effects.between(20, 46) * unit, '#a8ecff', effects.between(0.05, 1));
      this.wave = 0;
      sound.knock(180, 0.8, 0.7);
      [880, 1175, 1480, 1760].forEach((freq, i) => sound.tone(freq, { type: 'sine', delay: i * 0.05, length: 0.9, volume: 0.07 }));
    }
    if (this.wave !== undefined && this.wave < 1) {
      this.wave += step / 0.8;
      const far = Math.max(width, height) * 0.75 * (1 - (1 - Math.min(1, this.wave)) ** 3);
      stage.disc(x, heart, far, '#a8ecff', { alpha: Math.max(0, 1 - this.wave) * 0.8, ring: 16 * unit * (1 - this.wave) + 1, soft: 10 * unit, add: 0.8 });
      this.rays(x, heart, far * 1.2, '#6fc8ff', Math.max(0, 1 - this.wave) * 0.5, 16);
    }
    stage.drawParts(step);
  }
}
