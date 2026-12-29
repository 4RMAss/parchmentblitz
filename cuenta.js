'use strict';

/* Cuenta atrás antes de la primera pregunta. Las salas en vivo ya cuentan en su sala de espera (live.countdown,
   en script.js); esta es la de las demás modalidades. El servidor dice cuánto dura (starts_in) y no empieza a contar
   el tiempo de la pregunta hasta que termina. En el modo historia, cada era tiene su escenario, su manera de
   escribir los números y sus sonidos, y el dibujo del nivel se mueve (vivo.js). */
const READY_TEXT = {
  es: {
    readySet: '¡Prepárate!',
    readyGo: '¡Ya!',
    readyDuel: '{n} preguntas de {seconds} segundos',
    readyWords: '{n} palabras de {seconds} segundos',
    readySurvival: 'Al primer error se acaba',
    readySprint: 'Acierta todas las que puedas'
  },
  en: {
    readySet: 'Get ready!',
    readyGo: 'Go!',
    readyDuel: '{n} questions, {seconds} seconds each',
    readyWords: '{n} words, {seconds} seconds each',
    readySurvival: 'One mistake and it is over',
    readySprint: 'Get as many right as you can'
  }
};

/** Siluetas del horizonte, en un dibujo de 1200 × 220. Cada escenario tiene una lejana y otra cercana. */
const READY_GROUND = {
  chance: (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }, // siempre las mismas
  range(step, low, high, seed) { // sierra de picos
    let d = 'M-20 220';
    for (let x = -20, i = 0; x <= 1220 + step; x += step, i++) d += `L${x} ${(220 - low - this.chance(seed + i) * (high - low)).toFixed(0)}`;
    return d + 'V220Z';
  },
  hills(height, seed) { // lomas suaves
    let d = `M-20 220V${220 - height}`;
    for (let x = -20, i = 0; x < 1220; x += 155, i++) d += `q77 ${(-14 - this.chance(seed + i) * 34).toFixed(0)} 155 0`;
    return d + 'V220Z';
  },
  leaf: (x, y, lean, height, width) => `M${x} ${y}Q${x + lean * 0.15 - width} ${y - height * 0.6} ${x + lean} ${y - height}Q${x + lean * 0.15 + width} ${y - height * 0.6} ${x} ${y}Z`,
  row(count, seed, draw) { // algo repartido por todo el ancho, sin quedar en fila
    return Array.from({ length: count }, (_, i) => draw(Math.round((i + 0.2 + 0.6 * this.chance(seed + i)) * 1200 / count), 0.7 + 0.6 * this.chance(seed * 3 + i))).join('');
  },
  p() { // volcanes y rocas
    const cone = (x, k) => `M${x - 190 * k} 220Q${x - 60 * k} ${220 - 60 * k} ${x - 26 * k} ${220 - 165 * k}h${52 * k}Q${x + 60 * k} ${220 - 60 * k} ${x + 190 * k} 220Z`;
    return [this.row(3, 5, cone), this.range(46, 14, 74, 3)];
  },
  z() { // fondo del mar con algas
    const weed = (x, k) => [-26, -8, 12, 30].map((lean, i) => this.leaf(x + i * 9, 214, lean * k, (95 + 34 * (i % 2)) * k, 13)).join('');
    return [this.hills(52, 4) + this.row(7, 8, weed), this.hills(20, 1) + this.row(6, 2, weed)];
  },
  m() { // helechos
    const fern = (x, k) => [-120, -92, -56, -18, 20, 58, 94, 122].map((lean, i) => this.leaf(x, 220, lean * k, (62 + 74 * Math.sin((i + 0.5) * Math.PI / 8)) * k, 15)).join('');
    return [this.hills(46, 9) + this.row(6, 4, fern), this.hills(10, 2) + this.row(7, 11, fern)];
  },
  c() { // pinos nevados
    const pine = (x, k) => [0, 1, 2].map((i) => `M${x} ${196 - (130 - i * 34) * k}l${(24 + i * 11) * k} ${50 * k}h${-(48 + i * 22) * k}Z`).join('') + `M${x - 5 * k} 214v${-50 * k}h${10 * k}v${50 * k}Z`;
    return [this.hills(64, 6) + this.row(12, 7, pine), this.hills(24, 3) + this.row(7, 12, pine)];
  },
  s() { return [this.range(74, 10, 120, 21), this.range(58, 8, 78, 6)]; }, // rocas de la cueva; también cuelgan del techo
  river() { // la otra orilla, y juncos en esta
    const reed = (x, k) => [-22, -6, 10, 26].map((lean, i) => this.leaf(x + i * 7, 220, lean * k, (70 + 40 * (i % 2)) * k, 8)).join('');
    return [this.hills(40, 13) + this.range(120, 20, 110, 9), this.row(6, 23, reed)];
  },
  plain() { return this.river(); }, // la llanura donde se caza
  sea() { return this.p(); }, // fuentes de lava en el fondo del mar
  forest() { return this.m(); }, // los bosques de helechos del Carbonífero
  field() { // trigales
    const ear = (x, k) => `M${x - 3} 220L${x - 1} ${220 - 70 * k}h4L${x + 5} 220ZM${x} ${220 - 112 * k}q${11 * k} ${24 * k} 1 ${48 * k}q${-12 * k} ${-24 * k} -1 ${-48 * k}Z`;
    return [this.hills(58, 17), this.hills(12, 4) + this.row(44, 6, ear)];
  },
  h() { // poblado
    const hut = (x, k) => `M${x - 52 * k} 214v${-44 * k}h${104 * k}v${44 * k}ZM${x - 74 * k} ${174 - 0 * k}L${x} ${174 - 78 * k}L${x + 74 * k} 174Z`;
    return [this.hills(46, 5) + this.row(6, 15, hut), this.hills(14, 8) + this.row(5, 19, hut)];
  },
  isles(far) { // islas con su torre, y olas delante
    const isle = (x, k) => `M${x - 150 * k} 220Q${x - 96 * k} ${220 - 44 * k} ${x - 42 * k} ${220 - 58 * k}V${220 - 128 * k}h${12 * k}v${9 * k}h${10 * k}v${-9 * k}h${12 * k}v${9 * k}h${10 * k}v${-9 * k}h${12 * k}V${220 - 62 * k}Q${x + 92 * k} ${220 - 48 * k} ${x + 160 * k} 220Z`;
    let waves = 'M-20 220V196';
    for (let x = -20; x < 1220; x += 62) waves += 'q16 -22 31 0t31 0';
    return [far + this.row(5, 12, isle), waves + 'V220Z'];
  },
  mist() { return this.isles(this.hills(40, 7)); },
  ice() { return this.isles(this.range(90, 20, 120, 4)); }, // témpanos
  fire() { return this.isles(this.p()[0]); },
  book() { // estantes llenos de libros y, delante, velas y libros apilados
    let shelves = '';
    for (let row = 0; row < 3; row++) {
      shelves += `M-20 ${row * 74 + 68}H1220v8H-20Z`;
      for (let x = -20, i = row * 60; x < 1220; i++) {
        const [wide, tall] = [9 + this.chance(i + 3) * 13, 34 + this.chance(i + 91) * 22];
        if (this.chance(i + 17) > 0.1) shelves += `M${x} ${row * 74 + 68}v${-tall}h${wide}v${tall}Z`;
        x += wide + 2;
      }
    }
    const pile = (x, k) => [0, 1, 2].map((i) => `M${x - (46 - i * 9) * k} ${220 - i * 17 * k}v${-15 * k}h${(92 - i * 13) * k}v${15 * k}Z`).join('');
    const candle = (x, k) => `M${x - 9 * k} 220v${-62 * k}h${18 * k}v${62 * k}ZM${x} ${156 - 40 * k}q${11 * k} ${20 * k} 0 ${32 * k}q${-11 * k} ${-12 * k} 0 ${-32 * k}Z`;
    return [shelves, 'M-20 220V206H1220V220Z' + this.row(5, 9, pile) + this.row(4, 21, candle)];
  },
  duel() { // almenas
    const wall = (top, size) => { let d = 'M-20 220'; for (let x = -20; x < 1220; x += size * 2) d += `V${top}h${size}V${top + size * 0.8}h${size}`; return d + 'V220Z'; };
    const tower = (x, k) => `M${x - 44 * k} 220V${220 - 150 * k}h-9V${220 - 188 * k}h${22 * k}v14h${20 * k}v-14h${22 * k}v14h${20 * k}v-14h${22 * k}V${220 - 150 * k}h-9V220Z`;
    return [this.row(4, 14, tower) + wall(150, 26), wall(182, 20)];
  }
};

const starter = {
  /** Lo que suena con cada número. */
  SOUNDS: {
    p() { sound.tone(165, { length: 0.5, volume: 0.5, slideTo: 46 }); sound.knock(210, 1.3, 0.28); sound.knock(1300, 0.25, 0.4); },
    z() { [[260, 0, 760], [430, 0.12, 1150], [640, 0.21, 1500]].forEach(([freq, delay, slideTo]) => sound.tone(freq, { type: 'sine', delay, length: 0.14, volume: 0.26, slideTo })); },
    m() { sound.tone(130, { length: 0.45, volume: 0.6, slideTo: 40 }); sound.knock(170, 1.5, 0.24); },
    c() { sound.knock(5200, 0.9, 0.05); sound.knock(3000, 0.8, 0.1); sound.tone(2350, { type: 'sine', length: 0.5, volume: 0.08 }); sound.tone(3520, { type: 'sine', delay: 0.04, length: 0.35, volume: 0.05 }); },
    s() { sound.knock(1500, 1, 0.04); sound.tone(125, { length: 0.3, volume: 0.5, slideTo: 70 }); sound.tone(98, { delay: 0.18, length: 0.26, volume: 0.32, slideTo: 60 }); },
    h() { sound.knock(3400, 1, 0.05); sound.tone(1245, { length: 0.9, volume: 0.12 }); sound.tone(1865, { type: 'sine', length: 0.7, volume: 0.09 }); sound.tone(2960, { type: 'sine', length: 0.45, volume: 0.05 }); },
    wood() { sound.tone(210, { length: 0.16, volume: 0.45, slideTo: 90 }); sound.knock(950, 1.3, 0.06); },
    water() { sound.knock(620, 0.9, 0.3); sound.knock(1500, 0.5, 0.18); sound.tone(330, { type: 'sine', delay: 0.05, length: 0.18, volume: 0.16, slideTo: 620 }); },
    isle() { sound.tone(120, { length: 0.4, volume: 0.5, slideTo: 60 }); sound.knock(620, 0.8, 0.3); sound.knock(1500, 0.4, 0.18); }, // tambor de remeros y una ola
    book() { sound.knock(3600, 0.7, 0.16); sound.knock(2100, 0.5, 0.1); sound.tone(196, { type: 'sine', delay: 0.04, length: 0.5, volume: 0.2 }); sound.tone(294, { type: 'sine', delay: 0.04, length: 0.4, volume: 0.1 }); }, // una hoja que pasa
    duel() { sound.tone(135, { length: 0.32, volume: 0.5, slideTo: 68 }); sound.knock(320, 1, 0.09); }
  },

  still: window.matchMedia('(prefers-reduced-motion: reduce)'),

  /** ms: lo que dura; look: qué se ve; isHere: si el jugador sigue en la partida.
      Da true cuando termina y false si se fue antes. */
  run(ms, look, isHere) {
    if (!(ms >= 600)) return Promise.resolve(true); // ya empezó, o el servidor no lo dice
    const end = performance.now() + ms;
    const turn = this.turn = (this.turn || 0) + 1;
    this.draw(look, end);
    $('toast').classList.remove('show'); // taparía el título
    return new Promise((resolve) => {
      let shown = 0;
      const step = () => {
        if (shown && (turn !== this.turn || !isHere())) {
          if (turn === this.turn) this.close(); // si no, ya hay otra a la vista
          resolve(false);
          return;
        }
        const left = end - performance.now();
        if (left <= 0) { this.go(); resolve(true); return; }
        const n = Math.min(3, Math.ceil(left / 1000));
        if (n !== shown) { shown = n; this.beat(n); }
        setTimeout(step, Math.min(100, left));
      };
      step();
    });
  },

  /** art: el dibujo; big: el mismo, más grande; life: cómo se mueve (LIFE, en vivo.js); icon: medallón, si no hay dibujo; place: otro paisaje para la escena. */
  draw({ scene = 'duel', arena: isArena = false, place = '', art = '', big = '', life = '', icon = 'emblem', kicker = t('readySet'), title, note }, end) {
    clearTimeout(this.hideId);
    const [far, near] = READY_GROUND[place || scene]();
    const { chance } = READY_GROUND;
    this.life = LIFE[life] || {};
    this.scene = scene;
    const el = $('ready');
    el.dataset.scene = scene;
    el.classList.toggle('is-arena', isArena);
    el.dataset.place = place;
    el.classList.remove('is-go');
    const { pan = 0 } = this.life;
    el.classList.toggle('is-panning', Boolean(pan));
    el.style.setProperty('--pan', Math.abs(pan) + 's');
    el.style.setProperty('--way', pan < 0 ? 'reverse' : 'normal');
    $('readyKicker').textContent = kicker;
    $('readyTitle').textContent = title;
    $('readyNote').textContent = note || '';
    $('readyFar').innerHTML = `<path class="far" d="${far}"/>`;
    $('readyNear').innerHTML = `<path class="near" d="${near}"/>`;
    $('readyRoof').innerHTML = `<path class="far" d="${far}"/><path class="near" d="${near}"/>`;
    $('readyDust').replaceChildren(...Array.from({ length: 16 }, (_, i) => { // brasas, burbujas, nieve…
      const mote = document.createElement('i');
      mote.style.cssText = `--x:${(chance(i + 31) * 100).toFixed(0)}%;--size:${(0.5 + chance(i + 57)).toFixed(2)};--time:${(2.6 + chance(i + 83) * 2.6).toFixed(2)}s;--late:${(-chance(i + 5) * 5).toFixed(2)}s`;
      return mote;
    }));
    $('screen-game').inert = true;
    el.hidden = false;
    $('readyArt').getAnimations().forEach((move) => move.cancel());
    $('readyMedal').hidden = Boolean(art);
    $('readyArt').querySelectorAll('.ready-still').forEach((image) => image.remove());
    this.ground(null);
    puppet.hide();
    if (art) {
      $('readyProp').innerHTML = '';
      puppet.show($('readyArt'), art, big, life, end, (rect) => this.ground(rect));
      return;
    }
    const isEmblem = icon === 'emblem';
    $('readyMedal').innerHTML = `<svg class="${isEmblem ? 'emblem' : 'icon'}" viewBox="0 0 ${isEmblem ? '200 200' : '24 24'}"><use href="#icon-${icon}"/></svg>`;
  },

  /** Pone el suelo (o el agua) a la altura de los pies del dibujo, y el horizonte detrás. */
  ground(rect) {
    const { floor, hit } = this.life;
    const isWater = floor === 'water';
    $('readyFloor').hidden = !rect || !floor;
    $('readyWave').hidden = !rect || !isWater;
    $('readyFloor').dataset.kind = floor || '';
    $('readyFar').style.bottom = '';
    if (!rect) return;
    const top = (el) => el.getBoundingClientRect().top;
    const art = top($('readyArt')) + rect.top;
    if (hit) Object.assign($('readySparks').style, { left: rect.left + hit[0] * rect.width + 'px', top: rect.top + hit[1] * rect.height + 'px' });
    if (floor) {
      const y = art + rect.height * (isWater ? 0.6 : 0.93);
      $('readyFloor').style.top = y - top($('readyScene')) + 'px';
      $('readyFar').style.bottom = $('readyScene').getBoundingClientRect().bottom - y - 2 + 'px';
      if (isWater) $('readyWave').style.top = art + rect.height * 0.78 - top($('readyBody')) + 'px';
    }
    if (this.still.matches || !$('ready').animate) return;
    const isMoving = floor === 'run' || isWater || Boolean(this.life.pan);
    $('readyArt').animate([{ transform: isMoving ? 'translateX(-55%)' : 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: isMoving ? 520 : 300, easing: 'cubic-bezier(.2, .8, .4, 1)' });
  },

  beat(n) {
    $('readyNum').textContent = n;
    $('readyPlate').dataset.n = n;
    this.SOUNDS[this.life.sound || this.scene]();
    if (this.still.matches || !$('ready').animate) return;
    $('readyPlate').animate([{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.55 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3, .7, .4, 1)' });
    $('readyRing').animate([{ transform: 'scale(.55)', opacity: 0.95 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 700, easing: 'ease-out' });
    if (['p', 'm', 'h'].includes(this.scene)) {
      $('readyScene').animate([[0, 0], [-7, 5], [6, -4], [-4, 3], [2, -1], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), { duration: 360 });
    }
    this.splash($('readyBurst'), n, 0.75, 0.6);
    if (this.life.hit) this.splash($('readySparks'), n, 3, 5);
  },

  /** Chispas que saltan desde un punto. near y more: a cuántas veces su tamaño de letra llegan. */
  splash(from, n, near, more) {
    const { chance } = READY_GROUND;
    [...from.children].forEach((bit, i) => {
      const angle = (i + chance(i * 7 + n)) * Math.PI / 6;
      const far = near + more * chance(i + n * 13);
      bit.animate([{ transform: 'translate(0, 0) scale(1.2)', opacity: 1 }, { transform: `translate(${(Math.cos(angle) * far).toFixed(2)}em, ${(Math.sin(angle) * far + near / 5).toFixed(2)}em) scale(.3)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.1, .7, .4, 1)' });
    });
  },

  /** La pregunta ya se puede responder mientras el escenario se desvanece. */
  go() {
    $('readyNum').textContent = t('readyGo');
    $('ready').classList.add('is-go');
    $('screen-game').inert = false;
    const { exit, hit } = this.life;
    if (!this.still.matches && $('ready').animate) {
      if (exit) $('readyArt').animate([{ transform: 'none' }, { transform: `translate(${exit[0]}%, ${exit[1]}%)` }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
      if (hit) this.splash($('readySparks'), 4, 3, 5);
    }
    [[392, 0, 0.12], [587.33, 0.11, 0.4]].forEach((note) => sound.note(note));
    this.hideId = setTimeout(() => this.close(), 420);
  },

  close() {
    clearTimeout(this.hideId);
    $('ready').hidden = true;
    puppet.hide();
    $('screen-game').inert = false;
  },

  /** Duelos sin sala: retos, torneos y partidas en solitario. */
  duel(game) {
    const isWords = state.category.startsWith('words');
    return {
      ...(arena.is() && { art: fighterArt(arena.mine), life: 'guard', arena: true }),
      icon: game.tournament ? 'trophy' : isWords ? 'scroll' : 'emblem',
      title: categoryName(state.category),
      note: game.alone ? t('noRival') : t(isWords ? 'readyWords' : 'readyDuel', { n: gameLength(state.category), seconds: isWords ? CONFIG.WORD_SECONDS : CONFIG.SECONDS })
    };
  },

  solo(run) { return { icon: run.mode, title: runName(run), note: t(run.mode === 'sprint' ? 'readySprint' : 'readySurvival') }; },

  /** Mi reino, el modo historia, la mina y los duelos de las misiones. */
  siege(info) {
    const { kind, guardian, need, total } = info;
    if (kind === 'story') return story.ready(info);
    if (kind === 'mine') return mine.ready(info);
    if (kind === 'page') return books.ready(info);
    const isRaid = kind === 'raid';
    const isGuarded = isRaid || kind === 'quest';
    const look = { art: isGuarded ? figureUrl(guardian) : figureUrl('mend'), big: figureUrl('grande/' + (isGuarded ? guardian : 'mend')), life: isGuarded ? (LIFE[guardian] ? guardian : 'guard') : '' };
    return kind === 'quest' ? { ...look, ...quests.ready(info) } : {
      ...look,
      title: isRaid ? info.target : t('siegeCure', { what: info.target }),
      note: (isRaid ? TEXT[state.lang].guardNames[guardian] + ' · ' : '') + t('siegeNeed', { need, total })
    };
  }
};
