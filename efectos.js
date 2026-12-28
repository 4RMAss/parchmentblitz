'use strict';

/* Motor de efectos: lo que se mueve encima de los mapas de «Conquista» y «Mi reino». Cada mapa tiene su escena, un lienzo
   transparente con las mismas coordenadas que el dibujo. El juego no depende de él: en un teléfono lento hace menos cosas y,
   si aun así no puede, se apaga y queda el mapa quieto. Tampoco se enciende si el jugador pidió reducir el movimiento. */
const effects = {
  /** Láminas de mapa/: 4 casillas por fila, en este orden. */
  SHEETS: {
    efectos: { size: 144, cells: ['arrow', 'boulder', 'shield', 'burst', 'puff', 'smoke', 'soot', 'dust', 'flame', 'flameLeft', 'flameRight', 'stone', 'gullUp', 'gullDown', 'splash', 'plank', 'magic', 'potion', 'spell'] },
    fiesta: { size: 256, cells: ['coin', 'silver', 'chest', 'chestOpen', 'boom0', 'boom1', 'boom2', 'boom3', 'rocket', 'sparkle', 'pile', 'gem'] }
  },
  level: -1, // 2: todo; 1: menos detalle; 0: apagado
  images: {},
  still: window.matchMedia('(prefers-reduced-motion: reduce)'),

  get on() {
    if (this.level < 0) { // si ayer no pudo, hoy lo vuelve a intentar
      const [level, day] = String(store.get('fx') || '').split(':');
      this.level = day === String(new Date().getDate()) ? Number(level) : 2;
    }
    return this.level > 0 && !this.still.matches;
  },

  slower() {
    this.level--;
    store.set('fx', this.level + ':' + new Date().getDate());
  },

  /** Imagen ya cargada, o null si todavía no. */
  image(name) {
    if (!this.images[name]) this.images[name] = Object.assign(new Image(), { src: mapUrl(name) });
    const image = this.images[name];
    return image.complete && image.naturalWidth ? image : null;
  },

  /** Lámina y número de una casilla. */
  find(name) {
    if (!this.found) this.found = Object.fromEntries(Object.entries(this.SHEETS).flatMap(([sheet, { size, cells }]) => cells.map((cell, n) => [cell, { sheet, size, n }])));
    return this.found[name];
  },

  between: (low, high) => low + Math.random() * (high - low),
  pick: (list) => list[Math.floor(Math.random() * list.length)]
};

/** Un lienzo transparente sobre otro elemento, con partículas y proyectiles. */
class EffectLayer {
  constructor() {
    Object.assign(this, { parts: [], shots: [], guard: null, time: 0, frameId: 0 });
    this.canvas = Object.assign(document.createElement('canvas'), { className: 'effects' });
    this.canvas.setAttribute('aria-hidden', 'true');
    this.pen = this.canvas.getContext('2d');
    this.frame = this.frame.bind(this);
  }

  /** Una casilla de la lámina, centrada en x, y. */
  cell(name, x, y, size, turn = 0, alpha = 1, wide = 1, tall = 1) {
    const { pen } = this;
    const { sheet, size: side, n } = effects.find(name);
    pen.save();
    pen.globalAlpha = Math.max(0, Math.min(1, alpha));
    pen.translate(x, y);
    if (turn) pen.rotate(turn);
    pen.scale(wide, tall);
    pen.drawImage(effects.image(sheet), n % 4 * side, Math.floor(n / 4) * side, side, side, -size / 2, -size / 2, size, size);
    pen.restore();
  }

  /** late: segundos que tarda en salir; grow: cuánto cambia de tamaño; top: por encima de las banderas. */
  add(name, x, y, { vx = 0, vy = 0, fall = 0, life = 1, size = 20, grow = 1, turn = 0, spin = 0, alpha = 1, late = 0, top = false } = {}) {
    this.parts.push({ name, x, y, vx, vy, fall, life, size, grow, turn, spin, alpha, age: -late, top });
  }

  drawParts(step, top) {
    if (step) {
      this.parts = this.parts.filter((part) => {
        part.age += step;
        if (part.age <= 0) return true;
        part.x += part.vx * step;
        part.y += part.vy * step;
        part.vy += part.fall * step;
        part.turn += part.spin * step;
        return part.age < part.life;
      });
    }
    for (const part of this.parts) {
      if (part.top !== top || part.age <= 0) continue;
      const done = part.age / part.life;
      this.cell(part.name, part.x, part.y, part.size * (1 + (part.grow - 1) * done), part.turn, part.alpha * Math.min(1, done * 8, (1 - done) * 2.2));
    }
  }

  drawShots() {
    const { guard, time } = this;
    if (guard) {
      const age = time - guard.at;
      if (age > 1.25) this.guard = null;
      else if (age > 0) {
        const size = 78 * (age < 0.16 ? 0.4 + age / 0.16 * 0.72 : Math.max(1, 1.12 - (age - 0.16)));
        this.cell('shield', guard.x + (age > 0.16 && age < 0.6 ? Math.sin(age * 60) * 2.4 : 0), guard.y, size, 0, Math.min(1, age * 10, (1.25 - age) * 4));
      }
    }
    const step = this.shots.length ? time - (this.shotAt || time) : 0;
    this.shotAt = this.shots.length ? time : 0;
    this.shots = this.shots.filter((shot) => {
      shot.age += step;
      const part = (shot.age - shot.late) / shot.flight;
      if (part < 0) return true;
      if (part >= 1) { this.hit(shot); return false; }
      const { pen } = this;
      const x = shot.x + (shot.toX - shot.x) * part;
      const ground = shot.y + (shot.toY - shot.y) * part;
      const y = ground - shot.arc * 4 * part * (1 - part);
      const turn = shot.spin ? shot.age * shot.spin : Math.atan2(shot.toY - shot.y - shot.arc * 4 * (1 - 2 * part), shot.toX - shot.x);
      pen.globalAlpha = 0.2;
      pen.fillStyle = '#1b110c';
      pen.beginPath();
      pen.ellipse(x, ground + 6, shot.size * 0.24, shot.size * 0.07, 0, 0, Math.PI * 2);
      pen.fill();
      pen.globalAlpha = 1;
      if (shot.trail && Math.random() < 0.7) this.add(shot.trail, x, y, { vy: -8, life: 0.7, size: 13, grow: 2, alpha: 0.6, turn: x });
      this.cell(shot.name, x, y, shot.size, turn);
      return true;
    });
  }

  hit(shot) {
    const { between, pick } = effects;
    const { toX: x, toY: y, isSiege, isHeld, isFort, isLast } = shot;
    if (isHeld) { // rebota en el escudo
      if (!isSiege) this.add('arrow', x, y, { vx: between(-70, 70), vy: between(-120, -60), fall: 420, life: 0.6, size: 48, turn: between(0, 6), spin: between(-12, 12), top: true });
      else for (let i = 0; i < 3; i++) this.add('stone', x, y, { vx: between(-110, 110), vy: between(-150, -70), fall: 460, life: 0.7, size: between(10, 18), spin: between(-9, 9), top: true });
      this.add('burst', x, y, { life: 0.22, size: 22, grow: 1.7, turn: between(0, 3), top: true });
      return;
    }
    this.add('burst', x, y, { life: isSiege ? 0.3 : 0.2, size: isSiege ? 46 : 16, grow: 1.9, turn: between(0, 3), top: true });
    if (isSiege || isFort) {
      for (let i = 0; i < (isSiege ? 6 : 1); i++) this.add(pick(['stone', 'stone', 'plank']), x, y, { vx: between(-130, 130), vy: between(-210, -80), fall: 520, life: between(0.6, 1), size: between(11, 21), turn: between(0, 6), spin: between(-10, 10), top: true });
      this.add('dust', x, y + 26, { vy: -6, life: 1.2, size: isSiege ? 74 : 34, grow: 1.6, alpha: 0.9 });
      if (isSiege) this.shake([this.svg, this.canvas]);
    }
    if (isLast) for (let i = -2; i <= 2; i++) this.add('dust', x + i * 5, y + 18, { vx: i * 20, vy: -3, life: 0.9, size: 24, grow: 1.8, alpha: 0.75 });
  }

  shake(els) {
    const moves = [[0, 0], [-5, 2], [4, -3], [-3, -2], [2, 1], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` }));
    for (const el of els) if (el.animate) el.animate(moves, 260);
  }
}

/** Los efectos de un mapa. */
class EffectScene extends EffectLayer {
  /** svg: el mapa, dentro de una caja con position. isOpen: si su pantalla está abierta. isClear: si no lo tapa nada. */
  constructor(svg, isOpen, isClear) {
    super();
    Object.assign(this, {
      svg, isOpen, isClear, box: svg.parentNode,
      coasts: [],   // contornos de las tierras: { d, move: matriz, isFree: solo el sitio }
      boats: [],    // [x, y, ancho]
      flags: [],    // { id, x, y, seat }
      chimneys: [], // { x, y, size, soot }: echan humo por turnos; con soot, siempre y negro
      fires: [],    // { x, y, size }
      waves: [], smoking: [], gulls: [], raised: new Map(),
      foam: [], FOAM: [34, 28, 22, 16, 11], // lienzos de la espuma y a qué distancia de la costa va cada uno
      waitId: 0, nextGulls: 4, isSeen: false
    });
    svg.after(this.canvas);
    this.probe = document.createElement('canvas').getContext('2d'); // para saber qué es mar
    if (window.IntersectionObserver) new IntersectionObserver(([entry]) => { this.isSeen = entry.isIntersecting; }).observe(this.box);
    else this.isSeen = true;
    if (window.ResizeObserver) new ResizeObserver(() => { this.isFit = false; }).observe(this.box);
    window.addEventListener('stage', () => { this.isFit = false; });
  }

  /** Lo que hay en el mapa. Se puede llamar en cada dibujo: solo se rehace lo que cambia. */
  set(things) {
    const key = JSON.stringify([things.coasts, things.boats, this.svg.getAttribute('viewBox')]);
    const isNew = key !== this.key;
    if (isNew) { this.key = key; this.isFit = false; this.raised.clear(); }
    for (const { id, seat } of things.flags || []) {
      const old = this.raised.get(id);
      if (!old || old.seat !== seat) this.raised.set(id, { seat, at: isNew ? -9 : this.time }); // si cambia de dueño, se iza la nueva
    }
    Object.assign(this, things);
    this.smoking = this.smoking.filter(({ from }) => this.chimneys.some(({ x, y }) => x === from.x && y === from.y));
    this.start();
  }

  start() {
    if (!effects.on || this.frameId || this.waitId) return;
    this.last = this.beat = 0;
    this.pace = [];
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.waitId);
    this.frameId = this.waitId = 0;
    Object.assign(this, { parts: [], shots: [], waves: [], smoking: [], gulls: [], guard: null, isFit: false });
    this.box.classList.remove('is-live');
    this.canvas.hidden = true;
    this.canvas.width = this.canvas.height = 0; // libera la memoria
    this.dryFoam();
  }

  dryFoam() {
    this.foam.forEach((layer) => layer.remove());
    this.foam = [];
  }

  /* ---- Encaje con el dibujo ---- */
  fit() {
    const sharp = effects.level > 1 ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    this.canvas.hidden = false;
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
    const at = this.canvas.getBoundingClientRect();
    const map = this.svg.getScreenCTM();
    if (!at.width || !map || !map.a) return false;
    this.canvas.width = Math.round(at.width * sharp);
    this.canvas.height = Math.round(at.height * sharp);
    this.zoom = map.a * sharp;
    this.x = (map.e - at.left) * sharp;
    this.y = (map.f - at.top) * sharp;
    this.left = -this.x / this.zoom;
    this.top = -this.y / this.zoom;
    this.right = this.left + this.canvas.width / this.zoom;
    this.bottom = this.top + this.canvas.height / this.zoom;
    this.shapes = this.coasts.map(({ d, move }) => {
      const shape = new Path2D();
      shape.addPath(new Path2D(d), new DOMMatrix(move || [1, 0, 0, 1, 0, 0]));
      return shape;
    });
    this.fleet = this.boats.map(([x, y, width], i) => {
      const reach = (way) => {
        let far = 0;
        while (far < 64 && this.isSea(x + way * (far + 4 + width / 2), y - 6, 16) && this.isSea(x + way * (far + 4 + width / 2), y - width * 0.8, 10)) far += 4;
        return x + way * far;
      };
      return { from: reach(-1), to: reach(1), y, width, turn: i * 2.4 };
    });
    this.waves = [];
    this.dryFoam();
    this.isFit = true;
    return true;
  }

  isSea(x, y, margin) {
    if (x < this.left + margin || x > this.right - margin || y < this.top + margin || y > this.bottom - margin) return false;
    this.probe.lineWidth = margin * 2;
    return !this.shapes.some((shape) => this.probe.isPointInPath(shape, x, y) || this.probe.isPointInStroke(shape, x, y));
  }

  /** Línea de espuma número n, de fuera hacia la orilla: al pasar de una a otra parece que llega la ola. Son lienzos quietos y
      solo cambia su opacidad, así que los mueve la tarjeta gráfica sin volver a dibujar nada. */
  shoreFoam(n) {
    const far = this.FOAM[n];
    const scale = this.zoom / 2;
    const shores = this.shapes.filter((_, i) => !this.coasts[i].isFree);
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(this.canvas.width / 2);
    layer.height = Math.ceil(this.canvas.height / 2);
    const pen = layer.getContext('2d');
    pen.setTransform(scale, 0, 0, scale, this.x / 2, this.y / 2);
    pen.lineJoin = 'round';
    pen.strokeStyle = '#e4f1e4';
    for (const [width, mode] of [[far * 2 + 5, 'source-over'], [far * 2, 'destination-out']]) {
      pen.globalCompositeOperation = mode;
      pen.lineWidth = width;
      for (const shape of shores) { pen.stroke(shape); if (mode !== 'source-over') pen.fill(shape); }
    }
    layer.className = 'effects foam';
    layer.setAttribute('aria-hidden', 'true');
    this.canvas.before(layer);
    const steps = Array.from({ length: 25 }, (_, i) => {
      const part = i / 24;
      return { opacity: Math.max(0, 1 - Math.abs(n - part * (this.FOAM.length - 1))) * 0.62 * Math.min(1, (1 - part) * 5, part * 4) };
    });
    layer.animate(steps, { duration: 5000, iterations: Infinity }).startTime = this.foamAt = this.foamAt || document.timeline.currentTime;
    return layer;
  }

  /* ---- Reloj ---- */
  frame(now) {
    this.frameId = 0;
    if (!effects.on || !this.isOpen()) { this.stop(); return; }
    if (!this.isSeen || !this.isClear()) { // tapado: se queda quieto y mira de vez en cuando si ya se ve
      this.beat = this.last = 0;
      this.waitId = setTimeout(() => { this.waitId = 0; this.frameId = requestAnimationFrame(this.frame); }, 200);
      return;
    }
    this.frameId = requestAnimationFrame(this.frame);
    this.measure(now);
    if (this.last && !this.shots.length && now - this.last < 28) return; // 30 por segundo; en un ataque, todos los que dé la pantalla
    const step = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
    this.last = now;
    if (!this.isFit && !this.fit()) return;
    if (['efectos', 'barco', ...this.flags.map(({ seat }) => 'bandera_' + seat)].some((name) => !effects.image(name))) return;
    this.time += step;
    if (this.works) this.raiseHomes();
    this.draw(step);
    this.box.classList.add('is-live');
  }

  /** Si la pantalla no llega a 24 imágenes por segundo, menos detalle; si sigue igual, se apaga. */
  measure(now) {
    const gap = this.beat ? now - this.beat : 0;
    this.beat = now;
    if (!gap || gap > 400) return;
    this.pace.push(gap);
    if (this.pace.length < 110) return;
    const slow = this.pace.slice(30).reduce((sum, ms) => sum + ms, 0) / 80 > 42;
    this.pace = [];
    if (!slow) return;
    effects.slower();
    this.isFit = false;
  }

  /* ---- Dibujo ---- */
  draw(step) {
    const { pen } = this;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.foam.length < this.FOAM.length) this.foam.push(this.shoreFoam(this.foam.length)); // una por fotograma, para que no se note
    pen.setTransform(this.zoom, 0, 0, this.zoom, this.x, this.y);
    pen.lineCap = pen.lineJoin = 'round';
    this.drawWaves(step);
    this.fleet.forEach((boat) => this.drawBoat(boat));
    this.smoke(step);
    for (const { x, y, size, turn = 0 } of this.fires) {
      const n = Math.floor(this.time * 7 + x + turn) % 3;
      this.cell(['flame', 'flameLeft', 'flameRight'][n], x, y - size * 0.4, size, 0, 1, 1, 0.92 + 0.12 * Math.sin(this.time * 11 + x));
    }
    this.drawParts(step, false);
    this.flags.forEach((flag) => this.drawFlag(flag));
    this.drawShots();
    this.drawParts(0, true);
    if (effects.level > 1) this.drawGulls(step);
  }

  drawWaves(step) {
    const { pen } = this;
    const { between } = effects;
    const most = Math.min(effects.level > 1 ? 20 : 8, Math.round((this.right - this.left) * (this.bottom - this.top) / 42000));
    if (this.waves.length < most) {
      const [x, y] = [between(this.left, this.right), between(this.top, this.bottom)];
      if (this.isSea(x, y, 44)) this.waves.push({ x, y, age: 0, life: between(2.6, 4.6), size: between(0.65, 1.15), way: 1 });
    }
    pen.strokeStyle = '#efe6c4';
    this.waves = this.waves.filter((wave) => {
      wave.age += step;
      const part = wave.age / wave.life;
      if (part >= 1) return false;
      const high = Math.sin(part * Math.PI);
      const x = wave.x + part * 16;
      const { y, size } = wave;
      pen.globalAlpha = high * 0.75;
      pen.lineWidth = 2.4 * size;
      pen.beginPath();
      pen.moveTo(x - 24 * size, y + 3);
      pen.quadraticCurveTo(x - 12 * size, y + 2, x - 7 * size, y - 9 * high * size);
      pen.quadraticCurveTo(x - 4 * size, y + 1, x + 2 * size, y + 2);
      pen.quadraticCurveTo(x + 9 * size, y + 1, x + 12 * size, y - 6 * high * size);
      pen.quadraticCurveTo(x + 15 * size, y + 2, x + 26 * size, y + 2);
      pen.stroke();
      return true;
    });
    pen.globalAlpha = 1;
  }

  drawBoat({ from, to, y, width, turn }) {
    const { pen, time } = this;
    const image = effects.image('barco');
    const angle = time * 9 / Math.max(24, to - from) + turn;
    const x = (from + to) / 2 + Math.sin(angle) * (to - from) / 2;
    const way = Math.max(-1, Math.min(1, Math.cos(angle) * 5)); // al dar la vuelta se ve de canto
    const high = width * image.naturalHeight / image.naturalWidth;
    pen.save();
    pen.translate(x, y + Math.sin(time * 1.8 + turn) * 1.6);
    pen.strokeStyle = '#e9f3e6';
    pen.lineWidth = 1.8;
    pen.globalAlpha = 0.55 * Math.abs(way);
    pen.beginPath();
    for (const [start, drop] of [[0.5, -1], [0.62, 4]]) { // estela
      pen.moveTo(-way * width * start, drop);
      pen.quadraticCurveTo(-way * width * (start + 0.2), drop - 3, -way * width * (start + 0.42 + 0.06 * Math.sin(time * 3)), drop + 1);
    }
    pen.stroke();
    pen.globalAlpha = 1;
    pen.rotate(Math.sin(time * 1.3 + turn) * 0.05);
    pen.scale(Math.abs(way) < 0.16 ? 0.16 * (Math.sign(way) || 1) : way, 1);
    pen.drawImage(image, -width / 2, -high, width, high);
    pen.restore();
  }

  /** La tela ondea: se dibuja a tiras, cada una un poco más arriba o más abajo. */
  drawFlag({ id, x, y, seat }) {
    const image = effects.image('bandera_' + seat);
    const { pen, time } = this;
    const [POLE, STRIP, scale] = [16, 6, 62 / 142];
    const { at } = this.raised.get(id);
    const up = Math.min(1, (time - at) / 0.55);
    const { naturalWidth: wide, naturalHeight: high } = image;
    pen.save();
    pen.translate(x - 24, y + 16);
    pen.scale(scale, scale * (up < 1 ? 1 + 2.2 * (up - 1) ** 3 + 1.2 * (up - 1) ** 2 : 1)); // sube y se pasa un poco
    pen.drawImage(image, 0, 0, POLE, high, 0, -high, POLE, high);
    for (let at = POLE; at < wide; at += STRIP) {
      const far = (at - POLE) / (wide - POLE);
      const part = Math.min(STRIP, wide - at);
      pen.drawImage(image, at, 0, part, high, at * (1 - far * 0.04), -high + Math.sin(time * 5.2 - far * 5.5 + x) * 7 * far, part + 0.8, high);
    }
    pen.restore();
  }

  /* ---- Humo ---- */
  smoke(step) {
    const { between, pick } = effects;
    const puff = ({ x, y, size, soot }) => this.add(soot ? 'soot' : 'puff', x, y, {
      vx: between(4, 9), vy: -between(11, 16), life: between(2, 2.8), size: size * between(0.55, 0.75), grow: 2.4, turn: between(-1, 1), spin: between(-0.4, 0.4), alpha: soot ? 0.62 : 0.8
    });
    const calm = this.chimneys.filter(({ soot }) => !soot);
    const most = Math.min(effects.level > 1 ? 9 : 4, Math.ceil(calm.length / 2));
    if (this.smoking.length < most) this.smoking.push({ from: pick(calm), left: between(3, 9), next: 0 });
    this.smoking = this.smoking.filter((fire) => {
      fire.left -= step;
      fire.next -= step;
      if (fire.next <= 0) { fire.next = between(0.5, 0.8); puff(fire.from); }
      return fire.left > 0;
    });
    this.nextSoot = (this.nextSoot || 0) - step;
    if (this.nextSoot > 0) return;
    this.nextSoot = 0.5;
    this.chimneys.filter(({ soot }) => soot).slice(0, effects.level > 1 ? 12 : 5).forEach((from) => { if (Math.random() < 0.8) puff(from); });
  }

  /* ---- Gaviotas ---- */
  drawGulls(step) {
    const { between } = effects;
    this.nextGulls -= step;
    if (this.nextGulls <= 0) {
      this.nextGulls = between(11, 20);
      const way = Math.random() < 0.5 ? 1 : -1;
      const y = between(this.top + (this.bottom - this.top) * 0.2, this.bottom - (this.bottom - this.top) * 0.25);
      for (let i = 0; i < 3; i++) this.gulls.push({ way, x: (way > 0 ? this.left - 30 : this.right + 30) - way * i * 34, y: y + (i % 2 ? 26 : 0) + between(-6, 6), speed: between(58, 66), beat: between(0, 6) });
    }
    this.gulls = this.gulls.filter((gull) => {
      gull.x += gull.way * gull.speed * step;
      gull.beat += step;
      const y = gull.y + Math.sin(gull.beat * 1.1) * 9;
      const { pen } = this;
      pen.globalAlpha = 0.16;
      pen.fillStyle = '#1b110c';
      pen.beginPath();
      pen.ellipse(gull.x + 12, y + 46, 9, 3, 0, 0, Math.PI * 2);
      pen.fill();
      pen.globalAlpha = 1;
      const isUp = gull.beat % 3.4 < 1.9 ? Math.sin(gull.beat * 15) > 0 : true; // aletea un rato y planea otro
      this.cell(isUp ? 'gullUp' : 'gullDown', gull.x, y + (isUp ? 0 : 15), 32, 0, 1, gull.way);
      return gull.way > 0 ? gull.x < this.right + 60 : gull.x > this.left - 60;
    });
  }

  /* ---- Ataques ---- */
  /** De from a to vuelan flechas o, con isSiege, rocas ardiendo. Da los milisegundos que faltan para el golpe; 0 si no hay efectos. */
  strike(from, to, { isSiege = false, isHeld = false, isFort = false } = {}) {
    if (!effects.on || !this.frameId && !this.waitId || !this.box.classList.contains('is-live')) return 0;
    if (this.waitId) { clearTimeout(this.waitId); this.waitId = 0; this.frameId = requestAnimationFrame(this.frame); } // la pregunta se quita ahora mismo
    const { between } = effects;
    const many = isSiege ? 3 : 7;
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    const flight = Math.min(0.72, 0.42 + far / 1400);
    for (let i = 0; i < many; i++) {
      const wide = isSiege ? 20 : 26;
      this.shots.push({
        name: isSiege ? 'boulder' : 'arrow', size: isSiege ? 50 : 60, isHeld, late: i * (isSiege ? 0.13 : 0.045), age: 0, flight, isLast: i === many - 1, isSiege, isFort, trail: isSiege ? 'smoke' : '',
        x: from.x + between(-12, 12), y: from.y + between(-14, 2), toX: to.x + between(-wide, wide), toY: to.y + (isSiege ? between(-46, -8) : between(-24, 8)), arc: Math.min(110, 46 + far * 0.2) * between(0.9, 1.1)
      });
    }
    if (isHeld) this.guard = { x: to.x, y: to.y - (isSiege ? 30 : 12), at: this.time + flight - 0.16 };
    return (flight + (isSiege ? 0.13 : 0.045)) * 1000;
  }

  /** Polvo de obra: aldeas nuevas. at: [{ x, y, size }]. Espera a que se vea el mapa. */
  build(at) {
    if (at.length) this.works = at;
  }

  raiseHomes() {
    const at = this.works;
    this.works = null;
    at.forEach(({ x, y, size }, i) => {
      this.add('dust', x, y + size * 0.3, { life: 1.1, size: size * 1.2, grow: 1.7, late: 0.3 + i * 0.16, alpha: 0.95 });
      this.add('burst', x, y, { life: 0.45, size: size * 0.6, grow: 1.8, late: 0.42 + i * 0.16, turn: i, top: true });
    });
  }
}

/** Los golpes entre el jugador y el guardián en un ataque: pasan un momento por encima de la pregunta. */
class EffectBlows extends EffectLayer {
  constructor() {
    super();
    this.canvas.classList.add('blows');
    this.canvas.hidden = true;
    document.body.append(this.canvas);
    this.kinds = { // con qué pega cada guardián; los demás tiran piedras
      fire: ['dragon', 'dragon_elder', 'dragon_baby', 'smith', 'pumpkin'],
      magic: ['sorceress', 'monk', 'bard', 'jester', 'inca', 'catrina'],
      potion: ['alchemist'],
      splash: ['nicholas'],
      arrow: ['soldier', 'archer', 'cupid', 'tamer', 'captain', 'knight']
    };
  }

  /** from y to: elementos de la pantalla. guardian: quién pega; sin él, el jugador. isLast: el golpe que lo derrota. */
  strike(from, to, { guardian = '', isLast = false } = {}) {
    if (!effects.on || !effects.image('efectos')) return;
    const { between } = effects;
    const place = (el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2, wide: Math.min(width, 260) / 2, high: height / 2 }; };
    const [a, b] = [place(from), place(to)];
    const kind = guardian ? Object.keys(this.kinds).find((name) => this.kinds[name].includes(guardian)) || 'stone' : isLast ? 'boulder' : 'arrow';
    const far = Math.hypot(b.x - a.x, b.y - a.y);
    const flight = 0.34 + Math.min(0.2, far / 2400);
    this.target = to;
    this.isBig = isLast || kind === 'fire';
    if (kind === 'fire') { // un chorro que se abre al llegar
      const way = Math.atan2(b.y - a.y, b.x - a.x);
      for (let i = 0; i < 26; i++) {
        const turn = way + between(-0.13, 0.13);
        this.add(['flame', 'flameLeft', 'flameRight'][i % 3], a.x, a.y, { vx: Math.cos(turn) * far / flight, vy: Math.sin(turn) * far / flight, life: flight * between(0.95, 1.12), size: 20, grow: 3.6, turn: turn + Math.PI / 2, late: i * 0.018 });
      }
      this.shots.push({ name: 'flame', size: 0, age: 0, late: 0.1, flight, x: a.x, y: a.y, toX: b.x, toY: b.y, arc: 0, kind, isLast: true });
      sound.knock(260, 0.7, 0.55);
    } else {
      const many = { arrow: 5, magic: 4, stone: 3, boulder: 3, potion: 2, splash: 3 }[kind];
      for (let i = 0; i < many; i++) {
        this.shots.push({
          name: kind, kind, size: { arrow: 58, boulder: 62, magic: 40, stone: 34 }[kind] || 46, age: 0, late: i * 0.06, flight, isLast: i === many - 1, spin: { magic: 9, stone: 12, potion: 7, splash: 7 }[kind], trail: { boulder: 'smoke', magic: 'magic' }[kind],
          x: a.x + between(-0.4, 0.4) * a.wide, y: a.y, toX: b.x + between(-0.5, 0.5) * b.wide, toY: b.y + between(-0.4, 0.4) * b.high, arc: Math.min(90, 20 + far * 0.18) * between(0.8, 1.2)
        });
      }
    }
    if (this.frameId) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.hidden = false;
    this.canvas.width = Math.round(this.canvas.clientWidth * sharp);
    this.canvas.height = Math.round(this.canvas.clientHeight * sharp);
    this.zoom = sharp;
    this.last = 0;
    this.frameId = requestAnimationFrame(this.frame);
  }

  frame(now) {
    const step = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
    this.last = now;
    this.draw(step);
    const isOver = !this.shots.length && !this.parts.length;
    this.canvas.hidden = isOver;
    this.frameId = isOver ? 0 : requestAnimationFrame(this.frame);
  }

  draw(step) {
    const { pen } = this;
    this.time += step;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    pen.setTransform(this.zoom, 0, 0, this.zoom, 0, 0);
    this.drawParts(step, false);
    this.drawShots();
    this.drawParts(0, true);
  }

  hit({ toX: x, toY: y, kind, isLast }) {
    const { between, pick } = effects;
    const mark = { magic: 'magic', potion: 'potion', splash: 'splash' }[kind] || 'burst';
    this.add(mark, x, y, { life: 0.35, size: kind === 'boulder' ? 62 : 34, grow: 1.9, turn: mark === 'burst' ? between(0, 3) : 0, top: true });
    if (kind === 'fire') for (let i = 0; i < 5; i++) this.add('soot', x + between(-40, 40), y, { vy: -between(30, 60), life: between(0.6, 0.9), size: 22, grow: 2, alpha: 0.7, turn: i });
    if (['boulder', 'stone'].includes(kind)) for (let i = 0; i < 4; i++) this.add('stone', x, y, { vx: between(-160, 160), vy: between(-220, -90), fall: 700, life: between(0.5, 0.8), size: between(10, 20), spin: between(-10, 10), top: true });
    if (!isLast) return;
    this.add('dust', x, y + 12, { life: 0.7, size: 60, grow: 1.7, alpha: 0.85 });
    this.shake([this.target]);
    sound.knock(this.isBig ? 150 : 520, 0.8, this.isBig ? 0.35 : 0.12);
  }
}

/** El efecto de victoria que lleva puesto el jugador, sobre toda la pantalla (también sobre la ventana del resultado). */
class EffectParty extends EffectLayer {
  /** Pide sus láminas; true cuando ya están. */
  static load(effect) {
    return ['efectos', 'fiesta', ...(effect === 'effect_dragon' ? ['dragon_vuelo'] : [])].map((name) => effects.image(name)).every(Boolean);
  }

  constructor(effect) {
    super();
    this.kind = effect.replace('effect_', '');
    this.canvas.dataset.effect = effect;
    this.canvas.className = 'sky';
    this.canvas.popover = 'manual';
    document.body.append(this.canvas);
    this.isFull = effects.on && effects.level > 1; // en un teléfono lento, la mitad de cosas
    this.coins = [];
    this.rockets = [];
    this.booms = [];
    this.fires = [];
    this.born = performance.now();
    this.frameId = requestAnimationFrame(this.frame);
  }

  open() {
    const { canvas } = this;
    if (canvas.showPopover) canvas.showPopover(); // por encima de las ventanas abiertas
    const sharp = this.isFull ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    [this.width, this.height] = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = Math.round(this.width * sharp);
    canvas.height = Math.round(this.height * sharp);
    this.zoom = sharp;
    this.unit = Math.max(0.8, Math.min(1.7, Math.min(this.width, this.height) / 390));
    this.isOpen = true;
    this['start_' + this.kind]();
  }

  close() {
    cancelAnimationFrame(this.frameId);
    this.canvas.remove();
  }

  frame(now) {
    this.frameId = requestAnimationFrame(this.frame);
    const waited = now - this.born;
    if (waited > (this.isOpen ? 11000 : 6000)) { this.close(); return; }
    if (!this.isOpen) {
      if (EffectParty.load(this.canvas.dataset.effect)) { this.born = this.last = now; this.open(); }
      return;
    }
    const step = Math.min(0.06, (now - this.last) / 1000);
    this.last = now;
    this.draw(step);
    if (this.time > this.end) this.close();
  }

  draw(step) {
    const { pen } = this;
    this.time += step;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    pen.setTransform(this.zoom, 0, 0, this.zoom, 0, 0);
    this['draw_' + this.kind](step);
  }

  /** Lo que pasa una sola vez al llegar su momento. */
  once(at, name) {
    if (this.time < at || (this.done || (this.done = {}))[name]) return false;
    this.done[name] = true;
    return true;
  }

  /* ---- Lluvia de monedas: un cofre que revienta ---- */
  start_coins() {
    const { between } = effects;
    this.end = 5.4;
    this.x = this.width / 2;
    this.big = Math.min(230 * this.unit, this.width * 0.55, this.height * 0.4);
    this.spot = (i) => ({ x: this.width * [0.5, 0.12, 0.88, 0.3, 0.7][i], size: this.big * [2, 1.7, 1.7, 1.4, 1.4][i] });
    for (let i = 0; i < (this.isFull ? 80 : 36); i++) this.toss(between(0, this.width), -30, between(-25, 25), between(40, 200), between(1.1, 3.3)); // la lluvia
  }

  toss(x, y, vx, vy, late) {
    const { between } = effects;
    const luck = Math.random();
    this.coins.push({ name: luck < 0.8 ? 'coin' : luck < 0.93 ? 'silver' : 'gem', x, y, vx, vy, age: -late, size: between(24, 40) * this.unit, turn: between(0, 6), spin: between(5, 11), hops: 0 });
  }

  draw_coins(step) {
    const { time, x, big, height } = this;
    const { between } = effects;
    const leave = Math.max(0, time - 4.5) ** 2 * big * 2.2; // al final todo baja y se va
    if (this.once(0.75, 'open')) {
      for (let i = 0; i < (this.isFull ? 60 : 28); i++) this.toss(x + between(-0.2, 0.2) * big, height - big * 0.5, between(-0.62, 0.62) * this.width, -between(0.8, 1.75) * Math.min(height, 640), i * 0.014);
      sound.knock(240, 0.8, 0.2);
      [0, 0.09, 0.2, 0.34, 0.5].forEach((delay, i) => sound.tone(1900 + i * 230, { type: 'sine', delay, length: 0.16, volume: 0.09 }));
    }
    [1, 2, 3, 4, 0].forEach((i) => { // los montones crecen con lo que cae
      const { x: at, size } = this.spot(i);
      const up = Math.min(1, Math.max(0, (time - 1.1 - i * 0.12) / 1.9));
      this.cell('pile', at, height + size * (0.02 - 0.36 * up * (2 - up)) + leave, size);
    });
    const rise = Math.min(1, time / 0.4);
    const pop = 1 - (1 - rise) ** 3 + Math.sin(rise * Math.PI) * 0.12;
    const isOpen = time > 0.75;
    const jump = isOpen ? Math.max(0, Math.sin(Math.min(1, (time - 0.75) / 0.3) * Math.PI)) : 0;
    const shiver = !isOpen && time > 0.42 ? Math.sin(time * 75) * 0.05 : 0;
    this.cell(isOpen ? 'chestOpen' : 'chest', x, height + big * (0.6 - pop) - jump * big * 0.1 + leave, big, shiver, 1, 1 - jump * 0.06, 1 + jump * 0.12);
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
        if (Math.random() < 0.3) this.add('sparkle', coin.x, ground - 8, { life: 0.4, size: 12, grow: 2, turn: coin.turn });
      }
      this.drawCoin(coin);
      return coin.y < height + 60;
    });
    if (isOpen && time < 4.4 && Math.random() < 0.3) this.add('sparkle', x + between(-0.45, 0.45) * big, height - big * between(0.3, 0.85), { life: 0.5, size: 10, grow: 2.6, spin: 2 });
    this.drawParts(step, false);
  }

  /** Gira sobre sí misma: de canto se le ve el borde. */
  drawCoin({ name, x, y, size, turn }) {
    if (name === 'gem') { this.cell(name, x, y, size * 0.85, turn * 0.5); return; }
    const { pen } = this;
    const face = Math.cos(turn);
    const thick = size * 0.09 * Math.sin(turn);
    pen.fillStyle = name === 'coin' ? '#8c5f1a' : '#6d7278';
    pen.beginPath();
    pen.ellipse(x + thick, y, Math.max(size * 0.05, Math.abs(face) * size * 0.46), size * 0.46, 0, 0, Math.PI * 2);
    pen.fill();
    this.cell(name, x, y, size, 0, 1, Math.max(0.04, Math.abs(face)));
  }

  /* ---- Fuegos artificiales ---- */
  start_fireworks() {
    const { between } = effects;
    this.end = 5;
    const { width, height } = this;
    const list = [[0.1, 0.28], [0.45, 0.72], [0.85, 0.5], [1.3, 0.18], [1.65, 0.84], [2.05, 0.4], [2.6, 0.2], [2.7, 0.8], [2.85, 0.5]];
    this.rockets = list.slice(0, this.isFull ? 9 : 6).map(([at, part], i) => ({
      at, x: width * (part + (0.5 - part) * 0.45), toX: width * part, toY: height * between(0.2, 0.42), life: between(0.55, 0.7), color: i % 4, size: (i === 8 ? 330 : between(190, 250)) * this.unit * (width > height ? 1 : 0.9)
    }));
  }

  draw_fireworks(step) {
    const { pen, time, width, height, unit } = this;
    const { between } = effects;
    pen.fillStyle = `rgba(14, 9, 26, ${0.42 * Math.min(1, time * 3, Math.max(0, this.end - time) * 1.4)})`; // anochece un momento
    pen.fillRect(0, 0, width, height);
    this.rockets = this.rockets.filter((rocket) => {
      const part = (time - rocket.at) / rocket.life;
      if (part < 0) return true;
      if (!rocket.isUp) { rocket.isUp = true; sound.tone(520, { type: 'sine', length: rocket.life, volume: 0.05, slideTo: 1500 }); }
      if (part >= 1) { this.boom(rocket); return false; }
      const up = 1 - (1 - part) ** 1.7;
      const x = rocket.x + (rocket.toX - rocket.x) * up;
      const y = height + 40 + (rocket.toY - height - 40) * up;
      const turn = Math.atan2(rocket.toX - rocket.x, height + 40 - rocket.toY);
      this.cell('rocket', x, y, 84 * unit, turn);
      const tail = 40 * unit;
      this.add(Math.random() < 0.5 ? 'flame' : 'sparkle', x - Math.sin(turn) * tail, y + Math.cos(turn) * tail, { vx: between(-24, 24), vy: between(40, 120), life: 0.4, size: between(9, 17) * unit, grow: 0.5, turn: Math.PI + turn });
      return true;
    });
    this.booms = this.booms.filter((boom) => {
      boom.age += step;
      const part = boom.age / 1.25;
      if (part >= 1) return false;
      const wide = 1 - (1 - Math.min(1, boom.age / 0.42)) ** 3;
      if (boom.age < 0.14) { // fogonazo
        const flash = pen.createRadialGradient(boom.x, boom.y, 0, boom.x, boom.y, boom.size);
        flash.addColorStop(0, `rgba(255, 243, 196, ${0.75 * (1 - boom.age / 0.14)})`);
        flash.addColorStop(1, 'rgba(255, 243, 196, 0)');
        pen.fillStyle = flash;
        pen.fillRect(boom.x - boom.size, boom.y - boom.size, boom.size * 2, boom.size * 2);
      }
      const drop = Math.max(0, part - 0.35) ** 2 * 60 * unit;
      this.cell('boom' + boom.color, boom.x, boom.y + drop, boom.size * (0.15 + 0.85 * wide + part * 0.12), boom.turn, Math.min(1, (1 - part) * 2));
      return true;
    });
    this.drawParts(step, false);
  }

  boom({ toX: x, toY: y, size, color }) {
    const { between } = effects;
    this.booms.push({ x, y, size, color, age: 0, turn: between(-0.5, 0.5) });
    for (let i = 0; i < (this.isFull ? 16 : 8); i++) {
      const angle = Math.PI * 2 * i / (this.isFull ? 16 : 8) + between(-0.15, 0.15);
      const speed = size * between(0.75, 1.15);
      this.add('sparkle', x, y, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20, fall: 210, life: between(0.8, 1.5), size: between(12, 22) * this.unit, grow: 0.5, spin: between(-5, 5), late: 0.08 });
    }
    sound.knock(130, 0.7, 0.4);
    sound.knock(2600, 0.14, 0.5);
  }

  /* ---- Aliento de dragón: cruza la pantalla y prende el suelo ---- */
  start_dragon() {
    this.end = 5.2;
    this.big = Math.max(250, Math.min(this.width * 0.62, this.height * 0.95, 560));
    sound.tone(150, { type: 'sawtooth', length: 0.9, volume: 0.1, slideTo: 62, delay: 0.25 });
    sound.knock(120, 0.8, 0.9);
  }

  draw_dragon(step) {
    const { pen, time, width, height, big, unit } = this;
    const { between, pick } = effects;
    // Entra deprisa, se frena para echar fuego y sale deprisa
    const part = time / 4.1;
    const way = part < 0.3 ? 0.42 * (1 - (1 - part / 0.3) ** 2) : part < 0.72 ? 0.42 + (part - 0.3) * 0.36 : 0.571 + ((part - 0.72) / 0.28) ** 2 * 0.6 + (part - 0.72) * 0.36;
    const x = -big * 0.6 + way * (width + big * 1.2) - (width < height ? big * 0.2 : 0);
    const y = height * (width < height ? 0.3 : 0.36) + Math.sin(time * 5.5) * big * 0.035 - (part > 0.72 ? ((part - 0.72) / 0.28) ** 2 * height * 0.3 : 0);
    const mouth = { x: x + big * 0.44, y: y + big * 0.05 };
    const isFire = time > 1.05 && time < 3.05;
    if (this.once(1.05, 'fire')) { sound.knock(300, 0.8, 1.1); sound.knock(700, 0.3, 1.6); }
    if (isFire) {
      for (let i = 0; i < (this.isFull ? 3 : 1); i++) {
        const angle = (width < height ? 1.2 : 0.62) + Math.sin(time * 3.1) * 0.24 + between(-0.16, 0.16);
        const speed = between(0.75, 1.05) * Math.max(height * (width < height ? 0.75 : 1), width * 0.6);
        this.add(pick(['flame', 'flameLeft', 'flameRight']), mouth.x, mouth.y, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: between(0.5, 0.85), size: 26 * unit, grow: 5.2, turn: angle + Math.PI / 2, top: true });
      }
      if (Math.random() < 0.35) this.add('soot', mouth.x + between(60, 220) * unit, mouth.y + between(40, 160) * unit, { vy: -50, vx: 30, life: 1, size: 34 * unit, grow: 2.4, alpha: 0.5, turn: time });
    }
    // El suelo se va prendiendo por donde pasa el fuego
    const reach = isFire ? Math.min(1.05, (time - 1.45) / 1.35) : 0;
    const gap = (this.isFull ? 34 : 62) * unit;
    while (isFire && reach > 0 && this.fires.length * gap < reach * width) this.fires.push({ x: this.fires.length * gap + between(-6, 6), size: between(70, 125) * unit, at: time, life: between(1.5, 2.3), turn: Math.floor(between(0, 9)) });
    for (const { x: at, size, at: lit, life, turn } of this.fires) {
      const age = time - lit;
      if (age > life) continue;
      const high = Math.min(1, age * 4, (life - age) * 2);
      const tall = high * (0.94 + 0.12 * Math.sin(time * 12 + turn));
      this.cell(['flame', 'flameLeft', 'flameRight'][Math.floor(time * 8 + turn) % 3], at, height + 6 - size * 0.46 * tall, size, 0, Math.min(1, high * 1.4), 1, tall);
      if (Math.random() < 0.02) this.add('sparkle', at, height - size * 0.6, { vx: between(-20, 20), vy: -between(60, 150), life: between(0.7, 1.2), size: 10 * unit, grow: 0.4, spin: 4 });
    }
    this.drawParts(step, false);
    const sheet = effects.image('dragon_vuelo'); // 2 × 2: alas arriba, medio arriba, al medio y abajo
    const [wide, high] = [sheet.naturalWidth / 2, sheet.naturalHeight / 2];
    const n = [0, 1, 2, 3, 2, 1][Math.floor(time * (isFire ? 9 : 12)) % 6];
    const tall = big * high / wide;
    pen.save();
    pen.translate(x, y);
    pen.rotate(isFire ? 0.06 : part > 0.72 ? -0.16 : 0.02);
    pen.drawImage(sheet, n % 2 * wide, Math.floor(n / 2) * high, wide, high, -big / 2, -tall / 2, big, tall);
    pen.restore();
    this.drawParts(0, true);
  }
}
