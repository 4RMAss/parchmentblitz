/* «La Arena»: los duelos de Trivia son combates de gladiadores. Cada acierto es un golpe de tu gladiador y cada fallo, uno que recibe; al final, uno
   de los dos cae. Es solo la forma de verlo: los puntos los da el servidor. `arena` decide qué pasa en el combate, `ArenaScene` lo dibuja con motor.js
   (los dibujos están en arena/) y `blow` es la pregunta de antes de la 2 y la 5: golpe normal, o fuerte, con una pregunta difícil que vale el doble.
   En apaisado la escena llena la pantalla, detrás del tablero, y los gladiadores esperan a los lados; en vertical es una franja encima del reloj.
   Se carga antes que script.js. */
'use strict';

const ARENA_TEXT = {
  es: {
    fighterTitle: 'Tu gladiador',
    fighterChange: 'Cambiar',
    fighterPick: 'Elige tu gladiador',
    fighterFirst: 'Elige tu primer gladiador',
    fighterFree: 'Leo o Nerea: el primero es gratis.',
    fighterFreeAsk: '¿Eliges a {name}? El primero es gratis; los demás se compran.',
    fighterTake: 'Elegir gratis',
    fighterOn: 'Es tu gladiador',
    fighterOffline: 'Para comprarlo hace falta internet.',
    fighterDay: 'Sale el {date}. Solo tú lo ves.',
    fighterTry: 'Probar',
    fighterNames: {
      lion: 'Leo', trident: 'Nerea', mace: 'Martel', blades: 'Gemina', magus: 'Baltasar', valentine: 'Valerio', clover: 'Patricio', harlequin: 'Arlequín',
      bloom: 'Flora', ember: 'Ignacio', banner: 'Líbera', harvest: 'Ceres', vine: 'Baco', lantern: 'Jack', skull: 'Macario', frost: 'Nevio'
    },
    fighterRoles: {
      lion: 'Gladiador del León', trident: 'Gladiadora del Tridente', mace: 'Gladiador de la Maza', blades: 'Gladiadora de las Dos Espadas',
      magus: 'Gladiador de la Estrella', valentine: 'Gladiador del Corazón', clover: 'Gladiador del Trébol', harlequin: 'Gladiador de la Feria',
      bloom: 'Gladiadora de las Flores', ember: 'Gladiador de la Hoguera', banner: 'Gladiadora del Estandarte', harvest: 'Gladiadora de la Cosecha',
      vine: 'Gladiador de la Vendimia', lantern: 'Gladiador de los Espíritus', skull: 'Caballero Calavera', frost: 'Gladiador del Invierno'
    },
    fighterGuises: { lantern: 'Cambia de forma según el rival: es espectro contra una habilidad activa y hombre lobo contra una continua.' },
    blowTitle: '¿Cómo golpeas?',
    blowSoft: 'Golpe normal',
    blowSoftHelp: 'La pregunta de siempre',
    blowHard: 'Golpe fuerte',
    blowHardHelp: 'Pregunta difícil, el doble de puntos',
    blowThinking: '{name} está eligiendo…',
    blowReady: '{name} ya eligió su golpe',
    blowGroup: '{n} de {total} ya eligieron su golpe',
    blowOn: 'Golpe fuerte ×2',
    goodStrong: '¡Golpe fuerte! +{points}',
    arenaWin: '¡Victoria!',
    arenaLose: 'Caíste en la arena',
    arenaTie: '¡Empate!',
    arenaDone: '¡Combate terminado!',
    arenaPoints: '{n} puntos',
    tutArena: 'Este es tu gladiador. Cada acierto es un golpe suyo; cada fallo, uno que recibe.',
    tutBlow: 'Dos veces por duelo eliges el golpe: normal, o fuerte, con una pregunta difícil que vale el doble. Elige uno.',
    tutMenuArena: 'Nuevo: los duelos de Trivia se pelean en la Arena. Elige tu gladiador y, dos veces por duelo, decide si te arriesgas con un golpe fuerte: pregunta difícil, el doble de puntos.'
  },
  en: {
    fighterTitle: 'Your gladiator',
    fighterChange: 'Change',
    fighterPick: 'Choose your gladiator',
    fighterFirst: 'Choose your first gladiator',
    fighterFree: 'Leo or Nerea: your first one is free.',
    fighterFreeAsk: 'Choose {name}? Your first one is free; the others are for sale.',
    fighterTake: 'Choose for free',
    fighterOn: 'This is your gladiator',
    fighterOffline: 'You need internet to buy it.',
    fighterDay: 'Out on {date}. Only you can see it.',
    fighterTry: 'Try it',
    fighterNames: {
      lion: 'Leo', trident: 'Nerea', mace: 'Martel', blades: 'Gemina', magus: 'Balthazar', valentine: 'Valerio', clover: 'Patrick', harlequin: 'Harlequin',
      bloom: 'Flora', ember: 'Ignatius', banner: 'Libera', harvest: 'Ceres', vine: 'Bacchus', lantern: 'Jack', skull: 'Macario', frost: 'Nevio'
    },
    fighterRoles: {
      lion: 'Lion Gladiator', trident: 'Trident Gladiator', mace: 'Mace Gladiator', blades: 'Twin Blades Gladiator',
      magus: 'Star Gladiator', valentine: 'Heart Gladiator', clover: 'Clover Gladiator', harlequin: 'Fairground Gladiator',
      bloom: 'Flower Gladiator', ember: 'Bonfire Gladiator', banner: 'Banner Gladiator', harvest: 'Harvest Gladiator',
      vine: 'Vineyard Gladiator', lantern: 'Spirit Gladiator', skull: 'Skull Knight', frost: 'Winter Gladiator'
    },
    fighterGuises: { lantern: 'He changes shape with his rival: a specter against an active ability, a werewolf against a passive one.' },
    blowTitle: 'How will you strike?',
    blowSoft: 'Normal blow',
    blowSoftHelp: 'The usual question',
    blowHard: 'Strong blow',
    blowHardHelp: 'A hard question, double points',
    blowThinking: '{name} is choosing…',
    blowReady: '{name} has chosen a blow',
    blowGroup: '{n} of {total} have chosen a blow',
    blowOn: 'Strong blow ×2',
    goodStrong: 'Strong blow! +{points}',
    arenaWin: 'Victory!',
    arenaLose: 'You fell in the arena',
    arenaTie: 'It is a tie!',
    arenaDone: 'The fight is over!',
    arenaPoints: '{n} points',
    tutArena: 'This is your gladiator. Every correct answer is a blow you land; every miss, one you take.',
    tutBlow: 'Twice in every duel you choose your blow: normal, or strong, with a hard question worth double. Pick one.',
    tutMenuArena: 'New: Trivia duels are now fought in the Arena. Choose your gladiator and, twice in every duel, decide whether to risk a strong blow: a hard question, double points.'
  }
};

// Al cambiar un dibujo se le sube el número, para que los dispositivos lo descarguen de nuevo
const ARENA_DRAWN = { trident: 3, trident2: 3, 'figura-trident': 3 };
const arenaArt = (name) => `arena/${name}.webp?v=${ARENA_DRAWN[name] || 1}`;
/** Cada postura en la hoja de su gladiador: x, y, ancho y alto; después, dónde pisa (x desde la izquierda y altura del suelo). Miran a la derecha.
    reach: hasta dónde llega su arma, en alturas; tip: su punta al golpear. */
const FIGHTERS = {
  // first: el primero de cada jugador, a elegir entre ellos, es gratis; todos se venden en la tienda (fighter_…)
  lion: {
    first: true, tall: 478, reach: 0.86, tip: [0.6, 0.68], swing: 'cut',
    guard: [844, 2, 386, 478, 192, 470], run: [381, 2, 453, 485, 205, 478], strike: [1240, 2, 458, 462, 165, 455],
    hurt: [4, 530, 408, 459, 236, 452], fallen: [422, 530, 368, 429, 160, 408], cheer: [4, 2, 367, 518, 190, 510]
  },
  trident: {
    first: true, tall: 403, reach: 1.1, tip: [0.9, 0.52], swing: 'thrust',
    guard: [4, 373, 431, 403, 162, 400], run: [445, 373, 449, 398, 180, 395], strike: [4, 2, 514, 363, 149, 360],
    hurt: [904, 373, 405, 436, 181, 433], fallen: [1319, 373, 298, 367, 169, 363], cheer: [1627, 373, 332, 488, 194, 485]
  },
  mace: {
    tall: 433, reach: 0.96, tip: [0.74, 0.6], swing: 'cut',
    guard: [445, 2, 452, 433, 228, 426], run: [907, 2, 446, 441, 215, 432], strike: [1363, 2, 499, 431, 158, 424],
    hurt: [4, 557, 484, 442, 262, 434], fallen: [498, 557, 383, 355, 146, 348], cheer: [4, 2, 431, 545, 210, 538]
  },
  blades: {
    tall: 442, reach: 0.98, tip: [0.72, 0.6], swing: 'cut',
    guard: [415, 2, 418, 442, 204, 434], run: [843, 2, 431, 443, 175, 436], strike: [1284, 2, 531, 437, 165, 430],
    hurt: [4, 570, 515, 448, 290, 440], fallen: [529, 570, 414, 401, 175, 392], cheer: [4, 2, 401, 558, 211, 550]
  },
  magus: {
    tall: 411, reach: 1.01, tip: [0.81, 0.57], swing: 'cut',
    guard: [4, 400, 379, 411, 185, 408], run: [393, 400, 456, 415, 226, 412], strike: [859, 400, 492, 402, 157, 398],
    hurt: [4, 2, 424, 390, 208, 387], fallen: [438, 2, 345, 364, 191, 361], cheer: [1361, 400, 326, 514, 172, 511]
  },
  valentine: {
    tall: 482, reach: 0.81, tip: [0.61, 0.61], swing: 'cut',
    guard: [4, 477, 376, 482, 195, 479], run: [390, 477, 481, 490, 230, 487], strike: [881, 477, 467, 469, 169, 466],
    hurt: [4, 2, 436, 467, 195, 464], fallen: [450, 2, 401, 423, 221, 419], cheer: [1358, 477, 381, 541, 208, 538]
  },
  clover: {
    tall: 448, reach: 0.89, tip: [0.69, 0.63], swing: 'cut',
    guard: [4, 427, 409, 448, 208, 445], run: [423, 427, 383, 442, 196, 439], strike: [816, 427, 466, 437, 156, 434],
    hurt: [4, 2, 393, 417, 177, 414], fallen: [1292, 427, 341, 397, 185, 394], cheer: [1643, 427, 362, 523, 177, 520]
  },
  harlequin: {
    tall: 446, reach: 0.91, tip: [0.71, 0.65], swing: 'cut',
    guard: [4, 418, 401, 446, 171, 443], run: [415, 418, 400, 455, 191, 451], strike: [825, 418, 487, 434, 168, 431],
    hurt: [4, 2, 428, 408, 202, 405], fallen: [442, 2, 362, 377, 185, 374], cheer: [1322, 418, 355, 476, 182, 473]
  },
  bloom: {
    tall: 445, reach: 0.93, tip: [0.73, 0.64], swing: 'thrust',
    guard: [4, 437, 419, 445, 223, 442], run: [433, 437, 396, 431, 191, 428], strike: [4, 2, 481, 427, 152, 424],
    hurt: [839, 437, 426, 445, 189, 441], fallen: [1275, 437, 351, 386, 196, 383], cheer: [1636, 437, 337, 521, 164, 518]
  },
  ember: {
    tall: 446, reach: 0.94, tip: [0.74, 0.69], swing: 'cut',
    guard: [4, 423, 405, 446, 207, 443], run: [419, 423, 453, 438, 217, 435], strike: [882, 423, 490, 430, 157, 427],
    hurt: [4, 2, 386, 413, 176, 410], fallen: [400, 2, 344, 405, 193, 402], cheer: [1382, 423, 346, 533, 173, 530]
  },
  banner: {
    tall: 448, reach: 0.95, tip: [0.75, 0.61], swing: 'thrust',
    guard: [4, 442, 364, 448, 183, 444], run: [378, 442, 483, 446, 209, 443], strike: [871, 442, 481, 443, 141, 440],
    hurt: [4, 2, 401, 432, 178, 429], fallen: [1362, 442, 336, 422, 188, 419], cheer: [1708, 442, 322, 543, 160, 540]
  },
  harvest: {
    tall: 465, reach: 0.84, tip: [0.64, 0.63], swing: 'cut',
    guard: [4, 451, 398, 465, 208, 462], run: [412, 451, 387, 467, 214, 464], strike: [809, 451, 460, 451, 159, 447],
    hurt: [4, 2, 419, 441, 189, 438], fallen: [1279, 451, 355, 410, 200, 407], cheer: [1644, 451, 354, 533, 171, 530]
  },
  vine: {
    tall: 454, reach: 0.93, tip: [0.73, 0.7], swing: 'cut',
    guard: [4, 439, 416, 454, 216, 451], run: [430, 439, 426, 446, 243, 443], strike: [866, 439, 484, 437, 151, 434],
    hurt: [4, 2, 423, 429, 194, 426], fallen: [437, 2, 367, 400, 209, 397], cheer: [1360, 439, 353, 540, 165, 536]
  },
  lantern: {
    tall: 433, reach: 1.0, tip: [0.8, 0.58], swing: 'cut', guise: 'werewolf',
    guard: [4, 434, 420, 475, 203, 439], run: [434, 434, 440, 458, 237, 455], strike: [884, 434, 518, 433, 167, 430],
    hurt: [4, 2, 399, 424, 188, 400], fallen: [413, 2, 372, 410, 214, 407], cheer: [1412, 434, 343, 541, 172, 538]
  },
  skull: {
    tall: 445, reach: 0.95, tip: [0.75, 0.65], swing: 'cut',
    guard: [4, 409, 400, 445, 177, 442], run: [414, 409, 461, 444, 277, 440], strike: [885, 409, 491, 443, 155, 439],
    hurt: [4, 2, 392, 399, 185, 396], fallen: [406, 2, 349, 367, 196, 364], cheer: [1386, 409, 330, 518, 167, 514]
  },
  frost: {
    tall: 446, reach: 0.92, tip: [0.72, 0.62], swing: 'cut',
    guard: [4, 410, 415, 446, 215, 443], run: [429, 410, 449, 439, 247, 435], strike: [888, 410, 482, 433, 156, 429],
    hurt: [4, 2, 425, 400, 208, 397], fallen: [439, 2, 398, 381, 216, 378], cheer: [1380, 410, 378, 524, 188, 520]
  }
};

/** Con qué otro cuerpo pelea alguno. guise, en su ficha: el que saca si la habilidad del rival es continua (Jack, de espectro a hombre lobo). */
const GUISES = {
  werewolf: {
    tall: 429, reach: 0.95, tip: [0.75, 0.62], swing: 'cut',
    guard: [4, 422, 434, 429, 192, 426], run: [448, 422, 452, 415, 248, 412], strike: [4, 2, 487, 412, 163, 409],
    hurt: [910, 422, 413, 419, 179, 416], fallen: [501, 2, 376, 384, 216, 381], cheer: [1333, 422, 363, 534, 182, 531]
  }
};
const bodyOf = (kind, rival) => (FIGHTERS[kind].guise && TALENTS[rival].passive ? FIGHTERS[kind].guise : kind);

/** Los doce que salen uno cada mes, y su día (private.next_fighters, en supabase/schema.sql). Antes solo los ve el creador, que puede probarlos. */
Object.entries({
  magus: '2027-01-06', valentine: '2027-02-01', clover: '2027-03-01', harlequin: '2027-04-01', bloom: '2027-05-01', ember: '2027-06-01',
  banner: '2027-07-01', harvest: '2027-08-01', vine: '2027-09-01', lantern: '2027-10-01', skull: '2027-11-01', frost: '2027-12-01'
}).forEach(([id, day]) => { FIGHTERS[id].day = day; });
const fighterArt = (id) => arenaArt(`figura-${id}`);

/** Color del aura de los pergaminos que valen en Trivia: los de monedas. Los demás actúan en otros modos y aquí no se ven. */
const SCROLL_LIGHT = { scroll_fortune: '#ffd75e', scroll_silver: '#dbe8f5', scroll_gold: '#ffc93d' };

/** Dónde se pone cada uno de un bando de hasta cuatro, del primero al último: [cuánto se aleja del centro, cuánto sube al fondo (en tamaños), tamaño].
    pit: en el hueco que deja el tablero a cada lado; row: en fila, en la franja y en el golpe final; deep: en el golpe final, con la pantalla en vertical. */
const RANKS = {
  pit: [[[0, 0, 1]], [[-0.3, 0, 0.86], [0.38, 0.36, 0.68]], [[-0.34, 0, 0.78], [0.42, 0.24, 0.62], [-0.3, 0.6, 0.54]], [[-0.36, 0, 0.74], [0.44, 0.2, 0.6], [-0.4, 0.54, 0.52], [0.36, 0.7, 0.46]]],
  row: [[[0, 0, 1]], [[0, 0, 0.96], [0.72, 0.1, 0.8]], [[0, 0, 0.94], [0.5, 0.12, 0.78], [1, 0.06, 0.72]], [[0, 0, 0.9], [0.34, 0.16, 0.72], [0.67, 0.02, 0.72], [1, 0.18, 0.62]]],
  deep: [[[0, 0, 1]], [[-0.35, 0, 1], [0.5, 0.55, 0.88]], [[-0.35, 0, 0.98], [0.55, 0.5, 0.88], [-0.3, 1, 0.8]], [[-0.35, 0, 0.96], [0.6, 0.45, 0.88], [-0.3, 0.9, 0.8], [0.55, 1.35, 0.72]]]
};

class ArenaScene {
  constructor(stage) {
    this.stage = stage;
    this.sheets = {};
    this.turn = 0;      // para dejar un golpe a medias si ya viene otra cosa
    this.shake = 0;
    this.tall = 100;
    this.floor = 100;
    this.isFinale = false;
    this.me = this.fighter(1);
    this.foe = this.fighter(-1);
    this.sides = [[this.me], [this.foe]]; // en una sala de grupo, hasta cuatro por lado; los dos primeros son siempre estos
    this.marks = [];    // tajos y destellos
    this.notes = [];    // puntos que suben
    this.acts = [];     // lo que se ve un momento de cada habilidad (habilidades.js y gladiadores.js)
    this.told = new Set(); // quiénes anunciaron ya su habilidad continua en este duelo
  }

  get fighters() { return this.sides.flat(); }

  /** way: 1, a la izquierda y mirando a la derecha; -1, al revés. home y base: su sitio, y el tamaño y el suelo que tiene allí; tall y floor, los de ahora mismo.
      lane: esta misma escena, con el tamaño y el suelo de él: lo que se dibuja o pasa donde él pisa se pide a su lane. */
  fighter(way) {
    const f = { way, face: way, kind: '', body: null, sheet: null, pose: 'guard', x: 0, home: 0, tall: this.tall, floor: this.floor, base: { tall: this.tall, floor: this.floor }, lift: 0, lean: 0, flat: 1, flash: 0, strong: 0, charge: 0, level: 0, talent: '', ward: 0, still: false, isRunning: false, dust: 0, light: '', scroll: null, seed: way * 1.7, name: '', tone: '' };
    f.lane = new Proxy(this, { get: (scene, key) => (key === 'tall' || key === 'floor' ? f[key] : scene[key]) });
    return f;
  }

  /** Los gladiadores de cada lado, por orden: [[los tuyos], [los de enfrente]]. Si alguien de enfrente lleva uno que ya está en tu lado, va de otro color.
      Si no llega un dibujo (sin internet solo están los primeros), pelea otro por él. tags: el nombre y el color de cada uno, en una sala de grupo. */
  async dress(kinds, tags = null) {
    this.sides = this.sides.map((side, s) => kinds[s].map((kind, i) => side[i] || Object.assign(this.fighter(s ? -1 : 1), { seed: (s ? -1.7 : 1.7) + i * 2.1 })));
    this.fighters.forEach((f) => Object.assign(f, { name: '', tone: '' }));
    if (tags) tags.forEach((list, s) => list.forEach((tag, i) => Object.assign(this.sides[s][i], tag)));
    const bodies = kinds.map((side, s) => side.map((kind, i) => bodyOf(kind, kinds[1 - s][i % kinds[1 - s].length])));
    const wanted = this.sides.flatMap((side, s) => side.map((f, i) => {
      const body = bodies[s][i];
      return [f, kinds[s][i], body, s && FIGHTERS[body] && bodies[0].includes(body) ? body + '2' : body];
    }));
    const load = (sheet) => {
      this.sheets[sheet] = this.sheets[sheet] || motor.load(arenaArt(sheet)).then((image) => this.stage.picture(image, { mips: true }));
      return this.sheets[sheet].catch(() => { this.sheets[sheet] = null; return null; });
    };
    await Promise.all(wanted.map(async ([fighter, kind, body, sheet]) => {
      fighter.wanted = sheet;
      const spare = fighter.way > 0 ? 'lion' : 'trident';
      const [picture, shape] = [await load(sheet) || await load(spare), this.sheets[sheet] ? body : spare];
      if (picture && fighter.wanted === sheet) Object.assign(fighter, { kind, body: FIGHTERS[shape] || GUISES[shape], sheet: picture });
    }));
    this.trim();
  }

  /** Con muchos dibujos en memoria (de otras partidas en grupo), se sueltan los que no lleva nadie. */
  async trim() {
    const names = Object.keys(this.sheets).filter((name) => this.sheets[name]);
    if (names.length <= 6) return;
    const pictures = await Promise.all(names.map((name) => this.sheets[name].catch(() => null)));
    const worn = this.fighters.flatMap((f) => [f.wanted, f.sheet]);
    names.forEach((name, i) => {
      if (!pictures[i] || worn.includes(name) || worn.includes(pictures[i]) || !this.sheets[name]) return;
      this.sheets[name] = null;
      pictures[i].drop();
    });
  }

  /** Dónde pisan y cuánto miden. reach: hasta dónde pueden apartarse los demás de cada bando; ranks: cómo se colocan (RANKS). */
  place(tall, floor, left, right, reach = 0, ranks = RANKS.pit) {
    Object.assign(this, { tall, floor });
    if (!this.isBusy) this.halt();
    this.sides.forEach((side, s) => side.forEach((f, i) => {
      const [out, up, size] = ranks[side.length - 1][i];
      const x = (s ? right : left) - f.way * out * reach;
      const off = f.x - f.home;
      Object.assign(f, { home: x, x: this.isBusy ? x + off : x, base: { tall: tall * size, floor: floor - tall * up } }, { tall: tall * size, floor: floor - tall * up });
    }));
  }

  halt() {
    const { fighters } = this;
    this.stage.moves = this.stage.moves.filter((move) => !fighters.includes(move.target));
    fighters.forEach((f) => Object.assign(f, { flat: 1, flash: 0 }));
  }

  /** Los dos a su sitio y en guardia, dejando lo que estuvieran haciendo. */
  settle() {
    this.turn++;
    this.queue = null;
    this.isBusy = this.isCasting = this.isAside = false;
    this.halt();
    this.fighters.forEach((f) => {
      Object.assign(f, { pose: 'guard', face: f.way, isRunning: false, still: false, lift: 0, ward: 0 });
      if (Math.abs(f.x - f.home) > 1 || f.tall !== f.base.tall) this.stage.go(f, { x: f.home, ...f.base }, 0.2);
    });
  }

  wait(seconds) { return this.stage.go({ k: 0 }, { k: 1 }, seconds, { how: 'line' }); }

  /** a corre hasta b y golpea. parry: b lo para con el arma; hard: golpe fuerte; note: lo que sube desde a; gift: la habilidad que lleva puesta a;
      spared: los puntos que salva b con su habilidad (negativo: los que le da a a); stolen: los que le quita la de a (negativo: los que le da);
      prey: quién los pierde, si no es b; gap: cuánto más lejos se queda, si ya hay otro pegándole; also: a quiénes más tumba ese golpe, { f, spared }. Se pide al lane de b: pasa donde pisa él. */
  async blow(a, b, turn, { slow = 1, gap = 0, ...how } = {}) {
    const { stage, tall } = this;
    const { hard, parry, gift } = how;
    const blaze = gift && TALENTS[gift].float ? TALENTS[gift].color : '';
    const { reach, tip, swing } = a.body;
    const spot = b.home - a.way * tall * (reach + gap);
    const secs = Math.max(0.2, Math.min(0.44, Math.abs(spot - a.x) / (tall * 7))) * slow;
    this.front = a;
    Object.assign(a, { pose: 'run', face: a.way, isRunning: true, still: false });
    stage.go(a, { ...b.base }, secs);
    await stage.go(a, { x: spot }, secs, { how: 'in' });
    if (turn !== this.turn) return;
    Object.assign(a, { pose: 'strike', isRunning: false, flat: 0.88 });
    stage.go(a, { flat: 1 }, 0.22, { how: 'back' });
    stage.go(a, { x: spot + a.way * tall * 0.1 }, 0.09, { how: 'out' });
    const [x, y] = [b.home - a.way * tall * 0.16, this.floor - tall * 0.5];
    this.marks.push({ swing, x: spot + a.way * tall * tip[0] * 0.72, y: this.floor - tall * tip[1], way: a.way, size: tall * (hard ? 1.25 : 1), age: 0, life: 0.26, color: blaze || (gift ? '#ff9b3c' : hard ? '#ffe08a' : '#ffffff') });
    this.marks.push({ swing: 'burst', x, y, size: tall * (parry ? 0.26 : hard ? 0.6 : 0.42), age: 0, life: hard ? 0.42 : 0.3, color: parry ? '#fff2c4' : blaze || (gift ? '#ff8a2a' : '#ffd45a'), turn: Math.random() });
    stage.spray(x, y, { many: parry ? 12 : hard ? 26 : 16, color: parry ? '#ffe9a8' : blaze || (gift ? '#ff8a2a' : '#ffc64d'), speed: tall * (hard ? 3.6 : 2.6), angle: a.way > 0 ? -0.5 : Math.PI + 0.5, open: 2.6, fall: tall * 5, life: 0.55, size: tall * 0.045 });
    this.land(a, b, how);
    await this.wait((hard ? 0.46 : 0.34) * slow);
  }

  /** El golpe de una habilidad continua: el suyo (smite_mace y smite_blades) o el de siempre, con lo que la acompaña (bless_…). */
  async smite(a, b, turn, how) {
    this.front = a;
    a.face = a.way;
    if (!this.told.has(a) || TALENTS[a.kind].when !== 'all') a.lane.shout(a, TEXT[state.lang].talents[a.kind][0]); // las que actúan en todas se anuncian una vez
    this.told.add(a);
    if (this['smite_' + a.kind]) {
      this.stage.go(a, { ...b.base }, 0.4);
      await this['smite_' + a.kind](a, b, turn, () => this.land(a, b, how));
      return;
    }
    if (this['bless_' + a.kind]) a.lane['bless_' + a.kind](a, how.isGroup ? a : b, how);
    await this.blow(a, b, turn, how);
  }

  /** Los puntos que uno pierde o recibe, sobre su cabeza. */
  tally(f, n, late = 0) { this.notes.push({ text: (n > 0 ? '−' : '+') + Math.abs(n), x: f.home, y: f.base.floor - f.base.tall * 0.82, age: -late, color: n > 0 ? '#ff8a6a' : '#b8f59a', size: f.base.tall * 0.24 }); }

  /** Los puntos que suma en la pregunta, por encima de su cabeza. */
  score(f, text, hard = false, late = 0) {
    const { tall, floor } = f.base;
    this.notes.push({ text, x: f.home, y: floor - tall * (f.name && f !== this.me && f !== this.foe ? 1.34 : 1.08), age: -late, color: hard ? '#ffe07a' : '#fff6d8', size: Math.max(tall * (hard ? 0.24 : late ? 0.17 : 0.19), Math.min(this.tall * 0.17, 17)) });
  }

  /** Lo que pasa cuando el golpe de a llega a b. */
  land(a, b, { parry = false, hard = false, note = '', spared = 0, stolen = 0, prey = b, also = [] }) {
    const { stage, tall } = this;
    also.forEach((more) => more.f.lane.land(a, more.f, { spared: more.spared, parry: more.spared > 0 }));
    if (spared > 0) this.shatter(b, '+' + spared);
    if (spared < 0) this.give(b, a, -spared);
    if (stolen) this.tally(prey, stolen, 0.15);
    if (note) this.score(a, note, hard);
    if (parry) {
      arena.clang();
      stage.go(b, { x: b.home + a.way * tall * 0.07, flat: 0.95 }, 0.08, { how: 'out' }).then(() => stage.go(b, { x: b.home, flat: 1 }, 0.25));
    } else {
      arena.thud(hard);
      Object.assign(b, { pose: 'hurt', flash: 1 });
      stage.go(b, { flash: 0 }, 0.25);
      stage.go(b, { x: b.home + a.way * tall * (hard ? 0.26 : 0.15) }, 0.2, { how: 'out' });
      this.puff(b.home, 6);
      this.shake = Math.max(this.shake, hard ? 0.35 : 0.18);
    }
  }

  /** a vuelve a su sitio y b se repone. */
  async retire(a, b, turn) {
    const { stage, tall } = this;
    stage.go(b, { x: b.home }, 0.3).then(() => { if (turn === this.turn) b.pose = 'guard'; });
    Object.assign(a, { pose: 'run', face: -a.way, isRunning: true });
    await stage.go(a, { x: a.home, ...a.base }, Math.max(0.2, Math.min(0.42, Math.abs(a.x - a.home) / (tall * 7))), { how: 'out' });
    if (turn !== this.turn) return;
    Object.assign(a, { pose: 'guard', face: a.way, isRunning: false });
  }

  /** En una sala de grupo, cuando se saben todas las respuestas. teams: como en exchange, lo de cada uno, en el orden de sides; prey: a quién le quita puntos.
      Ataca primero tu lado y luego el otro: van todos los que acertaron, a por los que fallaron; si no falló ninguno, lo paran. Quien quita puntos va a por
      quien los pierde, salvo que esté en su mismo lado (en todos contra todos). */
  async brawl(teams) {
    const { fighters } = this;
    if (!this.me.sheet || !this.foe.sheet) return;
    const turn = ++this.turn;
    this.queue = null;
    this.isBusy = true;
    this.isCasting = this.isAside = false;
    this.halt();
    fighters.forEach((f) => Object.assign(f, { x: f.home, ...f.base, pose: 'guard', face: f.way, isRunning: false, still: false, lift: 0 }));
    const sides = teams.map((list, s) => list.map((side, i) => ({ ...side, f: this.sides[s][i] })).filter(({ f }) => f && f.sheet));
    const isHit = ({ hit }) => hit;
    const idle = sides.flatMap((side, s) => (sides[1 - s].some(isHit) ? [] : side.filter(({ hit }) => !hit))); // fallaron, y no hay quien les pegue
    idle.forEach(({ f, spared }) => { if (spared > 0) f.lane.shatter(f, '+' + spared); });
    const air = this.whiff(turn, idle.map(({ f }) => f));
    if (idle.length === fighters.length) await air;
    for (const [s, side] of sides.entries()) {
      const hitters = side.filter(isHit);
      const aims = new Map(hitters.map((a) => [a, sides[1 - s].find(({ f }) => f === a.prey)]).filter(([, b]) => b));
      const rest = hitters.filter((a) => !aims.has(a));
      const down = sides[1 - s].filter(({ hit }) => !hit);
      const open = down.filter((b) => ![...aims.values()].includes(b));
      const targets = open.length ? open : down.length ? down : sides[1 - s];
      rest.forEach((a, i) => aims.set(a, targets[i % targets.length]));
      const spare = open.slice(rest.length); // no les llega nadie: los tumba el golpe de otro
      await Promise.all(hitters.map(async (a, i) => {
        await this.wait(0.02 + i * 0.16); // de uno en uno, para que se vea quién es
        if (turn !== this.turn) return;
        const b = aims.get(a);
        const order = hitters.slice(0, i).filter((other) => aims.get(other) === b).length;
        const also = spare.filter((_, j) => j % hitters.length === i);
        const how = { hard: a.strong || Boolean(a.talent), gift: a.talent, note: a.points ? '+' + a.points : '', parry: b.hit || b.spared > 0, spared: order ? 0 : b.spared, gap: order * 0.45, also, isGroup: true, ...(a.stolen && a.prey && { stolen: a.stolen, prey: a.prey }) };
        const { lane } = b.f;
        const isPassive = a.talent && TALENTS[a.f.kind].passive;
        if (a.talent && !isPassive) a.f.lane.shout(a.f, TEXT[state.lang].talents[a.f.kind][0]);
        await (isPassive ? lane.smite(a.f, b.f, turn, how) : lane.blow(a.f, b.f, turn, how));
        if (turn !== this.turn) return;
        also.forEach(({ f }) => this.recover(f, turn));
        await lane.retire(a.f, b.f, turn);
      }));
      if (turn !== this.turn) return;
    }
    this.isBusy = false;
  }

  recover(f, turn) { this.stage.go(f, { x: f.home }, 0.3).then(() => { if (turn === this.turn) f.pose = 'guard'; }); }

  /** Lo que pasa cuando se saben las dos respuestas. mine y theirs: { hit, points, strong, talent, spared, stolen }. */
  async exchange(mine, theirs, isAlone) {
    if (!this.me.sheet || !this.foe.sheet) return;
    const turn = ++this.turn;
    this.queue = null;
    this.isBusy = true;
    this.isCasting = this.isAside = false;
    [this.me, this.foe].forEach((f) => { f.still = false; f.lift = 0; });
    const note = (side) => (side.points ? '+' + side.points : '');
    const strike = async (a, b, side, more) => {
      const how = { hard: side.strong || Boolean(side.talent), gift: side.talent, stolen: side.stolen, note: note(side), ...more };
      await (side.talent && TALENTS[a.kind].passive ? this.smite(a, b, turn, how) : this.blow(a, b, turn, how));
      if (turn === this.turn) await this.retire(a, b, turn);
    };
    if (mine.hit !== theirs.hit) {
      const [a, b, side, other] = mine.hit ? [this.me, this.foe, mine, theirs] : [this.foe, this.me, theirs, mine];
      await strike(a, b, side, { parry: other.spared > 0, spared: other.spared, note: isAlone && !mine.hit ? '' : note(side) });
    } else if (mine.hit) { // los dos aciertan: ataca el que usa su habilidad o sacó más, y el otro lo para
      const isMine = Boolean(mine.talent) === Boolean(theirs.talent) ? mine.points >= theirs.points : Boolean(mine.talent);
      const [a, b, side, other] = isMine ? [this.me, this.foe, mine, theirs] : [this.foe, this.me, theirs, mine];
      if (other.stolen) this.tally(a, other.stolen, 0.4);
      if (other.talent && this['bless_' + other.talent]) this['bless_' + other.talent](b, a, other);
      this.score(b, note(isMine ? theirs : mine), false, 0.25);
      await strike(a, b, side, { parry: true });
    } else {
      [[this.me, mine], [this.foe, theirs]].forEach(([f, side]) => { if (side.spared > 0) this.shatter(f, '+' + side.spared); });
      await this.whiff(turn);
    }
    if (turn === this.turn) this.isBusy = false;
  }

  /** Fallan los dos: golpes al aire. */
  async whiff(turn, list = [this.me, this.foe]) {
    const { stage } = this;
    if (!list.length) return;
    arena.swish();
    list.forEach((f) => {
      Object.assign(f, { pose: 'strike', flat: 0.92 });
      stage.go(f, { flat: 1 }, 0.25, { how: 'back' });
      stage.go(f, { x: f.home + f.way * f.tall * 0.16 }, 0.14, { how: 'out' });
      f.lane.puff(f.home + f.way * f.tall * 0.2, 5);
    });
    await this.wait(0.5);
    if (turn !== this.turn) return;
    list.forEach((f) => { f.pose = 'guard'; stage.go(f, { x: f.home }, 0.25); });
    await this.wait(0.25);
  }

  /** Un comodín: luz que sube a sus pies. */
  cast(fighter, color) {
    const { stage, tall, floor } = this;
    this.marks.push({ swing: 'ring', x: fighter.x, y: floor - tall * 0.03, size: tall * 0.62, age: 0, life: 0.6, color });
    stage.spray(fighter.x, floor - tall * 0.05, { many: 14, color, speed: tall * 0.9, angle: -Math.PI / 2, open: 1.3, fall: -tall * 0.3, life: 0.9, size: tall * 0.05 });
  }

  /** El golpe final. result: 1 gana el jugador (o su equipo), -1 el rival, 0 empate; champion: quién gana, si pelean todos contra todos. told(): ya se sabe quién ganó. */
  async finale(result, coins, told, champion = null) {
    const { stage } = this;
    const turn = ++this.turn;
    this.isBusy = true;
    const { width, height } = stage;
    const isGroup = this.fighters.length > 2;
    const isDeep = isGroup && width < height;
    const tall = Math.min(height * 0.5, width * (isDeep ? 0.32 : 0.37), 430);
    const [middle, floor] = [width / 2, height * (width > height ? 0.93 : isDeep ? 0.9 : 0.8)];
    const gap = Math.min(tall * (isGroup && !isDeep ? 0.72 : 0.98), width / 2 - tall * 0.68);
    const from = this.fighters.map((f) => f.x);
    this.place(tall, floor, middle - gap, middle + gap, isDeep ? tall * 0.55 : Math.max(0, middle - gap - tall * 0.42), isDeep ? RANKS.deep : RANKS.row);
    this.fighters.forEach((f, i) => {
      Object.assign(f, { face: f.way, pose: 'run', isRunning: true, lift: 0, flat: 1, x: Math.max(-tall * 0.4, Math.min(width + tall * 0.4, from[i])) });
      stage.go(f, { x: f.home }, 0.5, { how: 'out' });
    });
    await this.wait(0.5);
    if (turn !== this.turn) return;
    this.fighters.forEach((f) => Object.assign(f, { pose: 'guard', isRunning: false }));
    await this.wait(0.22);
    if (turn !== this.turn) return;
    if (!result) {
      await this.blow(this.me, this.foe, turn, { parry: true, hard: true });
      if (turn !== this.turn) return;
      await this.retire(this.me, this.foe, turn);
    } else {
      const winners = champion ? [champion] : this.sides[result > 0 ? 0 : 1];
      const losers = this.fighters.filter((f) => !winners.includes(f));
      const [a] = winners;
      const b = a.way > 0 ? this.foe : this.me;
      await b.lane.blow(a, b, turn, { hard: true, slow: 1.15 });
      if (turn !== this.turn) return;
      losers.forEach((f, i) => stage.go({ k: 0 }, { k: 1 }, 0.01 + i * 0.07).then(() => { // caen todos los que perdieron
        if (turn !== this.turn) return;
        Object.assign(f, { pose: 'fallen', flat: 0.9 });
        stage.go(f, { flat: 1, ...(isGroup && { x: f.home }) }, 0.3, { how: 'back' });
        f.lane.puff(f.x, isGroup ? 5 : 10);
      }));
      stage.go(a, { x: a.home + a.way * tall * (isGroup ? 0 : 0.3), ...a.base }, 0.35);
      a.pose = 'guard';
      await this.wait(0.3 + losers.length * 0.07 - 0.07);
      if (turn !== this.turn) return;
      winners.forEach((f, i) => { f.pose = 'cheer'; f.cheer = stage.time - i * 0.19; });
    }
    if (!result) this.fighters.forEach((f) => { f.pose = 'cheer'; f.cheer = stage.time; });
    told();
    arena.roar(1.9, 0.34);
    if (result >= 0) this.petals(coins);
  }

  /** Pétalos, o monedas con el Pergamino de la Fortuna, que lanza el público. */
  petals(coins) {
    const { stage, tall } = this;
    const { width, height } = stage;
    const petal = (part, x, y, size, turn, alpha) => stage.box(x, y, size, size * 0.62, size * 0.3, part.color, { turn, alpha });
    const coin = (part, x, y, size, turn, alpha) => {
      stage.oval(x, y, size * (0.25 + 0.75 * Math.abs(Math.cos(turn))), size, '#8a5a10', { alpha });
      stage.oval(x, y, size * (0.25 + 0.75 * Math.abs(Math.cos(turn))) * 0.8, size * 0.8, '#ffcf4a', { alpha });
    };
    ['#e84a4a', '#ffd65c', '#f6f1e4', '#4f8fe6'].forEach((color, i) => {
      for (let n = 0; n < 9; n++) {
        stage.spray(Math.random() * width, -height * 0.05, { many: 2, color, speed: tall * 0.35, angle: Math.PI / 2, open: 2, fall: tall * 0.5, drag: 0.5, life: 3.2, size: tall * 0.055, grow: 1, spin: 5 + i, late: 1.4, draw: coins && n % 3 ? coin : petal, add: 0 });
      }
    });
  }

  puff(x, many) {
    const { stage, tall, floor } = this;
    const cloud = (part, px, py, size, turn, alpha) => stage.oval(px, py, size, size * 0.62, '#dcae72', { alpha: alpha * 0.42, soft: size * 0.7 });
    stage.spray(x, floor - tall * 0.02, { many, speed: tall * 0.7, angle: -Math.PI / 2, open: 2.8, fall: tall * 0.4, drag: 2.5, life: 0.6, size: tall * 0.1, grow: 1.8, add: 0, draw: cloud });
  }

  /* ---- Dibujo ---- */
  paint(step) {
    const { stage, tall } = this;
    stage.save();
    if (this.shake > 0) {
      this.shake -= step;
      const force = tall * 0.045 * Math.max(0, this.shake) / 0.35;
      stage.translate(Math.sin(stage.time * 78) * force, Math.cos(stage.time * 63) * force);
    }
    const order = this.isSolo ? [this.me] : this.fighters.sort((a, b) => a.floor - b.floor || (a === this.front) - (b === this.front)); // los del fondo, primero
    order.forEach((f) => { this.charge(f, step); f.lane.shadow(f); });
    this.drawActs(step, true);
    order.forEach((f) => f.lane.under(f, step));
    order.forEach((f) => { f.lane.draw(f, step); if (f.sheet) f.lane.over(f, step); });
    if (!this.isSolo && this.me.name) this.tags(step);
    this.drawMarks(step);
    this.drawActs(step, false);
    stage.drawParts(step);
    this.drawNotes(step);
    stage.restore();
  }

  /** En una sala de grupo, el nombre de cada uno sobre su cabeza; si dos se pisan, sube el del que está más atrás. */
  tags(step) {
    const { stage } = this;
    const look = { font: 'Lora, serif', weight: 700 };
    const placed = [];
    this.fighters.forEach((f) => {
      if (!f.name || !f.sheet) return;
      const size = Math.max(11, Math.min(f.base.tall * 0.13, 20));
      const half = stage.glyph(f.name, size, { ...look, color: f.tone }).wide / 2;
      const x = Math.max(half, Math.min(stage.width - half, f.x));
      const y = f.pose === 'fallen' ? f.floor - f.tall * 0.74 : f.floor - f.lift - f.tall * 1.06;
      let up = 0;
      const isStill = Math.abs(f.x - f.home) < f.base.tall * 0.2;
      const isOver = (box) => Math.abs(box.x - x) < box.half + half && Math.abs(box.y - (y - up)) < (box.size + size) * 0.45;
      for (let n = 0; isStill && n < 4 && placed.some(isOver); n++) up += size * 0.95;
      if (isStill) placed.push({ x, y: y - up, half, size });
      f.rise = (f.rise || 0) + (up - (f.rise || 0)) * Math.min(1, step * 9);
      const top = Math.max(size * 0.6, y - f.rise);
      [[-1, 0], [1, 0], [0, -1], [0, 1], [0.7, 0.7], [-0.7, 0.7]].forEach(([dx, dy]) => stage.text(f.name, x + dx * size * 0.1, top + dy * size * 0.1, size, { ...look, color: '#1d0c04' }));
      stage.text(f.name, x, top, size, { ...look, color: f.tone });
    });
  }

  shadow(f) {
    if (!f.sheet) return;
    const { stage, tall, floor } = this;
    stage.oval(f.x, floor, tall * (f.pose === 'strike' ? 0.4 : 0.32), tall * 0.05, '#2a1404', { alpha: 0.42, soft: tall * 0.05 });
    if (f.light) { // el pergamino que lleva
      const pulse = 0.5 + 0.5 * Math.sin(stage.time * 2.4 + f.seed);
      stage.save();
      stage.translate(f.x, floor);
      stage.grow(1, 0.2);
      stage.disc(0, 0, tall * 0.44, f.light, { alpha: 0.5 + 0.3 * pulse, ring: tall * 0.03, soft: tall * 0.03, add: 0.6 });
      stage.restore();
    }
  }

  draw(f, step) {
    if (!f.sheet) return;
    const { stage, tall, floor } = this;
    const [x, y, wide, high, foot, sole] = f.body[f.pose];
    const { time } = stage;
    const size = tall / f.body.tall;
    let [lift, lean, breath] = [f.lift, f.lean, 1];
    if (f.pose === 'guard') { breath = 1 + Math.sin(time * 2.6 + f.seed) * 0.014; lean += Math.sin(time * 1.3 + f.seed) * 0.012; }
    if (f.pose === 'fallen') breath = 1 + Math.sin(time * 3.4) * 0.01;
    if (f.pose === 'hurt') lean -= 0.05;
    if (f.isRunning) {
      const pace = time * 21;
      lift += Math.abs(Math.sin(pace)) * tall * 0.07;
      lean += 0.06 + Math.sin(pace) * 0.05;
      f.dust += step;
      if (f.dust > 0.07) { f.dust = 0; this.puff(f.x - f.face * tall * 0.1, 1); }
    }
    if (f.pose === 'cheer' && !f.still) {
      const jump = Math.abs(Math.sin((time - (f.cheer || 0)) * 4.4));
      lift += jump * tall * 0.11;
      breath = 0.97 + jump * 0.05;
    }
    if (f.strong) { // golpe fuerte: brilla y le suben chispas
      const pulse = 0.5 + 0.5 * Math.sin(time * 7);
      stage.glow(f.x, floor - tall * 0.5, tall * (0.72 + 0.08 * pulse), '#ffb02e', 0.42 * f.strong);
      if (Math.random() < step * 22) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.6, floor - tall * 0.1, { many: 1, color: '#ffce5a', speed: tall * 0.5, angle: -Math.PI / 2, open: 0.6, fall: -tall * 0.5, life: 0.9, size: tall * 0.045 });
    }
    stage.save();
    stage.translate(f.x, floor - lift);
    stage.turn(lean * f.face);
    stage.grow(size * f.face * (2 - f.flat) * (2 - breath), size * f.flat * breath);
    const [cx, cy] = [wide / 2 - foot, high / 2 - sole];
    stage.sprite(f.sheet, cx, cy, wide, high, { from: [x, y, wide, high] });
    if (f.flash > 0) stage.sprite(f.sheet, cx, cy, wide, high, { from: [x, y, wide, high], alpha: f.flash * 0.75, add: 1 });
    if (f.shine) { // armadura de plata o de oro
      const pulse = Math.max(0, Math.sin(time * 1.4 + f.seed)) ** 6;
      if (pulse > 0.02) stage.sprite(f.sheet, cx, cy, wide, high, { from: [x, y, wide, high], alpha: pulse * 0.4, add: 1, color: f.light });
    }
    stage.restore();
    if (f.scroll && this.tall > 90 && !['fallen', 'cheer'].includes(f.pose) && !f.isRunning) { // flota junto a él
      const side = tall * 0.24;
      stage.sprite(f.scroll, f.x - f.way * tall * 0.3, floor - tall * (1.02 + 0.02 * Math.sin(time * 2 + f.seed)), side, side);
    }
  }

  drawMarks(step) {
    const { stage } = this;
    this.marks = this.marks.filter((mark) => {
      mark.age += step;
      const k = mark.age / mark.life;
      if (k >= 1) return false;
      const { x, y, size, way, color } = mark;
      const alpha = 1 - k * k;
      if (mark.swing === 'cut') { // un tajo en media luna
        const from = -1.9 + k * 0.9;
        const arc = Array.from({ length: 13 }, (_, i) => { const a = from + i / 12 * 2.3; return [x + way * Math.cos(a) * size * 0.42, y + size * 0.12 + Math.sin(a) * size * 0.5]; });
        stage.path(arc, (u) => size * 0.13 * Math.sin(u * Math.PI) * (1 - k * 0.6), color, { alpha: alpha * 0.92 });
      } else if (mark.swing === 'thrust') { // tres estocadas
        [-0.075, 0, 0.075].forEach((gap, i) => {
          const far = size * (i === 1 ? 0.75 : 0.5);
          stage.path([[x - way * far * (1 - k * 0.6), y + gap * size], [x - way * far * 0.3, y + gap * size], [x + way * size * 0.3 * k, y + gap * size]], (u) => size * 0.045 * u, color, { alpha: alpha * 0.9 });
        });
      } else if (mark.swing === 'ring') {
        stage.save();
        stage.translate(x, y - size * k * 0.9);
        stage.grow(1, 0.26);
        stage.disc(0, 0, size * (0.75 + 0.2 * k), color, { alpha, ring: size * 0.05, soft: size * 0.04, add: 0.7 });
        stage.restore();
      } else {
        const wide = size * (0.55 + 0.6 * Math.sqrt(k));
        stage.glow(x, y, wide * 1.3, color, alpha * 0.7);
        for (let i = 0; i < 9; i++) {
          const a = mark.turn + i / 9 * Math.PI * 2;
          const far = wide * (i % 2 ? 0.62 : 1);
          stage.path([[x + Math.cos(a) * far * k * 0.7, y + Math.sin(a) * far * k * 0.7], [x + Math.cos(a) * far, y + Math.sin(a) * far]], (u) => size * 0.17 * (1 - u) * (1 - k), i % 2 ? '#fffbe6' : color, { alpha });
        }
      }
      return true;
    });
  }

  drawNotes(step) {
    const { stage, tall } = this;
    this.notes = this.notes.filter((note) => {
      note.age += step;
      if (note.age < 0 || !note.text) return Boolean(note.text);
      const k = note.age / 1.35;
      if (k >= 1) return false;
      const pop = Math.min(1, note.age / 0.14);
      const alpha = Math.min(1, (1 - k) * 3);
      if (note.on) Object.assign(note, { x: Math.max(note.half, Math.min(stage.width - note.half, note.on.x)), y: note.on.floor - note.on.tall * 1.3 });
      const y = Math.max(note.size * 0.7, note.y - tall * 0.16 * k);
      const look = { font: 'Cinzel, serif', weight: 900 };
      const size = note.size * (1 + (note.swell || 0.35) * (1 - pop));
      [[-1, 0], [1, 0], [0, -1], [0, 1], [0.8, 0.9], [-0.8, 0.9]].forEach(([dx, dy]) => stage.text(note.text, note.x + dx * size * 0.06, y + dy * size * 0.06, size, { ...look, color: '#2a1405', alpha }));
      stage.text(note.text, note.x, y, size, { ...look, color: note.color, alpha });
      return true;
    });
  }
}

const arena = {
  scene: null,
  loading: null,
  isFlat: false,   // sin motor gráfico: el fondo quieto y los dos en guardia
  isEnding: false, // el golpe final, antes de los resultados
  done: '',        // última pregunta ya peleada
  asked: '',       // última pregunta para la que se pusieron en guardia
  used: 0,

  has(id) { return online.wallet ? online.wallet.owned.includes('fighter_' + id) : Boolean(FIGHTERS[id].first); },
  /** ¿Ya salió? Los de cada mes, cuando están en la tienda o ya son suyos. */
  isOut(id) { return !FIGHTERS[id].day || this.has(id) || online.items.some((item) => item.id === 'fighter_' + id); },
  get isCreator() { return Boolean(online.wallet && online.wallet.unlimited); },
  /** Los que se ven al elegir; el creador, también los que no han salido. */
  get kinds() { return Object.keys(FIGHTERS).filter((id) => this.isOut(id) || this.isCreator); },
  /** ¿Falta escoger el primero, que es gratis? (public.choose_fighter) */
  get isPending() { return Boolean(online.wallet) && !Object.keys(FIGHTERS).some((id) => FIGHTERS[id].first && this.has(id)); },
  isFree(id) { return Boolean(FIGHTERS[id].first) && this.isPending; },

  get mine() {
    if (state.game && state.game.trying && state.screen !== 'home') return state.game.trying; // el creador prueba uno (pocket.duel)
    const id = (online.wallet && online.wallet.fighter) || store.get('fighter');
    return FIGHTERS[id] && (this.has(id) || this.isFree(id)) ? id : Object.keys(FIGHTERS).find((kind) => this.has(kind)) || 'lion';
  },

  /** Quien no ha elegido el suyo sale con uno distinto del tuyo. */
  theirs(id) { return FIGHTERS[id] ? id : Object.keys(FIGHTERS).find((kind) => kind !== this.mine); }, // los primeros son los de siempre

  /** ¿Es un duelo de Trivia? Ni palabras, ni modos rápidos, ni tierras, ni historia, ni mina, ni un torneo sin gladiadores. */
  is() {
    const { game, category } = state;
    return Boolean(game && !game.run && !game.siege && !game.realm && !game.words && (!game.tournament || game.fighters) && (game.tutorial || !/^words|^survival|^sprint/.test(category)));
  },

  /** Contra quién se pelea: { name, fighter, scroll, hits, points, strong, skill }; null si no hay rival a la vista (pelea contra uno de la casa). */
  rival() {
    const { room, challenge, current } = state;
    if (room) return room.players || !room.rival ? null : { ...room.rival, points: room.n === current + 1 ? room.rival.points : 0, strong: room.n === current + 1 && room.rival.strong };
    if (!challenge || !challenge.points) return null;
    return { ...recordedRival(challenge), points: challenge.points[current] || 0, strong: (challenge.strong || []).includes(current + 1) };
  },

  /** En una sala de grupo, quiénes pelean en cada lado: a la izquierda el jugador y detrás sus compañeros; enfrente, el otro equipo.
      Todos contra todos no hay compañeros: caben cuatro por lado, y se llena antes el de enfrente. null si no es de grupo. */
  crowd() {
    const { room } = state;
    if (!room || !room.players) return null;
    const me = room.players.find((player) => player.me);
    const others = room.players.filter((player) => player !== me);
    const isNear = (player, i) => (room.melee ? i >= 4 : player.team === me.team);
    const [near, far] = [others.filter(isNear), others.filter((player, i) => !isNear(player, i))];
    return me && far.length ? [[me, ...near], far] : null;
  },

  /** Los gladiadores de cada lado en esta partida: con el que usó la habilidad cada uno, aunque después eligiera otro. */
  line(rival = this.rival(), crowd = this.crowd()) {
    const kind = (player) => (player && player.me ? talent.kind : this.theirs(player && (player.skill ? player.skill.kind : player.fighter)));
    return crowd ? crowd.map((side) => side.map(kind)) : [[talent.kind], [kind(rival)]];
  },

  /** El dibujo del tuyo, para la cuenta atrás. */
  get figure() { const [[mine], [theirs]] = this.line(); return fighterArt(bodyOf(mine, theirs)); },

  myScroll() {
    const { room, game } = state;
    if (room) return room.players ? '' : room.me.scroll;
    return game.tutorial || game.tournament || !online.wallet ? '' : online.wallet.scroll;
  },

  load() {
    if (!motor.works) return Promise.reject(new Error('webgl'));
    this.loading = this.loading || (async () => {
      const stage = new motor.Stage($('arenaCanvas'), { sharp: 2.6, most: 2.2e6, fps: 24 });
      const still = window.matchMedia('(prefers-reduced-motion: reduce)');
      stage.calm = () => still.matches && !this.scene.isBusy && !this.isFresh && !stage.parts.length;
      this.scene = new ArenaScene(stage);
      this.scene.equip();
    })().catch((error) => { this.loading = null; throw error; });
    return this.loading;
  },

  /** Mientras se busca rival, o en la sala de espera, van llegando los dibujos: los de siempre y los de quienes ya están. */
  warm() {
    const { room } = state;
    const others = room && room.players ? room.players.map((player) => player.fighter).filter((id) => FIGHTERS[id]) : [];
    [this.mine, FIGHTERS[this.mine].guise || 'lion', 'lion', 'trident', ...others, 'fondo'].forEach((name) => {
      if (this.warmed.has(name)) return;
      this.warmed.add(name);
      new Image().src = arenaArt(name);
    });
  },
  warmed: new Set(),

  /** Con cada cambio de la partida (renderGame). */
  draw() {
    const on = this.is();
    const { round, current, phase, game } = state;
    $('arena').hidden = !on;
    $('screen-game').classList.toggle('is-arena', on);
    document.body.classList.toggle('at-arena', on);
    if (!on) { this.rest(); return; }
    this.trim();
    this.isFresh = true;
    const now = round[current];
    this.load().then(() => {
      if (state.screen !== 'game' || state.game !== game) return;
      const { scene } = this;
      const [rival, crowd] = [this.rival(), this.crowd()];
      const kinds = this.line(rival, crowd);
      const tags = crowd && crowd.map((side, s) => side.map((player) => ({ name: player.name, tone: player.me ? '#ffe28a' : state.room.melee ? '#fff3dc' : ['#ffb9ad', '#b5d9ff'][player.team] })));
      const wearing = JSON.stringify([kinds, tags]);
      if (this.wearing !== wearing) { this.wearing = wearing; this.spot = ''; scene.dress(kinds, tags).then(() => { this.isFresh = true; }); }
      this.mark(scene.me, this.myScroll());
      this.mark(scene.foe, rival ? rival.scroll : '');
      if (!scene.stage.frameId) scene.stage.start((step) => this.paint(step));
      if (!this.isEnding) this.react(rival, now, phase, current, game, crowd);
    }, () => {
      if (this.isFlat) return;
      this.isFlat = true;
      $('arena').classList.add('is-flat');
    });
  },

  /** El aura y el dibujo del pergamino que lleva cada uno. */
  mark(fighter, id) {
    if (fighter.wears === (id || '')) return;
    Object.assign(fighter, { wears: id || '', light: SCROLL_LIGHT[id] || '', shine: id === 'scroll_silver' || id === 'scroll_gold', scroll: null });
    if (fighter.light) motor.load(artUrl(id)).then((image) => { if (fighter.wears === id) fighter.scroll = this.scene.stage.picture(image); }, () => {});
  },

  react(rival, now, phase, current, game, crowd) {
    const { scene } = this;
    if (!now) return;
    const key = game.id + '-' + current;
    const { me, foe } = scene;
    if (this.asked !== key && phase !== 'answered') { // pregunta nueva
      this.asked = key;
      this.used = 0;
      scene.settle();
      if (now.rushed_by) scene.cast(me, '#ff5a4a'); // «Prisa»
    }
    const isKnown = crowd ? state.room.n > current + 1 || (state.room.n === current + 1 && ['reveal', 'finished'].includes(state.room.phase)) || (!talent.isStrike(current + 1) && crowd.flat().every((player) => player.me || (player.hits && player.hits.length > current))) : !rival || rival.hits.length > current;
    this.charge(rival, now, phase === 'answered' && !(crowd && !isKnown), current, key, crowd);
    me.strong = now.strong ? 1 : 0;
    foe.strong = rival && rival.strong ? 1 : 0;
    if (crowd) crowd.forEach((side, s) => side.forEach((player, i) => { if (!player.me && scene.sides[s][i]) scene.sides[s][i].strong = state.room.n === current + 1 && player.strong ? 1 : 0; }));
    const used = ['removed', 'extraTime', 'secondChance', 'rushing'].filter((kind) => now[kind] || now[kind] === 0).length + (Number.isInteger(now.revealed) ? 1 : 0);
    if (used > this.used && phase === 'question') scene.cast(me, '#ffe07a');
    this.used = used;
    if (phase !== 'answered' || this.done === key || now.globe) return;
    const hit = state.outcome.type === 'good';
    if (!isKnown) return; // en vivo, alguno aún piensa
    this.done = key;
    this.roar(0.7, 0.1);
    const { points, spared, stolen } = state.outcome;
    if (crowd) {
      const place = (player) => crowd.map((side, s) => scene.sides[s][side.indexOf(player)]).find(Boolean);
      scene.brawl(crowd.map((side, s) => side.map((player, i) => {
        const use = talent.at(player.me ? state.skills : talent.list(player.skill), current + 1);
        const own = player.me ? { hit, points, strong: Boolean(now.strong), spared } : { hit: Boolean(player.hits[current]), points: state.room.n === current + 1 ? player.points : 0, strong: state.room.n === current + 1 && player.strong, spared: use ? use.spared : 0 };
        return { ...own, talent: use && scene.sides[s][i] ? scene.sides[s][i].talent : '', stolen: use ? use.stolen : 0, prey: use && place(state.room.players[use.victim]) };
      })));
      return;
    }
    const [own, theirs] = [state.skills, talent.list(rival && rival.skill)].map((list) => talent.at(list, current + 1));
    scene.exchange({ hit, points, strong: Boolean(now.strong), talent: own ? me.talent : '', spared, stolen },
      rival ? { hit: Boolean(rival.hits[current]), points: rival.points, strong: rival.strong, talent: theirs ? foe.talent : '', spared: theirs ? theirs.spared : 0, stolen: theirs ? theirs.stolen : 0 } : { hit: !hit, points: 0, strong: false }, !rival);
  },

  /** Cómo va la habilidad de cada uno; si alguno la acaba de usar, se ve. */
  charge(rival, now, isDone, current, key, crowd) {
    const { scene } = this;
    const { me, foe } = scene;
    const isOn = talent.allowed() && !now.globe;
    const isLive = Boolean(state.room);
    me.charge = isOn ? talent.load(state.skills, talent.kind, talent.hits) : 0;
    me.talent = isOn ? talent.live(state.skills, talent.kind, current + 1) : '';
    const others = crowd ? crowd.flatMap((side, s) => side.map((player, i) => [scene.sides[s][i], player])).filter(([f, player]) => f && !player.me) : [[foe, rival]];
    others.forEach(([f, player]) => {
      const uses = talent.list(player && player.skill);
      const seen = uses.filter((use) => use.n <= current + 1);
      const isReady = isOn && player && f.kind;
      f.talent = isReady ? talent.live(uses, f.kind, current + 1) : '';
      f.charge = isReady && (isLive || talent.passive(f.kind) || uses.length > seen.length) ? talent.load(seen, f.kind, (player.hits || []).filter(Boolean).length) : 0; // en una partida grabada, solo si la llegó a usar
    });
    if (isDone) return;
    scene.wants = () => state.screen === 'game' && this.asked === key && (state.phase === 'question' || (Boolean(crowd) && this.done !== key)); // en grupo, también tras responder, mientras faltan otros
    [[me, state.skills, () => talent.target()], ...others.map(([f, player]) => [f, talent.list(player && player.skill), null])].forEach(([f, used, target]) => {
      if (!f.talent || talent.passive(f.talent) || !talent.at(used, current + 1) || f.cast === key) return; // las continuas se ven en el golpe
      f.cast = key;
      if (f !== me && this.isTiny) return;
      if (f === me || isLive) scene.perform(f, f.talent, target);
      else setTimeout(() => scene.perform(f, f.talent), Math.min(1600, state.challenge.times[current] / 2)); // grabado: a su ritmo
    });
  },

  paint(step) {
    const { scene } = this;
    const { stage } = scene;
    if (state.screen !== 'game' || $('arena').hidden) { stage.stop(); return; }
    this.isFresh = false;
    if (!this.isEnding) this.fit();
    $('arena').classList.toggle('is-fighting', Boolean(scene.isBusy && !scene.isAside)); // mientras pelean, por delante del tablero
    if (this.isShown || this.isEnding) scene.paint(step);
    else { // no se ve: que nada se quede guardado para luego
      Object.assign(scene, { marks: [], notes: [], acts: [] });
      stage.parts = [];
    }
    stage.fps = scene.isBusy || this.isEnding || scene.marks.length || scene.notes.length || scene.acts.length || stage.moves.length ? 60 : 24; // en guardia basta con la mitad: el teléfono no se calienta
  },

  /** En vertical, la franja se queda con el alto que dejan la pregunta y los comodines; si es muy poco, no sale hasta el final. Durante una partida solo encoge. */
  trim() {
    const root = document.documentElement.classList;
    const strip = $('arena');
    if (root.contains('low') || root.contains('min-1080') || this.isEnding || blow.isOpen || state.phase !== 'question') return;
    const key = [state.game.id, stage.width, stage.height].join();
    if (this.trimmed !== key) { this.trimmed = key; strip.classList.remove('is-tight'); strip.style.removeProperty('--strip'); }
    const high = strip.offsetHeight;
    if (!high) return;
    const end = Math.max(...['options', 'powers'].map((id) => $(id).getBoundingClientRect().bottom)) + window.scrollY;
    const over = Math.ceil(end + 8 - stage.height);
    if (over <= 0) return;
    strip.classList.toggle('is-tight', high - over < 66);
    strip.style.setProperty('--strip', high - over + 'px');
  },

  /** Coloca a los gladiadores en los huecos que deja el tablero. */
  fit() {
    const { scene } = this;
    const { stage } = scene;
    const own = $('arena').getBoundingClientRect();
    const [left, right] = [$('pitMine').getBoundingClientRect(), $('pitRival').getBoundingClientRect()];
    const powers = $('powers').getBoundingClientRect();
    const key = [stage.width, stage.height, own.left, own.top, left.left, left.top, left.width, left.height, right.left, right.width, powers.bottom, scene.isCasting].join();
    if (key === this.spot || !stage.width) return;
    this.spot = key;
    this.isTiny = !right.width && document.documentElement.classList.contains('low'); // en un teléfono muy pequeño no caben: solo sale el tuyo al usar su habilidad, y los dos al final
    scene.isSolo = this.isTiny && scene.isCasting;
    this.isShown = !this.isTiny || scene.isSolo;
    const [kx, ky] = [stage.width / own.width, stage.height / own.height];
    if (!right.width) { // una franja para los dos
      const box = left.width ? left : own;
      const [wide, high] = [box.width * kx, box.height * ky];
      const tall = Math.min(high * (scene.isSolo ? 0.58 : 0.8), wide * 0.4);
      const [from, floor] = [(box.left - own.left) * kx, (box.bottom - own.top) * ky - high * 0.06];
      const isGroup = scene.fighters.length > 2;
      const gap = Math.min(wide * (isGroup ? 0.1 : 0.3), tall * (isGroup ? 0.5 : 1.6));
      scene.place(tall, floor, from + wide / 2 - gap, from + wide / 2 + gap, Math.min(wide / 2 - gap - tall * 0.3, tall * 2.1), RANKS.row);
      scene.nook = 0;
      return;
    }
    const under = powers.width && powers.left < left.right && powers.right > left.left ? powers.bottom : left.top; // los comodines van encima
    const room = Math.max(left.height * 0.42, left.bottom - under - 6);
    const tall = Math.max(70, Math.min(room * 0.94, left.width * 1.2, 340)) * ky;
    scene.place(tall, (left.bottom - own.top) * ky - tall * 0.05, (left.left + left.width * 0.5 - own.left) * kx, (right.left + right.width * 0.5 - own.left) * kx, left.width * 0.5 * kx);
    scene.nook = Math.min(left.width, right.width) * kx;
  },

  /** El golpe final, antes de los resultados. Se cumple al terminar, o al tocar la pantalla. */
  async finish() {
    const { game, challenge } = state;
    if (!this.is() || !this.scene || this.isFlat || !this.scene.me.sheet || !this.scene.foe.sheet || document.hidden) return;
    const { scene } = this;
    const [rival, crowd] = [this.rival(), this.crowd()];
    const { mine, theirs } = this.scores(rival, challenge, crowd);
    const isOthers = Boolean(crowd && state.room.melee && mine < theirs); // ganó otro, todos contra todos
    const isDuel = !isOthers && Boolean(rival || crowd || (challenge && !state.room && Number.isFinite(challenge.score)));
    const result = isDuel || isOthers ? Math.sign(mine - theirs) : state.results.filter(Boolean).length * 2 > state.results.length ? 1 : -1;
    const best = isOthers && crowd.flatMap((side, s) => side.map((player, i) => [player.score, scene.sides[s][i]])).find(([score]) => score === theirs);
    this.isEnding = true;
    scene.isSolo = false;
    document.body.classList.add('is-finale');
    const call = $('arenaCall');
    call.hidden = true;
    call.dataset.result = isDuel ? result : 1;
    call.children[0].textContent = t(!isDuel ? 'arenaDone' : result > 0 ? 'arenaWin' : result < 0 ? 'arenaLose' : 'arenaTie');
    call.children[1].textContent = isDuel ? `${mine} – ${theirs}` : t('arenaPoints', { n: mine });
    scene.stage.isFit = false;
    await new Promise((resolve) => {
      const end = () => { clearTimeout(late); $('arena').removeEventListener('pointerdown', end); resolve(); };
      let late = setTimeout(end, 5500); // si el dibujo se queda parado
      setTimeout(() => $('arena').addEventListener('pointerdown', end), 400);
      const ready = () => {
        if (!scene.stage.fit()) { end(); return; }
        scene.fighters.forEach((f) => Object.assign(f, { strong: 0, charge: 0, level: 0, talent: '', ward: 0, still: false }));
        scene.finale(result, this.myScroll() === 'scroll_fortune', () => {
          if (state.game !== game) return;
          call.hidden = false;
          clearTimeout(late);
          late = setTimeout(end, 1900);
        }, best ? best[1] : crowd && state.room.melee && result > 0 ? scene.me : null);
      };
      requestAnimationFrame(ready); // cuando la escena ya ocupa toda la pantalla
    });
    this.close();
  },

  /** crowd: en grupo, lo de cada equipo; todos contra todos, lo tuyo y lo del mejor de los demás. */
  scores(rival, challenge, crowd) {
    const { room } = state;
    if (crowd && !room.melee) return { mine: room.scores[room.me.team], theirs: room.scores[1 - room.me.team] };
    if (crowd) return { mine: state.score, theirs: Math.max(...crowd.flat().filter((player) => !player.me).map((player) => player.score)) };
    if (room) return { mine: room.players ? state.score : room.me.score, theirs: rival ? rival.score : 0 };
    return { mine: duelPoints(), theirs: challenge && Number.isFinite(challenge.score) ? challenge.score : rival ? rival.score : 0 };
  },

  close() {
    this.isEnding = false;
    this.spot = '';
    document.body.classList.remove('is-finale');
    $('arenaCall').hidden = true;
    if (this.scene) {
      Object.assign(this.scene, { isBusy: false, marks: [], notes: [], acts: [] });
      this.scene.stage.parts = [];
      this.scene.stage.isFit = false;
      this.scene.settle();
    }
  },

  /** Al salir de la partida. */
  rest() {
    blow.close();
    document.body.classList.remove('at-arena');
    if (this.isEnding) this.close();
    if (this.scene) { this.scene.stage.stop(); this.scene.settle(); }
    this.done = this.asked = '';
    if (this.scene) this.scene.told.clear();
  },

  /* ---- Sonidos ---- */
  clang() { [[2093, 0.12, 0.35], [3136, 0.07, 0.28], [4186, 0.04, 0.2]].forEach(([freq, volume, length]) => sound.tone(freq, { volume, length, slideTo: freq * 0.985 })); sound.knock(3600, 0.5, 0.04); },
  thud(hard) { sound.knock(420, 1, 0.09); sound.tone(hard ? 120 : 150, { length: hard ? 0.4 : 0.24, volume: hard ? 0.5 : 0.36, slideTo: 52 }); if (hard) this.clang(); },
  swish() { sound.knock(1500, 0.35, 0.16); },

  growl() { this.roar(1, 0.75, 170, 420); sound.tone(118, { type: 'sawtooth', length: 0.95, volume: 0.2, slideTo: 62 }); sound.tone(83, { type: 'sawtooth', length: 0.8, volume: 0.16, slideTo: 50 }); },
  splash() { this.roar(1, 0.5, 700, 2900); [520, 780, 640].forEach((freq, i) => sound.tone(freq, { delay: 0.1 + i * 0.12, length: 0.18, volume: 0.07, slideTo: freq * 1.9 })); },
  boom() { this.roar(1.3, 0.9, 210, 70); sound.tone(92, { length: 1.1, volume: 0.6, slideTo: 28 }); sound.knock(240, 1, 0.16); },

  /** El público: un murmullo que crece y se apaga. Con otros tonos (from y to), un rugido, agua o un temblor. */
  roar(length, volume, from = 520, to = 950) {
    if (!sound.ready) return;
    const { ctx } = sound;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0, last = 0; i < data.length; i++) { last = last * 0.72 + (Math.random() * 2 - 1) * 0.28; data[i] = last * (1 + 0.35 * Math.sin(i / 900) * Math.sin(i / 3700)); }
    }
    const now = ctx.currentTime;
    const source = Object.assign(ctx.createBufferSource(), { buffer: this.noise, loop: true });
    const [filter, gain] = [ctx.createBiquadFilter(), ctx.createGain()];
    Object.assign(filter, { type: 'bandpass' });
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.linearRampToValueAtTime(to, now + length * 0.4);
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + length * 0.3);
    gain.gain.linearRampToValueAtTime(0.0001, now + length);
    source.connect(filter).connect(gain).connect(sound.master);
    source.start(now, Math.random());
    source.stop(now + length + 0.05);
  }
};

/* El recuadro de Trivia con tu gladiador y la ventana para cambiarlo, comprar otro o escoger el primero. */
const roster = {
  shown: '',  // el que se está mirando
  note: '',

  /** El panel de Trivia: quién es y qué hace. */
  drawBox() {
    const { mine, isPending } = arena;
    const names = TEXT[state.lang].fighterNames;
    const kinds = isPending ? Object.keys(FIGHTERS).filter((id) => FIGHTERS[id].first) : [mine];
    $('fighterTitle').textContent = t(isPending ? 'fighterFirst' : 'fighterTitle');
    $('fighterName').textContent = isPending ? '' : names[mine];
    $('fighterRole').textContent = isPending ? '' : TEXT[state.lang].fighterRoles[mine];
    if (isPending) $('talentAbout').textContent = t('fighterFree');
    else this.about($('talentAbout'), mine);
    $('fighterChange').textContent = t(isPending ? 'fighterTake' : 'fighterChange');
    if ($('fighterFace').dataset.kinds === kinds.join()) return;
    $('fighterFace').dataset.kinds = kinds.join();
    $('fighterFace').replaceChildren(...kinds.map((id) => Object.assign(new Image(), { src: fighterArt(id), alt: '', draggable: false })));
  },

  /** Nombre y explicación, para la tienda. */
  label(id) {
    const { fighterNames, fighterRoles, fighterGuises, talents } = TEXT[state.lang];
    return [fighterNames[id], `${fighterRoles[id]}. ${talent.kindName(id)} · ${talents[id][0]}. ${talents[id][1]}${fighterGuises[id] ? ' ' + fighterGuises[id] : ''}`];
  },

  /** «Habilidad activa · Escudo del León. Si aciertas…» */
  about(el, id) {
    const [name, help] = TEXT[state.lang].talents[id];
    const make = (tag, textContent) => Object.assign(document.createElement(tag), { textContent });
    el.replaceChildren(make('small', talent.kindName(id)), make('strong', name + '.'), ' ' + help);
  },

  /** Se cumple al cerrarla. */
  open(id = arena.mine) {
    const dialog = $('fighterDialog');
    if (!dialog.showModal || dialog.open) return Promise.resolve();
    Object.assign(this, { shown: id, note: '' });
    this.draw();
    dialog.showModal();
    $('fighterGrid').querySelector('[aria-pressed="true"]').focus();
    if (!online.items.length && !pocket.on) online.loadShop().then(() => this.draw(), () => {}); // los precios
    return new Promise((resolve) => { dialog.addEventListener('close', () => { this.drawBox(); resolve(); }, { once: true }); });
  },

  /** Quien aún no tiene ninguno lo escoge antes de su primer duelo. Da false si cierra sin escoger. */
  async ready(category = state.category) {
    if (/^words|^survival|^sprint/.test(category) || pocket.on || !arena.isPending || !$('fighterDialog').showModal) return true;
    await this.open();
    return !arena.isPending;
  },

  draw() {
    const { mine, isPending } = arena;
    const { shown } = this;
    const names = TEXT[state.lang].fighterNames;
    const grid = $('fighterGrid');
    const { kinds } = arena;
    if (grid.dataset.kinds !== kinds.join()) {
      grid.dataset.kinds = kinds.join();
      if (kinds.length > 8) delete grid.dataset.wide;
      else grid.dataset.wide = Math.max(2, Math.ceil(kinds.length / 2)); // columnas con el teléfono en horizontal
      grid.replaceChildren(...kinds.map((id) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'fighter' });
        button.dataset.fighter = id;
        button.append(Object.assign(new Image(), { src: fighterArt(id), alt: '', draggable: false }), document.createElement('span'));
        button.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="#icon-lock"/></svg>');
        button.addEventListener('click', () => { sound.click(); Object.assign(this, { shown: id, note: '' }); this.draw(); });
        return button;
      }));
    }
    $('fighterDialogTitle').textContent = t(isPending ? 'fighterFirst' : 'fighterPick');
    [...grid.children].forEach((tile) => {
      const id = tile.dataset.fighter;
      tile.children[1].textContent = names[id];
      tile.classList.toggle('is-locked', !arena.has(id) && !arena.isFree(id));
      tile.classList.toggle('is-hidden', !arena.isOut(id));
      tile.classList.toggle('is-mine', id === mine && !isPending);
      tile.setAttribute('aria-pressed', String(id === shown));
    });
    const { guise } = FIGHTERS[shown];
    if ($('fighterArt').dataset.kind !== shown) {
      $('fighterArt').dataset.kind = shown;
      $('fighterArt').replaceChildren(...[shown, guise].filter(Boolean).map((id) => Object.assign(new Image(), { src: fighterArt(id), alt: '', draggable: false }))); // si tiene dos formas, se turnan
    }
    $('fighterLook').textContent = names[shown];
    $('fighterKind').textContent = TEXT[state.lang].fighterRoles[shown];
    this.about($('fighterAbout'), shown);
    if (guise) $('fighterAbout').append(' ' + TEXT[state.lang].fighterGuises[shown]);
    $('fighterActions').replaceChildren(...this.actions(shown));
    $('fighterNote').textContent = this.note || (arena.isFree(shown) ? t('fighterFree') : '');
  },

  actions(id) {
    const button = (text, act) => {
      const el = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-primary', textContent: text, disabled: state.buying });
      el.addEventListener('click', act);
      return [el];
    };
    if (arena.isFree(id)) return button(t('fighterTake'), () => this.take(id));
    if (arena.has(id)) {
      return id === arena.mine ? [Object.assign(document.createElement('p'), { className: 'owned', textContent: t('fighterOn') })] : button(t('equip'), () => this.wear(id));
    }
    if (!arena.isOut(id)) {
      const day = new Date(FIGHTERS[id].day + 'T12:00').toLocaleDateString(state.lang, { day: 'numeric', month: 'long' });
      return [Object.assign(document.createElement('p'), { className: 'owned', textContent: t('fighterDay', { date: day }) }), ...button(t('fighterTry'), () => this.tryOut(id))];
    }
    const item = online.items.find((other) => other.id === 'fighter_' + id);
    if (pocket.on || !item) return [Object.assign(document.createElement('p'), { className: 'owned', textContent: t(pocket.on ? 'fighterOffline' : 'connecting') })];
    return shopPrices(item, TEXT[state.lang].fighterNames[id], (error) => { this.note = error ? t(error) : ''; this.draw(); });
  },

  /** El creador prueba uno que aún no sale: un duelo contra el Escriba, sin servidor ni premios. */
  async tryOut(id) {
    $('fighterDialog').close();
    if (!pocket.pack) await pocket.fill();
    state.name = online.nickname;
    state.challenge = null;
    pocket.duel(id);
  },

  /** Uno que ya es suyo. */
  wear(id) {
    sound.click();
    store.set('fighter', id);
    if (online.wallet) {
      online.wallet.fighter = id;
      online.call('choose_fighter', { p_fighter: id }, 1).catch(() => {});
    }
    $('fighterDialog').close();
  },

  /** El primero, gratis: no se puede cambiar por el otro. */
  async take(id) {
    if (state.buying || !await ask(t('fighterFreeAsk', { name: TEXT[state.lang].fighterNames[id] }))) return;
    state.buying = true;
    this.draw();
    let error = '';
    try {
      await online.call('choose_fighter', { p_fighter: id }, 1);
      online.wallet.owned.push('fighter_' + id);
      online.wallet.fighter = id;
      store.set('fighter', id);
      sound.success();
    } catch { error = 'buyError'; }
    state.buying = false;
    this.note = error && t(error);
    if (state.screen === 'shop') renderShop();
    if (error) this.draw(); else $('fighterDialog').close();
  },

  init() { $('fighterBox').addEventListener('click', () => { sound.unlock(); sound.click(); this.open(); }); }
};

/* Antes de la 2 y de la 5: golpe normal o fuerte. En una sala, el servidor espera a que elijan todos (room.strike); contra una partida grabada
   o en solitario, el tiempo lo lleva esta página. Quien no elige da un golpe normal. */
const blow = {
  isOpen: false,
  endsAt: 0,
  timerId: 0,
  chosen: null, // true: fuerte
  finish: null,

  get left() { return Math.max(0, Math.ceil((this.endsAt - performance.now()) / 1000)); },

  /** ¿Toca elegir antes de la pregunta n? (como private.strike_turn, en supabase/schema.sql) */
  isTurn(n) {
    const { game, room } = state;
    return arena.is() && !room && !game.tutorial && [2, 5].includes(n) && n <= duelLength();
  },

  /** En una sala se llama en cada consulta, para ajustar el reloj. */
  show(ms, finish = null) {
    this.endsAt = performance.now() + ms;
    if (this.isOpen) { this.draw(); return; }
    Object.assign(this, { isOpen: true, chosen: null, finish });
    $('blow').hidden = false;
    $('screen-game').classList.add('is-blow');
    $('screen-game').classList.remove('is-globe'); // que se vean los gladiadores
    this.draw();
    $('blowTitle').focus({ preventScroll: true });
    if (!Number.isFinite(ms)) return; // en la práctica no hay prisa
    let shown = this.left;
    clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      const { left } = this;
      if (left === shown) return;
      shown = left;
      this.draw();
      if (left && left <= CONFIG.HURRY_SECONDS && this.chosen === null) sound.tick(left % 2 === 0);
      if (!left && this.finish && this.chosen === null) this.choose(false);
    }, 100);
  },

  close() {
    if (!this.isOpen) return;
    clearInterval(this.timerId);
    Object.assign(this, { isOpen: false, finish: null });
    $('blow').hidden = true;
    $('screen-game').classList.remove('is-blow');
  },

  async choose(strong) {
    if (!this.isOpen || this.chosen !== null) return;
    const { game, room, current } = state;
    const { finish } = this;
    this.chosen = strong;
    if (coach.step) coach.next();
    sound.click();
    if (arena.scene && strong) { arena.scene.me.strong = 1; arena.scene.cast(arena.scene.me, '#ffb02e'); arena.clang(); }
    this.draw();
    const isPractice = Boolean(game.tutorial);
    try {
      if (!isPractice && (strong || room)) await online.call('choose_strike', { p_game: game.id, p_n: room ? room.n : current + 2, p_strong: strong }, 2);
    } catch (error) {
      if (state.game !== game) return;
      if (room && this.isOpen && error.message !== 'strike_closed') { this.chosen = null; this.draw(); return; } // aún puede quedar tiempo
      if (strong && arena.scene) arena.scene.me.strong = 0;
    }
    if (state.game !== game || !finish) return;
    setTimeout(() => { this.close(); finish(); }, 550); // para ver el golpe elegido
  },

  draw() {
    const { room } = state;
    const { left, chosen } = this;
    $('blowCount').textContent = Number.isFinite(left) ? left : '';
    $('blowCount').hidden = !Number.isFinite(left);
    document.querySelectorAll('[data-blow]').forEach((button) => {
      const isHard = button.dataset.blow === 'hard';
      button.classList.toggle('is-chosen', chosen === isHard);
      button.setAttribute('aria-disabled', String(chosen !== null || !left));
    });
    const strike = room && room.strike;
    $('blowNote').textContent = !strike ? '' : room.players ? t('blowGroup', { n: strike.ready, total: strike.of }) : room.rival ? t(strike.rival ? 'blowReady' : 'blowThinking', { name: room.rival.name }) : '';
  },

  init() {
    document.querySelectorAll('[data-blow]').forEach((button) => button.addEventListener('click', () => this.choose(button.dataset.blow === 'hard')));
  }
};
