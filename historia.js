/* «Modo historia»: un camino de niveles por la historia del mundo. Las preguntas, las estrellas y los premios están en el servidor
   (supabase/schema.sql); un nivel se juega como los asaltos de «Mi reino» (`siege`, en reinos.js). Se carga antes que script.js. */
'use strict';

const STORY_TEXT = {
  es: {
    story: 'Modo historia',
    storyCard: 'Viaja desde el origen de la Tierra y supera cada época',
    storyAt: 'Nivel {n} de {total}',
    storyAll: 'Camino completo',
    storyLoading: 'Abriendo el camino…',
    storyError: 'No se pudo cargar el camino. Revisa tu conexión.',
    storyMap: 'Camino de niveles',
    storyLevel: 'Nivel {n}',
    storyStars: '{n} de 3 estrellas',
    storyLocked: 'Bloqueado. Primero supera el nivel {n}.',
    storyRules: '{total} preguntas de {seconds} segundos. Se supera con {need} aciertos.',
    storyBoss: 'Reúne lo que aprendiste en toda la era. Es más difícil, y la primera vez que lo superes ganas {n} monedas de oro.',
    storyPlay: 'Jugar',
    storyAgain: 'Repetir',
    storyNext: 'Siguiente nivel',
    storyBack: 'Volver al camino',
    storyWon: '¡Nivel superado!',
    storyPerfect: '¡Sin un solo fallo!',
    storyLost: 'Casi lo logras',
    storyWonText: 'Acertaste {n} de {total}.',
    storyLostText: 'Acertaste {n} y hacían falta {need}. Las preguntas cambian en cada intento: prueba otra vez.',
    storyChest: 'Cofre de estrellas',
    storyWins: 'Se gana con todas las estrellas: {era}.',
    storyChestText: 'Se abre con las 3 estrellas de sus {n} niveles. Llevas {have} de {total}.',
    storyChestOpen: '¡Abierto! Reuniste sus {total} estrellas.',
    storyChestWon: 'Cofre abierto: {era}',
    storyAllEras: 'Toda la Prehistoria',
    storyGuard: 'Nuevo guardián para tu reino: {name}',
    storyGuardPrize: '{name}, un guardián que no se vende. {rule}.',
    storyGo: 'Ir al nivel {n}',
    storyMore: 'Repite el nivel sin fallos para ganar las 3 estrellas.',
    storyTitle: 'Nuevo título: {title}.',
    storyTitlePrize: 'Al superar todos los niveles ganas el título «{title}».',
    storyWear: 'Usar el título',
    storyUnwear: 'Quitar el título',
    storySoon: 'Pronto: la Edad Antigua',
    quitStory: '¿Salir del nivel? Cuentan los aciertos que llevas.',
    tutStory1: 'Este camino cuenta la historia del mundo desde que se formó la Tierra. Cada parada es un nivel con preguntas de su época.',
    tutStory2: 'Empieza por aquí. Con 3 aciertos lo superas, y cada fallo te quita una de las 3 estrellas. Puedes repetirlo cuando quieras: solo cuenta lo que mejores.',
    tutStory3: 'Cada era acaba en un reto con preguntas de todos sus temas. Da monedas de oro y abre la era siguiente.',
    tutStoryPrize: 'Cada era tiene un cofre que se abre con todas sus estrellas. Da oro, un diamante y, en algunas, un guardián que no se vende. Aquí arriba está el mayor, el de toda la Prehistoria. Tócalos para ver su premio.',
    eraNames: ['Precámbrico', 'Era Paleozoica', 'Era Mesozoica', 'Era Cenozoica', 'Edad de Piedra', 'Edad de los Metales'],
    eraDates: ['Hace 4600 a 539 millones de años', 'Hace 539 a 252 millones de años', 'Hace 252 a 66 millones de años', 'Desde hace 66 millones de años', 'Desde hace unos 3 millones de años', 'Desde hace unos 7000 años'],
    eraBosses: ['Reto del Precámbrico', 'Reto del Paleozoico', 'Reto del Mesozoico', 'Reto del Cenozoico', 'Reto de la Edad de Piedra', 'Reto final de la Prehistoria'],
    lessons: { // [nombre del nivel, su historia]
      p1: ['Nace la Tierra', 'El polvo que giraba alrededor del Sol se juntó en una bola de roca fundida. Tardó muchísimo en enfriarse y tener océanos.'],
      p2: ['La primera vida', 'En el agua aparecieron seres tan pequeños que no se veían. Algunos aprendieron a usar la luz del Sol y llenaron el aire de oxígeno.'],
      z1: ['Mares llenos de vida', 'En poco tiempo, el mar se llenó de animales con caparazones, ojos y patas. El más famoso es el trilobite.'],
      z2: ['De la aleta a la pata', 'Las plantas cubrieron la orilla y algunos peces empezaron a salir del agua. De ellos vienen todos los animales de cuatro patas.'],
      z3: ['Bosques gigantes', 'Los pantanos se cubrieron de helechos altos como árboles y volaban insectos enormes. Todo acabó en la mayor extinción conocida.'],
      m1: ['Llegan los dinosaurios', 'En el Triásico, casi todas las tierras estaban unidas en Pangea. Allí aparecieron los primeros dinosaurios, pequeños y veloces.'],
      m2: ['Gigantes del Jurásico', 'Los de cuello largo comían plantas sin parar y los grandes cazadores los vigilaban. Algunos dinosaurios ya tenían plumas.'],
      m3: ['El último reinado', 'Aparecieron las flores y el tiranosaurio mandaba en Norteamérica. Hace 66 millones de años, un asteroide lo cambió todo.'],
      c1: ['El turno de los mamíferos', 'Sin los grandes dinosaurios, los mamíferos crecieron y ocuparon la tierra, el mar y hasta el aire.'],
      c2: ['La era del hielo', 'El planeta se heló una y otra vez y los mamuts cruzaban las llanuras. En África, alguien ya caminaba erguido.'],
      s1: ['Cazadores nómadas', 'En el Paleolítico, los humanos seguían a las manadas con herramientas de piedra tallada. Su hogar era el camino.'],
      s2: ['Fuego y pinturas', 'El fuego dio luz, calor y comida cocinada. En las cuevas, a su lado, alguien pintó los primeros animales.'],
      s3: ['Adiós al hielo', 'En el Mesolítico crecieron los bosques. Los humanos navegaban en canoas y cazaban con arco junto a sus perros.'],
      n1: ['Las primeras cosechas', 'En el Neolítico, alguien sembró una semilla y esperó. Desde entonces, la comida no solo se buscaba: también se cultivaba.'],
      n2: ['Aldeas y menhires', 'Quien siembra se queda: nacieron las aldeas, las vasijas y los telares. Algunas piedras que levantaron siguen en pie.'],
      k1: ['La Edad del Cobre', 'Alguien descubrió que ciertas rocas, con mucho fuego, soltaban metal. Uno de los primeros fue el cobre.'],
      b1: ['La Edad del Bronce', 'Al mezclar cobre y estaño nació un metal mucho más duro. Con él llegaron las espadas, los carros y el comercio.'],
      b2: ['Las primeras ciudades', 'Junto a los grandes ríos crecieron ciudades con templos y murallas. En Sumeria, unas marcas en el barro se volvieron escritura.'],
      h1: ['La Edad del Hierro', 'El hierro era fuerte y se encontraba en muchos lugares. Con él se araron los campos y se armaron los ejércitos.']
    }
  },
  en: {
    story: 'Story mode',
    storyCard: 'Travel from the origin of the Earth and beat every age',
    storyAt: 'Level {n} of {total}',
    storyAll: 'Path complete',
    storyLoading: 'Opening the path…',
    storyError: 'The path could not be loaded. Check your connection.',
    storyMap: 'Path of levels',
    storyLevel: 'Level {n}',
    storyStars: '{n} of 3 stars',
    storyLocked: 'Locked. Beat level {n} first.',
    storyRules: '{total} questions, {seconds} seconds each. Beat it with {need} right answers.',
    storyBoss: 'Bring together what you learned in the whole era. It is harder, and the first time you beat it you earn {n} gold coins.',
    storyPlay: 'Play',
    storyAgain: 'Play again',
    storyNext: 'Next level',
    storyBack: 'Back to the path',
    storyWon: 'Level complete!',
    storyPerfect: 'Not a single miss!',
    storyLost: 'So close',
    storyWonText: 'You got {n} of {total} right.',
    storyLostText: 'You got {n} right and needed {need}. The questions change every time: try again.',
    storyChest: 'Star chest',
    storyWins: 'Won with all the stars: {era}.',
    storyChestText: 'It opens with all 3 stars on its {n} levels. You have {have} of {total}.',
    storyChestOpen: 'Open! You collected its {total} stars.',
    storyChestWon: 'Chest open: {era}',
    storyAllEras: 'All of Prehistory',
    storyGuard: 'New guardian for your kingdom: {name}',
    storyGuardPrize: '{name}, a guardian that is not for sale. {rule}.',
    storyGo: 'Go to level {n}',
    storyMore: 'Play the level again without missing to win all 3 stars.',
    storyTitle: 'New title: {title}.',
    storyTitlePrize: 'Beat every level to win the title “{title}”.',
    storyWear: 'Use the title',
    storyUnwear: 'Remove the title',
    storySoon: 'Coming soon: Ancient History',
    quitStory: 'Leave the level? The right answers you have will count.',
    tutStory1: 'This path tells the history of the world since the Earth was formed. Each stop is a level with questions about its age.',
    tutStory2: 'Start here. 3 right answers beat it, and each miss takes away one of the 3 stars. You can replay it any time: only improvements count.',
    tutStory3: 'Every era ends in a challenge with questions on all its themes. It gives gold coins and opens the next era.',
    tutStoryPrize: 'Every era has a chest that opens with all its stars. It gives gold, a diamond and, in some, a guardian that is not for sale. Up here is the biggest one, for all of Prehistory. Tap them to see their prize.',
    eraNames: ['Precambrian', 'Paleozoic Era', 'Mesozoic Era', 'Cenozoic Era', 'Stone Age', 'Age of Metals'],
    eraDates: ['4.6 billion to 539 million years ago', '539 to 252 million years ago', '252 to 66 million years ago', 'From 66 million years ago', 'From about 3 million years ago', 'From about 7,000 years ago'],
    eraBosses: ['Precambrian Challenge', 'Paleozoic Challenge', 'Mesozoic Challenge', 'Cenozoic Challenge', 'Stone Age Challenge', 'Final Challenge of Prehistory'],
    lessons: {
      p1: ['The Earth Is Born', 'The dust spinning around the Sun gathered into a ball of molten rock. It took a very long time to cool down and have oceans.'],
      p2: ['The First Life', 'Beings too small to see appeared in the water. Some learned to use sunlight and filled the air with oxygen.'],
      z1: ['Seas Full of Life', 'In a short time, the sea filled with animals that had shells, eyes and legs. The most famous one is the trilobite.'],
      z2: ['From Fin to Foot', 'Plants covered the shore and some fish began to leave the water. All four-legged animals come from them.'],
      z3: ['Giant Forests', 'Ferns as tall as trees covered the swamps and huge insects flew about. It all ended in the greatest extinction known.'],
      m1: ['The Dinosaurs Arrive', 'In the Triassic, almost all land was joined in Pangaea. The first dinosaurs appeared there, small and fast.'],
      m2: ['Jurassic Giants', 'Long-necked giants ate plants all day while great hunters watched them. Some dinosaurs already had feathers.'],
      m3: ['The Last Reign', 'Flowers appeared and Tyrannosaurus ruled in North America. 66 million years ago, an asteroid changed everything.'],
      c1: ['The Mammals’ Turn', 'Without the great dinosaurs, mammals grew and took over the land, the sea and even the air.'],
      c2: ['The Ice Age', 'The planet froze again and again and mammoths crossed the plains. In Africa, someone was already walking upright.'],
      s1: ['Nomadic Hunters', 'In the Paleolithic, humans followed the herds with chipped stone tools. The road was their home.'],
      s2: ['Fire and Paintings', 'Fire gave light, warmth and cooked food. In the caves, beside it, someone painted the first animals.'],
      s3: ['Farewell to the Ice', 'In the Mesolithic, forests grew. Humans sailed in canoes and hunted with bows alongside their dogs.'],
      n1: ['The First Harvests', 'In the Neolithic, someone sowed a seed and waited. From then on, food was not only gathered: it was also grown.'],
      n2: ['Villages and Menhirs', 'Those who sow must stay: villages, pots and looms were born. Some of the stones they raised are still standing.'],
      k1: ['The Copper Age', 'Someone discovered that certain rocks, with a lot of fire, let out metal. One of the first was copper.'],
      b1: ['The Bronze Age', 'Mixing copper and tin gave a much harder metal. With it came swords, chariots and trade.'],
      b2: ['The First Cities', 'Cities with temples and walls grew beside the great rivers. In Sumer, some marks in the clay became writing.'],
      h1: ['The Iron Age', 'Iron was strong and could be found in many places. It plowed the fields and armed the armies.']
    }
  }
};

/* Las eras del camino, en el mismo orden que private.story_path. id: dibujo de su reto; colors: estratos de la era, de fuera adentro; guard: guardián que da su cofre */
const STORY_ERAS = [
  { id: 'p', lessons: ['p1', 'p2'], colors: ['#6b2413', '#54190f', '#3f110c'], tint: '#ffb27a' },
  { id: 'z', lessons: ['z1', 'z2', 'z3'], colors: ['#17606b', '#114a58', '#0c3745'], tint: '#9be3dc' },
  { id: 'm', guard: 'raptor', lessons: ['m1', 'm2', 'm3'], colors: ['#4c6a2b', '#3a5424', '#2a3f1c'], tint: '#d5e79a' },
  { id: 'c', guard: 'mammoth', lessons: ['c1', 'c2'], colors: ['#54768c', '#425f74', '#324a5d'], tint: '#e4f2f8' },
  { id: 's', lessons: ['s1', 's2', 's3', 'n1', 'n2'], colors: ['#80573a', '#69452d', '#523422'], tint: '#ffd9a0' },
  { id: 'h', lessons: ['k1', 'b1', 'b2', 'h1'], colors: ['#5c3f52', '#483042', '#362333'], tint: '#f3c9a0' }
];
const STORY_LEVELS = STORY_ERAS.flatMap((era, at) => [...era.lessons, ''].map((lesson) => ({ era, at, lesson, id: lesson || era.id })));
const storyArt = (id, folder = '') => `historia/${folder}${id}.webp?v=2`; // en grande/, los de la cuenta atrás

const story = {
  owner: '',      // de quién es lo guardado
  data: null,     // última respuesta de get_story: { open, total, stars: { nivel: estrellas } }
  failed: false,
  level: 0,       // el del aviso abierto
  size: '',       // medidas con las que se dibujó
  moved: false,   // ya se llevó a la vista el nivel que toca

  name(n) {
    const { lesson, at } = STORY_LEVELS[n - 1];
    const text = TEXT[state.lang];
    return lesson ? text.lessons[lesson][0] : text.eraBosses[at];
  },
  stars(n) { return (this.data && this.data.stars[n]) || 0; },
  /** Nivel que toca: el primero sin superar. */
  get current() {
    for (let n = 1; n <= STORY_LEVELS.length; n++) if (!this.stars(n)) return n;
    return STORY_LEVELS.length;
  },
  get done() { return Object.keys(this.data.stars).length; },
  get sum() { return Object.values(this.data.stars).reduce((sum, n) => sum + n, 0); },

  async open() {
    if (!await readyName()) return;
    if (this.owner !== online.user.id) this.data = null; // entró otra cuenta
    this.owner = online.user.id;
    this.moved = false;
    this.size = '';
    showScreen('story');
    $('storyHead').focus({ preventScroll: true });
    await this.load();
    if (state.screen !== 'story' || !this.data) return;
    lessons.teach('story', () => this.tour(), () => state.screen !== 'story');
  },

  async load() {
    this.failed = false;
    try { this.take(await online.call('get_story', {}, 1)); } catch { this.failed = !this.data; }
    if (state.screen === 'story') render();
  },

  take(data) {
    this.data = data;
    online.story = { done: this.done, stars: this.sum, total: data.total };
  },

  /** Cuadro del menú principal. */
  drawCard() {
    const data = online.story;
    const started = Boolean(online.user && data && data.done);
    $('storyHint').hidden = started;
    $('storyStats').hidden = !started;
    if (started) $('storyStats').textContent = (data.done >= data.total ? t('storyAll') : t('storyAt', { n: data.done + 1, total: data.total })) + ' · ★ ' + data.stars;
  },

  draw() {
    const { data } = this;
    $('storyMessage').textContent = data ? '' : t(this.failed ? 'storyError' : 'storyLoading');
    $('storyRetry').hidden = !this.failed;
    $('storyMap').hidden = !data;
    $('storyCount').hidden = !data;
    if (!data) return;
    this.fillChest($('storyCount'), STORY_ERAS.length);
    this.drawMap();
    if (!this.moved) { this.moved = true; this.show(this.current); }
  },

  /** Lleva un nivel al centro. */
  show(n) {
    const map = $('storyMap');
    const node = this.node(n);
    if (!map.classList.contains('across')) { node.scrollIntoView({ block: 'center' }); return; }
    map.scrollLeft = parseFloat(node.style.left) - map.clientWidth / 2;
    stage.top();
  },
  node(n) { return $('storyTrack').querySelector(`[data-level="${n}"]`); },

  /** El camino va hacia abajo en vertical y hacia la derecha en horizontal; cada era es una capa de roca con el dibujo de cada nivel. */
  drawMap() {
    const across = stage.width > stage.height;
    const map = $('storyMap');
    map.classList.toggle('across', across);
    const cross = across ? map.clientHeight : map.clientWidth;
    const current = this.current;
    const { open } = this.data;
    const size = [across, cross, current, open, this.sum, state.lang].join();
    if (size === this.size) return;
    this.size = size;
    const [pitch, lead, tail] = across ? [158, 176, 200] : [146, 158, 120];
    const place = (along, side) => (across ? [along, side] : [side, along]);
    const at = (along, side) => place(along, side).map((value) => value.toFixed(1)).join(' ');

    let along = 0;
    const points = [];
    const eras = STORY_ERAS.map((era) => {
      const start = along;
      along += lead;
      for (let i = 0; i <= era.lessons.length; i++) {
        points.push([along + pitch / 2, points.length % 2 ? (across ? Math.min(cross * 0.63, cross - 108) : cross * 0.73) : cross * (across ? 0.24 : 0.27)]); // 108: lo que cuelga del círculo
        along += pitch;
      }
      return { era, start, end: along };
    });
    const length = along + tail;

    const edge = (from, seed) => { // borde ondulado entre capas
      const line = [];
      for (let side = 0; side <= cross + 11; side += 12) line.push(at(from + 9 * Math.sin(side / 41 + seed) + 5 * Math.sin(side / 15 + seed * 2.3), Math.min(side, cross)));
      return line;
    };
    const layer = (from, seed, fill) => `<path d="M${edge(from, seed).join('L')}L${at(length, cross)}L${at(length, 0)}Z" fill="${fill}"/>`;
    const curve = (list) => list.map(([a, side], i) => {
      if (!i) return 'M' + at(a, side);
      const [b, other] = list[i - 1];
      const half = (a - b) / 2;
      return `C${at(b + half, other)} ${at(a - half, side)} ${at(a, side)}`;
    }).join('');
    const icon = across ? Math.min(112, cross * 0.36) : Math.min(124, cross * 0.34);
    const [width, height] = place(length, cross);
    $('storyArt').setAttribute('viewBox', `0 0 ${width} ${height}`);
    $('storyArt').setAttribute('width', width);
    $('storyArt').setAttribute('height', height);
    $('storyArt').innerHTML = eras.map(({ era, start, end }, i) => {
      const first = i ? start : -40;
      const span = end - start;
      const specks = Array.from({ length: Math.round(span / 34) }, (_, k) => { // piedrecitas
        const [x, y] = place(start + (k * 34 + 17 * Math.sin(k * 5.1 + i)) % span + 14, cross * ((k * 0.618 + i * 0.27) % 1));
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.4 + (k * 7 % 5) * 0.7).toFixed(1)}"/>`;
      }).join('');
      return `${i ? layer(first - 5, i * 1.7, 'rgba(12, 6, 3, .55)') : ''}${era.colors.map((fill, k) => layer(first + k * span * 0.36, i * 1.7 + k * 2.1, fill)).join('')}<g fill="${era.tint}" opacity=".16">${specks}</g>`;
    }).join('') + `<path class="story-way" d="${curve(points)}"/><path class="story-way is-done" d="${curve(points.slice(0, open))}"/>` + STORY_LEVELS.map(({ id }, i) => {
      const [a, side] = points[i];
      const [x, y] = place(a, side < cross / 2 ? cross * (across ? 0.77 : 0.74) : cross * (across ? 0.24 : 0.26));
      const wide = Math.min(146, icon * 1.35);
      return `<image class="story-pic${i < open ? '' : ' is-locked'}" href="${storyArt(id)}" x="${(x - wide / 2).toFixed(1)}" y="${(y - icon / 2).toFixed(1)}" width="${wide.toFixed(1)}" height="${icon.toFixed(1)}"/>`;
    }).join('');

    const text = TEXT[state.lang];
    const box = (className, a, side, tag = 'div') => {
      const element = document.createElement(tag);
      element.className = className;
      const [x, y] = place(a, side);
      Object.assign(element.style, { left: x + 'px', top: y + 'px' });
      return element;
    };
    const signs = eras.map(({ start }, i) => {
      const sign = box('story-era-sign', start + lead / 2 + (across ? 6 : 14), cross / 2);
      sign.append(Object.assign(document.createElement('h3'), { textContent: text.eraNames[i] }), Object.assign(document.createElement('p'), { textContent: text.eraDates[i] }));
      const chest = document.createElement('button');
      chest.type = 'button';
      chest.className = 'story-chest';
      this.fillChest(chest, i);
      chest.addEventListener('click', () => { if (!coach.step || coach.step.action) this.askChest(i); });
      sign.append(chest);
      return sign;
    });
    const nodes = STORY_LEVELS.map(({ lesson }, i) => {
      const n = i + 1;
      const stars = this.stars(n);
      const locked = n > open;
      const node = box('story-node', ...points[i], 'button');
      node.type = 'button';
      node.dataset.level = n;
      node.classList.toggle('is-done', stars > 0);
      node.classList.toggle('is-now', n === current && !stars && !locked);
      node.classList.toggle('is-locked', locked);
      node.classList.toggle('is-boss', !lesson);
      node.setAttribute('aria-disabled', String(locked));
      node.setAttribute('aria-label', [t('storyLevel', { n }), this.name(n), locked ? t('storyLocked', { n: n - 1 }) : stars ? t('storyStars', { n: stars }) : ''].filter(Boolean).join('. '));
      const disc = document.createElement('span');
      disc.className = 'story-disc';
      if (locked) disc.append(symbol('lock')); else disc.textContent = n;
      const title = document.createElement('span');
      title.className = 'story-name';
      title.textContent = this.name(n);
      node.append(disc, this.starRow(locked ? -1 : stars), title);
      if (n === current && !locked) {
        const me = document.createElement('span');
        me.className = 'avatar story-me';
        node.append(setAvatar(me, online.nickname || 'P', online.avatar, myFrame()));
      }
      node.addEventListener('click', () => {
        if (coach.step && !coach.step.action) return;
        if (locked) toast(t('storyLocked', { n: n - 1 })); else this.ask(n);
      });
      return node;
    });
    $('storyTrack').style.width = across ? length + 'px' : '';
    $('storyTrack').style.height = across ? '' : length + 'px';
    $('storySigns').replaceChildren(...signs, ...nodes, Object.assign(box('story-soon', along + tail / 2, cross / 2), { textContent: t('storySoon') }));
  },

  /** Fila de tres estrellas; con n negativo, sin ninguna. */
  starRow(n) {
    const row = document.createElement('span');
    row.className = 'story-stars';
    row.setAttribute('aria-hidden', 'true');
    if (n >= 0) row.append(...[1, 2, 3].map((k) => Object.assign(document.createElement('i'), { textContent: '★', className: k <= n ? 'is-won' : '' })));
    return row;
  },

  /** Cofre de una era o, tras la última, el de toda la Prehistoria: sus niveles, estrellas y premio. */
  chest(i) {
    const levels = STORY_LEVELS.map((level, k) => ({ ...level, n: k + 1 })).filter(({ at }) => i === STORY_ERAS.length || at === i);
    const have = levels.reduce((sum, { n }) => sum + this.stars(n), 0);
    const total = levels.length * 3;
    const all = i === STORY_ERAS.length;
    return { levels, have, total, isOpen: have === total, name: all ? t('storyAllEras') : TEXT[state.lang].eraNames[i], guard: all ? 'chief' : STORY_ERAS[i].guard, coins: all ? 0 : 80, diamonds: all ? 4 : 1 };
  },

  /** La cuenta atrás de un nivel: el paisaje de su era y su dibujo en movimiento. */
  ready({ level, need, total }) {
    const { id, era, at } = STORY_LEVELS[level - 1];
    return {
      scene: era.id,
      place: { p2: 'sea', z3: 'forest', s1: 'plain', s3: 'river', n1: 'field', n2: 'field' }[id] || '',
      art: storyArt(id),
      big: storyArt(id, 'grande/'),
      life: id,
      kicker: t('storyLevel', { n: level }) + ' · ' + TEXT[state.lang].eraNames[at],
      title: this.name(level),
      note: t('siegeNeed', { need, total })
    };
  },

  /** Cómo se gana un guardián que no se vende. */
  wins(guard) {
    return t('storyWins', { era: this.chest(guard === 'chief' ? STORY_ERAS.length : STORY_ERAS.findIndex((era) => era.guard === guard)).name });
  },

  /** Botón de un cofre: la cara de su guardián, si lo tiene, y las estrellas que lleva. */
  fillChest(button, i) {
    const { have, total, isOpen, name, guard } = this.chest(i);
    const face = guard ? Object.assign(new Image(), { src: artUrl('guard_' + guard), alt: '' }) : symbol('chest');
    button.classList.toggle('is-open', isOpen);
    button.setAttribute('aria-label', [t('storyChest'), name, `${have} / ${total}`].join('. '));
    button.replaceChildren(face, `★ ${have} / ${total}`);
  },

  /** Parte común de los avisos: el dibujo, el nivel y las estrellas. */
  fill(n, title, stars) {
    this.level = n;
    const { era, id, at } = STORY_LEVELS[n - 1];
    $('storySeal').style.setProperty('--era', era.colors[0]);
    this.seal(null, storyArt(id));
    $('storyEra').textContent = t('storyLevel', { n }) + ' · ' + (title ? this.name(n) : TEXT[state.lang].eraNames[at]);
    $('storyTitle').textContent = title || this.name(n);
    $('storyStars').replaceChildren(...this.starRow(stars).children);
    $('storyStars').setAttribute('aria-label', t('storyStars', { n: stars }));
    $('storyStars').hidden = false;
    $('storyPlay').hidden = false;
  },

  /** Lo que hay en un cofre. */
  askChest(i) {
    if (!this.data) return;
    const { levels, have, total, isOpen, name, guard, coins, diamonds } = this.chest(i);
    const { items } = TEXT[state.lang];
    const next = levels.find(({ n }) => this.stars(n) < 3);
    this.level = next ? next.n : levels[0].n;
    $('storySeal').style.setProperty('--era', levels[0].era.colors[0]);
    this.seal(guard, storyArt(levels[0].era.id));
    $('storyEra').textContent = name;
    $('storyTitle').textContent = t('storyChest');
    $('storyStars').hidden = true;
    $('storyTale').textContent = t(isOpen ? 'storyChestOpen' : 'storyChestText', { n: levels.length, have, total });
    this.drawPrize([['coins', coins], ['diamonds', diamonds]]);
    const all = i === STORY_ERAS.length;
    const lines = [guard && t('storyGuardPrize', { name: items[guard][0], rule: items[guard][1] }), all && t('storyTitlePrize', { title: items.title_time[0] })].filter(Boolean);
    $('storyLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    this.drawWear(all);
    $('storyDialog').classList.remove('is-end');
    $('storyPlay').hidden = isOpen || next.n > this.data.open;
    if (!isOpen) $('storyPlay').textContent = t('storyGo', { n: next.n });
    $('storyPlay').onclick = () => { $('storyDialog').close(); this.show(next.n); this.ask(next.n); };
    $('storyRepeat').hidden = true;
    $('storyDialog').showModal();
  },

  /** El medallón del aviso: la cara de un guardián o, sin él, un dibujo del camino. */
  seal(guard, art) {
    $('storySeal').classList.toggle('is-guard', Boolean(guard));
    $('storySealArt').src = guard ? artUrl('guard_' + guard) : art;
  },

  drawPrize(list) {
    const prizes = list.filter(([, n]) => n);
    $('storyPrize').hidden = !prizes.length;
    $('storyPrize').replaceChildren(...prizes.map(([currency, n]) => money(currency, n)));
  },

  /** El título que se gana al acabar la Prehistoria no está en la tienda: se pone y se quita aquí. */
  drawWear(isShown) {
    const { wallet } = online;
    const button = $('storyWear');
    button.hidden = !isShown || !wallet || !wallet.owned.includes('title_time');
    if (button.hidden) return;
    button.textContent = t(wallet.title === 'title_time' ? 'storyUnwear' : 'storyWear');
    button.onclick = async () => { await shopCall('equip_item', { p_item: 'title_time' }); this.drawWear(true); };
  },

  /** Aviso de un nivel antes de jugarlo. */
  ask(n) {
    const { lesson, id } = STORY_LEVELS[n - 1];
    puppet.fetch(storyArt(id, 'grande/'), id);
    this.fill(n, '', this.stars(n));
    $('storyTale').textContent = lesson ? TEXT[state.lang].lessons[lesson][1] : t('storyBoss', { n: n === STORY_LEVELS.length ? 200 : 60 });
    $('storyLines').replaceChildren(Object.assign(document.createElement('li'), { textContent: t('storyRules', { total: lesson ? 5 : 7, seconds: 12, need: lesson ? 3 : 5 }) }));
    $('storyPrize').hidden = true;
    this.drawWear(false);
    $('storyDialog').classList.remove('is-end');
    $('storyPlay').textContent = t(this.stars(n) ? 'storyAgain' : 'storyPlay');
    $('storyPlay').onclick = () => this.play(n);
    $('storyRepeat').hidden = true;
    $('storyDialog').showModal();
  },

  async play(n) {
    if (state.phase === 'loading') return;
    state.phase = 'loading';
    $('storyPlay').disabled = $('storyRepeat').disabled = true;
    let data = null;
    try { data = await online.call('start_story', { p_level: n }, 2); } catch (error) { toast(error.message === 'level_locked' ? t('storyLocked', { n: n - 1 }) : t('startError')); }
    $('storyPlay').disabled = $('storyRepeat').disabled = false;
    state.phase = 'idle';
    if ($('storyDialog').open) $('storyDialog').close();
    if (!data || state.screen !== 'story') return;
    siege.enter(data, { kind: 'story', level: n, need: data.need, total: data.total });
  },

  /** Al acabar o dejar un nivel, vuelve al camino. */
  back() {
    showScreen('story');
    this.show(this.level || this.current);
    return this.load();
  },

  finish({ level, need, total }, end, hits) {
    const { wallet } = online;
    if (wallet) {
      wallet.coins += end.coins;
      wallet.silver += end.silver;
      wallet.diamonds += end.diamonds;
      if (Number.isFinite(wallet.points)) wallet.points += end.points;
      wallet.owned.push(...[end.title, ...end.guards].filter((id) => id && !wallet.owned.includes(id)));
    }
    if (this.data && end.won) this.take({ ...this.data, open: Math.max(this.data.open, Math.min(level + 1, STORY_LEVELS.length)), stars: { ...this.data.stars, [level]: end.best } });
    this.level = level;
    siege.close();
    const { won } = end;
    if (won) { music.ending('victoria'); celebrate(wallet && wallet.effect); } else music.ending('derrota');
    this.fill(level, t(!won ? 'storyLost' : end.stars === 3 ? 'storyPerfect' : 'storyWon'), end.stars);
    $('storyTale').textContent = t(won ? 'storyWonText' : 'storyLostText', { n: hits, total, need });
    if (end.guards.length) this.seal(end.guards[0]); // con el que se acaba de ganar
    const { items } = TEXT[state.lang];
    const chests = [end.era && STORY_LEVELS[level - 1].at, end.guards.includes('chief') && STORY_ERAS.length].filter(Number.isInteger);
    const lines = [...chests.map((i) => t('storyChestWon', { era: this.chest(i).name })), ...end.guards.map((id) => t('storyGuard', { name: items[id][0] })),
      end.points && t('siegePoints', { n: end.points }), end.title && t('storyTitle', { title: items[end.title][0] }), won && end.best < 3 && t('storyMore')].filter(Boolean);
    $('storyLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    this.drawPrize([['silver', end.silver], ['coins', end.coins], ['diamonds', end.diamonds]]);
    this.drawWear(Boolean(end.title));
    $('storyDialog').classList.add('is-end');
    const next = won && level < STORY_LEVELS.length;
    $('storyPlay').textContent = t(next ? 'storyNext' : 'storyAgain');
    $('storyPlay').onclick = () => {
      if (!next) { this.play(level); return; }
      $('storyDialog').close();
      this.show(level + 1);
      this.ask(level + 1);
    };
    $('storyRepeat').hidden = !next;
    $('storyRepeat').onclick = () => this.play(level);
    $('storyDialog').showModal();
    $('storyPlay').focus();
  },

  /** Tutorial, sobre el camino de verdad. */
  async tour() {
    lessons.learn('story');
    const gone = coach.begin(() => state.screen !== 'story');
    await null;
    await coach.say('tutStory1', '.story-era-sign');
    if (gone()) return;
    await coach.say('tutStory2', `.story-node[data-level="${this.current}"]`);
    if (gone()) return;
    await coach.say('tutStory3', `.story-node[data-level="${STORY_ERAS[0].lessons.length + 1}"]`);
    if (gone()) return;
    await coach.say('tutStoryPrize', '#storyCount', { next: 'tutMenuGo', last: true });
    this.show(this.current);
  },

  init() {
    $('storyOpen').addEventListener('click', () => this.open());
    $('storyRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('storyHome').addEventListener('click', () => showScreen('home'));
    $('storyCount').addEventListener('click', () => { if (!coach.step || coach.step.action) this.askChest(STORY_ERAS.length); });
    $('storyDialog').addEventListener('close', () => { if (state.screen === 'story' && this.data) this.node(this.level).focus({ preventScroll: true }); });
    window.addEventListener('stage', () => { if (state.screen === 'story' && this.data) { this.drawMap(); this.show(this.current); } });
    $('storyMap').addEventListener('wheel', (event) => { // con ratón, la rueda también avanza en horizontal
      const map = $('storyMap');
      if (!map.classList.contains('across') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const before = map.scrollLeft;
      map.scrollLeft += event.deltaY;
      if (map.scrollLeft !== before) event.preventDefault();
    }, { passive: false });
  }
};
