/* =========================================================
   Las cuatro tierras de «Mi reino»: el suelo y los alrededores de cada una, el mar del muelle, el foso del castillo y su
   puente levadizo. Solo dibujan. Las usa el mapa (CityMap, en ciudad.js).
   ========================================================= */
const LAND_SHEET = 'ciudad/tierras.webp?v=1';
/** Como CITY_ART: x, y, ancho y alto en la lámina; esquina de delante; parte del ancho que ocupa la base, y cuánto sube. */
const LAND_ART = {
  castle: [2614, 1021, 959, 1014, 0.55, 0.98, 3],
  fort1: [12, 12, 939, 959, 0.5, 1, 3.45],
  fort2: [963, 12, 800, 997, 0.4704, 1.1747, 0.86],
  fort3: [1775, 12, 939, 959, 0.5, 1, 3.45],
  fort4: [2726, 12, 939, 959, 0.5, 1, 3.45],
  boat: [12, 1021, 520, 584, 0.5, 0.46, 0],
  lighthouse: [544, 1021, 560, 692, 0.5, 1.25, 0],
  peak: [1116, 1021, 700, 566, 0.5, 0.92, 0],
  snowPine: [1828, 1021, 250, 341, 0.507, 1.3, 5],
  snowOak: [2090, 1021, 250, 270, 0.528, 1, 5],
  snowRocks: [2352, 1021, 250, 186, 0.5, 1.2, 5]
};
/** Dónde pisa el guardián, en la cima: de 0 a 1 del dibujo. */
const LAND_TOPS = { castle: [0.4848, 0.2632], fort1: [0.5, 0.1364], fort2: [0.4704, 0.1312], fort3: [0.5, 0.1364], fort4: [0.5, 0.1364] };
const LAND_STILL = ['rocks', 'snowRocks', 'peak', 'lighthouse', 'boat']; // lo que no mece el viento
/** Cada tierra: tono del suelo de fuera y del suyo, qué crece alrededor y cuánto. */
const LAND_LOOKS = {
  1: { out: '#8fa05c', own: '#e4f0b4', wild: ['oak', 'pine', 'pine', 'oak', 'bush', 'pine', 'rocks', 'oak'], many: 1 },
  2: { out: '#a6ad66', own: '#eff1ba', wild: ['oak', 'bush', 'rocks', 'oak', 'bush', 'pine'], many: 0.7 },
  3: { out: '#5d7a44', own: '#bcd592', wild: ['pine', 'pine', 'oak', 'pine', 'bush', 'pine', 'oak'], many: 1.55, big: 1.16 },
  4: { out: '#b9c9de', own: '#ffffff', wild: ['snowPine', 'snowPine', 'snowRocks', 'snowPine', 'snowOak'], many: 0.95, snow: true }
};
const LAND_SEA = 24;   // el mar del muelle empieza en esta fila
const LAND_DROP = 0.5; // y queda esto más abajo que el suelo, en casillas
const MOAT = { out: 14.12, in: 15.7, deep: 0.42 }; // orillas del foso, en casillas; por el otro lado, lo mismo desde el 36
const GATE = { left: 17.7, right: 19.12, hinge: 19.7, long: 2.22, high: 1.5 }; // la puerta del castillo y su puente

class CityLands {
  constructor(map) {
    this.map = map;
    this.gate = { open: 0 }; // 1: el puente bajado
    this.woods = {};
  }

  static FRAMES = { moat: [-256, 518, 512, 296], bridge: [-138, 610, 120, 156] }; // lo que ocupan, como frameOf
  static mix(a, b, k) { return a + (b - a) * k; }
  static at(x, y, z = 0) { return [(x - y) * 32, (x + y) * 18.5 - z * 36.9]; }

  async load() {
    const [sheet, water, snow, bands] = await Promise.all([LAND_SHEET, 'ciudad/agua.webp?v=1', 'ciudad/nieve.webp?v=1', 'ciudad/bandas.webp?v=1'].map((url) => motor.load(url)));
    const { stage } = this.map;
    this.sheet = this.map.big(sheet);
    [this.sea, this.snow, this.bands] = [water, snow, bands].map((image) => stage.picture(image, { tile: true, mips: true }));
    return sheet;
  }

  get look() { return LAND_LOOKS[this.map.land]; }
  get isHarbour() { return this.map.land === 2; }
  get ground() { return this.look.snow ? this.snow : this.map.ground; }

  /** El foso y el puente que tiene la ciudad que se ve, si son de esta tierra. */
  find(kind) { return this.map.things.find((one) => one.id && one.kind === kind); }
  /** Lo que lleva una obra, de 0 a 1. */
  static done({ kind, data }) { return 1 - (kingdom.left(data, 'work') || 0) / (kingdom.plan(kind).work * 60 || 1); }

  /* ---- Alrededores ---- */
  /** Árboles y piedras de una tierra: siempre los mismos en el mismo sitio. */
  wild() {
    const { land } = this.map;
    if (!this.woods[land]) {
      const { wild, many, big = 1, snow } = this.look;
      let seed = land * 7;
      const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const woods = this.woods[land] = [];
      for (let by = -3; by < 12; by++) for (let bx = -3; bx < 12; bx++) {
        const inside = bx >= 0 && by >= 0 && bx < 9 && by < 9;
        for (let i = Math.round((inside ? 6 : 9) * many); i > 0; i--) {
          const one = { kind: wild[Math.floor(next() * wild.length)], x: bx * 4 + 0.2 + next() * 2.9, y: by * 4 + 0.2 + next() * 2.9, size: 0.8, big: (0.8 + next() * 0.45) * big, plot: inside ? by * 9 + bx : -1 };
          if (!this.isHarbour || one.y < LAND_SEA - 1.6) woods.push(one);
        }
      }
      if (snow) for (let i = -10; i < 44; i += 7) [[i, -6 - next() * 4], [-6 - next() * 4, i]].forEach(([x, y]) => woods.push({ kind: 'peak', x, y, size: 4, big: 1 + next() * 0.7, plot: -1 }));
      if (this.isHarbour) woods.push({ kind: 'lighthouse', x: 27, y: 27, size: 3, plot: -1 }, { kind: 'boat', x: 20.6, y: 28.4, size: 1, plot: -1 });
    }
    return this.woods[land];
  }

  /** ¿Es mar? */
  isSea(plot) { return this.isHarbour && plot >= LAND_SEA / 4 * 9; }

  /* ---- Piezas ---- */
  /** Un cuadrilátero pintado con una tira de ciudad/bandas.webp: 0 piedra, 1 tierra, 2 tablas, 3 bordillo. high: qué parte de su alto se usa. corners: arriba a la izquierda, arriba a la derecha y los dos de abajo. */
  band(n, corners, from, to, color, high = 1) {
    const { stage } = this.map;
    const [v1, v2] = [(n * 128 + 5) / 512, (n * 128 + 5 + 118 * high) / 512];
    const [a, b, c, d] = corners;
    stage.use(this.bands);
    stage.quad([...a, from, v1, ...b, to, v1, ...c, from, v2, ...d, to, v2], 0, 0, 0, 0, 0, stage.tint(color));
  }

  plain(corners, color, alpha = 1) {
    const { stage } = this.map;
    stage.use(stage.white);
    stage.quad(corners.flatMap(([x, y]) => [x, y, 0.5, 0.5]), 0, 0, 0, 0, 0, stage.tint(color, alpha));
  }

  /** Agua que se mueve: dos capas de olas que se cruzan. */
  water(corners, color = '#fff', alpha = 1) {
    const { stage } = this.map;
    const time = effects.on ? stage.time : 0;
    stage.use(this.sea);
    const wave = (wide, high, dx, dy) => corners.flatMap(([x, y]) => [x, y, x / wide + dx, y / high + dy]);
    stage.quad(wave(330, 210, time * 0.012, Math.sin(time * 0.35) * 0.012), 0, 0, 0, 0, 0, stage.tint(color, alpha));
    stage.quad(wave(-470, 280, time * 0.014, time * 0.009), 0, 0, 0, 0, 0, stage.tint(color, alpha * 0.42));
  }

  /** Una pared vertical, de una casilla a otra, desde lo alto hasta deep casillas más abajo. */
  wall(n, x1, y1, x2, y2, deep, color, top = 0, [cut1, cut2] = [0, 0]) { // cut: lo que tapa el suelo de delante en cada punta de abajo
    const far = Math.hypot(x2 - x1, y2 - y1);
    const from = x1 + y1;
    const [dx, dy] = [(x2 - x1) / far, (y2 - y1) / far];
    this.band(n, [CityLands.at(x1, y1, top), CityLands.at(x2, y2, top), CityLands.at(x1 + dx * cut1, y1 + dy * cut1, top - deep), CityLands.at(x2 - dx * cut2, y2 - dy * cut2, top - deep)], from / 3.4, (from + far) / 3.4, color, n < 2 ? Math.min(1, deep / 0.95) : 1);
  }

  /** Contornos de tinta, como los de los dibujos. */
  ink(corners, wide = 1.7) { for (let i = 1; i < corners.length; i++) this.map.stage.line(...CityLands.at(...corners[i - 1]), ...CityLands.at(...corners[i]), wide, '#4a3623', { alpha: 0.9 }); }

  /** La espuma, donde el agua toca una pared. */
  foam(x1, y1, x2, y2, z, wide = 3) {
    const { stage } = this.map;
    const far = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 1.3));
    const at = (i, more) => CityLands.at(CityLands.mix(x1, x2, i / far), CityLands.mix(y1, y2, i / far), z - more);
    for (let i = 0; i < far; i++) {
      const beat = effects.on ? Math.sin(stage.time * 1.7 + i * 1.9 + x1) * 0.5 + 0.5 : 0.5;
      stage.line(...at(i, 0.03), ...at(i + 1, 0.03), wide + beat * 1.6, '#e9f8fb', { alpha: 0.45 + beat * 0.3 });
    }
  }

  /* ---- Suelo ---- */
  drawGround(left, top, right, bottom) {
    const { map } = this;
    const { stage } = map;
    const { ground } = this;
    stage.use(ground);
    stage.quad([left, top, right, top, left, bottom, right, bottom].flatMap((v, i, all) => (i % 2 ? [] : [v, all[i + 1], v / 400, all[i + 1] / 400])), 0, 0, 0, 0, 0, stage.tint(this.look.out));
    const lawn = stage.tint(this.look.own);
    map.own.forEach((plot) => map.diamond(plot % 9 * 4, Math.floor(plot / 9) * 4, plot % 9 * 4 + 4, Math.floor(plot / 9) * 4 + 4, lawn, ground));
    map.edges.forEach(([x1, y1, x2, y2]) => {
      if (this.isHarbour && y1 === LAND_SEA && y2 === LAND_SEA) return; // ahí está el muelle
      const [a, b] = [CityMap.spot(x1, y1), CityMap.spot(x2, y2)];
      stage.line(a[0], a[1] + 1.5, b[0], b[1] + 1.5, 6, this.look.snow ? '#7f8fa8' : '#4b5a26', { alpha: 0.5 });
      stage.line(a[0], a[1], b[0], b[1], 2.6, this.look.snow ? '#a8794a' : '#c9a25e', { alpha: 0.95 });
    });
    if (this.isHarbour) this.drawSea();
  }

  /** El mar, con el muro del muelle y su pasarela de madera. */
  drawSea() {
    const { at } = CityLands;
    const [from, to, z] = [-44, 80, -LAND_DROP];
    this.water([at(from, LAND_SEA, z), at(to, LAND_SEA, z), at(from, 100, z), at(to, 100, z)], '#e9f3f2');
    this.plain([at(from, LAND_SEA, z), at(to, LAND_SEA, z), at(from, LAND_SEA + 0.5, z), at(to, LAND_SEA + 0.5, z)], '#0a2f3a', 0.28); // la sombra del muro
    this.wall(0, from, LAND_SEA, to, LAND_SEA, LAND_DROP, '#e2d3b4');
    this.foam(-8, LAND_SEA, 44, LAND_SEA, z);
    this.band(3, [at(from, LAND_SEA - 0.55), at(to, LAND_SEA - 0.55), at(from, LAND_SEA), at(to, LAND_SEA)], from / 3, to / 3, '#e9dcc0');
    this.ink([[from, LAND_SEA - 0.55], [to, LAND_SEA - 0.55]]);
    this.ink([[from, LAND_SEA], [to, LAND_SEA]]);
    this.drawPier(16.55, 18.45, LAND_SEA - 0.1, 31.5);
  }

  drawPier(x1, x2, y1, y2) {
    const { at } = CityLands;
    const { stage } = this.map;
    const z = -LAND_DROP;
    this.plain([at(x1 + 0.5, y1 + 0.3, z), at(x2 + 0.5, y1 + 0.3, z), at(x1 + 0.5, y2 + 0.4, z), at(x2 + 0.5, y2 + 0.4, z)], '#06242e', 0.3);
    for (let y = y1 + 1; y < y2 + 0.2; y += 1.6) [x1 + 0.12, x2 - 0.06].forEach((x) => {
      const [[ax, ay], [bx, by]] = [at(x, Math.min(y, y2 - 0.05)), at(x, Math.min(y, y2 - 0.05), z - 0.1)];
      stage.line(ax, ay, bx, by, 6, '#3a2414');
      stage.line(ax - 1, ay, bx - 1, by, 3, '#7a5230');
      stage.oval(bx, by, 8, 4, '#e9f8fb', { alpha: 0.5, soft: 3 });
    });
    this.wall(2, x2, y1, x2, y2, 0.13, '#8a6a4a');
    this.wall(2, x1, y2, x2, y2, 0.13, '#a07c56');
    this.band(2, [at(x2, y1), at(x2, y2), at(x1, y1), at(x1, y2)], 0, (y2 - y1) / 1.7, '#f1dcbb');
    stage.line(...at(x1, y1), ...at(x1, y2), 2.4, '#4a2f1b');
    stage.line(...at(x2, y1), ...at(x2, y2), 2.4, '#4a2f1b');
    stage.line(...at(x1, y2), ...at(x2, y2), 2.4, '#4a2f1b');
  }

  /* ---- Foso ---- */
  /** El hoyo alrededor del castillo; mientras se cava, de tierra y sin agua. */
  drawMoat() {
    const moat = this.find('moat');
    if (!moat) return;
    const { map } = this;
    const { at } = CityLands;
    const done = CityLands.done(moat);
    const isWet = done >= 1;
    const [a, d, b, c] = [MOAT.out, 36 - MOAT.out, MOAT.in, 36 - MOAT.in]; // orilla de fuera a-d y la isla del castillo b-c
    const deep = MOAT.deep * Math.min(1, 0.25 + done * 1.5);
    const look = done < 0.5 ? 1 : 0;
    const hole = [at(a, a), at(d, a), at(a, d), at(d, d)];
    if (isWet) this.water(hole, '#e2efee');
    else {
      map.stage.use(map.ground);
      map.stage.quad(hole.flatMap(([x, y]) => [x, y, x / 300, y / 300]), 0, 0, 0, 0, 0, map.stage.tint('#8a6238'));
    }
    // Las paredes que se ven: las del fondo y las dos de delante de la isla
    this.wall(look, a, a, d, a, deep, '#b7a88c', 0, [0, deep]);
    this.wall(look, a, d, a, a, deep, '#d8c8a8', 0, [deep, 0]);
    const end = d - deep;
    this.plain([at(a, a, -deep), at(end, a, -deep), at(a + 0.4, a + 0.4, -deep), at(end, a + 0.4, -deep)], '#06222c', 0.3); // su sombra
    this.plain([at(a, a, -deep), at(a + 0.4, a + 0.4, -deep), at(a, end, -deep), at(a + 0.4, end, -deep)], '#06222c', 0.3);
    if (isWet) { this.foam(a, a, end, a, -deep, 2); this.foam(a, a, a, end, -deep, 2); }
    this.wall(look, b, c, c, c, deep, '#efe0c0');
    this.wall(look, c, c, c, b, deep, '#c6b594');
    if (isWet) { this.foam(b, c, c, c, -deep, 2); this.foam(c, b, c, c, -deep, 2); }
    map.diamond(b, b, c, c, map.stage.tint(this.look.own), this.ground);
    map.diamond(b, b, c, c, map.stage.tint('#8d7a50', 0.35));
    // Bordillo de piedra en las dos orillas
    if (done < 0.5) return;
    const kerb = (x1, y1, x2, y2, dx, dy, color) => this.band(3, [at(x1, y1), at(x2, y2), at(x1 + dx, y1 + dy), at(x2 + dx, y2 + dy)], (x1 + y1) / 3, (x2 + y2) / 3, color);
    const wide = 0.24;
    kerb(a - wide, a - wide, d + wide, a - wide, 0, wide, '#e8dabb');
    kerb(a - wide, a - wide, a - wide, d + wide, wide, 0, '#e8dabb');
    kerb(a - wide, d, d + wide, d, 0, wide, '#fff2d2');
    kerb(d, a - wide, d, d + wide, wide, 0, '#f3e4c4');
    kerb(b, c - wide, c, c - wide, 0, wide, '#fff2d2');
    kerb(c - wide, b, c - wide, c, wide, 0, '#f3e4c4');
    const square = (from, to) => this.ink([[from, from], [to, from], [to, to], [from, to], [from, from]]);
    square(a - wide, d + wide);
    square(a, d);
    square(b, c);
    this.ink([[c - wide, b], [c - wide, c - wide], [b, c - wide]], 1.2);
    this.ink([[b, c], [b, c, -deep], [c, c, -deep], [c, b, -deep], [c, b]]);
    this.ink([[c, c], [c, c, -deep]]);
  }

  /* ---- Puente ---- */
  /** ¿Hay puente levadizo y está terminado? */
  get hasBridge() { const bridge = this.find('bridge'); return Boolean(bridge && CityLands.done(bridge) >= 1); }

  /** Baja o sube el puente. */
  swing(open, now) {
    const { map } = this;
    if (now || !effects.on) { map.stage.moves = map.stage.moves.filter(({ target }) => target !== this.gate); this.gate.open = open; return; }
    if (this.gate.open === open) return;
    const long = open ? 1.7 : 1.9;
    for (let i = 0; i < 9; i++) sound.tone(150 + i % 2 * 45, { type: 'square', delay: i * long / 10, length: 0.045, volume: 0.05 });
    if (open) sound.tone(82, { type: 'triangle', delay: long * 0.93, length: 0.3, volume: 0.42, slideTo: 44 });
    map.stage.go(this.gate, { open }, long, { how: open ? 'bounce' : 'in' });
  }

  /** El puente levadizo, delante del castillo. Sin él, o en obras, unas tablas para cruzar el foso. */
  drawBridge() {
    if (!this.find('moat')) return;
    const bridge = this.find('bridge');
    const { at } = CityLands;
    const { stage } = this.map;
    const { left, right, hinge, long, high } = GATE;
    if (!bridge || CityLands.done(bridge) < 1) {
      const [x1, x2] = [18.05, 18.75];
      this.wall(2, x2, hinge, x2, hinge + long, 0.08, '#7d5d3e');
      this.band(2, [at(x2, hinge), at(x2, hinge + long), at(x1, hinge), at(x1, hinge + long)], 0, 1.25, '#dcc09a');
      stage.line(...at(x1, hinge), ...at(x1, hinge + long), 1.6, '#4a2f1b');
      stage.line(...at(x2, hinge), ...at(x2, hinge + long), 1.6, '#4a2f1b');
      return;
    }
    const turn = (1 - this.gate.open) * 1.46;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const on = (x, far, up = 0) => at(x, hinge + far * cos - up * sin, far * sin + up * cos); // un punto de las tablas
    const isBelow = turn > 0.785; // ya casi subido, se le ve la parte de abajo
    if (this.gate.open > 0.02) { // sombra sobre el agua
      const far = Math.min(1.8, long * cos);
      const near = 36 - MOAT.in + 0.08;
      if (hinge + far > near) this.plain([at(left, near, -0.35), at(right, near, -0.35), at(left, hinge + far, -0.35), at(right, hinge + far, -0.35)], '#06222c', 0.3 * this.gate.open);
    }
    const thick = 0.11;
    const chain = (x) => {
      const [a, b] = [at(x, hinge - 0.1, high), on(x, long * 0.9)];
      const many = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
      stage.line(...a, ...b, 2.6, '#2a2320');
      for (let i = 0; i < many; i++) {
        const [k1, k2] = [(i + 0.2) / many, (i + 0.75) / many];
        stage.line(CityLands.mix(a[0], b[0], k1), CityLands.mix(a[1], b[1], k1), CityLands.mix(a[0], b[0], k2), CityLands.mix(a[1], b[1], k2), 1.1, '#b9b2a6');
      }
    };
    chain(left + 0.05);
    // Las tablas: cara, canto de la derecha y punta
    this.band(2, [on(right, 0), on(right, long), on(right, 0, -thick), on(right, long, -thick)], 0, 1.2, '#7d5d3e');
    if (!isBelow) this.band(2, [on(left, long), on(right, long), on(left, long, -thick), on(right, long, -thick)], 0, 0.9, '#94714c');
    const face = isBelow ? -thick : 0;
    this.band(2, [on(right, 0, face), on(right, long, face), on(left, 0, face), on(left, long, face)], 0, 1.3, isBelow ? '#c39a6c' : '#f0d6ae');
    if (isBelow) this.band(2, [on(left, long, 0), on(right, long, 0), on(left, long, -thick), on(right, long, -thick)], 0, 0.9, '#e2c398');
    [0.5, 1.2, 1.9].forEach((far) => { // herrajes
      stage.line(...on(left + 0.03, far, face), ...on(right - 0.03, far, face), 3.2, '#2f2a28');
      stage.line(...on(left + 0.03, far, face + 0.01), ...on(right - 0.03, far, face + 0.01), 1, '#8d867c', { alpha: 0.8 });
    });
    [[left, 0, left, long], [right, 0, right, long], [left, long, right, long]].forEach(([x1, f1, x2, f2]) => stage.line(...on(x1, f1, face), ...on(x2, f2, face), 2, '#3d2615'));
    chain(right - 0.05);
  }

  /** ¿Cae ese punto en el puente, esté como esté? */
  isOnBridge(px, py) {
    const [x, y] = CityMap.cell(px, py);
    if (this.gate.open > 0.5) return x > GATE.left - 0.2 && x < GATE.right + 0.2 && y > GATE.hinge && y < GATE.hinge + GATE.long + 0.2;
    const [[l], [r, b]] = [CityLands.at(GATE.left, GATE.hinge), CityLands.at(GATE.right, GATE.hinge)];
    return px > l - 6 && px < r + 6 && py > b - 92 && py < b + 6;
  }

  /* ---- Lo que hay en el mar y el tiempo que hace ---- */
  /** El barco se mece, y el faro alumbra. */
  drawOut(one) {
    const { stage } = this.map;
    const [l, t, w, h] = one.frame;
    const time = effects.on ? stage.time : 0;
    if (one.kind === 'peak') { stage.sprite(this.sheet, l + w / 2, t + h / 2, w, h, { from: LAND_ART.peak.slice(0, 4) }); return; }
    const isBoat = one.kind === 'boat';
    const base = t + h;
    stage.oval(l + w * 0.5, base - h * (isBoat ? 0.05 : 0.09), w * (isBoat ? 0.46 : 0.52), h * (isBoat ? 0.08 : 0.12), '#06242e', { alpha: 0.42, soft: 8 });
    for (let i = 0; i < 2; i++) { // ondas
      const k = (time * 0.22 + i / 2) % 1;
      stage.oval(l + w * 0.5, base - h * (isBoat ? 0.05 : 0.1), w * (0.48 + k * 0.16), h * (isBoat ? 0.08 : 0.12) * (1 + k * 0.35), '#e9f8fb', { alpha: 0.2 * (1 - k), soft: 5 });
    }
    stage.save();
    stage.translate(l + w / 2, base - h * 0.06 + (isBoat ? Math.sin(time * 1.1) * 2.2 : 0));
    if (isBoat) stage.turn(Math.sin(time * 0.8) * 0.022);
    stage.sprite(this.sheet, 0, -h * 0.44, w, h, { from: LAND_ART[one.kind].slice(0, 4) });
    stage.restore();
    if (!isBoat && effects.on) stage.glow(l + w * 0.5, t + h * 0.13, 58, '#ffd36b', 0.3 + Math.max(0, Math.sin(time * 1.3)) * 0.35);
  }

  /** Nieve en la montaña y luciérnagas en el bosque. */
  drawAir(left, right, top, bottom) {
    const { stage, land } = this.map;
    if (!effects.on || effects.level < 2) return;
    const [wide, high] = [right - left + 60, bottom - top + 60];
    const wrap = (value, size) => ((value % size) + size) % size;
    if (land === 4) {
      for (let i = 0; i < 64; i++) {
        const seed = i * 7.31;
        const size = 2.4 + i % 4 * 1.3;
        const x = wrap(seed * 97 + Math.sin(stage.time * 0.7 + seed) * 22 + stage.time * 9 - left, wide);
        const y = wrap(seed * 53 + stage.time * (22 + size * 7) - top, high);
        stage.disc(left - 30 + x, top - 30 + y, size, '#ffffff', { alpha: 0.85, soft: size * 0.7 });
      }
    } else if (land === 3) {
      for (let i = 0; i < 18; i++) {
        const x = wrap(i * 211.7 + Math.sin(stage.time * 0.5 + i) * 44 - left, wide);
        const y = wrap(i * 157.3 + Math.cos(stage.time * 0.4 + i * 2) * 30 - top, high);
        stage.glow(left - 30 + x, top - 30 + y, 13, '#f7ff9a', 0.25 + Math.sin(stage.time * 2.2 + i * 1.7) * 0.25);
      }
    }
  }
}
