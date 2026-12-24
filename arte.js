/* Dibujos de la tienda: marcos y retratos medievales, en SVG.
   Marcos: lienzo de 200×200; la foto se ve por el hueco central (radio 53).
   Retratos: lienzo de 100×100 que se recorta en círculo. */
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

  return {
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
    avatar_jester: portrait('gold', `<path d="M8 104Q10 76 36 72H50V104Z" fill="url(#red)"/><path d="M92 104Q90 76 64 72H50V104Z" fill="url(#blue)"/><path d="M26 74l10 12 14-10 14 10 10-12-12-6H38Z" fill="#ffd84a"/>${face('#f6dcc0')}
      <path d="M50 36Q30 34 28 46 24 26 8 34 10 8 50 14Z" fill="url(#red)"/><path d="M50 36Q70 34 72 46 76 26 92 34 90 8 50 14Z" fill="url(#blue)"/><g fill="url(#gold)"><circle cx="8" cy="38" r="5"/><circle cx="92" cy="38" r="5"/><circle cx="50" cy="36" r="4"/></g>
      ${eyes(50)}<path d="M42 43v14M58 43v14" stroke="#c3202f" stroke-width="1.500"/><path d="M38 60q12 14 24 0-12 5-24 0z" fill="#c3202f"/><circle cx="50" cy="56" r="3.500" fill="#e2434f" stroke-width="1.500"/>`)
  };
})();

/** Dibujo listo para usar como imagen; '' si no existe. */
function artUrl(id) {
  return Object.hasOwn(ART, id) ? 'data:image/svg+xml,' + encodeURIComponent(ART[id]) : '';
}
