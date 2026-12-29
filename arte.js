/** Ilustraciones de «Mi reino», sin fondo: guardianes, 'castle', 'village', 'wall' y 'house'. Si cambian, hay que subir ?v= (los dispositivos las guardan). */
function figureUrl(name) {
  return `reino/${name}.webp?v=${/^(dragon|castle|wall|village|house|hamlet|town|ruin)/.test(name) ? 2 : 1}`;
}

/** Piezas del mapa de «Conquista», en mapa/: castillos (`castillo_<señor>_<torres>`), banderas, paisaje, suelo y mar. */
function mapUrl(name) {
  return `mapa/${name}.webp?v=${/^(fiesta|dragon_vuelo|castillo|ruinas)/.test(name) ? 2 : 1}`;
}

/** Ilustraciones de la tienda y medallas de los rangos, en tienda/. Marcos: 1,7 veces el tamaño del retrato, que se ve por el hueco central (`.border`). Escudos: 400×480, con el centro oscuro porque encima van la foto y el nombre. */
const SHOP_ART = new Set(Object.entries({
  avatar: 'knight king queen wizard archer viking dragon jester',
  emote: 'laugh cry angry well king queen jester wizard knight snail viking dragon',
  effect: 'coins fireworks dragon storm banners runes',
  frame: 'shield swords castle cannons dragon crown',
  power: 'time half chance hint letter answer rush pack spy wings topic fort double saver rename kingdom_name',
  rank: '1 2 3 4 5 6 7 8 9 10',
  scroll: 'shield seer fortune flame time silver gold',
  shield: 'viking templar oak frost lava lion dragon royal',
  theme: 'papyrus wood night gold elf ice arcane joust lava'
}).flatMap(([kind, names]) => names.split(' ').map((name) => kind + '_' + name)));

/** Dibujo listo para usar como imagen; '' si no existe. */
function artUrl(id) {
  if (SHOP_ART.has(id)) return `tienda/${id}.webp?v=${id.startsWith('effect_') ? 7 : 6}`; // si cambian, hay que subir ?v=
  return String(id).startsWith('guard_') ? figureUrl(id.slice(6) + '-cara') : ''; // cara de un guardián
}
