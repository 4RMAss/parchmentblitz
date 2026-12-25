/* Dibujos de la tienda: marcos, retratos, escudos, carpas, pergaminos y guardianes medievales, en SVG.
   Marcos: lienzo de 200×200; la foto se ve por el hueco central (radio 53).
   Retratos: lienzo de 100×100 que se recorta en círculo.
   Reacciones: lienzo de 100×100 sin fondo, con borde de pegatina. */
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
    + '<mask id="hole"><rect x="-20" y="-20" width="240" height="240" fill="#fff"/><circle cx="100" cy="100" r="54" fill="#000"/></mask></defs>';
  const around = (count, draw, from = 0, to = 360) => Array.from({ length: count }, (_, i) =>
    `<g transform="rotate(${from + (to - from) * i / count} 100 100)">${draw}</g>`).join('');
  const mirror = (draw) => draw + `<g transform="matrix(-1 0 0 1 200 0)">${draw}</g>`;
  const ring = (fill, r = 59, width = 11) => `<g fill="none"><circle cx="100" cy="100" r="${r}" stroke="${INK}" stroke-width="${width + 5}"/>`
    + `<circle cx="100" cy="100" r="${r}" stroke="url(#${fill})" stroke-width="${width}"/>`
    + `<circle cx="100" cy="100" r="${r + width / 2 - 2}" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/></g>`;
  const rivet = (y, r = 3.2) => `<circle cx="100" cy="${y}" r="${r}" fill="url(#gold)" stroke="${INK}" stroke-width="1.5"/>`;
  const gem = (y, color) => `<path d="M100 ${y - 6}l5.500 6-5.500 6-5.500-6z" fill="${color}" stroke="${INK}" stroke-width="1.8"/><path d="M100 ${y - 4}l-3 4h3z" fill="#fff" opacity=".7"/>`;
  const frame = (behind, front = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400" stroke-linejoin="round" stroke-linecap="round">${DEFS}<g mask="url(#hole)">${behind}</g>${front}</svg>`;

  // Pabellón de dos colores con banderín
  const tent = (a, b, flag, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" stroke-linejoin="round" stroke-linecap="round">
    <g stroke="${INK}" stroke-width="2.500"><path d="M50 20V4" fill="none"/><path d="M50 4l18 5-18 5z" fill="${flag}"/>
    <path d="M14 52h72l5 42H9z" fill="${a}"/><path d="M26 52h12l-3 42H22zM62 52h12l4 42H65z" fill="${b}" stroke="none"/><path d="M50 52q-3 26-14 42h28Q53 78 50 52z" fill="#1c0f08"/>
    <path d="M50 18Q38 40 8 50h84Q62 40 50 18z" fill="${a}"/><path d="M50 18Q44 40 27 50h13Q48 40 50 18zM50 18Q56 40 73 50H60Q52 40 50 18z" fill="${b}" stroke="none"/><path d="M50 18Q38 40 8 50h84Q62 40 50 18z" fill="none"/>
    <path d="M8 50h84v5q-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0z" fill="${flag}"/>${extra}</g></svg>`;
  // Pergamino abierto con un emblema
  const parchment = (emblem) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" stroke-linejoin="round" stroke-linecap="round">${DEFS}
    <g stroke="${INK}" stroke-width="2.500"><path d="M20 14h60v72H20z" fill="#f2dca4"/><path d="M26 22h48M26 78h48" stroke="#b98d4a" stroke-width="1.500"/>
    <path d="M14 8h72q5 0 5 6t-5 6H14q-5 0-5-6t5-6zM14 80h72q5 0 5 6t-5 6H14q-5 0-5-6t5-6z" fill="#dcb777"/><path d="M14 14h72M14 86h72" stroke="#fff3cf" stroke-width="1.500" opacity=".7"/>
    <g fill="url(#red)"><circle cx="9" cy="14" r="5"/><circle cx="91" cy="14" r="5"/><circle cx="9" cy="86" r="5"/><circle cx="91" cy="86" r="5"/></g>${emblem}</g></svg>`;

  // Moneda con un ×2
  const twice = (metal, light) => `<circle cx="50" cy="50" r="25" fill="url(#${metal})"/><circle cx="50" cy="50" r="20" fill="none" stroke="${light}" stroke-width="2"/>`
    + `<path d="M36 46l9 11M45 46l-9 11M50 45q1-7 7.500-7t7 7q0 5-14 14h15" fill="none" stroke-width="4.500"/>`;

  const lily = '<path d="M0-15c6 6 6 12 2 17 5-6 13-5 13 1 0 5-6 6-8 3 0 5-4 6-5 9h-4c-1-3-5-4-5-9-2 3-8 2-8-3 0-6 8-7 13-1-4-5-4-11 2-17z" fill="url(#gold)" stroke="#1c0f08" stroke-width="1.800"/>';
  const SHIELD = 'M16 24Q100-6 184 24V98C184 150 146 184 100 199 54 184 16 150 16 98Z';
  const sword = `<g transform="rotate(45 100 100)" stroke="${INK}" stroke-width="3">
    <path d="M91 160V-2L100-22 109-2V160Z" fill="url(#steel)"/><path d="M100-14V160" stroke="#59646e" stroke-width="2.500"/>
    <path d="M72 170q-6-9 2-12l26 4 26-4q8 3 2 12l-28 3z" fill="url(#gold)"/>
    <path d="M94 172h12v28H94z" fill="url(#red)"/><path d="M94 180l12 5M94 189l12 5" stroke="#e3b233" stroke-width="2"/>
    <circle cx="100" cy="207" r="9" fill="url(#gold)"/><circle cx="100" cy="207" r="3.500" fill="#c3202f" stroke-width="1.500"/></g>`;
  const tower = `<g stroke="${INK}" stroke-width="3"><path d="M25 22V2" /><path d="M25 3l22 6-22 7z" fill="url(#red)"/>
    <path d="M4 62L25 20 46 62Z" fill="url(#blue)"/><path d="M8 78H42V186H8Z" fill="url(#stone)"/>
    <path d="M3 60h9v7h8v-7h10v7h8v-7h9v20H3Z" fill="url(#stone)"/>
    <path d="M20 118v-13a5 5 0 0 1 10 0v13z" fill="#1c0f08"/><path d="M9 98h10M32 92h9M9 132h9M28 140h13M10 158h14M31 168h10" stroke="#4d463b" stroke-width="2"/></g>`;
  const cannon = `<g stroke="${INK}" stroke-width="3">
    <g transform="translate(40 160) rotate(-104)"><path d="M88-15l13-13 1 15 20-9-10 15 16 7-16 7 10 15-20-9-1 15-13-13z" fill="url(#fire)"/>
    <path d="M-20-9Q-28 0-20 9L-12 14 78 10V-10L-12-14Z" fill="url(#iron)"/><path d="M76-14h12v28H76z" fill="url(#gold)"/>
    <path d="M14-13v26M44-12v24" stroke="#e3b233" stroke-width="5"/><circle cx="-27" cy="0" r="5" fill="url(#gold)"/></g>
    <circle cx="36" cy="168" r="25" fill="none" stroke-width="13"/><circle cx="36" cy="168" r="25" fill="none" stroke="url(#wood)" stroke-width="8"/>
    <path d="M36 145v46M13 168h46M20 152l32 32M52 152l-32 32" stroke="${INK}" stroke-width="7"/><path d="M36 145v46M13 168h46M20 152l32 32M52 152l-32 32" stroke="#a9713c" stroke-width="3.500"/>
    <circle cx="36" cy="168" r="7" fill="url(#gold)"/></g>`;
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="url(#iron)" stroke="${INK}" stroke-width="3"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" opacity=".6"/>`;
  const wing = `<path d="M150 74C160 40 176 18 199 4 196 24 200 36 198 50 192 47 187 49 184 54 189 62 190 72 188 84 181 79 174 80 169 86 172 94 171 104 168 112Z" fill="url(#red)" stroke="${INK}" stroke-width="3.500"/>
    <path d="M154 78Q172 40 197 8M156 84Q172 62 184 54M158 92L169 86" fill="none" stroke="${INK}" stroke-width="2.500"/>`;
  const laurel = around(8, '<path d="M100 14q11 9 0 24-11-15 0-24z" fill="url(#green)" stroke="#0b2c16" stroke-width="2.500"/>', 100, 180)
    + around(8, '<path d="M100 14q11 9 0 24-11-15 0-24z" fill="url(#green)" stroke="#0b2c16" stroke-width="2.500"/>', 190, 270);

  const portrait = (background, draw) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="300" height="300" stroke-linejoin="round" stroke-linecap="round">${DEFS}
    <rect width="100" height="100" fill="url(#${background})"/><circle cx="50" cy="46" r="40" fill="#fff" opacity=".12"/><g stroke="${INK}" stroke-width="2.500">${draw}</g></svg>`;
  const face = (skin = '#f0c08e') => `<path d="M32 42q0-19 18-19t18 19v11q0 18-18 21-18-3-18-21z" fill="${skin}"/>`;
  const eyes = (y = 48) => `<g fill="${INK}" stroke="none"><ellipse cx="42" cy="${y}" rx="2.600" ry="3.200"/><ellipse cx="58" cy="${y}" rx="2.600" ry="3.200"/><circle cx="43" cy="${y - 1}" r=".9" fill="#fff"/><circle cx="59" cy="${y - 1}" r=".9" fill="#fff"/></g>`;
  const body = (fill) => `<path d="M8 104Q10 76 36 72H64Q90 76 92 104Z" fill="${fill}"/>`;

  /* Reacciones. Las gratuitas son caras de un rollo de pergamino */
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
  const heart = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0 9Q-14 0-9-7-4-12 0-5 4-12 9-7 14 0 0 9Z" fill="url(#red)" stroke-width="2"/>`;

  /* Escudos de duelo: lienzo de 200×240. El campo ocupa 160×200 y el resto es para lo que sobresale
     (armas, llamas, alas). El centro va liso y oscuro porque encima van la foto y el nombre. */
  const HEATER = 'M14 16Q54 34 94 20 134 34 174 16V126Q174 184 94 212 14 184 14 126Z';
  const field = (d, fill, inside, rim, width = 9) => `<clipPath id="f"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#f)">${inside}<ellipse cx="94" cy="112" rx="74" ry="86" fill="url(#calm)"/></g>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 6}"/><path d="${d}" fill="none" stroke="url(#${rim})" stroke-width="${width}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>`;
  const duelShield = (behind, middle, front = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 200 240" width="400" height="480" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">${DEFS}
    <defs><radialGradient id="calm"><stop offset="0" stop-color="${INK}" stop-opacity=".62"/><stop offset=".62" stop-color="${INK}" stop-opacity=".42"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></radialGradient>
    ${grad('ice', ['#f2fcff', '#9fdcf5', '#3f8fc4', '#c9f0ff'], 1)}${grad('lava', ['#fff3a0', '#ff9a1f', '#e0320c'])}${grad('rock', ['#4a3f42', '#2a2326', '#120d10'])}${grad('purple', ['#9a5bd6', '#5b2596', '#2a0d4d'])}</defs>${behind}${middle}${front}</svg>`;
  const flip = (draw) => draw + `<g transform="matrix(-1 0 0 1 188 0)">${draw}</g>`; // a los dos lados
  const stud = (x, y, r = 3.6, fill = 'gold') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fill})" stroke="${INK}" stroke-width="1.8"/>`;
  const jewel = (x, y, r, color) => `<path d="M${x} ${y - r * 1.25}L${x + r} ${y} ${x} ${y + r * 1.25} ${x - r} ${y}Z" fill="${color}" stroke="${INK}" stroke-width="2.2"/><path d="M${x} ${y - r * 0.85}L${x - r * 0.6} ${y}H${x}Z" fill="#fff" opacity=".65"/>`;
  const lionHead = `<g stroke="${INK}" stroke-width="2.600"><path d="M94 150l9 5 11-1 3 10 9 6-4 10 3 10-10 5-4 10-11 0-6 5-6-5-11 0-4-10-10-5 3-10-4-10 9-6 3-10 11 1z" fill="url(#fire)"/>
    <path d="M78 164q-5-7 3-8 5 1 5 5h16q0-4 5-5 8 1 3 8 3 12-3 20l-7 9q-6 4-12 0l-7-9q-6-8-3-20z" fill="url(#gold)"/><path d="M84 172l7 3M104 172l-7 3" stroke-width="3"/><path d="M89 182h10l-5 6zM94 188v3M87 192q7 4 14 0" fill="${INK}" stroke-width="2"/></g>`;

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

    emote_king: emote(`<path d="M12 100Q14 80 34 76H66Q86 80 88 100Z" fill="#7b1fa2"/><path d="M18 94q32-14 64 0v6H18z" fill="#fff"/><path d="M28 44q0-20 22-20t22 20v14H28z" fill="#f0c08e"/>
      <path d="M26 50Q24 92 50 97 76 92 74 50 66 58 50 54 34 58 26 50Z" fill="#e9e4da"/>${line('M33 45q6-8 12 0M55 45q6-8 12 0', 3.5)}${grin(50, 61, 14, 21)}<path d="M50 53q-6 8-16 4M50 53q6 8 16 4" fill="none" stroke="#fff" stroke-width="5"/>
      <g fill="#e8705f" stroke="none" opacity=".6"><circle cx="33" cy="51" r="4"/><circle cx="67" cy="51" r="4"/></g><path d="M24 34L19 6 35 18 50 2 65 18 81 6 76 34Q50 26 24 34Z" fill="url(#gold)"/><circle cx="50" cy="20" r="4.500" fill="#d3202f" stroke-width="1.500"/><circle cx="33" cy="24" r="3" fill="#2f7de0" stroke-width="1.500"/><circle cx="67" cy="24" r="3" fill="#2f7de0" stroke-width="1.500"/>`),
    emote_queen: emote(`<path d="M20 46Q16 16 48 16 80 16 76 46L82 92H14Z" fill="#7a3516"/><path d="M22 100Q24 82 40 80H56Q72 82 74 100Z" fill="url(#blue)"/><path d="M28 48q0-22 20-22t20 22v10q0 20-20 23-20-3-20-23z" fill="#f6cfa4"/>
      <path d="M26 50Q30 28 48 30 66 28 70 50 60 38 48 38 36 38 26 50Z" fill="#7a3516"/><ellipse cx="39" cy="51" rx="3.200" ry="4.500" fill="${INK}" stroke="none"/><circle cx="40.300" cy="49.500" r="1.200" fill="#fff" stroke="none"/>${line('M53 52q5-5 10 0M62 52l4-3', 3)}
      <g fill="#e8705f" stroke="none" opacity=".6"><circle cx="34" cy="60" r="4"/><circle cx="62" cy="60" r="4"/></g><path d="M44 66q4-5 5 0 6 2 1 4 4 4-2 5-5 0-4-9z" fill="#c3202f" stroke-width="1.800"/>
      <path d="M24 28L21 6 35 15 48 1 61 15 75 6 72 28Q48 20 24 28Z" fill="url(#gold)"/><circle cx="48" cy="16" r="3.500" fill="#2f7de0" stroke-width="1.500"/>${heart(82, 62, 1.15)}${heart(90, 38, 0.7)}`),
    emote_knight: emote(`<path d="M10 100Q12 82 34 80H66Q88 82 90 100Z" fill="url(#steel)"/><path d="M50 16Q46 0 66 0 88 4 86 28 74 14 54 18Z" fill="url(#red)"/><path d="M22 54Q20 14 50 12 80 14 78 54L73 80Q62 90 50 92 38 90 27 80Z" fill="url(#steel)"/>
      <path d="M24 38Q50 34 76 38V58Q50 64 24 58Z" fill="${INK}"/><circle cx="38" cy="48" r="8" fill="#fff"/><circle cx="62" cy="48" r="8" fill="#fff"/><circle cx="39" cy="50" r="2.500" fill="${INK}" stroke="none"/><circle cx="61" cy="50" r="2.500" fill="${INK}" stroke="none"/>
      ${line('M50 12v23M50 63v28', 2.5)}${line('M36 70v9M43 72v11M57 72v11M64 70v9', 3)}` + drop(12, 34, 1, 20) + drop(90, 52, 1, -15) + drop(9, 62, 0.7, 10)),
    emote_wizard: emote(`<path d="M14 100Q16 84 34 80H60Q76 84 78 100Z" fill="#3b2a8c"/><path d="M28 46h38v16H28z" fill="#f0c08e"/><path d="M25 56Q20 98 47 100 74 98 69 56 60 64 47 60 34 64 25 56Z" fill="#f2f2f2"/><g fill="#fff"><circle cx="38" cy="52" r="6"/><circle cx="56" cy="52" r="6"/></g><circle cx="39.500" cy="50.500" r="2.500" fill="${INK}" stroke="none"/><circle cx="57.500" cy="50.500" r="2.500" fill="${INK}" stroke="none"/>
      <ellipse cx="47" cy="71" rx="5" ry="6" fill="#5b0f16"/><path d="M10 46Q47 30 84 46L78 36Q66 32 63 24 58 4 34 2 44 10 35 26 31 34 16 37Z" fill="#4b36b5"/><path d="M36 26Q48 21 63 25L66 31Q48 27 32 32Z" fill="url(#gold)"/>
      <path d="M85 52l4 9.500 10 1-7.500 7 2 10.500-8.500-5.500-8.500 5.500 2-10.500-7.500-7 10-1z" fill="#ffd84a"/>`),
    emote_jester: emote(`<path d="M12 100Q14 84 36 80H50V100Z" fill="url(#red)"/><path d="M88 100Q86 84 64 80H50V100Z" fill="url(#blue)"/><path d="M28 80l11 13 11-10 11 10 11-13-14-5H42Z" fill="#ffd84a"/><path d="M28 48q0-18 22-18t22 18v8q0 22-22 26-22-4-22-26z" fill="#f6dcc0"/>
      <path d="M50 40Q28 36 26 52 24 28 5 40 4 8 50 12Z" fill="url(#red)"/><path d="M50 40Q72 36 74 52 76 28 95 40 96 8 50 12Z" fill="url(#blue)"/><g fill="url(#gold)"><circle cx="6" cy="45" r="5.500"/><circle cx="94" cy="45" r="5.500"/><circle cx="50" cy="40" r="4.500"/></g>
      ${line('M33 50l9 4-9 4', 3.5)}<circle cx="61" cy="53" r="6" fill="#fff"/><circle cx="61" cy="54" r="2.500" fill="${INK}" stroke="none"/><path d="M36 65q14 8 28 0-3 9-14 9t-14-9z" fill="#5b0f16"/><path d="M44 70q6-3 12 0v14q-1 7-6 7t-6-7z" fill="#e8606b"/>${line('M50 72v11', 1.8)}<circle cx="50" cy="60" r="4" fill="#e2434f" stroke-width="1.800"/>`),
    emote_viking: emote(`<path d="M10 100Q12 84 34 80H66Q88 84 90 100Z" fill="url(#wood)"/><path d="M27 42h46v18H27z" fill="url(#rage)"/><path d="M24 52Q20 96 50 99 80 96 76 52 66 62 50 58 34 62 24 52Z" fill="#c8541b"/><path d="M34 62q16-7 32 0 3 25-16 25T34 62z" fill="#5b0f16"/><path d="M37 63q13-5 26 0l-1 6H38zM40 82q10-4 20 0-4 5-10 5t-10-5z" fill="#fff" stroke-width="1.800"/>
      <g fill="#fff"><path d="M32 46l13 5q-2 7-7 6-6-2-6-11zM68 46l-13 5q2 7 7 6 6-2 6-11z"/></g><circle cx="40" cy="52" r="2.200" fill="${INK}" stroke="none"/><circle cx="60" cy="52" r="2.200" fill="${INK}" stroke="none"/>
      <path d="M26 30Q2 30 1 2 11 18 32 18ZM74 30Q98 30 99 2 89 18 68 18Z" fill="#f3e6c4"/><path d="M24 42Q22 10 50 8 78 10 76 42 50 32 24 42Z" fill="url(#iron)"/><path d="M24 43Q50 32 76 43V35Q50 24 24 35Z" fill="url(#gold)"/>${line('M31 44l15 6M69 44l-15 6', 5, '#8c3408')}`),
    emote_dragon: emote(`<path d="M56 62Q80 58 98 70 90 72 95 79 84 78 86 88 76 82 70 92 66 80 54 78Z" fill="url(#fire)"/><path d="M62 67Q74 66 82 73 74 73 73 79 66 74 60 75Z" fill="#fff6b0" stroke="none"/><path d="M10 100Q4 66 22 44L48 58Q42 78 46 100Z" fill="url(#green)"/><path d="M16 100Q12 78 24 62M30 100Q28 84 34 72" fill="none" stroke="#f1e08c" stroke-width="4"/>
      <path d="M10 58L0 50 12 46 4 34 18 34 14 20 28 26Z" fill="url(#gold)"/><path d="M22 46Q14 18 44 16 60 16 66 30L86 38Q93 44 87 50L62 53 72 59 60 72Q38 74 30 62Z" fill="url(#green)"/><path d="M62 53L84 49 81 55 76 51 73 57 68 52zM60 66l4-6 3 5z" fill="#fff" stroke-width="1.500"/>
      <path d="M38 20Q34 4 16 0 22 14 28 26Z" fill="url(#gold)"/><path d="M50 18Q52 6 42 0 40 10 42 18Z" fill="url(#gold)"/><path d="M44 30l17 7q-5 8-13 4z" fill="#ffe14a"/>${line('M54 34v6', 3)}${line('M41 26l20 8', 4)}<circle cx="82" cy="41" r="1.800" fill="${INK}" stroke="none"/>`),
    emote_snail: emote(`<path d="M4 90Q2 82 14 82H60Q66 80 66 66L66 50Q66 40 76 40 90 42 90 58 90 90 64 92H10Q5 92 4 90Z" fill="#e6c48a"/>${line('M74 42L70 22M84 44L90 24', 4)}<g fill="#fff"><circle cx="69" cy="19" r="7.500"/><circle cx="91" cy="21" r="7.500"/></g><path d="M61.500 19a7.500 7.500 0 0 1 15 0zM83.500 21a7.500 7.500 0 0 1 15 0z" fill="#c99a56"/><circle cx="70" cy="22" r="2" fill="${INK}" stroke="none"/><circle cx="90" cy="24" r="2" fill="${INK}" stroke="none"/>${line('M76 62q5 3 9-1', 3)}
      <circle cx="35" cy="57" r="28" fill="url(#wood)"/><path d="M35 57q0-5 5-4 7 2 5 10-3 9-13 7-12-4-10-17 4-15 20-13 18 4 16 24" fill="none" stroke="#f0cb58" stroke-width="4"/>`
      + `<g fill="none" stroke="#fffaf0" stroke-width="7"><path d="M10 8h10L10 20h10M28 1h7l-7 9h7"/></g>${line('M10 8h10L10 20h10M28 1h7l-7 9h7', 3.2, '#3f6fb0')}`),

    theme_papyrus: tent('#d9a441', '#8a4b1f', '#fff0c4'),
    theme_wood: tent('#7a4a2a', '#3a2114', '#c98f2c'),
    theme_night: tent('#2f4a86', '#131d3a', '#dfe8ff', '<path d="M50 30l2 4.200 4.600.600-3.400 3.200.900 4.600-4.100-2.200-4.100 2.200.900-4.600-3.400-3.200 4.600-.600z" fill="#ffe9a0" stroke-width="1.200"/>'),
    theme_gold: tent('#8e1b2c', '#d4af37', '#fff0a8'),
    scroll_shield: parchment(`<path d="M50 30q9 5 17 4 1 22-17 33-18-11-17-33 8 1 17-4z" fill="url(#steel)"/><path d="M50 30v37M34 44h32" fill="none" stroke="#9c1626" stroke-width="4"/>`),
    scroll_seer: parchment(`<path d="M28 50q22-24 44 0-22 24-44 0z" fill="#fff"/><circle cx="50" cy="50" r="9.500" fill="url(#blue)"/><circle cx="50" cy="50" r="4" fill="${INK}"/><path d="M50 31v-4M36 35l-3-4M64 35l3-4" fill="none"/>`),
    scroll_fortune: parchment(`<circle cx="42" cy="56" r="12" fill="url(#gold)"/><circle cx="58" cy="43" r="13" fill="url(#gold)"/><path d="M58 36l2 4.500 5 .500-3.700 3.300 1 4.900-4.300-2.500-4.300 2.500 1-4.900-3.700-3.300 5-.500z" fill="#fff6cf" stroke-width="1.500"/>`),
    scroll_flame: parchment(`<path d="M51 25q3 11 11 18 8 9 3 19-5 9-15 9t-15-9q-4-10 4-17 2 5 5 6-1-15 7-26z" fill="url(#fire)"/><path d="M51 49q7 8 5 14-2 5-6 5t-6-5q-1-6 7-14z" fill="#fff6b0" stroke-width="1.500"/>`),
    scroll_time: parchment(`<path d="M36 28h28M36 70h28" stroke-width="5" fill="none"/><path d="M39 30h22q0 12-9 19 9 7 9 19H39q0-12 9-19-9-7-9-19z" fill="#e8f3fa"/><path d="M42 37h16q-2 6-8 11-6-5-8-11zM41 67q1-7 9-10 8 3 9 10z" fill="#e0a52c" stroke="none"/>`),
    scroll_silver: parchment(twice('steel', '#f4f8fb')),
    scroll_gold: parchment(twice('gold', '#fff6cf')),

    frame_shield: frame(`<path d="${SHIELD}" fill="url(#steel)" stroke="${INK}" stroke-width="4"/>
      <g transform="translate(100 100) scale(.88) translate(-100 -100)"><clipPath id="s"><path d="${SHIELD}"/></clipPath><g clip-path="url(#s)">
      <path d="M0 0h100v100H0zM100 100h100v110H100z" fill="url(#red)"/><path d="M100 0h100v100H100zM0 100h100v110H0z" fill="url(#blue)"/></g>
      <path d="${SHIELD}" fill="none" stroke="${INK}" stroke-width="3"/></g>
      <g transform="translate(42 45)">${lily}</g><g transform="translate(158 45)">${lily}</g><g transform="translate(100 176) scale(.85)">${lily}</g>${ring('gold')}${around(8, rivet(41), 22.5, 382.5)}`),

    frame_swords: frame(mirror(sword) + ring('steel') + around(4, gem(41, '#d3202f'))),

    frame_castle: frame(around(18, `<path d="M92 18h16v17H92z" fill="url(#stone)" stroke="${INK}" stroke-width="3"/>`, 10, 370)
      + ring('stone', 63, 17) + `<circle cx="100" cy="100" r="63" fill="none" stroke="#4d463b" stroke-width="2"/>${around(12, '<path d="M100 28v9" stroke="#4d463b" stroke-width="2"/>')}${around(12, '<path d="M100 38v8" stroke="#4d463b" stroke-width="2"/>', 15, 375)}`
      + mirror(tower), `<g stroke="${INK}" stroke-width="3"><path d="M74 196V164q0-20 26-20t26 20v32z" fill="url(#stone)"/><path d="M83 196v-29q0-14 17-14t17 14v29z" fill="${INK}"/><path d="M91 157v39M100 154v42M109 157v39M84 170h32M84 183h32" stroke="#c98f2c" stroke-width="2.500"/></g>`),

    frame_cannons: frame(ring('iron', 60, 13) + around(12, rivet(40)) + mirror(`<g transform="translate(5 14) scale(.92)">${cannon}</g>`), `${ball(78, 185)}${ball(100, 187)}${ball(122, 185)}${ball(89, 168)}${ball(111, 168)}
      <path d="M100 14l7 13 15 2-11 10 3 15-14-7-14 7 3-15-11-10 15-2z" fill="url(#gold)" stroke="${INK}" stroke-width="3"/>`),

    frame_dragon: frame(mirror(wing) + ring('gold', 57, 6)
      + around(15, `<path d="M93 28L100 10 109 28Z" fill="url(#gold)" stroke="${INK}" stroke-width="2.500"/>`, 28, 268)
      + `<g fill="none"><path d="M70 41A66 66 0 1 0 146 53" transform="matrix(-1 0 0 1 200 0)" stroke="${INK}" stroke-width="22"/><path d="M70 41A66 66 0 1 0 146 53" transform="matrix(-1 0 0 1 200 0)" stroke="url(#green)" stroke-width="16"/>
      <path d="M72 46A61 61 0 1 0 142 56" transform="matrix(-1 0 0 1 200 0)" stroke="#f1e08c" stroke-width="4" stroke-dasharray="5 4"/></g>
      <path d="M61 46L40 62 34 34 66 30Z" fill="url(#green)" stroke="${INK}" stroke-width="3"/>`,
    `<g stroke="${INK}" stroke-width="3"><path d="M84 30Q60 22 46 6 62 10 72 8 62 2 60-4 90-2 112 8Z" transform="translate(42 4)" fill="url(#gold)"/>
      <path d="M150 40Q142 14 112 10 92 8 74 20L62 24Q56 30 62 35L82 38 70 42Q68 47 74 49 98 54 112 47 130 58 150 40Z" fill="url(#green)"/>
      <path d="M66 36l4 6 4-5 4 6 4-5" fill="#fff" stroke-width="1.500"/><path d="M96 21l14 1-7 8z" fill="#ffe14a" stroke-width="2"/><path d="M103 22v6" stroke-width="2.500"/><circle cx="67" cy="27" r="1.800" fill="${INK}" stroke="none"/>
      <path d="M58 40Q44 38 36 46 42 46 44 50 34 52 30 60 46 62 60 48Z" fill="url(#fire)" stroke-width="2.500"/></g>`),

    frame_crown: frame(laurel + ring('gold', 60, 13) + around(3, gem(40, '#2f7de0'), 90, 360),
      `<g stroke="${INK}" stroke-width="3"><g transform="translate(6 9) scale(.94)"><path d="M58 40Q60 6 100 4 140 6 142 40Z" fill="url(#red)"/>
      <path d="M50 52L42 12 64 28 78 2 100 24 122 2 136 28 158 12 150 52Q100 40 50 52Z" fill="url(#gold)"/>
      <path d="M50 52Q100 40 150 52L149 62Q100 50 51 62Z" fill="url(#gold)"/>
      <g stroke-width="2"><circle cx="42" cy="11" r="5" fill="#eaf4ff"/><circle cx="78" cy="2" r="5" fill="#eaf4ff"/><circle cx="122" cy="2" r="5" fill="#eaf4ff"/><circle cx="158" cy="11" r="5" fill="#eaf4ff"/>
      <circle cx="100" cy="37" r="7" fill="#d3202f"/><circle cx="74" cy="39" r="4.500" fill="#2fa56c"/><circle cx="126" cy="39" r="4.500" fill="#2fa56c"/></g></g>
      <path d="M52 168L30 164 38 178 28 190 58 188ZM148 168L170 164 162 178 172 190 142 188Z" fill="url(#red)"/><path d="M48 166Q100 184 152 166L148 186Q100 204 52 186Z" fill="url(#red)"/>
      <path d="M100 176l3.500 6.500 7 1-5 5 1 7-6.500-3-6.500 3 1-7-5-5 7-1z" fill="url(#gold)" stroke-width="1.800"/></g>`),

    shield_viking: duelShield(
      flip(`<g transform="rotate(38 94 114)" stroke="${INK}" stroke-width="3"><path d="M89 -14h10V240H89z" fill="url(#wood)"/><path d="M89 4Q66 -4 60 12 58 28 68 42 76 32 89 32Z" fill="url(#steel)"/><path d="M65 10q-3 12 4 24" fill="none" stroke="#fff" stroke-width="2"/></g>`),
      field('M94 14C146 14 174 56 174 114S146 214 94 214 14 172 14 114 42 14 94 14Z', 'url(#wood)',
        `<path d="M94 114V-10Q190 0 190 114ZM94 114V240Q-10 230 -10 114Z" fill="url(#red)"/><g stroke="${INK}" stroke-width="2" opacity=".55"><path d="M40 0v228M67 0v228M121 0v228M148 0v228"/></g><path d="M94 114V-10M94 114H190M94 114V240M94 114H-10" stroke="#f0dcae" stroke-width="4"/>`, 'iron', 11),
      [[94, 14], [150, 40], [174, 114], [150, 188], [94, 214], [38, 188], [14, 114], [38, 40]].map(([x, y]) => stud(x, y, 4)).join('')),
    shield_templar: duelShield(
      flip(`<g transform="translate(94 114) rotate(40) scale(.92 .98) translate(-100 -96)">${sword.replace('rotate(45 100 100)', '')}</g>`),
      field(HEATER, '#efe4cb', '<path d="M80 0h28l-5 86h90v30l-90-4 6 130H79l6-130-90 4V86h90z" fill="url(#red)" stroke="#560a14" stroke-width="2"/>', 'steel'),
      stud(14, 16, 5, 'steel') + stud(174, 16, 5, 'steel') + stud(94, 212, 5, 'steel')),
    shield_oak: duelShield(
      flip(`<g stroke="#0b2c16" stroke-width="2.500" fill="url(#green)"><path d="M20 40Q-4 36 2 14 14 12 20 22 22 4 38 4 40 20 30 32Z"/><path d="M10 96Q-6 88 2 70 16 74 16 90Z"/><path d="M16 150Q-4 150 2 130 18 130 22 146Z"/><path d="M44 196Q26 206 22 190 34 180 48 188Z"/></g>`),
      field(HEATER, 'url(#wood)', `<g fill="none" stroke="#472811" stroke-width="2.500"><path d="M36 0Q28 80 40 228M62 0Q70 90 60 228M128 0Q120 80 130 228M154 0Q162 90 150 228"/><path d="M44 60q8 12 0 26-8-12 0-26zM142 120q8 12 0 26-8-12 0-26z"/></g>
        <g transform="translate(94 190) scale(.850) translate(-94 -184)" stroke="${INK}" stroke-width="2.400"><path d="M94 206V176" stroke-width="7"/><path d="M94 206V176" stroke="#a9713c" stroke-width="3.500"/><circle cx="94" cy="170" r="14" fill="url(#green)"/><circle cx="80" cy="178" r="9" fill="url(#green)"/><circle cx="108" cy="178" r="9" fill="url(#green)"/></g>`, 'wood', 11),
      flip(`<path d="M16 20Q6 60 18 92 8 130 28 162 50 190 90 208" fill="none" stroke="#0b2c16" stroke-width="7"/><path d="M16 20Q6 60 18 92 8 130 28 162 50 190 90 208" fill="none" stroke="#5fb84e" stroke-width="3.500"/>
        <g stroke="#0b2c16" stroke-width="2" fill="url(#green)"><path d="M14 62q16-10 22 4-12 10-22-4zM18 118q16-8 20 6-12 9-20-6zM52 186q0-16 15-14 4 14-15 14z"/></g>`) + `<g stroke="${INK}" stroke-width="2"><circle cx="86" cy="24" r="5.500" fill="url(#red)"/><circle cx="102" cy="24" r="5.500" fill="url(#red)"/><circle cx="94" cy="32" r="5.500" fill="url(#red)"/></g>`),
    shield_frost: duelShield(
      flip(`<g fill="url(#ice)" stroke="#0e2849" stroke-width="2.800"><path d="M20 40L0 4 40 22ZM14 78L-1 58 22 52ZM14 130L0 112 20 104ZM52 20L58 0 74 24ZM30 170L8 178 22 148ZM58 196L44 218 70 206Z"/></g>`),
      field('M14 22L52 12 94 24 136 12 174 22 168 74 176 128 146 180 94 214 42 180 12 128 20 74Z', 'url(#blue)',
        `<g fill="none" stroke="#bfeaff" stroke-width="2" opacity=".75"><path d="M14 22L62 70 20 74M62 70L52 12M12 128L58 140 42 180M58 140L94 214M174 22L126 70 168 74M126 70L136 12M176 128L130 140 146 180M130 140L94 214"/></g><g fill="#dff6ff" opacity=".35"><path d="M14 22L62 70 52 12zM176 128L130 140 146 180z"/></g>`, 'ice', 8),
      `<g transform="translate(94 189) scale(.900)" stroke="#0e2849" stroke-width="7"><path d="M0-17V17M-15-8.500L15 8.500M-15 8.500L15-8.500"/></g><g transform="translate(94 189) scale(.900)" fill="none" stroke="#f2fcff" stroke-width="3"><path d="M0-17V17M-15-8.500L15 8.500M-15 8.500L15-8.500M-5-14l5 5 5-5M-5 14l5-5 5 5"/></g>`
        + flip('<g fill="url(#ice)" stroke="#0e2849" stroke-width="2.200"><path d="M42 182l6 20 8-12zM22 134l0 20 11-6z"/></g>')),
    shield_lava: duelShield(
      `<g stroke="${INK}" stroke-width="3">` + flip('<path d="M18 70Q-10 44 0 12 10 20 16 16 18 2 34-5 33 10 44 14 50 0 68-4 62 10 74 22L60 50Z" fill="url(#fire)"/><path d="M18 134Q-8 116-1 88 10 96 18 92ZM40 190Q6 186 3 154 18 160 28 156Z" fill="url(#fire)"/>') + '<path d="M76 30Q78 8 94-5 110 8 112 30Z" fill="url(#fire)"/></g>',
      field(HEATER, 'url(#rock)', `<g fill="none" stroke="#e0320c" stroke-width="8" opacity=".9"><path d="M10 40L44 58 34 92 56 116 30 150 58 176 50 210M178 40L146 62 158 96 134 118 160 146 132 176 140 212M94 228L88 196 100 176"/></g>
        <g fill="none" stroke="#ffd24a" stroke-width="3"><path d="M10 40L44 58 34 92 56 116 30 150 58 176 50 210M178 40L146 62 158 96 134 118 160 146 132 176 140 212M94 228L88 196 100 176M44 58L66 48M146 62L124 44M34 92L14 100M158 96L176 104"/></g>`, 'iron', 10),
      flip(`<path d="M8 66l14-6 2 16-14 2zM10 124l13-3 3 15-12 3z" fill="url(#lava)" stroke="${INK}" stroke-width="2.200"/>`) + `<path d="M94 172q3 7 8 12 5 6 2 12-4 6-10 6t-10-6q-3-7 3-12 1 4 4 4-1-9 3-16z" fill="url(#lava)" stroke="${INK}" stroke-width="2.600"/>`),
    shield_lion: duelShield(
      flip(`<g stroke="${INK}" stroke-width="3"><path d="M30 14Q20 0 2 4 10 14 4 26 18 22 24 34Z" fill="url(#gold)"/><path d="M4 178L-1 210 24 204 40 216 46 186Z" fill="url(#red)"/></g>`),
      field(HEATER, 'url(#red)', [[36, 52], [152, 52], [30, 96], [158, 96], [36, 140], [152, 140], [56, 172], [132, 172]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.72)">${lily}</g>`).join('')
        + '<path d="M94 0V40" stroke="#e3b233" stroke-width="3"/>', 'gold', 10),
      `<g transform="translate(94 191) scale(.720) translate(-94 -180)">${lionHead}</g>` + flip(jewel(14, 66, 6, '#2f7de0') + jewel(15, 124, 6, '#2fa56c')) + jewel(94, 20, 7, '#d3202f')),
    shield_dragon: duelShield(
      flip(`<path d="M30 74Q6 80-3 104-2 84-5 72 2 64-1 50-5 40-3 26 8 6 40-4 36 6 44 12 56 6 66 10 62 20 72 32Z" fill="url(#red)" stroke="${INK}" stroke-width="3"/><path d="M40-3Q22 18 24 66M40-3Q8 14 0 48M40-3Q56 10 60 26" fill="none" stroke="${INK}" stroke-width="2.200"/><path d="M58 192Q40 234 2 214-6 206 2 196 8 206 20 200 28 184 48 180Z" fill="url(#green)" stroke="${INK}" stroke-width="3"/>`),
      field(HEATER, '#14522b', Array.from({ length: 12 }, (_, y) => Array.from({ length: 9 }, (_, x) =>
        `<path d="M${x * 22 + (y % 2) * 11 - 4} ${y * 18 + 4}q0 20 11 24 11-4 11-24z" fill="url(#green)" stroke="#0b2c16" stroke-width="1.800"/>`).join('')).reverse().join(''), 'gold', 9),
      flip([[2, 96, -6], [0, 107, 2], [2, 118, 10]].map(([x, y, turn]) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0-5Q18-8 30 3 16 6 0 5-6 0 0-5Z" fill="#fff3cf" stroke="${INK}" stroke-width="2.200"/>`).join(''))
        + `<g transform="translate(94 190) scale(.780) translate(-94 -180)" stroke="${INK}" stroke-width="3"><path d="M80 168Q66 158 68 142 78 152 86 156ZM108 168Q122 158 120 142 110 152 102 156Z" fill="url(#gold)"/><path d="M94 154Q112 156 112 172 111 182 106 186 104 204 94 208 84 204 82 186 77 182 76 172 76 156 94 154Z" fill="url(#green)"/><path d="M80 172l11 5q-3 6-9 3zM108 172l-11 5q3 6 9 3z" fill="#ffe14a" stroke-width="2"/><path d="M89 198q5 4 10 0" fill="none" stroke-width="2"/></g>`),
    shield_royal: duelShield(
      flip(`<g stroke="${INK}" stroke-width="3"><path d="M18 150Q-2 160 2 186 14 182 20 194 28 206 52 206L60 180Z" fill="url(#gold)"/><path d="M20 30Q-2 26 1 52 10 48 12 60L24 70Z" fill="url(#gold)"/><path d="M12 84q-14 12 0 28zM12 116q-12 10 2 26z" fill="url(#gold)"/></g>`)
        + `<g stroke="${INK}" stroke-width="3"><path d="M56 34L48 2 72 14 94 -2 116 14 140 2 132 34Z" fill="url(#gold)"/></g>`,
      field(HEATER, 'url(#purple)', `<g fill="none" stroke="#e3b233" stroke-width="2" opacity=".6">${[-160, -120, -80, -40, 0, 40, 80, 120, 160, 200].map((x) => `<path d="M${x} 0l228 228M${x + 188} 0l-228 228"/>`).join('')}</g>`, 'gold', 13),
      flip(jewel(14, 48, 7, '#d3202f') + stud(14, 78, 4, 'steel') + jewel(14, 108, 7, '#2fa56c') + stud(18, 140, 4, 'steel') + jewel(38, 176, 7, '#2f7de0') + stud(48, 26, 4, 'steel'))
        + jewel(94, 20, 10, '#d3202f') + `<g transform="translate(94 186) scale(1.150)">${lily}</g>`),

    rank_1: medal('wood', 'stone', '<path d="M42 72h16l3 5H39z" fill="url(#iron)"/><path d="M44 48h12v24H44z" fill="#fff3cf"/><path d="M44 53q4 5 6 0t6 3" fill="none" stroke-width="1.800"/><path d="M50 26q8 9 5 15-2 4-5 4t-5-4q-3-6 5-15z" fill="url(#fire)"/>'),
    rank_2: medal('iron', 'wood', '<path d="M50 31q9 4 17 2 2 26-17 38-19-12-17-38 8 2 17-2z" fill="url(#steel)"/><path d="M50 33v36M35 46h30" stroke="#9c1626" stroke-width="5"/><path d="M50 31q9 4 17 2 2 26-17 38-19-12-17-38 8 2 17-2z" fill="none"/>'),
    rank_3: medal('bronze', 'red', '<path d="M34 72Q38 46 68 27 72 44 58 56 50 62 41 62Z" fill="#fff"/><path d="M33 74Q44 52 64 33M44 58l10-1M50 49l11-2" fill="none" stroke-width="2"/>'),
    rank_4: medal('bronze', 'blue', '<path d="M50 40q-9-7-21-5v29q12-2 21 5 9-7 21-5V35q-12-2-21 5z" fill="#fff3cf"/><path d="M50 40v29M34 43q6-1 11 2M34 50q6-1 11 2M34 57q6-1 11 2M66 43q-6-1-11 2M66 50q-6-1-11 2M66 57q-6-1-11 2" fill="none" stroke-width="2"/>', '', ribbon('blue').replace('M18 76Q50 90 82 76L79 91Q50 103 21 91Z', 'M18 78Q50 90 82 78L79 91Q50 102 21 91Z')),
    rank_5: medal('steel', 'green', '<path d="M50 32q-15 0-15 17 0 20 15 22 15-2 15-22 0-17-15-17z" fill="url(#wood)"/><path d="M35 44l-2-15 11 6h12l11-6-2 15z" fill="url(#wood)"/><circle cx="43" cy="45" r="7" fill="#fff3cf"/><circle cx="57" cy="45" r="7" fill="#fff3cf"/><circle cx="43.500" cy="45.500" r="2.800" fill="#1c0f08" stroke="none"/><circle cx="56.500" cy="45.500" r="2.800" fill="#1c0f08" stroke="none"/><path d="M47 50h6l-3 6z" fill="url(#gold)" stroke-width="1.800"/><path d="M42 61l3 3 3-3M52 61l3 3 3-3" fill="none" stroke-width="1.800"/>', leaves),
    rank_6: medal('gold', 'violet', '<path d="M34 30q-6 5 0 10h27v22q0 8 8 8 6-1 5-9h-6V36q0-6-7-6z" fill="#fff3cf"/><path d="M41 47h14M41 54h14M41 61h14" stroke-width="2.400" fill="none"/><path d="M61 40H36v24q0 6 6 6h27q-8 0-8-8z" fill="#fff3cf"/><path d="M42 48h13M42 55h13M42 62h13" fill="none" stroke-width="2.200"/>', leaves, ribbon('red')),
    rank_7: medal('gold', 'red', '<path d="M36 30h28M36 71h28" stroke-width="6"/><path d="M36 30h28M36 71h28" stroke="#f0cb58" stroke-width="2.500"/><path d="M39 33h22q0 11-8 17.500 8 7 8 17.500H39q0-10.500 8-17.500-8-6.500-8-17.500z" fill="#e8f3fa"/><path d="M42 40h16q-2 5-8 9-6-4-8-9zM41.500 66q1-6 8.500-9 7.500 3 8.500 9z" fill="#e0a52c" stroke="none"/>', leaves, both(starlet(9, 30, 1.7)) + ribbon('violet')),
    rank_8: medal('gold', 'blue', '<path d="M50 32l5.200 11.500 12.600 1.300-9.400 8.500 2.700 12.400L50 59.400l-11.100 6.300 2.700-12.400-9.400-8.500 12.600-1.300z" fill="url(#gold)"/><path d="M50 32v27.400M55.200 43.500L50 52M67.800 44.800L50 52M44.800 43.500L50 52M32.200 44.800L50 52" fill="none" stroke-width="1.400" opacity=".6"/>', leaves, smallCrown + ribbon('red')),
    rank_9: medal('gold', 'night', '<path d="M28 51q22-25 44 0-22 25-44 0z" fill="#fff"/><circle cx="50" cy="50.500" r="10.500" fill="url(#violet)"/><circle cx="50" cy="50.500" r="4.500" fill="#1c0f08"/><circle cx="53.500" cy="47" r="2.400" fill="#fff" stroke="none"/>' + starlet(50, 32, 1) + starlet(36, 68, .8) + starlet(64, 68, .8), feathers('blue'), smallCrown + ribbon('violet')),
    rank_10: medal('gold', 'fire', '<path d="M34 42Q24 34 27 25 34 33 41 36ZM66 42Q76 34 73 25 66 33 59 36Z" fill="url(#gold)"/><path d="M50 30Q68 31 67 47 66 54 62 58 61 71 50 72 39 71 38 58 34 54 33 47 32 31 50 30Z" fill="url(#red)"/><path d="M37 45l10 5q-3 6-8 3zM63 45l-10 5q3 6 8 3z" fill="#ffe14a" stroke-width="1.800"/><path d="M42 65q8 4 16 0" fill="none" stroke-width="2"/><circle cx="46" cy="60" r="1.500" fill="#1c0f08" stroke="none"/><circle cx="54" cy="60" r="1.500" fill="#1c0f08" stroke="none"/><path d="M50 33v10M45.500 36v4M54.500 36v4" fill="none" stroke-width="1.800"/>', Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 50 50)" d="M44 18L50 3l6 15z" fill="url(#gold)" stroke-width="2"/>`).join('') + feathers('fire'), smallCrown + ribbon('red')),

    avatar_knight: portrait('blue', `${body('url(#steel)')}<path d="M50 20Q46 4 66 4 86 8 84 30 74 16 54 20Z" fill="url(#red)"/>
      <path d="M26 52Q24 18 50 16 76 18 74 52L70 74Q60 82 50 84 40 82 30 74Z" fill="url(#steel)"/><path d="M27 42L50 50 73 42V52L50 60 27 52Z" fill="${INK}"/>
      <path d="M50 16V84" /><path d="M38 64v9M43 66v10M57 66v10M62 64v9" stroke-width="3"/><path d="M12 92q10-12 22-12M88 92Q78 80 66 80" fill="none"/>`),
    avatar_king: portrait('red', `${body('#7b1fa2')}<path d="M18 84q32 16 64 0l4 12q-36 14-72 0z" fill="#fff"/><path d="M30 92v4M44 95v4M58 95v4M71 92v4" />${face()}
      <path d="M31 50Q30 88 50 92 70 88 69 50 62 60 50 58 38 60 31 50Z" fill="#e9e4da"/><path d="M42 66q8 5 16 0" fill="none"/>${eyes()}<path d="M36 42l9 2M64 42l-9 2" stroke="#e9e4da" stroke-width="4"/>
      <path d="M28 34L24 10 38 20 50 6 62 20 76 10 72 34Q50 28 28 34Z" fill="url(#gold)"/><circle cx="50" cy="24" r="4" fill="#d3202f" stroke-width="1.500"/>`),
    avatar_queen: portrait('green', `<path d="M26 40Q24 14 50 14 76 14 74 40L82 88H18Z" fill="#7a3516"/>${body('url(#blue)')}<path d="M36 72q14 14 28 0" fill="none" stroke="#e3b233" stroke-width="4"/><circle cx="50" cy="81" r="4" fill="#d3202f" stroke-width="1.500"/>${face('#f6cfa4')}
      <path d="M31 46Q34 26 50 27 66 26 69 46 60 34 50 34 40 34 31 46Z" fill="#7a3516"/>${eyes()}<path d="M44 62q6 5 12 0-6-3-12 0z" fill="#c3202f" stroke-width="1.500"/><g fill="#e8806f" stroke="none" opacity=".6"><circle cx="37" cy="56" r="4"/><circle cx="63" cy="56" r="4"/></g>
      <path d="M32 26L30 10 41 17 50 5 59 17 70 10 68 26Q50 20 32 26Z" fill="url(#gold)"/><circle cx="50" cy="16" r="3" fill="#2f7de0" stroke-width="1.500"/>`),
    avatar_wizard: portrait('iron', `${body('#3b2a8c')}${face()}<path d="M31 52Q28 92 50 100 72 92 69 52 62 62 50 59 38 62 31 52Z" fill="#f2f2f2"/><path d="M42 74q2 12 8 18M58 74q-2 12-8 18" fill="none" stroke="#b9b9c4"/>${eyes()}<path d="M35 42l10 2M65 42l-10 2" stroke="#f2f2f2" stroke-width="4"/>
      <path d="M18 40Q50 26 82 40L78 32Q66 28 64 22 60 6 40 2 48 10 38 24 34 30 22 32Z" fill="#4b36b5"/><path d="M50 12l1.800 3.600 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z" fill="#ffd84a" stroke-width="1"/>`),
    avatar_archer: portrait('wood', `<path d="M80 6Q100 50 80 98" fill="none" stroke="#a9713c" stroke-width="5"/><path d="M80 6V98" stroke="#eee" stroke-width="1.500"/><path d="M10 104Q12 70 34 66H66Q88 70 90 104Z" fill="url(#green)"/>
      <path d="M50 8Q20 14 22 52L28 80Q50 96 72 80L78 52Q80 14 50 8Z" fill="url(#green)"/>${face('#d79a68')}<path d="M32 44Q34 24 50 24 66 24 68 44 60 34 50 36 40 34 32 44Z" fill="#3a2010"/>${eyes()}<path d="M44 64h12" /><path d="M34 74L50 84 66 74" fill="none"/><circle cx="50" cy="84" r="4" fill="url(#gold)" stroke-width="1.500"/>`),
    avatar_viking: portrait('steel', `${body('url(#wood)')}<path d="M14 88q36-26 72 0l-4 10q-32-18-64 0z" fill="#8c6a48"/>${face()}<path d="M30 50Q28 90 50 96 72 90 70 50 62 62 50 58 38 62 30 50Z" fill="#c8541b"/><path d="M42 68q8 5 16 0" fill="none"/><path d="M45 78v12M55 78v12" stroke="#7d2f0a"/>${eyes()}
      <path d="M28 30Q8 30 6 6 14 20 32 20ZM72 30Q92 30 94 6 86 20 68 20Z" fill="#f3e6c4"/><path d="M28 42Q26 14 50 12 74 14 72 42 50 34 28 42Z" fill="url(#iron)"/><path d="M28 42Q50 34 72 42V35Q50 27 28 35Z" fill="url(#gold)"/><path d="M47 34h6v20l-3 3-3-3z" fill="url(#gold)"/>`),
    avatar_dragon: portrait('fire', `<path d="M24 104Q18 74 34 60H66Q82 74 76 104Z" fill="url(#green)"/><path d="M38 104Q34 82 42 72H58Q66 82 62 104Z" fill="#f1e08c"/><path d="M39 84h22M37 94h26" />
      <path d="M30 34Q14 24 16 4 28 18 40 22ZM70 34Q86 24 84 4 72 18 60 22Z" fill="url(#gold)"/><path d="M24 46L8 40 22 58ZM76 46L92 40 78 58Z" fill="#2f8f3f"/>
      <path d="M50 18Q76 20 76 44 74 56 68 62 66 80 50 80 34 80 32 62 26 56 24 44 24 20 50 18Z" fill="url(#green)"/><path d="M30 42l16 6q-4 8-12 5zM70 42l-16 6q4 8 12 5z" fill="#ffe14a"/><path d="M39 45v7M61 45v7" stroke-width="3"/>
      <circle cx="44" cy="65" r="2" fill="${INK}"/><circle cx="56" cy="65" r="2" fill="${INK}"/><path d="M36 71Q50 77 64 71" fill="none"/><path d="M40 73l2 6 3-5zM60 73l-2 6-3-5z" fill="#fff" stroke-width="1.500"/><path d="M50 22v14M44 26v6M56 26v6" />`),
    // Guardianes de «Mi reino»
    guard_soldier: portrait('wood', `<path d="M84 8L90 22 84 32 78 22Z" fill="url(#steel)"/><path d="M84 32V104" stroke="#6d421e" stroke-width="6"/><path d="M84 32V104" stroke="#a9713c" stroke-width="2.500"/><path d="M12 104Q14 76 36 70H64Q86 76 88 104Z" fill="#7d6a4a"/><path d="M30 104Q30 84 42 72H58Q70 84 70 104Z" fill="#9c1626"/><path d="M28 40Q26 74 50 78 74 74 72 40Z" fill="#8b8f94"/>${face()}${eyes()}<path d="M43 64q7 3 14 0" fill="none"/>
      <path d="M12 42Q24 34 30 32 32 12 50 12 68 12 70 32 76 34 88 42 70 48 50 48 30 48 12 42Z" fill="url(#steel)"/><path d="M30 32q20 8 40 0" fill="none"/><path d="M50 12v23" fill="none" stroke-width="2"/>`),
    guard_knight: portrait('red', `<path d="M6 104Q8 72 34 68H66Q92 72 94 104Z" fill="url(#iron)"/><path d="M8 86Q10 70 32 68L36 84 18 92ZM92 86Q90 70 68 68L64 84 82 92Z" fill="url(#gold)"/><path d="M50 18Q36-2 62 2 88 6 90 40 78 22 60 20Z" fill="#6a2fb0"/>
      <path d="M26 22Q50 12 74 22L76 62 62 80 50 86 38 80 24 62Z" fill="url(#steel)"/><path d="M45 15h10v24h20v9H55v36l-5 3-5-3V48H25v-9h20Z" fill="url(#gold)"/><path d="M29 41h15v6H30ZM71 41H56v6h14Z" fill="${INK}"/><path d="M32 56v10M37 58v12M63 58v12M68 56v10" stroke-width="3"/>
      <path d="M10 74h22v12q-2 14-11 18-9-4-11-18Z" fill="url(#blue)"/><path d="M21 76v24M12 85h18" stroke="#f0cb58" stroke-width="3"/>`),
    guard_sorceress: portrait('green', `<path d="M18 104V28" stroke="#6d421e" stroke-width="6"/><path d="M8 24Q8 8 18 4 28 8 28 24 24 32 18 32 12 32 8 24Z" fill="none" stroke="#a9713c" stroke-width="4"/><path d="M18 8l6 9-6 11-6-11Z" fill="#7dffb0"/><circle cx="18" cy="17" r="15" fill="#7dffb0" stroke="none" opacity=".28"/>
      <path d="M22 104Q18 78 34 68 22 48 28 28 36 6 56 6 78 10 78 36 80 54 68 68 90 78 92 104Z" fill="#3b1d63"/><path d="M34 34Q38 16 54 16 70 18 70 38 70 58 62 70 54 78 46 70 34 58 34 34Z" fill="#160a28"/><path d="M39 38Q42 26 53 26 65 27 65 40 64 58 53 66 41 58 39 38Z" fill="#d9b8a0"/>
      <path d="M36 44Q38 22 54 22 68 24 69 44 60 32 53 31 44 32 36 44Z" fill="#d8d2e6"/><path d="M41 44l9 3q-3 5-8 2ZM64 44l-9 3q3 5 8 2Z" fill="#7dffb0" stroke-width="1.500"/><path d="M47 58q6 4 12-1" fill="none" stroke="#7a1f4a" stroke-width="3"/><path d="M34 68Q52 88 68 68" fill="none" stroke="#e3b233" stroke-width="4"/><path d="M52 76l5 6-5 7-5-7Z" fill="#d3202f" stroke-width="1.500"/><path d="M30 26Q38 8 56 8" fill="none" stroke="#7d5bb8" stroke-width="2.500"/>`),
    guard_griffin: portrait('blue', `<path d="M58 104Q100 96 98 30 90 44 86 40 88 24 80 14 76 32 70 32 70 20 62 14 60 40 54 60Z" fill="#a9713c"/><path d="M66 78Q88 70 92 48M64 64Q80 58 82 40M62 52Q70 46 71 36" fill="none" stroke-width="2"/>
      <path d="M12 104Q12 82 24 66 18 40 40 28L36 10 48 20 56 8 62 24Q74 36 72 56 76 84 80 104Z" fill="#f3ead6"/><path d="M24 104q4-12 10-8 4-12 12-6 6-10 13-2 8-6 14 16" fill="#c9854a"/><path d="M30 78l6 6 5-8 7 8 6-9 6 7" fill="none" stroke-width="2"/>
      <path d="M44 40Q22 34 8 50 2 60 8 74 14 62 26 62 40 64 48 54Z" fill="url(#gold)"/><path d="M12 58q12-2 24-1" fill="none" stroke-width="2"/><circle cx="19" cy="50" r="2" fill="${INK}" stroke="none"/><path d="M42 40Q52 34 60 42 54 50 44 48Z" fill="#ffd23e"/><circle cx="51" cy="43" r="3.200" fill="${INK}" stroke="none"/><path d="M36 38Q48 28 62 36" fill="none" stroke-width="4"/>`),
    guard_dragon: portrait('fire', `<path d="M50 104Q100 104 98 52 90 62 84 56 90 34 78 18 76 36 68 40Z" fill="#3a0b12"/><path d="M62 104Q92 84 86 58M60 88Q76 70 70 42" fill="none" stroke="#7d1a26" stroke-width="2.500"/>
      <path d="M22 104Q28 84 44 74 34 58 40 44L74 40Q92 60 84 104Z" fill="#5a0f19"/><path d="M28 104Q34 90 48 82 56 90 54 104Z" fill="#e8a13a"/><path d="M34 94h18M39 87h14" stroke-width="2"/>
      <path d="M52 30Q52 8 74 0 68 14 72 32ZM68 36Q76 20 96 18 86 28 84 44Z" fill="url(#gold)"/><path d="M80 48l12 2-10 8 8 6-12 2Z" fill="#7d1a26"/>
      <path d="M76 36Q62 22 46 28 28 32 8 44 4 50 8 55L30 58 10 66Q12 76 26 78 48 82 64 74 82 64 76 36Z" fill="#8f1b28"/><path d="M8 55L30 58 40 56 30 64 10 66Q18 60 8 55Z" fill="#ffb02e" stroke-width="2"/><path d="M12 55l3 7 4-6 3 6 4-6M14 66l3-5 4 4 3-5 4 3" fill="#fff" stroke-width="1.500"/>
      <path d="M46 40Q56 34 66 42 58 50 47 47Z" fill="#ffe14a"/><path d="M57 38v9" stroke-width="3.500"/><path d="M42 38Q54 28 70 38" fill="none" stroke-width="4"/><circle cx="14" cy="47" r="2.200" fill="${INK}" stroke="none"/><path d="M12 42Q6 34 12 26 14 34 18 32 16 22 24 16 24 28 30 30" fill="none" stroke="#fff0b0" stroke-width="2.500"/>`),
    wall: portrait('blue', `<path d="M4 100V44h10v8h9v-8h11v8h9v-8h14v8h9v-8h11v8h9v-8h10v56Z" fill="url(#stone)"/><path d="M4 66h92M4 82h92M20 66v16M44 66v16M68 66v16M32 82v18M56 82v18M80 82v18M32 52v14M66 52v14" fill="none" stroke-width="2"/><path d="M50 14l16 5q0 20-16 28-16-8-16-28Z" fill="url(#red)"/><path d="M50 14v33M35 27h30" stroke="#f0cb58" stroke-width="3"/>`),
    village: portrait('green', `<path d="M-2 104V78q26-12 52-8t52-4v38Z" fill="#7a9a4a"/><path d="M58 74V52h28v22Z" fill="#f1e2b6"/><path d="M52 54L72 34 92 54Z" fill="#a4532c"/><path d="M68 74V62h8v12Z" fill="#5d3216"/><path d="M12 86V56h36v30Z" fill="#fbf1d5"/><path d="M4 58L30 30 56 58Z" fill="#c0622f"/><path d="M25 86V70h11v16Z" fill="#5d3216"/><path d="M16 62h7v7h-7ZM39 62h6v7h-6Z" fill="#7fb4d6" stroke-width="2"/><path d="M42 40V28h7v19" fill="#8c8272"/>`),
    avatar_jester: portrait('gold', `<path d="M8 104Q10 76 36 72H50V104Z" fill="url(#red)"/><path d="M92 104Q90 76 64 72H50V104Z" fill="url(#blue)"/><path d="M26 74l10 12 14-10 14 10 10-12-12-6H38Z" fill="#ffd84a"/>${face('#f6dcc0')}
      <path d="M50 36Q30 34 28 46 24 26 8 34 10 8 50 14Z" fill="url(#red)"/><path d="M50 36Q70 34 72 46 76 26 92 34 90 8 50 14Z" fill="url(#blue)"/><g fill="url(#gold)"><circle cx="8" cy="38" r="5"/><circle cx="92" cy="38" r="5"/><circle cx="50" cy="36" r="4"/></g>
      ${eyes(50)}<path d="M42 43v14M58 43v14" stroke="#c3202f" stroke-width="1.500"/><path d="M38 60q12 14 24 0-12 5-24 0z" fill="#c3202f"/><circle cx="50" cy="56" r="3.500" fill="#e2434f" stroke-width="1.500"/>`)
  };
})();

/** Dibujo listo para usar como imagen; '' si no existe. */
function artUrl(id) {
  return Object.hasOwn(ART, id) ? 'data:image/svg+xml,' + encodeURIComponent(ART[id]) : '';
}
