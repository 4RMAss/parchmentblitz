/* Reacciones gratuitas, medallas del ranking e ilustraciones de la tienda. */
const ART = (() => {
  const INK = '#1c0f08';
  const grad = (id, colors, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">`
    + colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('') + '</linearGradient>';
  const DEFS = '<defs>'
    + grad('gold', ['#fff0a8', '#e3b233', '#8a5a12', '#f0cb58'], 1)
    + grad('steel', ['#f7fafc', '#a9b4bd', '#59646e', '#cfd7dd'], 1)
    + grad('iron', ['#7d8288', '#3b3f45', '#1d2024', '#5d6268'], 1)
    + grad('stone', ['#c9c0b0', '#8f8676', '#625a4d'])
    + grad('wood', ['#a9713c', '#6d421e', '#472811'])
    + grad('red', ['#e2434f', '#9c1626', '#560a14'])
    + grad('blue', ['#4f8fd0', '#1f4f8a', '#0e2849'])
    + grad('green', ['#7fd66a', '#2f8f3f', '#0f4a26'], 1)
    + grad('fire', ['#fff6b0', '#ffc02e', '#ff6a12', '#c4200c'])
    + '</defs>';

  /* Reacciones. Las gratuitas son caras de un rollo de pergamino: lienzo de 100×100 sin fondo, con borde de pegatina */
  const emote = (draw) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="240" height="240" stroke-linejoin="round" stroke-linecap="round">${DEFS}
    <defs>${grad('paper', ['#fff3cf', '#f0dcae', '#d9b877'])}${grad('rage', ['#ffc9a0', '#f08a62', '#c9482f'])}${grad('tear', ['#d9f3ff', '#58b4ea'])}
    <filter id="sticker" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="a"/><feFlood flood-color="#fffaf0"/><feComposite in2="a" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g filter="url(#sticker)"><g transform="translate(4.500 5) scale(.91)" stroke="${INK}" stroke-width="2.500">${draw}</g></g></svg>`;
  const scroll = (draw, fill = 'paper', tilt = 0) => `<g transform="rotate(${tilt} 50 50)"><path d="M24 20H76V80H24Z" fill="url(#${fill})"/>
    <path d="M22 11H78a7 7 0 0 1 0 14H22a7 7 0 0 1 0-14zM22 75H78a7 7 0 0 1 0 14H22a7 7 0 0 1 0-14z" fill="url(#${fill})"/>
    <g fill="#a9713c"><circle cx="21" cy="18" r="3.500"/><circle cx="79" cy="18" r="3.500"/><circle cx="21" cy="82" r="3.500"/><circle cx="79" cy="82" r="3.500"/></g>${draw}</g>`;
  const line = (d, width = 3.5, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  const drop = (x, y, size = 1, turn = 0) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M0-8Q7 1 5 5 0 10-5 5-7 1 0-8Z" fill="url(#tear)" stroke-width="2"/>`;
  const grin = (x, y, w, h) => `<path d="M${x - w} ${y}Q${x} ${y + 4} ${x + w} ${y} ${x + w - 1} ${y + h} ${x} ${y + h} ${x - w + 1} ${y + h} ${x - w} ${y}Z" fill="#5b0f16"/><path d="M${x - w * 0.55} ${y + h * 0.82}Q${x} ${y + h * 0.35} ${x + w * 0.55} ${y + h * 0.82} ${x} ${y + h * 1.12} ${x - w * 0.55} ${y + h * 0.82}Z" fill="#e8606b" stroke="none"/>`;

  /* Rangos del ranking: una medalla que se va adornando. Lienzo de 100×100 */
  const medal = (metal, inside, emblem, behind = '', front = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" stroke-linejoin="round" stroke-linecap="round">${DEFS}
    <defs>${grad('bronze', ['#f3c08a', '#b06a2c', '#6d3a12', '#d99755'], 1)}${grad('violet', ['#9a5bd6', '#5b2596', '#2a0d4d'])}${grad('night', ['#3d5c9e', '#16224a', '#0a1026'])}</defs><g stroke="${INK}" stroke-width="2.400">${behind}
    <circle cx="50" cy="50" r="33" fill="url(#${metal})"/><circle cx="50" cy="50" r="25.500" fill="url(#${inside})"/><path d="M27 38a26 26 0 0 1 15-14" fill="none" stroke="#fff" stroke-width="2.500" opacity=".7"/>${emblem}${front}</g></svg>`;
  const both = (draw) => draw + `<g transform="matrix(-1 0 0 1 100 0)">${draw}</g>`;
  const leaves = both(Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${-28 - i * 23} 50 50)" d="M50 98q-9-8 0-17 9 9 0 17z" fill="url(#green)" stroke="#0b2c16" stroke-width="2"/>`).join('').replace(/rotate\(-/g, 'rotate('));
  const feathers = (fill) => both(`<path d="M24 58Q8 60 1 46 6 47 9 44 0 38 0 24 6 28 11 27 6 18 10 6 18 22 34 28Z" fill="url(#${fill})"/><path d="M9 44Q18 46 25 42M11 27Q19 34 28 34" fill="none" stroke-width="1.800"/>`);
  const smallCrown = '<path d="M33 22L29 3 40 11 50-1 60 11 71 3 67 22Q50 16 33 22Z" fill="url(#gold)"/><circle cx="50" cy="12.500" r="3" fill="#d3202f" stroke-width="1.500"/><circle cx="39" cy="15.500" r="2" fill="#2f7de0" stroke-width="1.200"/><circle cx="61" cy="15.500" r="2" fill="#2f7de0" stroke-width="1.200"/>';
  const ribbon = (fill) => `<path d="M22 78L6 76 11 86 5 95 25 92ZM78 78L94 76 89 86 95 95 75 92Z" fill="url(#${fill})"/><path d="M18 76Q50 90 82 76L79 91Q50 103 21 91Z" fill="url(#${fill})"/>`;
  const starlet = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-5l1.500 3.200 3.500.400-2.600 2.400.700 3.500L0 2.800-3.100 4.500l.700-3.500L-5-1.400l3.500-.400z" fill="#ffe27a" stroke-width="${1.6 / r}"/>`;

  return {
    emote_laugh: emote(scroll(line('M33 45q6-9 12 0M55 45q6-9 12 0', 4) + grin(50, 52, 15, 19), 'paper', -7) + drop(20, 50, 0.9, 35) + drop(83, 44, 0.9, -35)),
    emote_cry: emote(scroll(`${line('M32 37l11-5M68 37l-11-5')}<path d="M32 47q6 6 12 0v27q-6 5-12 0zM56 47q6 6 12 0v27q-6 5-12 0z" fill="url(#tear)" stroke-width="2"/>${line('M31 46q7 6 14 0M55 46q7 6 14 0', 4)}<path d="M43 66q7-10 14 0-7 5-14 0z" fill="#5b0f16"/>`) + drop(17, 64, 0.8, 20) + drop(84, 64, 0.8, -20)),
    emote_angry: emote(`<g fill="#fff"><path d="M12 38q-9 0-8-8 1-6 7-5 3-6 8-2 4 5-1 9zM88 38q9 0 8-8-1-6-7-5-3-6-8-2-4 5 1 9z"/></g>` + scroll(`<g fill="#fff"><path d="M32 42l13 5q-1 8-7 8-7-2-6-13zM68 42l-13 5q1 8 7 8 7-2 6-13z"/></g><circle cx="40" cy="49" r="2.500" fill="${INK}"/><circle cx="60" cy="49" r="2.500" fill="${INK}"/>${line('M29 35l17 9M71 35l-17 9', 5)}<path d="M36 61h28v10H36z" fill="#fff"/>${line('M43 61v10M50 61v10M57 61v10M36 66h28', 2)}`, 'rage')),
    emote_well: emote(scroll(`<ellipse cx="38" cy="42" rx="3.500" ry="5" fill="${INK}" stroke="none"/><circle cx="39.500" cy="40" r="1.300" fill="#fff" stroke="none"/>${line('M55 43q6-7 12 0', 4)}${line('M36 55q12 14 25 1', 4)}`, 'paper', 5)
      + `<path d="M59 92V68l9-3q6-9 4-19 8-3 10 5 1 6-1 11h11q6 1 4 7 3 4 0 8 1 5-3 7 0 6-6 6-14 2-19-2z" fill="#f0c08e"/>${line('M83 69h10M82 77h12M82 85h8', 2)}<path d="M50 66h11v28H50z" fill="url(#red)"/>`),

    rank_1: medal('wood', 'stone', '<path d="M42 72h16l3 5H39z" fill="url(#iron)"/><path d="M44 48h12v24H44z" fill="#fff3cf"/><path d="M44 53q4 5 6 0t6 3" fill="none" stroke-width="1.800"/><path d="M50 26q8 9 5 15-2 4-5 4t-5-4q-3-6 5-15z" fill="url(#fire)"/>'),
    rank_2: medal('iron', 'wood', '<path d="M50 31q9 4 17 2 2 26-17 38-19-12-17-38 8 2 17-2z" fill="url(#steel)"/><path d="M50 33v36M35 46h30" stroke="#9c1626" stroke-width="5"/><path d="M50 31q9 4 17 2 2 26-17 38-19-12-17-38 8 2 17-2z" fill="none"/>'),
    rank_3: medal('bronze', 'red', '<path d="M34 72Q38 46 68 27 72 44 58 56 50 62 41 62Z" fill="#fff"/><path d="M33 74Q44 52 64 33M44 58l10-1M50 49l11-2" fill="none" stroke-width="2"/>'),
    rank_4: medal('bronze', 'blue', '<path d="M50 40q-9-7-21-5v29q12-2 21 5 9-7 21-5V35q-12-2-21 5z" fill="#fff3cf"/><path d="M50 40v29M34 43q6-1 11 2M34 50q6-1 11 2M34 57q6-1 11 2M66 43q-6-1-11 2M66 50q-6-1-11 2M66 57q-6-1-11 2" fill="none" stroke-width="2"/>', '', ribbon('blue').replace('M18 76Q50 90 82 76L79 91Q50 103 21 91Z', 'M18 78Q50 90 82 78L79 91Q50 102 21 91Z')),
    rank_5: medal('steel', 'green', '<path d="M50 32q-15 0-15 17 0 20 15 22 15-2 15-22 0-17-15-17z" fill="url(#wood)"/><path d="M35 44l-2-15 11 6h12l11-6-2 15z" fill="url(#wood)"/><circle cx="43" cy="45" r="7" fill="#fff3cf"/><circle cx="57" cy="45" r="7" fill="#fff3cf"/><circle cx="43.500" cy="45.500" r="2.800" fill="#1c0f08" stroke="none"/><circle cx="56.500" cy="45.500" r="2.800" fill="#1c0f08" stroke="none"/><path d="M47 50h6l-3 6z" fill="url(#gold)" stroke-width="1.800"/><path d="M42 61l3 3 3-3M52 61l3 3 3-3" fill="none" stroke-width="1.800"/>', leaves),
    rank_6: medal('gold', 'violet', '<path d="M34 30q-6 5 0 10h27v22q0 8 8 8 6-1 5-9h-6V36q0-6-7-6z" fill="#fff3cf"/><path d="M41 47h14M41 54h14M41 61h14" stroke-width="2.400" fill="none"/><path d="M61 40H36v24q0 6 6 6h27q-8 0-8-8z" fill="#fff3cf"/><path d="M42 48h13M42 55h13M42 62h13" fill="none" stroke-width="2.200"/>', leaves, ribbon('red')),
    rank_7: medal('gold', 'red', '<path d="M36 30h28M36 71h28" stroke-width="6"/><path d="M36 30h28M36 71h28" stroke="#f0cb58" stroke-width="2.500"/><path d="M39 33h22q0 11-8 17.500 8 7 8 17.500H39q0-10.500 8-17.500-8-6.500-8-17.500z" fill="#e8f3fa"/><path d="M42 40h16q-2 5-8 9-6-4-8-9zM41.500 66q1-6 8.500-9 7.500 3 8.500 9z" fill="#e0a52c" stroke="none"/>', leaves, both(starlet(9, 30, 1.7)) + ribbon('violet')),
    rank_8: medal('gold', 'blue', '<path d="M50 32l5.200 11.500 12.600 1.300-9.400 8.500 2.700 12.400L50 59.400l-11.100 6.300 2.700-12.400-9.400-8.500 12.600-1.300z" fill="url(#gold)"/><path d="M50 32v27.400M55.200 43.500L50 52M67.800 44.800L50 52M44.800 43.500L50 52M32.200 44.800L50 52" fill="none" stroke-width="1.400" opacity=".6"/>', leaves, smallCrown + ribbon('red')),
    rank_9: medal('gold', 'night', '<path d="M28 51q22-25 44 0-22 25-44 0z" fill="#fff"/><circle cx="50" cy="50.500" r="10.500" fill="url(#violet)"/><circle cx="50" cy="50.500" r="4.500" fill="#1c0f08"/><circle cx="53.500" cy="47" r="2.400" fill="#fff" stroke="none"/>' + starlet(50, 32, 1) + starlet(36, 68, .8) + starlet(64, 68, .8), feathers('blue'), smallCrown + ribbon('violet')),
    rank_10: medal('gold', 'fire', '<path d="M34 42Q24 34 27 25 34 33 41 36ZM66 42Q76 34 73 25 66 33 59 36Z" fill="url(#gold)"/><path d="M50 30Q68 31 67 47 66 54 62 58 61 71 50 72 39 71 38 58 34 54 33 47 32 31 50 30Z" fill="url(#red)"/><path d="M37 45l10 5q-3 6-8 3zM63 45l-10 5q3 6 8 3z" fill="#ffe14a" stroke-width="1.800"/><path d="M42 65q8 4 16 0" fill="none" stroke-width="2"/><circle cx="46" cy="60" r="1.500" fill="#1c0f08" stroke="none"/><circle cx="54" cy="60" r="1.500" fill="#1c0f08" stroke="none"/><path d="M50 33v10M45.500 36v4M54.500 36v4" fill="none" stroke-width="1.800"/>', Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 50 50)" d="M44 18L50 3l6 15z" fill="url(#gold)" stroke-width="2"/>`).join('') + feathers('fire'), smallCrown + ribbon('red'))
  };
})();

/** Ilustraciones de «Mi reino», sin fondo: guardianes, 'castle', 'village', 'wall' y 'house'. Si cambian, hay que subir ?v= (los dispositivos las guardan). */
function figureUrl(name) {
  return `reino/${name}.webp?v=${name.startsWith('dragon') ? 2 : 1}`;
}

/** Ilustraciones de la tienda, en tienda/. Marcos: 1,7 veces el tamaño del retrato, que se ve por el hueco central (`.border`). Escudos: 400×480, con el centro oscuro porque encima van la foto y el nombre. */
const SHOP_ART = new Set(Object.entries({
  avatar: 'knight king queen wizard archer viking dragon jester',
  emote: 'king queen jester wizard knight snail viking dragon',
  frame: 'shield swords castle cannons dragon crown',
  scroll: 'shield seer fortune flame time silver gold',
  shield: 'viking templar oak frost lava lion dragon royal',
  theme: 'papyrus wood night gold'
}).flatMap(([kind, names]) => names.split(' ').map((name) => kind + '_' + name)));

/** Dibujo listo para usar como imagen; '' si no existe. */
function artUrl(id) {
  if (SHOP_ART.has(id)) return `tienda/${id}.webp?v=1`; // si cambian, hay que subir ?v=
  if (String(id).startsWith('guard_')) return figureUrl(id.slice(6) + '-cara'); // cara de un guardián
  return Object.hasOwn(ART, id) ? 'data:image/svg+xml,' + encodeURIComponent(ART[id]) : '';
}
