/* =========================================================
   Las calles de «Mi reino». Se trazan solas, del castillo a cada edificio y a la salida, y se rehacen al construir o mover
   algo; hasta que el jugador las cambia a mano: desde entonces son las suyas (place.roads). No ocupan sitio: se puede
   construir encima. Las usa el mapa (CityMap, en ciudad.js).
   ========================================================= */
const ROAD_SHEET = 'ciudad/calles.webp?v=1';
const ROAD_UNIT = 4.4; // píxeles de la lámina por unidad del dibujo
/** Losetas de 211 × 124, 8 por fila: de tierra y, desde la 32, de adoquines. Se eligen sumando por dónde sigue la calle. */
const ROAD_TILE = { wide: 211, high: 124, unit: 3.2 };
const ROAD_WAYS = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]; // lo que suma, y hacia dónde: arriba a la derecha, abajo a la derecha, abajo a la izquierda, arriba a la izquierda
const ROAD_FOLK = ['farmer', 'maid', 'trader', 'boy', 'monk', 'lady'];
/** Cada pieza en la lámina: x, y, ancho y alto en píxeles; y dónde pisa, en unidades desde su esquina. */
const ROAD_ART = {
  stall: [4, 1000, 302, 352, 34.3, 62.7],
  cart: [310, 1000, 271, 221, 37.2, 34.7],
  bridgeX: [585, 1000, 261, 213, 29.0, 14.3],
  bridgeY: [850, 1000, 261, 213, 30.3, 14.3],
  lamp: [1115, 1000, 121, 263, 9.3, 55.0],
  crates: [1240, 1000, 170, 170, 19.3, 30.3],
  barrels: [1414, 1000, 153, 136, 16.3, 22.7],
  hay: [1571, 1000, 197, 138, 22.3, 21.2],
  bench: [1772, 1000, 153, 111, 17.3, 18.0],
  stone: [1929, 1000, 86, 100, 10.0, 17.3],
  farmerF0: [4, 1356, 78, 154, 8.8, 32.0],
  farmerF1: [86, 1356, 69, 154, 7.8, 32.0],
  farmerB0: [159, 1356, 78, 154, 8.8, 32.0],
  farmerB1: [241, 1356, 69, 154, 7.8, 32.0],
  maidF0: [314, 1356, 78, 147, 8.8, 30.3],
  maidF1: [396, 1356, 67, 147, 7.7, 30.3],
  maidB0: [467, 1356, 78, 141, 8.8, 29.0],
  maidB1: [549, 1356, 67, 141, 7.7, 29.0],
  monkF0: [620, 1356, 78, 147, 8.8, 30.5],
  monkF1: [702, 1356, 67, 147, 7.7, 30.5],
  monkB0: [773, 1356, 78, 141, 8.8, 29.0],
  monkB1: [855, 1356, 67, 141, 7.7, 29.0],
  traderF0: [926, 1356, 78, 144, 8.8, 29.7],
  traderF1: [1008, 1356, 67, 144, 7.7, 29.7],
  traderB0: [1079, 1356, 78, 141, 8.8, 29.0],
  traderB1: [1161, 1356, 67, 141, 7.7, 29.0],
  ladyF0: [1232, 1356, 78, 144, 8.8, 29.7],
  ladyF1: [1314, 1356, 67, 144, 7.7, 29.7],
  ladyB0: [1385, 1356, 78, 141, 8.8, 29.0],
  ladyB1: [1467, 1356, 67, 141, 7.7, 29.0],
  boyF0: [1538, 1356, 78, 144, 8.8, 29.7],
  boyF1: [1620, 1356, 67, 144, 7.7, 29.7],
  boyB0: [1691, 1356, 78, 141, 8.8, 29.0],
  boyB1: [1773, 1356, 67, 141, 7.7, 29.0]
};

class CityRoads {
  constructor(map) {
    this.map = map;
    this.cells = new Map(); // casilla → { x, y, ways, paved, over: 'pond' o 'wall', far }
    this.props = [];
    this.folk = [];
  }

  static key(x, y) { return y * 64 + x; }
  /** Azar fijo de una casilla, de 0 a 1. */
  static chance(x, y, n = 0) { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); }

  /** Traza las calles, si algo cambió de sitio. */
  update() {
    const { city, own, built, place, lands, brush } = this.map;
    const laid = brush ? [...brush.cells].map(([at, paved]) => at + (paved ? 2000 : 0)) : place.roads; // x + 36·y, y 2000 más si es de adoquines
    const mark = JSON.stringify([place.n, place.plots, city.level >= 5, built.map((one) => [one.k, one.x, one.y, one.turned]), laid, Boolean(brush)]);
    if (mark === this.mark) return;
    this.mark = mark;
    this.paved = city.level >= 5;
    this.cells = new Map();
    this.kinds = new Map(); // lo que hay en cada casilla suya: '' si nada
    own.forEach((plot) => { for (let i = 0; i < 16; i++) this.kinds.set(CityRoads.key(plot % 9 * 4 + i % 4, Math.floor(plot / 9) * 4 + (i >> 2)), ''); });
    const things = [{ kind: 'castle', x: 16, y: 16, size: 4 }, ...built.filter(({ k }) => k !== 'moat' && k !== 'bridge').map(({ k, x, y, turned }) => ({ kind: k, x, y, turned, size: CityMap.size(k) }))];
    const hasMoat = built.some(({ k }) => k === 'moat');
    if (hasMoat) for (let i = 0; i < 64; i++) this.kinds.set(CityRoads.key(14 + i % 8, 14 + (i >> 3)), 'moat');
    things.forEach(({ kind, x, y, size }) => { for (let i = 0; i < size * size; i++) this.kinds.set(CityRoads.key(x + i % size, y + Math.floor(i / size)), kind); });
    this.goals = new Map(); // casilla → puertas que dan a ella
    const homes = things.filter((one, i) => i && one.size > 1 && one.kind !== 'pond');
    homes.forEach((one) => this.doors(one).forEach((door) => {
      const key = CityRoads.key(door.x, door.y);
      if (this.kinds.get(key) === '') this.goals.set(key, [...(this.goals.get(key) || []), { ...door, one }]);
    }));
    // Del castillo a las afueras; si no puede salir, se empieza por una casa
    const starts = (hasMoat ? [18, 19].map((x) => ({ x, y: 22, toWay: 0, way: 2, cost: (x - 18) * 0.6 })) : this.doors(things[0])).filter(({ x, y }) => ['', 'pond'].includes(this.kinds.get(CityRoads.key(x, y))));
    if (laid) this.join(laid, [starts, ...homes.map((one) => this.doors(one))]); else this.trace(starts, homes);
    this.furnish(things);
    this.folk = [];
  }

  /** ¿Se puede poner calle ahí? */
  isOpen(x, y) { return x >= 0 && y >= 0 && x < 36 && y < 36 && ['', 'pond', 'wall'].includes(this.kinds.get(CityRoads.key(x, y))); }

  /** Las que puso el jugador: se unen entre ellas, con la puerta de cada edificio que tengan al lado y con las afueras. */
  join(laid, doors) {
    const { lands } = this.map;
    laid.forEach((code) => {
      const [x, y] = [code % 2000 % 36, Math.floor(code % 2000 / 36)];
      if (this.isOpen(x, y)) this.cell(x, y).paved = code >= 2000; // las que quedan bajo un edificio, vuelven al quitarlo
    });
    const cells = [...this.cells.values()];
    cells.forEach((cell) => ROAD_WAYS.forEach(([bit, dx, dy]) => { if (this.cells.has(CityRoads.key(cell.x + dx, cell.y + dy))) cell.ways |= bit; }));
    doors.forEach((list) => {
      const door = list.filter(({ x, y }) => { const cell = this.cells.get(CityRoads.key(x, y)); return cell && !cell.over; }).sort((a, b) => a.cost - b.cost)[0];
      if (door) Object.assign(this.cell(door.x, door.y), { ways: this.cell(door.x, door.y).ways | ROAD_WAYS[door.toWay][0], door: true });
    });
    const out = cells.filter(({ over }) => !over).flatMap(({ x, y }) => [2, 1].map((way) => ({ x, y, way, end: this.leaves(x, y, way) }))).filter(({ end }) => end).sort((a, b) => a.end.cost - b.end.cost)[0];
    if (out && !(lands.isHarbour && out.way === 2)) this.leave({ steps: [out] });
    else if (out) this.cell(out.x, out.y).ways |= ROAD_WAYS[2][0];
  }

  /** Las que se trazan solas. */
  trace(starts, homes) {
    const { lands } = this.map;
    const out = this.find(starts, (x, y, way) => (way === 2 || way === 1 ? this.leaves(x, y, way) : null));
    if (out) this.lay(out);
    else if (starts.length) this.lay({ steps: [starts.sort((a, b) => a.cost - b.cost)[0]], end: null });
    if (out && !(lands.isHarbour && out.steps[out.steps.length - 1].way === 2)) this.leave(out);
    else if (out) { const { x, y } = out.steps[out.steps.length - 1]; this.cell(x, y).ways |= ROAD_WAYS[2][0]; } // sigue por la pasarela
    const left = new Set(homes);
    while (left.size) {
      if (!this.cells.size) {
        const one = left.values().next().value;
        left.delete(one);
        const door = this.doors(one).filter(({ x, y }) => this.kinds.get(CityRoads.key(x, y)) === '').sort((a, b) => a.cost - b.cost)[0];
        if (door) this.lay({ steps: [door], end: null });
        continue;
      }
      const path = this.find(null, (x, y) => {
        const doors = (this.goals.get(CityRoads.key(x, y)) || []).filter(({ one }) => left.has(one));
        return doors.length ? doors.reduce((best, door) => (door.cost < best.cost ? door : best)) : null;
      });
      if (!path) break;
      left.delete(path.end.one);
      this.lay(path);
    }
  }

  /** Casillas pegadas a un edificio desde las que se entra, mejor por delante. toWay: hacia dónde queda él; way: hacia dónde se sale. */
  doors({ x, y, size, kind, turned }) {
    const middle = kind === 'castle' ? 2 : (size - 1) / 2; // la puerta del castillo no está en el centro
    return Array.from({ length: size }, (_, i) => {
      const off = Math.abs(i - middle) * 0.5;
      return [
        { x: x + i, y: y + size, toWay: 0, way: 2, cost: off + (turned ? 0.7 : 0) },
        { x: x + size, y: y + i, toWay: 3, way: 1, cost: off + (turned ? 0 : 0.7) },
        { x: x + i, y: y - 1, toWay: 2, way: 0, cost: off + 5 },
        { x: x - 1, y: y + i, toWay: 1, way: 3, cost: off + 5 }
      ];
    }).flat();
  }

  /** ¿Se acaba su terreno ahí? Da lo que cuesta salir por ese lado; cuanto más centrado, mejor. */
  leaves(x, y, way) {
    const [, dx, dy] = ROAD_WAYS[way];
    if (this.map.lands.isHarbour && way === 2 && y === LAND_SEA - 1) return x === 17 ? { cost: 0 } : null; // al mar, solo por la pasarela
    for (let i = 1; i < 36; i++) if (this.kinds.has(CityRoads.key(x + dx * i, y + dy * i)) && x + dx * i < 36 && y + dy * i < 36) return null;
    return { cost: Math.abs(way === 2 ? x - 18 : y - 18) * 0.4 };
  }

  /** El camino más corto. starts: puertas de donde sale, o null si puede salir de cualquier calle; goal(x, y, way): { cost } si ahí se acaba. */
  find(starts, goal) {
    const buckets = []; // por coste, en décimas
    const best = new Map();
    const add = (step) => {
      const id = CityRoads.key(step.x, step.y) * 4 + step.way;
      if (best.has(id) && best.get(id) <= step.sum) return;
      best.set(id, step.sum);
      const at = Math.round(step.sum * 10);
      (buckets[at] = buckets[at] || []).push(step);
    };
    if (starts) starts.forEach((door) => add({ ...door, sum: door.cost, from: null }));
    else this.cells.forEach(({ x, y, over, far }) => { if (!over && !far) for (let way = 0; way < 4; way++) add({ x, y, way, sum: 0, from: null }); });
    for (let at = 0; at < buckets.length; at++) {
      for (const step of buckets[at] || []) {
        if (step.end) return { steps: this.steps(step.from), end: step.end };
        const { x, y, way, sum } = step;
        if (best.get(CityRoads.key(x, y) * 4 + way) < sum) continue;
        const kind = this.kinds.get(CityRoads.key(x, y));
        if (kind === '') {
          const end = goal(x, y, way);
          if (end) { const to = Math.round((sum + end.cost) * 10); (buckets[to] = buckets[to] || []).push({ end, from: step }); }
        }
        ROAD_WAYS.forEach(([, dx, dy], turn) => {
          if ((turn + 2) % 4 === way && step.from) return; // atrás no
          if (kind !== '' && turn !== way) return; // en un puente o una muralla, derecho
          const key = CityRoads.key(x + dx, y + dy);
          const next = this.kinds.get(key);
          if (x + dx < 0 || y + dy < 0 || !['', 'pond', 'wall'].includes(next)) return;
          const cost = next === 'pond' ? 4 : next === 'wall' ? 7 : this.cells.has(key) ? 0.1 : this.crowded(x + dx, y + dy) ? 1.7 : 1;
          add({ x: x + dx, y: y + dy, way: turn, sum: sum + cost + (turn === way ? 0 : 0.3), from: step });
        });
      }
    }
    return null;
  }

  steps(last) {
    const steps = [];
    for (let step = last; step; step = step.from) steps.unshift(step);
    return steps;
  }

  /** ¿Pegada a una calle que ya está? Así no salen dos calles juntas. */
  crowded(x, y) { return ROAD_WAYS.some(([, dx, dy]) => this.cells.has(CityRoads.key(x + dx, y + dy))); }

  cell(x, y) {
    const key = CityRoads.key(x, y);
    if (!this.cells.has(key)) this.cells.set(key, { x, y, ways: 0, paved: this.paved, over: this.kinds.get(key) || '' });
    return this.cells.get(key);
  }

  /** Pone una calle: une cada casilla con la siguiente, y las puntas con sus puertas. */
  lay({ steps, end }) {
    steps.forEach((step, i) => {
      const cell = this.cell(step.x, step.y);
      if (step.toWay !== undefined) { cell.ways |= ROAD_WAYS[step.toWay][0]; cell.door = true; }
      if (!i) return;
      const last = steps[i - 1];
      const way = ROAD_WAYS.findIndex(([, dx, dy]) => last.x + dx === step.x && last.y + dy === step.y);
      this.cell(last.x, last.y).ways |= ROAD_WAYS[way][0];
      cell.ways |= ROAD_WAYS[(way + 2) % 4][0];
    });
    if (!end || end.toWay === undefined) return;
    const cell = this.cell(end.x, end.y);
    cell.ways |= ROAD_WAYS[end.toWay][0];
    cell.door = true;
  }

  /** El camino sigue por el bosque hasta perderse de vista. */
  leave({ steps }) {
    const { x, y, way } = steps[steps.length - 1];
    const [here, dx, dy] = ROAD_WAYS[way];
    this.cell(x, y).ways |= here;
    for (let i = 1; i < 14; i++) this.cells.set(CityRoads.key(x + dx * i, y + dy * i), { x: x + dx * i, y: y + dy * i, ways: dx ? 10 : 5, over: '', far: true });
  }

  /** ¿Pasa por ahí el camino de las afueras? Para no plantarle árboles. */
  blocks(x, y) { return [...this.cells.values()].some((one) => one.far && x > one.x - 0.9 && x < one.x + 1.1 && y > one.y - 0.9 && y < one.y + 1.1); }

  /** Faroles en las orillas y, en las casillas libres de al lado, barriles, carretas, puestos… */
  furnish(things) {
    const { chance } = CityRoads;
    const props = [];
    const put = (kind, x, y) => props.push({ kind, x, y, size: 0, art: ROAD_ART[kind] });
    const far = (list, x, y, space) => list.every((one) => Math.hypot(one.x - x, one.y - y) >= space);
    const lamps = [];
    const near = (x, y, size) => things.filter((one) => x >= one.x - size && y >= one.y - size && x < one.x + one.size + size && y < one.y + one.size + size && one.kind !== 'castle').map((one) => one.kind);
    const isFree = (x, y) => this.kinds.get(CityRoads.key(x, y)) === '' && !this.cells.has(CityRoads.key(x, y)) && !(y === 22 && this.kinds.get(CityRoads.key(x, 21)) === 'moat' && x > 16 && x < 21); // delante del puente, nada
    this.cells.forEach(({ x, y, ways, over, door, far: isFar }) => {
      if (over) { if (over === 'pond') put(ways & 5 ? 'bridgeY' : 'bridgeX', x + 0.5, y + 0.5); return; }
      if (isFar || this.map.brush) return; // al trazar, solo las calles
      if (!door && far(lamps, x, y, 3.2)) { // en la orilla que no dé a una casa; mejor la de atrás
        const side = ways === 5 ? [isFree(x - 1, y) && [0.03, 0.5], isFree(x + 1, y) && [0.97, 0.5]] : ways === 10 ? [isFree(x, y - 1) && [0.5, 0.03], isFree(x, y + 1) && [0.5, 0.97]] : [];
        const at = side.find(Boolean);
        if (at) { lamps.push({ x, y }); put('lamp', x + at[0], y + at[1]); }
      }
      ROAD_WAYS.forEach(([, dx, dy], way) => {
        const [px, py] = [x + dx, y + dy];
        if (!isFree(px, py) || chance(px, py) > 0.4 || !far(props.filter((one) => one.kind !== 'lamp'), px + 0.5, py + 0.5, 2.6)) return;
        const around = near(px, py, 1);
        const isShop = around.some((kind) => ['bakery', 'tavern', 'smithy', 'tailor', 'alchemist', 'market', 'goldsmith', 'granary'].includes(kind));
        const isFarm = around.some((kind) => ['farm', 'garden', 'mill', 'stable', 'vineyard'].includes(kind));
        const choices = isShop ? ['barrels', 'crates', 'stall'] : isFarm ? ['hay', 'cart', 'hay'] : around.length ? ['bench', 'barrels'] : way > 1 ? ['cart', 'stone', 'stall'] : ['bench', 'stone'];
        put(choices[Math.floor(chance(px, py, 1) * choices.length)], px + 0.5, py + 0.5);
      });
    });
    this.props = props;
  }

  /* ---- Dibujo ---- */
  get sheet() { return this.map.streets; }

  drawTiles(left, top, right, bottom) {
    const { stage } = this.map;
    const { wide, high, unit } = ROAD_TILE;
    this.cells.forEach(({ x, y, ways, paved, over, far }) => {
      if (over) return;
      const [px, py] = CityMap.spot(x + 0.5, y + 0.5);
      if (px < left - 34 || px > right + 34 || py < top - 20 || py > bottom + 20) return;
      const i = (paved && !far ? 32 : 0) + ((x + y) % 2) * 16 + ways;
      stage.sprite(this.sheet, px, py, wide / unit, high / unit, { from: [i % 8 * wide, Math.floor(i / 8) * high, wide, high] });
    });
  }

  /** Izquierda, arriba, ancho y alto de una pieza. */
  static frame({ x, y, art }, big = 1) {
    const [px, py] = CityMap.spot(x, y);
    return [px - art[4] * big, py - art[5] * big, art[2] / ROAD_UNIT * big, art[3] / ROAD_UNIT * big];
  }

  drawProp(one) {
    const { stage } = this.map;
    const [l, t, w, h] = one.frame;
    stage.sprite(this.sheet, l + w / 2, t + h / 2, w, h, { from: one.art.slice(0, 4) });
    if (one.kind !== 'lamp') return;
    const beat = effects.on ? Math.sin(stage.time * 5 + one.x * 3) * 0.03 + Math.sin(stage.time * 11 + one.y) * 0.02 : 0;
    stage.glow(l + 21, t + 24, 34, '#ffb648', 0.34 + beat);
  }

  /** Gente que va y viene; más, cuanta más vive en el reino. */
  walk(step) {
    const spots = [...this.cells.values()].filter(({ over, far }) => !over && !far);
    if (!effects.on || spots.length < 5) { this.folk = []; return; }
    const many = Math.min(9, Math.floor(spots.length / 4), 2 + Math.floor((this.map.city.people || 0) / 25));
    while (this.folk.length < many) {
      const at = spots[Math.floor(Math.random() * spots.length)];
      this.folk.push({ who: ROAD_FOLK[this.folk.length % ROAD_FOLK.length], at, way: -1, part: 1, rest: Math.random() * 2, speed: 0.42 + Math.random() * 0.2, seed: Math.random() * 9, show: 0 });
    }
    this.folk.forEach((one) => {
      if (one.rest > 0) { // dentro de una casa, o recién llegado
        one.rest -= step;
        one.show = Math.max(0, one.show - step * 3);
        return;
      }
      one.show = Math.min(1, one.show + step * 3);
      one.part += step * one.speed;
      if (one.part < 1) return;
      if (one.way >= 0) one.at = one.to;
      const ways = ROAD_WAYS.map((_, way) => way).filter((way) => {
        const next = this.cells.get(CityRoads.key(one.at.x + ROAD_WAYS[way][1], one.at.y + ROAD_WAYS[way][2]));
        return one.at.ways & ROAD_WAYS[way][0] && next && next.over !== 'wall' && !next.far;
      });
      const back = (one.way + 2) % 4;
      const on = ways.filter((way) => way !== back || one.way < 0);
      if (!ways.length) { one.at = spots[0]; one.part = 1; one.way = -1; return; }
      if (!on.length && one.way >= 0) one.rest = 1.5 + Math.random() * 4; // al final de la calle, entra un rato
      one.way = on.length ? on[Math.floor(Math.random() * on.length)] : back;
      one.to = this.cells.get(CityRoads.key(one.at.x + ROAD_WAYS[one.way][1], one.at.y + ROAD_WAYS[one.way][2]));
      one.part = 0;
    });
  }

  /** La gente que se ve ahora, para dibujarla entre los edificios. */
  crowd() {
    return this.folk.filter((one) => one.way >= 0 && one.show > 0).map((one) => {
      const [, dx, dy] = ROAD_WAYS[one.way];
      const [x, y] = [one.at.x + 0.5 + dx * one.part - dy * 0.14, one.at.y + 0.5 + dy * one.part + dx * 0.14]; // por su derecha
      const isAway = one.way === 0 || one.way === 3;
      const pace = Math.floor(this.map.stage.time * 5 * one.speed * 2 + one.seed) % 2;
      const over = this.cells.get(CityRoads.key(Math.floor(x), Math.floor(y)));
      return { one, x, y, size: 0, isPerson: true, flip: one.way === 1 || one.way === 0, art: ROAD_ART[one.who + (isAway ? 'B' : 'F') + pace], lift: (over && over.over === 'pond' ? 5 : 0) + pace * 0.6, big: one.who === 'boy' ? 0.78 : 1 };
    });
  }

  drawPerson(person) {
    const { stage } = this.map;
    const [l, t, w, h] = CityRoads.frame(person, person.big);
    stage.sprite(this.sheet, l + w / 2, t + h / 2 - person.lift, w, h, { from: person.art.slice(0, 4), flip: person.flip, alpha: person.one.show });
  }
}
