/* =========================================================
   ParchmentBlitz · La Campaña de Conquista
   Doce islas en tres mares, cada una con su señor, tres estrellas y un
   cofre. Las reglas están en el servidor (private.isles, en
   supabase/schema.sql); la partida es la de conquista.js, con el mapa
   que se prepara aquí (isleBoard).
   ========================================================= */
const CAMPAIGN_TEXT = {
  es: {
    campaign: 'La Campaña',
    campHint: '12 islas y sus señores, solo o con amigos',
    campNow: 'Te espera: {name}',
    campAll: '¡Archipiélago conquistado!',
    campLoading: 'Izando las velas…',
    campError: 'No se pudo cargar la Campaña. Revisa tu conexión.',
    campBack: 'Volver a Conquista',
    campMap: 'Mapa de las islas',
    campIsle: 'Isla {n}',
    campLocked: 'Primero conquista la isla {n}',
    campSoon: 'Más mares por descubrir…',
    campPlay: 'Zarpar solo',
    campCrew: 'Con amigos',
    campRoomHelp: 'Hasta 3 aliados en el mismo bando: se turnan para atacar y cuenta su mejor respuesta. Cada uno gana sus estrellas y premios.',
    campInvite: '¡{name} te invita a conquistar la {isle}!',
    campInviteText: '⛵ {name} te invita a conquistar la {isle} en ParchmentBlitz, en el mismo bando. Código: {code}',
    campIdle: 'Sin aciertos no hay premio esta vez',
    campAgain: 'Otra vez',
    campNext: 'Siguiente isla',
    campFacts: '{n} turnos · {theme}',
    campWin: 'Conquista la isla',
    campClean: 'Que no te quiten ningún territorio ni torre',
    campGoals: { lands: 'Termina con {n} territorios', mine: 'Termina con la Mina', port: 'Termina con el Puerto', tower: 'Termina con la Torre', hits: 'Acierta {n} preguntas', bare: 'No uses comodines', siege: 'Derriba una torre de un castillo enemigo' },
    campSpots: { mine: 'La Mina: 3 de plata por turno', port: 'El Puerto: ataca cualquier costa', tower: 'La Torre: aguanta un ataque más' },
    campChest: 'Cofre de 3 estrellas',
    campSeas: ['Mar de la Bruma', 'Mar de los Hielos', 'Mar del Dragón'],
    campNames: ['Isla del Alba', 'Isla de la Risa', 'Isla del Laúd', 'Isla del Crisol', 'Isla del Tótem', 'Isla del Arco', 'Isla del Colmillo', 'Isla del Drakkar', 'Isla del Yelmo', 'Isla de las Runas', 'Isla del Grifo', 'Isla del Trono'],
    campSays: '{who}: «{text}»',
    campTaunts: ['¿Un recién llegado? Mi castillo no caerá hoy.', '¡Ja, ja! A ver quién ríe el último.', 'Compondré una canción sobre tu derrota.', 'Mezclaré tu bandera con mis pociones.', 'Los espíritus del hielo están conmigo.', 'Te vi venir desde el horizonte.', 'La manada nunca abandona su tierra.', '¡Por el hacha y por el mar!', 'Juré defender esta isla, y cumplo.', 'Ya leí en las runas cómo termina esto.', 'Desde el cielo veo cada paso que das.', 'Nadie se ha sentado en mi trono. Nadie.'],
    campLandsMore: ['Valdeoro', 'Monte Lobo', 'Piedraluna', 'Fuente Clara', 'El Robledal', 'Brezal Rojo', 'Nido Alto', 'Pinar Frío', 'Los Molinos', 'Laguna Honda', 'Cala Perla', 'Peñablanca', 'Valle Hondo', 'Campo Rubio', 'Roca Negra', 'Val Ceniza', 'Risco Frío', 'Soto Viejo', 'Viña Alta', 'Punta Sal', 'Prado Verde', 'Agua Mansa', 'Monte Fuego', 'La Garra'],
    campSpotLands: { mine: 'La Mina', port: 'El Puerto', tower: 'La Torre' },
    campSeaChest: 'Cofre del mar',
    campSeaText: 'Se abre con las 3 estrellas de sus 4 islas. Llevas {have} de {total}.',
    campAllChest: 'Gran cofre de la Campaña',
    campAllText: 'Se abre con las 36 estrellas de los tres mares. Llevas {have}.',
    campOpened: 'Ya lo abriste.',
    campTitle: 'Título: {title}',
    campWon: '¡{name} es tuya!',
    campLost: '{name} defiende su isla',
    campChestWon: '¡Se abrió el cofre de la isla!',
    campNew: 'Se abre {name}',
    campSeaWon: '¡Se abrió el cofre del {sea}!',
    campAllWon: '¡Las 36 estrellas! Ganas el título «{title}»',
    campMinedAll: 'La Mina te dio {n} de plata',
    campMined: 'La Mina te da {n} de plata',
    campLeave: 'Si sales ahora, pierdes la batalla y no ganas nada. ¿Salir?',
    tutCamp1: 'Doce islas repartidas en tres mares. En cada una manda un señor: vence al de una isla y podrás navegar hasta la siguiente.',
    tutCamp2: 'Se juega como en Conquista, pero con menos turnos. Cada isla tiene tres estrellas: ganarla, que no te quiten nada y un reto propio.',
    tutCamp3: 'Verás tierras especiales: la Mina da plata a quien la tiene, el Puerto ataca cualquier costa y la Torre aguanta un ataque más.',
    tutCamp4: 'Con las tres estrellas se abre el cofre de la isla. Con todas las de un mar, el de su cartel. ¡Buen viento!',
    tutCamp5: 'A cada isla puedes zarpar solo o con amigos: hasta tres en el mismo bando. Se turnan para atacar, cuenta su mejor respuesta y cada uno gana sus estrellas.',
    tutRealmCamp: '¡Nuevo! La Campaña: doce islas, cada una con su señor, sus estrellas y su cofre. Se juega en solitario o con amigos en tu mismo bando.'
  },
  en: {
    campaign: 'The Campaign',
    campHint: '12 islands and their lords, solo or with friends',
    campNow: 'Waiting for you: {name}',
    campAll: 'Archipelago conquered!',
    campLoading: 'Hoisting the sails…',
    campError: 'The Campaign could not be loaded. Check your connection.',
    campBack: 'Back to Conquest',
    campMap: 'Map of the islands',
    campIsle: 'Island {n}',
    campLocked: 'Conquer island {n} first',
    campSoon: 'More seas to discover…',
    campPlay: 'Sail solo',
    campCrew: 'With friends',
    campRoomHelp: 'Up to 3 allies on the same side: you take turns to attack and your best answer counts. Each one wins their own stars and prizes.',
    campInvite: '{name} invites you to conquer {isle}!',
    campInviteText: '⛵ {name} invites you to conquer {isle} in ParchmentBlitz, on the same side. Code: {code}',
    campIdle: 'No right answers, no prize this time',
    campAgain: 'Play again',
    campNext: 'Next island',
    campFacts: '{n} turns · {theme}',
    campWin: 'Conquer the island',
    campClean: 'Do not lose any territory or tower',
    campGoals: { lands: 'Finish with {n} territories', mine: 'Finish holding the Mine', port: 'Finish holding the Port', tower: 'Finish holding the Tower', hits: 'Get {n} questions right', bare: 'Use no power-ups', siege: 'Bring down a tower of an enemy castle' },
    campSpots: { mine: 'The Mine: 3 silver per turn', port: 'The Port: attacks any coast', tower: 'The Tower: withstands one more attack' },
    campChest: '3-star chest',
    campSeas: ['Sea of Mist', 'Sea of Ice', 'Dragon Sea'],
    campNames: ['Dawn Island', 'Laughter Island', 'Lute Island', 'Crucible Island', 'Totem Island', 'Bow Island', 'Fang Island', 'Longship Island', 'Helm Island', 'Rune Island', 'Griffin Island', 'Throne Island'],
    campSays: '{who}: “{text}”',
    campTaunts: ['A newcomer? My castle will not fall today.', 'Ha, ha! Let us see who laughs last.', 'I will write a song about your defeat.', 'I will mix your flag into my potions.', 'The spirits of the ice are with me.', 'I saw you coming from the horizon.', 'The herd never leaves its land.', 'By the axe and by the sea!', 'I swore to defend this island, and I will.', 'I have read in the runes how this ends.', 'From the sky I see every step you take.', 'Nobody has ever sat on my throne. Nobody.'],
    campLandsMore: ['Goldenvale', 'Wolfmount', 'Moonstone', 'Clearspring', 'Oakwood', 'Redheath', 'High Nest', 'Coldpine', 'Millfield', 'Deepmere', 'Pearl Cove', 'Whitecrag', 'Deepdale', 'Fairfield', 'Blackrock', 'Ashvale', 'Coldcliff', 'Oldgrove', 'Highvine', 'Salt Point', 'Green Mead', 'Stillwater', 'Firemount', 'The Claw'],
    campSpotLands: { mine: 'The Mine', port: 'The Port', tower: 'The Tower' },
    campSeaChest: 'Chest of the sea',
    campSeaText: 'Opens with all 3 stars of its 4 islands. You have {have} of {total}.',
    campAllChest: 'Great Campaign chest',
    campAllText: 'Opens with all 36 stars of the three seas. You have {have}.',
    campOpened: 'You already opened it.',
    campTitle: 'Title: {title}',
    campWon: '{name} is yours!',
    campLost: '{name} defends the island',
    campChestWon: 'The chest of the island is open!',
    campNew: '{name} is open',
    campSeaWon: 'The chest of the {sea} is open!',
    campAllWon: 'All 36 stars! You win the title “{title}”',
    campMinedAll: 'The Mine gave you {n} silver',
    campMined: 'The Mine gives you {n} silver',
    campLeave: 'If you leave now, you lose the battle and earn nothing. Leave?',
    tutCamp1: 'Twelve islands across three seas. A lord rules each one: beat the lord of an island and you can sail on to the next.',
    tutCamp2: 'It plays like Conquest, but with fewer turns. Each island has three stars: winning it, losing nothing and a challenge of its own.',
    tutCamp3: 'You will find special lands: the Mine gives silver to whoever holds it, the Port attacks any coast and the Tower withstands one more attack.',
    tutCamp4: 'All three stars open the chest of the island. All the stars of a sea open the one on its sign. Fair winds!',
    tutCamp5: 'You can sail to each island solo or with friends: up to three on the same side. You take turns to attack, your best answer counts and each one wins their own stars.',
    tutRealmCamp: 'New! The Campaign: twelve islands, each with its lord, its stars and its chest. Play it solo or with friends on your own side.'
  }
};

/* ---------- El mapa de cada isla ---------- */
/** Paisaje de los nombres de tierra: el dibujo principal y el pequeño. Primero los doce de Conquista (TEXT.lands) y después los de aquí (campLandsMore). */
const ISLE_SCENES = [
  ['monte', 'monte'], ['pinos', 'pinos'], ['faro', 'rocas'], ['rocas', 'monte'], ['parras', 'parras'], ['muelle', 'pinos'], ['monte', 'rocas'], ['cuervos', 'rocas'], ['arbol', 'rocas'], ['molino', 'trigo'], ['lago', 'pinos'], ['colina', 'trigo'],
  ['molino', 'trigo'], ['monte', 'pinos'], ['rocas', 'rocas'], ['lago', 'arbol'], ['pinos', 'pinos'], ['colina', 'pinos'], ['monte', 'cuervos'], ['pinos', 'monte'], ['molino', 'trigo'], ['lago', 'rocas'], ['faro', 'rocas'], ['monte', 'rocas'],
  ['colina', 'pinos'], ['trigo', 'trigo'], ['rocas', 'cuervos'], ['arbol', 'rocas'], ['monte', 'rocas'], ['pinos', 'arbol'], ['parras', 'colina'], ['faro', 'cuervos'], ['colina', 'trigo'], ['lago', 'pinos'], ['monte', 'rocas'], ['cuervos', 'monte']
];
const SCENE_WIDTH = { monte: 50, pinos: 44, faro: 48, rocas: 46, parras: 56, muelle: 56, cuervos: 40, arbol: 42, molino: 40, trigo: 36, lago: 60, colina: 50 };
const SPOT_ART = { mine: ['mina', 62], port: ['muelle', 66], tower: ['reino/tower.webp?v=1', 70] };

/** Cada isla: su clima, si va reflejada (para que no se repitan las formas), el nombre de sus tierras corrientes, por orden, lo que se ve
    con el mapa apaisado (así las placas de los jugadores no tapan ninguna tierra), sus barcos y, si no es la de siempre, la esquina de tu placa. */
const ISLES = [
  { names: [2, 10, 3, 4, 9], wide: [-31, 23, 640, 556], boats: [[-25, 85, 58], [527, 85, 44]] },
  { flip: true, names: [11, 7, 12, 1, 16], wide: [33, 47, 647, 551], boats: [[55, 589, 58], [619, 589, 44]] },
  { names: [8, 25, 22, 15, 0, 14], wide: [34, -5, 933, 450], boats: [[64, 57, 58], [928, 57, 44]] },
  { flip: true, names: [32, 24, 20, 30, 29, 31], wide: [54, 155, 912, 443], boats: [[84, 217, 58], [924, 529, 44]] },
  { climate: 'snow', names: [19, 28, 23, 21, 13, 18], wide: [34, -5, 933, 499], boats: [[628, 477, 58], [928, 57, 44]], corner: 'tl' },
  { climate: 'snow', flip: true, names: [3, 16, 31, 33, 14, 1], wide: [33, 47, 899, 551], boats: [[63, 109, 58], [567, 109, 44]] },
  { climate: 'snow', names: [23, 19, 21, 28, 8, 13], wide: [34, 23, 933, 515], boats: [[64, 121, 58], [928, 85, 44]] },
  { climate: 'snow', flip: true, names: [0, 14, 22, 18, 29, 19, 10], wide: [117, -5, 849, 603], boats: [[147, 417, 58], [867, 585, 44]] },
  { climate: 'sand', names: [17, 12, 2, 26, 15, 7, 25, 11], wide: [34, -5, 889, 603], boats: [[64, 93, 58], [844, 417, 44]] },
  { climate: 'sand', flip: true, names: [30, 24, 32, 35, 9, 20, 3], wide: [33, -5, 933, 603], boats: [[627, 573, 58], [759, 69, 44]] },
  { climate: 'ash', names: [34, 27, 8, 14, 7, 26, 35, 28], wide: [34, 23, 933, 575], boats: [[184, 589, 58], [928, 85, 44]] },
  { climate: 'ash', flip: true, names: [35, 34, 26, 27, 13, 31, 28, 3, 21], wide: [33, -5, 933, 603], boats: [[63, 93, 58], [927, 69, 44]] }
];
const SEAS = 3;

/** El tablero de una isla, con la misma forma que REALM_MAP: las tierras que tiene (en owner, -2 son las que no), sus castillos y su paisaje. */
function isleBoard(isle) {
  const { flip = false, climate = '', names, wide, boats, corner = '' } = ISLES[isle.id - 1];
  const spots = Object.keys(SPOT_ART).filter((kind) => isle[kind] !== null);
  const here = isle.owner.map((seat, i) => i).filter((i) => isle.owner[i] !== -2);
  const plain = here.filter((i) => !spots.some((kind) => isle[kind] === i));
  const label = (i) => names[plain.indexOf(i)]; // número de nombre; undefined en la mina, el puerto y la torre
  const lands = REALM_MAP.lands.map((land) => (flip ? { ...land, x: 1000 - land.x, d: land.d.replace(/([ML])(-?[\d.]+)/g, (_, letter, x) => letter + (1000 - x)) } : land));
  const points = here.flatMap((i) => [...lands[i].d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]));
  const reach = (axis, pad, least) => { // de dónde a dónde llega la isla, con aire alrededor
    const values = points.map((point) => point[axis]);
    const [low, high] = [Math.min(...values) - pad, Math.max(...values) + pad];
    const more = Math.max(0, least - (high - low)) / 2;
    return [low - more, high - low + 2 * more];
  };
  const [x, width] = reach(0, 30, 700); // de pie o en el mapa de la Campaña, la isla justa
  const [y, height] = reach(1, 26, 430);

  const scene = (i, tall) => {
    const spot = spots.find((kind) => isle[kind] === i);
    const isCastle = isle.castles.includes(i);
    const [main, small] = spot ? ['', 'rocas'] : ISLE_SCENES[label(i)];
    const least = (name, share) => Math.round(SCENE_WIDTH[name] * share);
    if (isCastle) return tall ? [[small, 0, 104, least(small, 0.8)]] : [[main, -84, 6, least(main, 0.66)], [small, 85, 9, least(small, 0.7)]];
    const first = spot ? [SPOT_ART[spot][0], ...(tall ? [0, -50] : [-60, 13]), SPOT_ART[spot][1], spot] : [main, ...(tall ? [0, -51] : [-56, 12]), least(main, 1)];
    return [first, tall ? [small, 0, 101, least(small, 0.72)] : [small, 77, 12, least(small, 0.72)]];
  };
  const scenery = (tall) => lands.map((_, i) => (here.includes(i) ? scene(i, tall) : []));
  return {
    ...isle, ...Object.fromEntries(Object.keys(SPOT_ART).map((kind) => [kind, isle[kind] === null ? -1 : isle[kind]])),
    lands, climate, wide, boats, corner,
    coast: here.map((i) => lands[i].d).join(''),
    box: [x, y, width, height],
    scenery: { wide: scenery(false), tall: scenery(true) },
    names() {
      const text = TEXT[state.lang];
      const all = [...text.lands, ...text.campLandsMore];
      return lands.map((_, i) => { const spot = spots.find((kind) => isle[kind] === i); return spot ? text.campSpotLands[spot] : all[label(i)] || ''; });
    }
  };
}

/* ---------- El mapa de las islas ---------- */
const campaign = {
  owner: '',      // de quién es lo guardado
  data: null,     // última respuesta de get_campaign: { open, marks: { isla: 1 + 2 + 4 }, isles }
  failed: false,
  isle: 0,        // la del aviso abierto
  size: '',       // medidas con las que se dibujó
  moved: false,   // ya se llevó a la vista la isla que toca

  name(n) { return TEXT[state.lang].campNames[n - 1]; },
  lord(id) { return TEXT[state.lang].guardNames[id]; },
  at(n) { return this.data.isles[n - 1]; },
  marks(n) { return (this.data && this.data.marks[n]) || 0; },
  /** Qué estrellas son: [conquistada, sin perder nada, el reto]. */
  won: (marks) => [1, 2, 4].map((bit) => Boolean(marks & bit)),
  stars(n) { return this.won(this.marks(n)).filter(Boolean).length; },
  /** Estrellas de unas islas: las de un mar (0, 1 o 2) o, sin él, todas. */
  sum(sea = -1) { return this.data.isles.filter(({ id }) => sea < 0 || this.sea(id) === sea).reduce((sum, { id }) => sum + this.stars(id), 0); },
  sea: (n) => Math.floor((n - 1) / 4),
  /** Isla que toca: la primera sin conquistar. */
  get current() { return (this.data.isles.find(({ id }) => !this.marks(id)) || { id: ISLES.length }).id; },
  /** Las ganadas ayudando a un amigo también se pueden repetir, aunque aún no tocaran. */
  isOpen(n) { return Boolean(this.data) && (n <= this.data.open || this.marks(n) > 0); },

  async open() {
    if (!await readyName()) return;
    this.moved = false;
    this.size = '';
    showScreen('campaign');
    $('campHead').focus({ preventScroll: true });
    await this.load();
    if (state.screen !== 'campaign' || !this.data) return;
    lessons.teach('campaign', () => this.tour(), () => state.screen !== 'campaign');
  },

  /** También se pide al entrar en Conquista, para el cuadro de su menú. */
  async load() {
    if (!online.user) return;
    if (this.owner !== online.user.id) this.data = null; // entró otra cuenta
    this.owner = online.user.id;
    this.failed = false;
    try { this.data = await online.call('get_campaign', {}, 1); } catch { this.failed = !this.data; }
    if (['campaign', 'realm'].includes(state.screen)) render();
  },

  /** Cuadro del menú de Conquista. */
  drawCard() {
    const has = Boolean(this.data && online.user && this.owner === online.user.id);
    $('campProgress').hidden = !has;
    if (!has) { $('campHint').textContent = t('campHint'); return; }
    const isDone = this.marks(ISLES.length) > 0;
    $('campHint').textContent = !this.marks(1) ? t('campHint') : isDone ? t('campAll') : t('campNow', { name: this.name(this.current) });
    $('campProgress').textContent = `★ ${this.sum()} / ${ISLES.length * 3}`;
  },

  draw() {
    const { data } = this;
    $('campMessage').textContent = data ? '' : t(this.failed ? 'campError' : 'campLoading');
    $('campRetry').hidden = !this.failed;
    $('campMap').hidden = !data;
    $('campCount').hidden = !data;
    if (!data) return;
    REALM_MAP.preload();
    this.fillChest($('campCount'), -1);
    this.drawMap();
    if (!this.moved) { this.moved = true; this.show(this.current); }
  },

  node(n) { return $('campTrack').querySelector(`[data-isle="${n}"]`); },
  /** Lleva una isla al centro. */
  show(n) {
    const map = $('campMap');
    const node = this.node(n);
    if (!node) return;
    if (!map.classList.contains('across')) { node.scrollIntoView({ block: 'center' }); return; }
    map.scrollLeft = parseFloat(node.style.left) - map.clientWidth / 2;
    stage.top();
  },

  /** Las islas, en dos filas (o dos columnas, en vertical) unidas por la ruta; cada mar empieza con su cartel. */
  drawMap() {
    const across = stage.width > stage.height;
    const map = $('campMap');
    map.classList.toggle('across', across);
    const cross = across ? map.clientHeight : map.clientWidth;
    const { open, isles, marks } = this.data;
    const { current } = this;
    const size = [across, cross, open, JSON.stringify(marks), state.lang].join();
    if (size === this.size) return;
    this.size = size;
    const isTight = across && cross < 240;
    map.classList.toggle('is-tight', isTight);
    const [pitch, lead, tail] = across ? [isTight ? 142 : 128, isTight ? 178 : 190, 190] : [122, 150, 120];
    const high = across ? Math.max(62, Math.min(104, cross / 2 - 50)) : 92; // alto de una isla
    const place = (along, side) => (across ? [along, side] : [side, along]);
    const at = (along, side) => place(along, side).map((value) => value.toFixed(1)).join(' ');
    let along = 0;
    const points = [];
    const seas = Array.from({ length: SEAS }, (_, i) => {
      const start = along;
      along += lead;
      for (let k = 0; k < isles.length / SEAS; k++) {
        points.push([along + pitch / 2, across ? (points.length % 2 ? cross - high / 2 - 46 : high / 2 + 8) : cross * (points.length % 2 ? 0.73 : 0.27)]);
        along += pitch;
      }
      along += 26;
      return { i, start, end: along };
    });
    const length = along + tail;
    const edge = (from, seed) => { // las olas entre un mar y el siguiente
      const line = [];
      for (let side = 0; side <= cross + 11; side += 12) line.push(at(from + 10 * Math.sin(side / 37 + seed) + 5 * Math.sin(side / 14 + seed * 2), Math.min(side, cross)));
      return line;
    };
    const curve = (list) => list.map(([a, side], i) => {
      if (!i) return 'M' + at(a, side);
      const [b, other] = list[i - 1];
      const half = (a - b) / 2;
      return `C${at(b + half, other)} ${at(a - half, side)} ${at(a, side)}`;
    }).join('');
    const [width, height] = place(length, cross);
    const art = $('campArt');
    art.setAttribute('viewBox', `0 0 ${width} ${height}`);
    art.setAttribute('width', width);
    art.setAttribute('height', height);
    const boats = points.flatMap(([a, side], i) => (i % 3 !== 1 ? [] : [[a, side < cross / 2 ? cross * 0.76 : cross * 0.26]])); // en el hueco de enfrente
    art.innerHTML = seas.map(({ i, start }) => `<path class="camp-sea" data-sea="${i}" d="M${(i ? edge(start - 12, i * 1.9) : [at(-30, 0), at(-30, cross)]).join('L')}L${at(length, cross)}L${at(length, 0)}Z"/>`).join('')
      + `<path class="story-way" d="${curve(points)}"/><path class="story-way is-done" d="${curve(points.slice(0, open))}"/>`
      + boats.map(([a, side]) => { const [x, y] = place(a, side); return REALM_MAP.sprite(['barco', x.toFixed(1), (y + 16).toFixed(1), 38]); }).join('');

    const text = TEXT[state.lang];
    const box = (className, a, side, tag = 'div') => {
      const element = document.createElement(tag);
      element.className = className;
      const [x, y] = place(a, side);
      Object.assign(element.style, { left: x + 'px', top: y + 'px' });
      return element;
    };
    const signs = seas.map(({ i, start }) => {
      const sign = box('story-era-sign', start + lead / 2 + (across ? -4 : 12), cross / 2);
      const chest = document.createElement('button');
      chest.type = 'button';
      chest.className = 'story-chest';
      this.fillChest(chest, i);
      chest.addEventListener('click', () => { if (!coach.step || coach.step.action) this.askChest(i); });
      sign.append(Object.assign(document.createElement('h3'), { textContent: text.campSeas[i] }), chest);
      return sign;
    });
    const nodes = isles.map((isle, i) => {
      const n = isle.id;
      const locked = !this.isOpen(n);
      const node = box('camp-node', ...points[i], 'button');
      node.type = 'button';
      node.dataset.isle = n;
      node.style.setProperty('--high', high + 'px');
      node.classList.toggle('is-locked', locked);
      node.classList.toggle('is-now', n === current && !locked && !this.marks(n));
      node.setAttribute('aria-disabled', String(locked));
      node.setAttribute('aria-label', [t('campIsle', { n }), this.name(n), this.lord(isle.lords[0]), locked ? t('campLocked', { n: n - 1 }) : t('storyStars', { n: this.stars(n) })].join('. '));
      const lord = document.createElement('span');
      lord.className = 'camp-lord';
      lord.append(locked ? symbol('lock') : Object.assign(new Image(), { src: artUrl('guard_' + isle.lords[0]), alt: '' }));
      node.insertAdjacentHTML('beforeend', this.island(isle, this.marks(n) > 0));
      node.append(lord, story.starRow(locked ? -1 : this.stars(n)), Object.assign(document.createElement('span'), { className: 'story-name', textContent: this.name(n) }));
      if (n === current && !locked) {
        const me = document.createElement('span');
        me.className = 'avatar camp-me';
        node.append(setAvatar(me, online.nickname || 'P', online.avatar, myFrame()));
      }
      node.addEventListener('click', () => {
        if (coach.step && !coach.step.action) return;
        if (locked) toast(t('campLocked', { n: n - 1 })); else this.ask(n);
      });
      return node;
    });
    $('campTrack').style.width = across ? length + 'px' : '';
    $('campTrack').style.height = across ? '' : length + 'px';
    $('campSigns').replaceChildren(...signs, ...nodes, Object.assign(box('story-soon', along + tail / 2, cross / 2), { textContent: t('campSoon') }));
  },

  /** Una isla vista desde lejos, con sus castillos; conquistada, todos con tu bandera. */
  island(isle, isMine) {
    const { box, coast, climate, lands, castles } = REALM_MAP.board(isle);
    return `<svg class="camp-isle" data-climate="${climate}" viewBox="${box.join(' ')}" aria-hidden="true"><path class="shore near" d="${coast}"/><path class="shore sand" d="${coast}"/><path class="soil" d="${coast}"/>
      ${castles.map((i, seat) => `<image href="${REALM_MAP.castle(isMine ? 0 : seat, 3)}" x="${lands[i].x - 95}" y="${lands[i].y - 125}" width="190" height="178"/>`).join('')}</svg>`;
  },

  /** Cofre de un mar o, con -1, el de los tres. */
  chest(sea) {
    const have = this.sum(sea);
    const total = sea < 0 ? ISLES.length * 3 : ISLES.length;
    return { have, total, isOpen: have === total, name: sea < 0 ? t('campAllChest') : TEXT[state.lang].campSeas[sea], diamonds: sea < 0 ? 4 : 2 };
  },
  fillChest(button, sea) {
    const { have, total, isOpen, name } = this.chest(sea);
    button.classList.toggle('is-open', isOpen);
    button.setAttribute('aria-label', [name, `${have} / ${total}`].join('. '));
    button.replaceChildren(symbol('chest'), `★ ${have} / ${total}`);
  },

  /** Lo que hay en un cofre. */
  askChest(sea) {
    if (!this.data) return;
    const { have, total, isOpen, name, diamonds } = this.chest(sea);
    const isAll = sea < 0;
    this.isle = 0;
    this.seal('', isAll || sea === 2 ? 12 : sea === 1 ? 8 : 4);
    $('isleSea').textContent = isAll ? t('campaign') : t('campSeaChest');
    $('isleTitle').textContent = name;
    $('isleTaunt').textContent = isOpen ? t('campOpened') : t(isAll ? 'campAllText' : 'campSeaText', { have, total });
    $('isleFacts').textContent = isAll ? t('campTitle', { title: TEXT[state.lang].items.title_sea[0] }) : '';
    $('isleGoals').hidden = $('isleSpots').hidden = $('isleGo').hidden = true;
    $('isleChest').textContent = '';
    $('islePrize').replaceChildren(money('diamonds', diamonds));
    this.drawWear(isAll);
    $('isleDialog').showModal();
  },

  /** El medallón del aviso: la cara del señor o, en los cofres, el mayor de sus señores. */
  seal(id, n) { $('isleSealArt').src = artUrl('guard_' + (id || this.at(n).lords[0])); },

  /** El título de los tres mares no está en la tienda: se pone y se quita aquí. */
  drawWear(isShown) {
    const { wallet } = online;
    const button = $('isleWear');
    button.hidden = !isShown || !wallet || !wallet.owned.includes('title_sea');
    if (button.hidden) return;
    button.textContent = t(wallet.title === 'title_sea' ? 'storyUnwear' : 'storyWear');
    button.onclick = async () => { await shopCall('equip_item', { p_item: 'title_sea' }); this.drawWear(true); };
  },

  /** Las tres metas de una isla, con las estrellas que ya se tienen. */
  goals(isle, marks) {
    const { campGoals } = TEXT[state.lang];
    const texts = [t('campWin'), t('campClean'), campGoals[isle.goal].replace('{n}', isle.n)];
    return this.won(marks).map((isWon, i) => {
      const row = document.createElement('li');
      row.classList.toggle('is-won', isWon);
      row.append(Object.assign(document.createElement('i'), { textContent: '★' }), texts[i]);
      row.firstChild.setAttribute('aria-label', isWon ? '✓' : '—');
      return row;
    });
  },

  /** Aviso de una isla antes de jugarla. */
  ask(n) {
    const isle = this.at(n);
    const { campSpots, campSeas, campTaunts } = TEXT[state.lang];
    this.isle = n;
    this.seal(isle.lords[0]);
    $('isleSea').textContent = t('campIsle', { n }) + ' · ' + campSeas[this.sea(n)];
    $('isleTitle').textContent = this.name(n);
    $('isleTaunt').textContent = t('campSays', { who: isle.lords.map((id) => this.lord(id)).join(' + '), text: campTaunts[n - 1] });
    $('isleFacts').textContent = t('campFacts', { n: isle.turns, theme: categoryName(isle.category) });
    $('isleGoals').hidden = $('isleGo').hidden = false;
    $('isleGoals').replaceChildren(...this.goals(isle, this.marks(n)));
    const spots = Object.keys(SPOT_ART).filter((kind) => isle[kind] !== null);
    $('isleSpots').hidden = !spots.length;
    $('isleSpots').replaceChildren(...spots.map((kind) => {
      const row = document.createElement('li');
      const [art] = SPOT_ART[kind];
      row.append(Object.assign(new Image(), { src: art.includes('/') ? art : mapUrl(art), alt: '' }), campSpots[kind]);
      return row;
    }));
    const isOpen = this.marks(n) === 7;
    $('isleChest').textContent = isOpen ? t('campOpened') : t('campChest');
    $('islePrize').replaceChildren(money('coins', isle.chest));
    this.drawWear(false);
    $('isleDialog').showModal();
  },

  /** withFriends: abre una sala para ir con ellos, en vez de empezar ya. */
  async play(n, withFriends = false) {
    if (state.phase === 'loading') return;
    state.phase = 'loading';
    const buttons = ['islePlay', 'isleCrew', 'realmAgain', 'isleNext'].map($);
    buttons.forEach((button) => { button.disabled = true; });
    let data = null;
    try { data = await online.call(withFriends ? 'open_isle' : 'start_isle', { p_isle: n }, 2); } catch (error) { toast(error.message === 'level_locked' ? t('campLocked', { n: n - 1 }) : t('startError')); }
    buttons.forEach((button) => { button.disabled = false; });
    state.phase = 'idle';
    if ($('isleDialog').open) $('isleDialog').close();
    if (!data || !['campaign', 'realm'].includes(state.screen)) return;
    realm.begin(data.id);
  },

  /** La cuenta atrás de una isla: su mar y su señor. */
  ready(isle, note) {
    const [lord] = isle.lords;
    return {
      scene: 'isle', place: ['mist', 'ice', 'fire'][this.sea(isle.id)],
      art: figureUrl(lord), big: figureUrl('grande/' + lord), life: LIFE[lord] ? lord : 'guard',
      kicker: t('campIsle', { n: isle.id }) + ' · ' + TEXT[state.lang].campSeas[this.sea(isle.id)],
      title: this.name(isle.id), note
    };
  },

  /** Al acabar una isla: lo que se ganó. La cartera se vuelve a pedir en realm.finish. */
  take(n, loot) {
    if (!this.data) return;
    if (loot.best) this.data = { ...this.data, marks: { ...this.data.marks, [n]: loot.best } };
    this.data = { ...this.data, open: Math.max(this.data.open, this.current) };
  },

  /** Final de la partida, en el mismo panel que el de Conquista. */
  drawEnd({ isle, loot, places, open }) {
    const won = places[0].seat === 0;
    const n = isle.id;
    const next = loot.marks > 0 && n < ISLES.length && this.isOpen(n + 1) ? n + 1 : 0;
    $('realmEndTitle').textContent = won ? t('campWon', { name: this.name(n) }) : t('campLost', { name: this.lord(isle.lords[0]) });
    refill($('realmStars'), [...story.starRow(this.won(loot.marks).filter(Boolean).length).children]);
    refill($('realmGoals'), this.goals(isle, loot.marks));
    $('realmPrizes').replaceChildren(...[['silver', loot.silver], ['coins', loot.coins], ['diamonds', loot.diamonds]].filter(([, many]) => many).map(([currency, many]) => {
      const el = money(currency, many);
      el.prepend('+');
      return el;
    }));
    const lines = [won && !loot.marks && t('campIdle'), loot.chest && t('campChestWon'), loot.sea && t('campSeaWon', { sea: TEXT[state.lang].campSeas[this.sea(n)] }), loot.all && t('campAllWon', { title: TEXT[state.lang].items.title_sea[0] }),
      loot.first && next && t('campNew', { name: this.name(next) }), loot.mined && t('campMinedAll', { n: loot.mined }), loot.points && t('siegePoints', { n: loot.points })].filter(Boolean);
    refill($('realmLines'), lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    $('realmAgain').textContent = t('campAgain');
    $('realmAgain').classList.toggle('btn-primary', !next);
    $('isleNext').hidden = !next;
    $('isleNext').onclick = () => {
      if (open) { realm.exit(); this.ask(next); } else realm.call('pick_isle', { p_isle: next }).catch((error) => realm.fail(error)); // con amigos, todos vuelven a la sala
    };
  },

  /** De vuelta de una isla. */
  back(n) {
    showScreen('campaign');
    this.show(this.marks(n) ? this.current : n);
    return this.load();
  },

  /** Tutorial, sobre el mapa de verdad. */
  async tour() {
    lessons.learn('campaign');
    const gone = coach.begin(() => state.screen !== 'campaign');
    await null;
    await coach.say('tutCamp1', '.story-era-sign h3');
    if (gone()) return;
    await coach.say('tutCamp2', `.camp-node[data-isle="${this.current}"]`);
    if (gone()) return;
    await coach.say('tutCamp3', '.camp-node[data-isle="2"]');
    if (gone()) return;
    await coach.say('tutCamp4', '#campSigns .story-chest');
    if (gone()) return;
    await coach.say('tutCamp5', `.camp-node[data-isle="${this.current}"]`, { next: 'tutMenuGo', last: true });
    this.show(this.current);
  },

  init() {
    $('campRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('campHome').addEventListener('click', () => realm.open());
    $('campLearn').addEventListener('click', () => { if (this.data) this.tour(); });
    $('campCount').addEventListener('click', () => { if (!coach.step || coach.step.action) this.askChest(-1); });
    $('islePlay').addEventListener('click', () => this.play(this.isle));
    $('isleCrew').addEventListener('click', () => this.play(this.isle, true));
    $('isleDialog').addEventListener('close', () => { if (state.screen === 'campaign' && this.isle && this.node(this.isle)) this.node(this.isle).focus({ preventScroll: true }); });
    window.addEventListener('stage', () => { if (state.screen === 'campaign' && this.data) { this.drawMap(); this.show(this.current); } });
    $('campMap').addEventListener('wheel', (event) => { // con ratón, la rueda también avanza en horizontal
      const map = $('campMap');
      if (!map.classList.contains('across') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const before = map.scrollLeft;
      map.scrollLeft += event.deltaY;
      if (map.scrollLeft !== before) event.preventDefault();
    }, { passive: false });
  }
};
