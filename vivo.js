'use strict';

/* Da movimiento a un dibujo quieto. Lo pega sobre una malla (WebGL) y mueve cada parte por su cuenta: patas que dan
   pasos, colas, alas, llamas, ruedas… LIFE dice qué se mueve en cada dibujo. Las medidas van de 0 a 1 sobre el dibujo,
   desde su esquina de arriba a la izquierda. Sin WebGL, o si el jugador prefiere menos movimiento, se queda quieto. */

/** Una pata: baja de hip a foot y da pasos. edges: por dónde pasan sus bordes, arriba y abajo del dibujo. */
const leg = (hip, foot, edges, phase) => ({ kind: 'leg', hip, foot, edges, phase });
/** Algo que se agita de from a to, sin moverse en from. by: cuánto se mueve la punta; wave: ondas a lo largo. */
const wag = (from, to, by, { rate = 1, wave = 0, phase = 0, power = 1.3, edges = null } = {}) => ({ kind: 'wag', from, to, by, rate, wave, phase, power, edges });
/** Una burbuja que va por libre y gira por dentro. */
const blob = (x, y, rx, ry, phase, spin = 0) => ({ kind: 'blob', x, y, rx, ry, phase, spin });

/* hz: pasos (o vaivenes) por segundo; step y lift: lo que avanza y sube cada pata; bob y rock: vaivén y cabeceo de todo el
   dibujo; floor: 'run' (el suelo pasa por debajo), 'still' o 'water'; pan: segundos que tarda en pasar el paisaje (menos: hacia el otro lado);
   beat: qué hace con cada número; exit: por dónde se va al empezar; prop: lo que se le añade (PROPS).
   layers: tiene un segundo dibujo, «-capas»: arriba, sin las patas del fondo; abajo, solo esas patas, que son las partes con behind. */
const LIFE = {
  // Precámbrico
  p1: { hz: 0.9, floor: 'still', shake: 0.004, hit: [0.5, 0.38], parts: [wag([0.5, 0.42], [0.5, 0], [0.035, 0], { wave: 0.5, edges: [0.2, 0.36, 0.95, 0.62] }), wag([0.5, 0.42], [0.5, 0], [0, -0.05], { rate: 0.6, edges: [0.2, 0.36, 0.95, 0.62] })] },
  p2: { hz: 0.8, pan: 9, bob: [0.05, 0.03], exit: [110, -20], parts: [blob(0.355, 0.39, 0.27, 0.385, 0, 0.32), blob(0.83, 0.455, 0.165, 0.24, 0.35, 0.5), blob(0.63, 0.82, 0.118, 0.17, 0.6, -0.5), blob(0.07, 0.765, 0.07, 0.1, 0.2), blob(0.69, 0.07, 0.045, 0.065, 0.8), blob(0.845, 0.78, 0.035, 0.05, 0.5), blob(0.44, 0.925, 0.03, 0.045, 0.1)] },
  p: { hz: 3, pan: -3, bob: [-0.02, 0.02], shake: 0.006, exit: [-60, 90], parts: [wag([0.3, 0.6], [1, 0], [0.03, 0.055], { wave: 1.4 })] },
  // Paleozoico
  z1: { hz: 1.7, floor: 'run', pan: 6, bob: [0, 0.012], rock: 1.5, exit: [100, 0], parts: [wag([1, 0.4], [0, 0.6], [0.012, 0.045], { wave: 1.5, power: 0.7 })] },
  z2: { hz: 1.6, floor: 'run', pan: 5.5, step: 0.05, lift: 0.09, bob: [0, 0.018], rock: 1.6, exit: [100, 0], parts: [leg(0.5, 0.87, [0.28, 0.28, 0.48, 0.48], 0), leg(0.5, 0.87, [0.49, 0.49, 0.69, 0.69], 0.5), leg(0.55, 0.75, [0.7, 0.7, 0.9, 0.9], 0.05), wag([0.3, 0.5], [0, 0.5], [0, 0.1], { wave: 0.35 }), wag([0.6, 0.3], [1, 0.3], [0, 0.03], { rate: 2 })] },
  z3: { hz: 9, pan: 4.5, bob: [0.03, 0.07], bobRate: 0.13, rock: 4, exit: [120, -60], parts: [wag([0.47, 0.3], [0, 0.3], [0, 0.15], { power: 1 }), wag([0.54, 0.3], [1, 0.3], [0, 0.15], { power: 1, edges: [0.54, 0.9, 1.2, 1.2] }), wag([0.5, 0.35], [0.62, 1], [0.05, 0], { rate: 0.13, edges: [0.4, 0.4, 0.5, 0.75] })] },
  z: { hz: 0.9, pan: 7, bob: [0.05, 0.05], rock: 9, exit: [110, -20], parts: [] },
  // Mesozoico
  m1: { hz: 2.6, floor: 'run', pan: 2.4, step: 0.12, lift: 0.17, bob: [0, 0.035], rock: 2, exit: [130, 0], parts: [leg(0.5, 0.95, [0.5, 0.2, 0.65, 0.45], 0), leg(0.58, 0.95, [0.65, 0.45, 0.66, 0.74], 0.5), wag([0.45, 0.45], [0, 0.45], [0, 0.13], { wave: 0.3, edges: [-1, -1, 0.55, 0.15] }), wag([0.7, 0.5], [0.88, 0.66], [0.01, 0.05], { edges: [0.68, 0.68, 1.2, 1.2] }), wag([0.72, 0.4], [0.95, 0.1], [0.02, 0.035], { rate: 2 })] },
  m2: { hz: 1, floor: 'run', pan: 7, step: 0.045, lift: 0.05, bob: [0, 0.012], rock: 0.8, exit: [100, 0], parts: [leg(0.6, 0.98, [0.32, 0.32, 0.48, 0.48], 0), leg(0.7, 0.95, [0.48, 0.48, 0.595, 0.595], 0.5), leg(0.62, 0.98, [0.595, 0.595, 0.715, 0.715], 0.55), leg(0.68, 0.95, [0.715, 0.715, 0.9, 0.9], 0.05), wag([0.36, 0.6], [0, 0.6], [0, 0.07], { wave: 0.35, edges: [-1, -1, 0.42, 0.24] }), wag([0.72, 0.5], [0.95, 0], [0.035, 0.02], { rate: 1 })] },
  m3: { hz: 1.9, floor: 'run', pan: 3, step: 0.1, lift: 0.13, bob: [0, 0.035], rock: 2, exit: [130, 0], parts: [leg(0.5, 0.97, [0.4, 0.14, 0.62, 0.42], 0), leg(0.6, 0.97, [0.62, 0.42, 0.62, 0.72], 0.5), wag([0.35, 0.4], [0, 0.4], [0, 0.11], { wave: 0.3, edges: [-1, -1, 0.42, 0.1] }), wag([0.68, 0.5], [0.73, 0.7], [0.03, 0], { edges: [0.63, 0.63, 1, 1] }), wag([0.72, 0.3], [1, 0.25], [0, 0.04], { rate: 2 })] },
  m: { hz: 1.5, pan: 3.5, bob: [0, -0.07], rock: 2, exit: [130, -70], parts: [wag([0.46, 0.6], [0, 0.42], [0.02, 0.4], { edges: [-1, -1, 0.45, 0.45] }), wag([0.64, 0.42], [0.98, 0], [-0.03, 0.42], {}), wag([0.6, 0.5], [0.84, 0.73], [0, 0.03], { rate: 1 })] },
  // Cenozoico
  c1: { hz: 1.7, floor: 'run', pan: 3.6, step: 0.055, lift: 0.07, bob: [0, 0.02], rock: 1.6, exit: [120, 0], parts: [leg(0.62, 0.97, [-1, -1, 0.17, 0.17], 0), leg(0.65, 0.95, [0.17, 0.17, 0.42, 0.42], 0.35), leg(0.76, 0.97, [0.42, 0.42, 0.575, 0.575], 0.5), leg(0.78, 0.95, [0.575, 0.575, 0.76, 0.76], 0.85), wag([0.06, 0.35], [0.03, 0.68], [0.03, 0], { edges: [-1, -1, 0.07, 0.07] }), wag([0.6, 0.4], [1, 0.45], [0, 0.03], {})] },
  c2: { hz: 1.1, floor: 'run', pan: 5.5, step: 0.035, lift: 0.045, bob: [0, 0.014], rock: 1.2, exit: [110, 0], parts: [leg(0.66, 0.95, [-1, -1, 0.14, 0.14], 0), leg(0.7, 0.93, [0.14, 0.14, 0.3, 0.3], 0.5), leg(0.66, 0.95, [0.3, 0.3, 0.45, 0.45], 0.55), leg(0.74, 0.93, [0.45, 0.45, 0.6, 0.6], 0.05), wag([0.45, 0.4], [1, 0.45], [0, 0.045], {})] },
  c: { hz: 1.9, floor: 'run', pan: 2.8, step: 0.075, lift: 0.1, bob: [0, 0.03], rock: 2.2, exit: [130, 0], layers: true, parts: [leg(0.55, 0.95, [-1, -1, 0.45, 0.14], 0), leg(0.55, 0.95, [0.5, 0.5, 0.86, 0.9], 0.6), { ...leg(0.45, 0.92, [0.2, 0.2, 0.52, 0.52], 0.3), behind: true }, { ...leg(0.5, 0.97, [0.55, 0.55, 0.8, 0.8], 0.1), behind: true }, wag([0.65, 0.35], [1, 0.45], [0, 0.04], { rate: 1 })] },
  // Edad de Piedra
  s1: { hz: 7, pan: 1.9, rock: 1, tilt: 15, bob: [0, 0.05], bobRate: 0.05, exit: [150, -90], parts: [wag([0.75, 0.25], [0, 1], [0.012, 0.03], { wave: 0.6 })] },
  s2: { hz: 2.2, floor: 'still', hit: [0.5, 0.3], parts: [wag([0.5, 0.74], [0.5, 0], [0.055, 0], { wave: 0.9 }), wag([0.5, 0.74], [0.5, 0], [0, 0.05], { rate: 1.6, wave: 0.3 }), wag([0.5, 0.74], [0.5, 0], [0.03, 0], { rate: 2.3, wave: 1.8 })] },
  s3: { hz: 1, floor: 'water', pan: 5, bob: [0.02, 0.025], rock: 3.5, exit: [120, 0], prop: 'paddle', sound: 'water', parts: [] },
  s: { hz: 1, floor: 'still', prop: 'eyes', parts: [wag([0.18, 0.9], [0.05, 0.4], [0.02, 0], { edges: [-1, -1, 0.2, 0.2] })] },
  n1: { hz: 0.8, floor: 'still', parts: [wag([0.45, 0.62], [0.5, 0], [0.1, 0], { wave: 0.2 }), wag([0.45, 0.62], [0.5, 0], [0.02, 0], { rate: 4, wave: 1 })] },
  n2: { hz: 1, floor: 'still', beat: 'drop', hit: [0.5, 0.38], parts: [] },
  // Edad de los Metales
  k1: { hz: 1, floor: 'still', beat: 'chop', hit: [-0.2, 0.66], prop: 'stump', sound: 'wood', parts: [], size: 0.86, shift: 0.16 },
  b1: { hz: 5, floor: 'run', pan: 3, bob: [0, 0.008], rock: 0.7, exit: [130, 0], parts: [], wheels: [[0.147, 0.643, 0.118, 0.165], [0.547, 0.735, 0.172, 0.215]], turn: 1.1 },
  b2: { hz: 1, prop: 'stylus', sound: 'wood', parts: [], size: 0.82 },
  h1: { hz: 1, floor: 'still', beat: 'squash', hit: [0.52, 0.03], prop: 'hammer', parts: [], size: 0.68 },
  h: { hz: 1.6, pan: 6, bob: [0, 0.03], rock: 2.5, parts: [wag([0.5, 0.35], [1, 0.45], [0.035, 0.02], { wave: 0.4, edges: [0.3, 0.72, 2, 2] })] },
  // Guardianes, al atacar un territorio
  dragon: { hz: 0.9, breathe: 0.012, floor: 'still', parts: [wag([0.34, 0.45], [0, 0.05], [0.02, 0.11], { edges: [-1, -1, 0.32, 0.32] }), wag([0.52, 0.5], [1, 0.05], [-0.02, 0.12], { edges: [0.49, 0.6, 2, 2] })] },
  dragon_elder: { hz: 0.7, breathe: 0.012, floor: 'still', parts: [wag([0.32, 0.45], [0, 0.05], [0.02, 0.09], { edges: [-1, -1, 0.3, 0.3] }), wag([0.5, 0.5], [1, 0.05], [-0.02, 0.1], { edges: [0.48, 0.62, 2, 2] })] },
  dragon_baby: { hz: 1.5, breathe: 0.015, floor: 'still', parts: [wag([0.45, 0.55], [0.93, 0.28], [-0.02, 0.09], { edges: [0.6, 0.42, 2, 2] }), wag([0.75, 0.85], [0.92, 0.45], [0.03, 0], { rate: 0.7, edges: [0.8, 0.7, 2, 2] })] },
  griffin: { hz: 1, breathe: 0.012, floor: 'still', parts: [wag([0.3, 0.5], [0, 0], [0.03, 0.09], { edges: [-1, -1, 0.29, 0.29] }), wag([0.52, 0.5], [1, 0], [-0.03, 0.1], { edges: [0.5, 0.6, 2, 2] })] },
  monk: { hz: 0.7, breathe: 0.013, rock: 0.6, floor: 'still', parts: [wag([0.84, 0.44], [0.95, 0], [0.035, 0.01], { edges: [0.72, 0.78, 2, 2] })] },
  tamer: { hz: 1.1, breathe: 0.01, floor: 'still', parts: [wag([0.64, 0.25], [0.98, 0.14], [-0.02, 0.07], { edges: [0.58, 0.66, 2, 2] })] },
  captain: { hz: 1, breathe: 0.01, floor: 'still', parts: [wag([0.72, 0.4], [1, 0.45], [0.015, 0.035], { wave: 0.5, edges: [0.71, 0.66, 2, 2] })] },
  minotaur: { hz: 0.8, breathe: 0.016, rock: 0.8, floor: 'still', parts: [wag([0.6, 0.45], [1, 0.42], [0, 0.05], { edges: [0.57, 0.57, 2, 2] })] },
  golem: { hz: 0.55, breathe: 0.012, rock: 1, floor: 'still', parts: [wag([0.18, 0.25], [0.12, 0.76], [0.02, 0.03], { edges: [-1, -1, 0.22, 0.27] }), wag([0.84, 0.25], [0.9, 0.8], [-0.02, 0.03], { phase: 0.5, edges: [0.8, 0.7, 2, 2] })] },
  cupid: { hz: 1.2, breathe: 0.01, floor: 'still', parts: [wag([0.34, 0.45], [0.03, 0.3], [0.02, 0.06], { edges: [-1, -1, 0.33, 0.2] })] },
  smith: { hz: 0.8, breathe: 0.015, rock: 1, floor: 'still', parts: [] },
  inca: { hz: 0.8, breathe: 0.012, rock: 0.5, floor: 'still', parts: [wag([0.42, 0.13], [0.38, 0], [0.02, 0.004], { rate: 1.5, edges: [0.24, 0.24, 0.6, 0.6] })] },
  pirate: { hz: 1, breathe: 0.011, floor: 'still', parts: [wag([0.36, 0.08], [0.16, 0.1], [0.004, 0.02], { rate: 1.4, edges: [0.1, 0.16, 0.36, 0.28] }), wag([0.82, 0.55], [0.95, 0.3], [0.012, 0.01], { edges: [0.76, 0.7, 2, 2] })] },
  pumpkin: { hz: 0.9, breathe: 0.012, rock: 0.5, floor: 'still', parts: [wag([0.13, 0.5], [0.1, 0.74], [0.035, 0.004], { edges: [-1, -1, 0.24, 0.24] })] },
  catrina: { hz: 1.1, breathe: 0.01, floor: 'still', parts: [wag([0.24, 0.47], [0.05, 0.36], [0.012, 0.035], { rate: 1.6, edges: [-1, -1, 0.31, 0.3] })] },
  nicholas: { hz: 0.8, breathe: 0.014, rock: 0.8, floor: 'still', parts: [wag([0.3, 0.3], [0.05, 0.2], [0.008, 0.02], { edges: [-1, -1, 0.26, 0.3] })] },
  miner: { hz: 1, breathe: 0.012, floor: 'still', parts: [wag([0.3, 0.27], [0.03, 0.1], [0.05, 0.008], { rate: 1.6, edges: [-1, -1, 0.25, 0.25] })] },
  guard: { hz: 0.7, breathe: 0.014, rock: 0.6, floor: 'still', parts: [] } // los demás respiran
};

/* Lo que acompaña a un dibujo, con su mismo trazo. Van en píxeles del dibujo original.
   move(t, up): t, segundos; up: 0 al golpear y 1 en alto. */
const INK = 'stroke="#1a100a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const PROPS = {
  hammer: {
    size: [240, 222],
    draw: `<rect x="84" y="-6" width="82" height="13" rx="4" fill="#ff8a1f" ${INK}/><rect x="90" y="-3" width="70" height="5" rx="2" fill="#ffe27a"/>
      <g data-move><path d="M150-39L292-50q8 0 8 8t-7 8L150-23Z" fill="#a4642c" ${INK}/><path d="M158-34l126-9" stroke="#d1904e" stroke-width="4" fill="none"/>
      <path d="M98-60h50q8 0 8 8v36q0 8-8 8H98q-8 0-8-8v-36q0-8 8-8Z" fill="#8d98a3" ${INK}/><path d="M97-53h52v9H97Z" fill="#c9d3da"/><path d="M92-20h62v11H92Z" fill="#5c6670"/></g>`,
    move: (t, up) => `rotate(${(up * 27).toFixed(1)} 292 -42)`
  },
  stump: {
    size: [190, 250],
    draw: `<path d="M-96 176h104l7 74h-119Z" fill="#8a5429" ${INK}/><path d="M-74 200l-4 40M-38 196v46M-6 200l3 40" stroke="#5c3414" stroke-width="4" fill="none"/><ellipse cx="-44" cy="176" rx="52" ry="14" fill="#e0b071" ${INK}/><ellipse cx="-44" cy="176" rx="28" ry="6" fill="none" stroke="#a8743c" stroke-width="3"/>`
  },
  stylus: {
    size: [148, 250],
    draw: `<g data-move><path d="M0 0L16-28L92-112q8-6 15 0t1 15L30-14Z" fill="#c89a4e" ${INK}/><path d="M0 0L16-28L30-14Z" fill="#6f4720" ${INK}/><path d="M34-34l58-64" stroke="#f0cf8a" stroke-width="4" fill="none"/></g>`,
    move(t) { // recorre los signos de la tablilla, uno por golpe
      const spots = [[45, 44], [100, 44], [45, 88], [100, 88], [45, 130], [100, 130], [45, 172], [100, 172], [45, 214], [100, 214]];
      const at = t * 3.4;
      const [from, to] = [spots[Math.floor(at) % 10], spots[(Math.floor(at) + 1) % 10]];
      const k = Math.min(1, (at % 1) / 0.55);
      const lift = Math.sin(k * Math.PI) * 20;
      return `translate(${(from[0] + (to[0] - from[0]) * k + lift * 0.4).toFixed(1)} ${(from[1] + (to[1] - from[1]) * k - lift).toFixed(1)})`;
    }
  },
  paddle: {
    size: [300, 175],
    draw: `<g data-move><path d="M196-46l-34 170" stroke="#1a100a" stroke-width="17" stroke-linecap="round"/><path d="M196-46l-34 170" stroke="#c98a45" stroke-width="8" stroke-linecap="round"/><path d="M170 100q17 6 13 26l-10 52q-4 18-20 14t-14-22l10-52q4-18 21-18Z" fill="#c98a45" ${INK}/><path d="M168 118l-12 58" stroke="#8d5522" stroke-width="4"/></g>`,
    move: (t) => `translate(${(Math.sin(t * 5.4) * 6).toFixed(1)} ${(Math.max(0, Math.cos(t * 5.4)) * -26).toFixed(1)}) rotate(${(Math.sin(t * 5.4) * 24).toFixed(1)} 180 62)`
  },
  eyes: {
    size: [300, 181],
    draw: '<g data-move fill="#ffd64f"><path d="M134 105q15 0 20 13q-15 2-20-13ZM184 105q-15 0-20 13q15 2 20-13Z"/></g>',
    move: (t) => `translate(${(Math.sin(t * 1.7) * 7).toFixed(1)} ${(112 * (t % 1.3 < 0.12 ? 0.9 : 0)).toFixed(1)}) scale(1 ${t % 1.3 < 0.12 ? 0.1 : 1})`
  }
};

const puppet = {
  COLS: 48,
  ROWS: 32,
  ROOM: 0.6, // margen del lienzo alrededor del dibujo, para lo que se sale al moverse
  gl: null,

  /** De 0 (golpea) a 1 (en alto). u: lo que ha pasado de un número a otro. */
  raised(u) {
    if (u < 0.08) return 0;
    if (u < 0.6) return Math.sin((u - 0.08) / 0.52 * Math.PI / 2);
    return u < 0.78 ? 1 : 1 - ((u - 0.78) / 0.22) ** 2;
  },

  /** El dibujo y, si las tiene, sus capas. */
  async fetch(src, name) {
    const load = async (address) => {
      const image = Object.assign(new Image(), { src: address, alt: '' });
      await image.decode();
      return image;
    };
    const { layers } = LIFE[name] || {};
    return Promise.all([load(src), layers && load(src.replace('.webp', '-capas.webp')).catch(() => null)]).catch(() => []);
  },

  /** box: donde va el dibujo, centrado y entero; big: el dibujo más grande, que quizá aún no ha llegado; end: cuándo termina la cuenta. */
  async show(box, src, big, name, end, placed) {
    this.hide();
    const token = this.token = {};
    const life = LIFE[name];
    let late = big && this.fetch(big, name);
    let [image, layers] = big ? await Promise.race([late, new Promise((resolve) => { setTimeout(resolve, 200, []); })]) : [];
    if (image) late = null;
    else [image] = await this.fetch(src);
    if (token !== this.token || !image) return;
    this.place(box, image, life);
    placed(this.rect);
    if (late) {
      late.then(([better, parts]) => {
        if (token !== this.token || !better) return;
        if (!this.canvas || !this.canvas.isConnected) image.src = better.src;
        else if (!this.prepare(better, life, parts)) this.hide();
      });
    }
    if (!life || starter.still.matches || !this.prepare(image, life, layers)) {
      image.className = 'ready-still';
      this.fit(image);
      box.prepend(image);
      this.prop(life, 0.5, 0.5);
      return;
    }
    box.prepend(this.canvas);
    const start = performance.now();
    const frame = (now) => {
      if (token !== this.token) return;
      const left = (end - now) / 1000;
      this.draw(life, (now - start) / 1000, left > 0 ? 1 - left % 1 : -left);
      requestAnimationFrame(frame);
    };
    frame(start);
  },

  hide() {
    this.token = null;
    if (this.canvas) this.canvas.remove();
  },

  /** Rectángulo que ocupa el dibujo dentro de la caja, en píxeles. */
  place(box, image, life) {
    const [w, h] = [box.clientWidth, box.clientHeight];
    const { size = 1, shift = 0 } = life || {};
    const k = Math.min(w / image.naturalWidth, h / image.naturalHeight) * size;
    this.ratio = image.naturalWidth / image.naturalHeight;
    this.box = [w, h];
    this.rect = { width: image.naturalWidth * k, height: image.naturalHeight * k };
    this.rect.left = (w - this.rect.width) / 2 + shift * w;
    this.rect.top = size < 1 ? h - this.rect.height : (h - this.rect.height) / 2;
    const layer = box.querySelector('.ready-prop');
    const prop = life && PROPS[life.prop];
    layer.innerHTML = prop ? prop.draw : '';
    layer.setAttribute('viewBox', '0 0 ' + (prop ? prop.size : [1, 1]).join(' '));
    this.fit(layer);
    this.mover = prop && prop.move ? layer.querySelector('[data-move]') : null;
  },

  fit(el) {
    for (const side of ['left', 'top', 'width', 'height']) el.style[side] = this.rect[side] + 'px';
  },

  prop(life, t, u) {
    if (this.mover) this.mover.setAttribute('transform', PROPS[life.prop].move(t, this.raised(u)));
  },

  /** Prepara la malla y sube el dibujo. Da false si el dispositivo no puede. */
  prepare(image, life, layers) {
    if (!this.gl) {
      this.canvas = Object.assign(document.createElement('canvas'), { className: 'ready-canvas' });
      const gl = this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: !(window.devicePixelRatio > 1) });
      if (!gl) return false;
      const program = gl.createProgram();
      [[gl.VERTEX_SHADER, 'attribute vec4 a;varying vec2 v;void main(){v=a.zw;gl_Position=vec4(a.xy,0.,1.);}'],
        [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}']].forEach(([type, code]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      });
      gl.bindAttribLocation(program, 0, 'a');
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [key, value] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + key], gl[value]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.gl = gl;
    }
    const { gl, canvas, COLS, ROWS } = this;
    if (gl.isContextLost()) { this.gl = null; return false; } // la próxima vez se crea otro
    const [across, down] = this.box.map((side) => side * (1 + 2 * this.ROOM));
    const scale = Math.min(3, window.devicePixelRatio || 1, Math.sqrt(3.2e6 / (across * down))); // nítido, sin pasar de unos 3 millones de puntos
    canvas.width = Math.round(across * scale);
    canvas.height = Math.round(down * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // Arriba, el dibujo sin las ruedas; abajo, el dibujo entero, de donde salen las que giran
    const sheet = document.createElement('canvas');
    const fit = Math.min(1, this.rect.width * scale * 1.15 / image.naturalWidth); // al tamaño en que se verá: más grande, parpadea
    const [w, h] = [sheet.width, sheet.height] = [Math.round(image.naturalWidth * fit), Math.round(image.naturalHeight * fit) * 2];
    const pen = sheet.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image, 0, 0, w, h / 2);
    pen.globalCompositeOperation = 'destination-out';
    const wheels = life.wheels || [];
    for (const [x, y, rx, ry] of wheels) { pen.beginPath(); pen.ellipse(x * w, y * h / 2, rx * w * 0.98, ry * h / 2 * 0.98, 0, 0, 7); pen.fill(); }
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(image, 0, h / 2, w, h / 2);
    if (layers) { pen.clearRect(0, 0, w, h); pen.drawImage(layers, 0, 0, w, h); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);

    const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const inside = (edges, x, y) => (edges ? smooth(-0.02, 0.02, x - edges[0] - (edges[1] - edges[0]) * y) * smooth(-0.02, 0.02, edges[2] + (edges[3] - edges[2]) * y - x) : 1);
    this.points = []; // el fondo, primero: queda detrás
    for (const behind of layers ? [1, 0] : [0]) for (let row = 0; row <= ROWS; row++) for (let col = 0; col <= COLS; col++) this.points.push([col / COLS, row / ROWS, behind]);
    this.weights = life.parts.map((part) => this.points.map(([x, y, behind]) => {
      if (layers && Boolean(behind) !== Boolean(part.behind)) return 0;
      if (part.kind === 'leg') return Math.min(1.1, Math.max(0, (y - part.hip) / (part.foot - part.hip))) ** 1.2 * inside(part.edges, x, y);
      if (part.kind === 'blob') return 1 - smooth(1.04, 1.16 + 0.018 / part.rx, Math.hypot((x - part.x) / part.rx, (y - part.y) / part.ry));
      const [dx, dy] = [part.to[0] - part.from[0], part.to[1] - part.from[1]];
      return Math.min(1.15, Math.max(0, ((x - part.from[0]) * dx + (y - part.from[1]) * dy) / (dx * dx + dy * dy))) ** part.power * inside(part.edges, x, y);
    }));
    const order = [];
    const grid = (COLS + 1) * (ROWS + 1);
    for (let from = 0; from < this.points.length; from += grid) for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) { const a = from + row * (COLS + 1) + col; order.push(a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1); }
    let next = this.points.length;
    for (let i = 0; i < wheels.length; i++, next += 25) for (let k = 0; k < 24; k++) order.push(next, next + 1 + k, next + 1 + (k + 1) % 24);
    this.count = order.length;
    this.data = new Float32Array(next * 4);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
    return true;
  },

  /** Un fotograma. t: segundos; u: de un número (0) al siguiente (1). */
  draw(life, t, u) {
    const { gl, data, rect, box, ROOM } = this;
    const TAU = Math.PI * 2;
    const { hz, bob = [0, 0], bobRate = life.floor === 'run' ? 2 : 1, rock = 0, step = 0, lift = 0, shake = 0, breathe = 0 } = life;
    const up = this.raised(u);
    const hit = Math.exp(-u * 11); // 1 justo al golpear
    let angle = rock * Math.sin(TAU * hz * bobRate * t * (bobRate === 2 ? 0.5 : 1) + 1);
    let [px, py] = [0.5, 0.65];
    if (life.tilt) angle += life.tilt * (0.6 - t * 0.35);
    if (life.beat === 'chop') { [px, py] = [0.9, 0.97]; angle = -30 + up * 62; }
    const [sin, cos] = [Math.sin(angle * Math.PI / 180), Math.cos(angle * Math.PI / 180)];
    const sway = Math.sin(TAU * hz * bobRate * t);
    const tx = bob[0] * Math.cos(TAU * hz * bobRate * t * 0.5) + shake * Math.sin(t * 91);
    const ty = (bobRate === 2 ? -Math.abs(Math.sin(TAU * hz * t)) : sway) * bob[1] + shake * Math.sin(t * 77);
    const squash = life.beat === 'squash' ? 0.07 * hit : breathe * Math.sin(TAU * hz * t);
    let at = 0;
    const put = (x, y, s, v) => {
      y = 1 - (1 - y) * (1 - squash);
      const [dx, dy] = [(x - px) * this.ratio, y - py]; // el giro, sin deformar
      x = px + (dx * cos - dy * sin) / this.ratio + tx;
      y = py + dx * sin + dy * cos + ty;
      data[at++] = ((rect.left + x * rect.width) / box[0] + ROOM) / (1 + 2 * ROOM) * 2 - 1;
      data[at++] = 1 - ((rect.top + y * rect.height) / box[1] + ROOM) / (1 + 2 * ROOM) * 2;
      data[at++] = s;
      data[at++] = v;
    };
    const { parts, wheels = [], turn = 0 } = life;
    this.points.forEach(([x, y, behind], i) => {
      let [dx, dy] = [0, 0];
      parts.forEach((part, k) => {
        const w = this.weights[k][i];
        if (!w) return;
        if (part.kind === 'leg') {
          const phase = TAU * (hz * t + part.phase);
          dx += step * Math.sin(phase) * w;
          dy -= lift * Math.max(0, Math.cos(phase)) * w;
        } else if (part.kind === 'blob') {
          const phase = TAU * (hz * t + part.phase);
          const spin = part.spin * Math.sin(phase * 0.7) * Math.max(0, 1 - ((x - part.x) / part.rx) ** 2 - ((y - part.y) / part.ry) ** 2);
          const [cx, cy] = [(x - part.x) * this.ratio, y - part.y];
          dx += w * (0.03 * Math.cos(phase * 0.8) + (cx * (Math.cos(spin) - 1) - cy * Math.sin(spin)) / this.ratio + 0.07 * (x - part.x) * Math.sin(phase * 1.3));
          dy += w * (0.045 * Math.sin(phase) + cx * Math.sin(spin) + cy * (Math.cos(spin) - 1) - 0.07 * (y - part.y) * Math.sin(phase * 1.3));
        } else {
          const swing = Math.sin(TAU * (hz * part.rate * t + part.phase - part.wave * w)) * w;
          dx += part.by[0] * swing;
          dy += part.by[1] * swing;
        }
      });
      if (life.beat === 'drop') dy -= 0.1 * up * (y < 0.36 ? 1 : Math.max(0, 1 - (y - 0.36) / 0.05));
      put(x + dx, y + dy, x, (behind + Math.min(0.997, Math.max(0.003, y))) / 2); // sin tocar la otra mitad
    });
    for (const [x, y, rx, ry] of wheels) {
      put(x, y, x, (1 + y) / 2);
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * TAU;
        const b = a - TAU * turn * t;
        put(x + rx * Math.cos(a), y + ry * Math.sin(a), x + rx * Math.cos(b), (1 + y + ry * Math.sin(b)) / 2);
      }
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    this.prop(life, t, u);
  }
};
