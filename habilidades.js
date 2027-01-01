/* Las habilidades de los gladiadores de la Arena. Activas (León, Tridente…): cada dos aciertos cargan un uso, hasta dos por duelo, y las
   lanza el jugador. Continuas (Maza, Dos Espadas…): actúan solas; estas dos, en las preguntas del golpe, si las acierta.
   Lo que hace cada una lo decide el servidor (public.use_skill y public.answer_question, en supabase/schema.sql); aquí están el botón (`talent`)
   y cómo se ve en el combate: la carga y la jugada de cada gladiador, que se añaden a ArenaScene. Cada uno tiene lo suyo:
   León, el escudo se enciende y sale rugiendo el león que lleva pintado; Tridente, le sube el agua a los pies y lanza la red al reloj;
   Maza, el suelo se agrieta y tiembla; Dos Espadas, se le encienden las hojas y da dos tajos cruzados.
   Cómo se ven las de los doce que salen uno cada mes está en gladiadores.js.
   Se carga después de arena.js y antes que script.js. */
'use strict';

const TALENT_TEXT = {
  es: {
    talents: {
      lion: ['Escudo del León', 'Si aciertas la pregunta, sumas 50 puntos más; si fallas, te quedas con la mitad.'],
      trident: ['Red del Tridente', 'Para tu reloj 3 segundos. A tu rival no le afecta.'],
      mace: ['Terremoto', 'En las dos preguntas del golpe, si aciertas sumas un tercio más de lo que ganes.'],
      blades: ['Doble Tajo', 'En las dos preguntas del golpe, si aciertas le quitas a tu rival un tercio de lo que ganes, sin bajar de 0. Los pierde de verdad: no puede apostarlos. En grupo, los pierde el rival que va primero.'],
      magus: ['Estrella de Oriente', 'Cambia la pregunta por otra igual de difícil del tema que elijas, y el reloj vuelve a empezar.'],
      valentine: ['Corazón Noble', 'Si aciertan los dos, sumas 30 puntos. Si fallas y tu rival acierta, le das 15 de los tuyos.'],
      clover: ['Trébol de la Suerte', 'Tacha dos respuestas incorrectas.'],
      harlequin: ['Broma de Feria', 'Si tu rival falla esta pregunta, sumas 100 puntos.'],
      bloom: ['Racha en Flor', 'Desde el segundo acierto seguido, cada uno suma más: 15, 30, 45… hasta 75. Al fallar, vuelve a empezar.'],
      ember: ['Salto de Hoguera', 'Si aciertas en menos de 4 segundos, la pregunta vale el doble.'],
      banner: ['Grito de Libertad', 'Si vas perdiendo, acertar la última pregunta vale el doble. La apuesta no cambia.'],
      harvest: ['Buena Cosecha', 'Si aciertas, sumas 20 puntos por cada acierto anterior.'],
      vine: ['Brindis', 'Si fallas la última pregunta, solo pierdes la mitad de lo que apostaste.'],
      lantern: ['Noche de Espíritus', 'En la pregunta siguiente, los espíritus tapan las opciones de tu rival: tiene que marcar a ciegas.'],
      skull: ['Dos Velas', 'En las dos preguntas del golpe puedes marcar dos respuestas: si una es la buena, aciertas.'],
      frost: ['Carbón o Regalo', 'En las dos preguntas del golpe, si aciertas, a tu rival le toca carbón (dos de cada tres veces) y pierde un tercio de sus puntos, o un regalo y los gana.']
    },
    talentOn: {
      lion: 'Escudo puesto: +50 si aciertas, la mitad si fallas.',
      trident: 'La red ha parado tu reloj 3 segundos.',
      mace: 'Terremoto: si aciertas, sumas un tercio más.',
      blades: 'Doble Tajo: si aciertas, {name} pierde un tercio de lo que ganes.',
      magus: 'Pregunta nueva, con el reloj desde el principio.',
      valentine: 'Si aciertan los dos, +30.',
      clover: 'Dos respuestas incorrectas tachadas.',
      harlequin: 'Broma preparada: +100 si {name} falla.',
      bloom: 'Racha en Flor: +{n} si aciertas.',
      ember: 'Hoguera encendida: acierta en menos de 4 segundos y vale el doble.',
      banner: 'Vas perdiendo: si aciertas, vale el doble.',
      harvest: 'Buena Cosecha: +{n} si aciertas.',
      vine: 'Si fallas, solo pierdes la mitad de la apuesta.',
      lantern: 'En la siguiente, {name} no verá las opciones.',
      skull: 'Puedes marcar dos respuestas.',
      frost: 'Si aciertas, carbón o regalo para {name}.'
    },
    talentSolo: { // sin un rival enfrente
      valentine: 'Sin rival: +10 si aciertas.',
      harlequin: 'Sin rival: +50 si aciertas.',
      banner: 'Sin rival: si aciertas, sumas la mitad más.',
      lantern: 'Sin rival: +50 si aciertas.',
      blades: 'Doble Tajo: si aciertas, sumas un tercio más.',
      frost: 'Sin rival: si aciertas y sale carbón, sumas la mitad más.'
    },
    talentGroup: { blades: 'Doble Tajo: si aciertas, el rival que va primero pierde un tercio de lo que ganes.' }, // en una sala de grupo
    talentKinds: ['Habilidad activa', 'Habilidad continua'],
    talentWhen: 'Cada 2 aciertos cargan un uso, hasta {n} por duelo.',
    talentAuto: 'Actúa sola, no hay que tocar nada.',
    talentLeft: ['', 'Falta 1 acierto', 'Faltan 2 aciertos'],
    talentReady: '¡Habilidad lista!',
    talentSpent: 'Ya usaste la habilidad todas las veces de este duelo.',
    talentBonus: '{name} +{n}',
    talentSpared: 'El escudo salvó {n} puntos',
    talentStolen: '{name}: le quitas {n}',
    talentCut: '{name}: {rival} pierde {n}',
    talentLost: '{name} te quita {n}',
    talentRobbed: '{name} te quitó {n} puntos en este duelo.',
    talentGifted: '{name} te dio {n} puntos en este duelo.',
    talentSaved: '{name}: salvas {n}',
    talentGives: '{name}: le das {n}',
    talentGiven: '{name} te da {n}',
    talentNext: 'Ahora no: la pregunta siguiente no tiene opciones que tapar.',
    talentTheme: '¿De qué tema la quieres?',
    talentNoTheme: 'No quedan preguntas nuevas de ese tema. Elige otro.',
    talentMark: 'Marca otra más, o toca la misma para quedarte solo con esa.',
    talentVeiled: '¡Espíritus! {name} tapó las opciones: marca a ciegas.',
    talentBlind: '{name} no ve las opciones en esta pregunta.',
    veiledOption: 'Opción {letter}, tapada',
    tutTalent: 'La habilidad de tu gladiador es activa: cada dos aciertos cargan un uso. Hoy ya la tienes lista: {name}. {help} Toca aquí para usarla.',
    tutTalentTold: 'La habilidad de tu gladiador es activa: {name}. {help} Cada dos aciertos cargan un uso y se lanza con este botón.',
    tutPassive: 'La habilidad de tu gladiador es continua: {name}. {help}',
    tutMenuTalent: 'Nuevo: cada gladiador tiene su habilidad en los duelos de Trivia. Los pergaminos ahora sirven en otros modos; la tienda dice en cuáles.',
    tutMenuKinds: 'Los gladiadores ya tienen nombre. Leo y Nerea usan una habilidad activa: cada dos aciertos cargan un uso, hasta dos por duelo. Martel y Gemina, una continua: actúa sola en las dos preguntas del golpe.',
    tutMenuBare: 'Cambio en Trivia: ya no hay comodines, manda la habilidad de tu gladiador. Tus comodines siguen guardados y sirven en Pergamino Roto y en Conquista.'
  },
  en: {
    talents: {
      lion: ['Lion’s Shield', 'If you get the question right, you score 50 more points; if you miss, you keep half.'],
      trident: ['Trident’s Net', 'Stops your clock for 3 seconds. Your rival’s keeps running.'],
      mace: ['Earthquake', 'On the two blow questions, a right answer earns you a third more.'],
      blades: ['Double Slash', 'On the two blow questions, a right answer takes a third of what you earn away from your rival, never below 0. The points are really gone: they cannot be staked. In a group, the leading rival loses them.'],
      magus: ['Star of the East', 'Swaps the question for an equally hard one from the theme you pick, and the clock starts again.'],
      valentine: ['Noble Heart', 'If you are both right, you score 30 points. If you miss and your rival is right, you give away 15 of yours.'],
      clover: ['Lucky Clover', 'Crosses out two wrong answers.'],
      harlequin: ['Fairground Prank', 'If your rival misses this question, you score 100 points.'],
      bloom: ['Streak in Bloom', 'From the second right answer in a row, each one earns more: 15, 30, 45… up to 75. A miss starts it over.'],
      ember: ['Bonfire Leap', 'If you are right in under 4 seconds, the question is worth double.'],
      banner: ['Cry of Freedom', 'If you are behind, getting the last question right is worth double. The stake does not change.'],
      harvest: ['Good Harvest', 'If you are right, you score 20 points for each earlier right answer.'],
      vine: ['Toast', 'If you miss the last question, you lose only half your stake.'],
      lantern: ['Night of Spirits', 'On the next question, the spirits cover your rival’s options: they have to pick blind.'],
      skull: ['Two Candles', 'On the two blow questions you can mark two answers: if either is right, you score.'],
      frost: ['Coal or Gift', 'On the two blow questions, if you are right, your rival gets coal (two times out of three) and loses a third of their points, or a gift and gains them.']
    },
    talentOn: {
      lion: 'Shield up: +50 if you are right, half if you miss.',
      trident: 'The net has stopped your clock for 3 seconds.',
      mace: 'Earthquake: if you are right, you earn a third more.',
      blades: 'Double Slash: if you are right, {name} loses a third of what you earn.',
      magus: 'A new question, with the clock from the start.',
      valentine: 'If you are both right, +30.',
      clover: 'Two wrong answers crossed out.',
      harlequin: 'Prank ready: +100 if {name} misses.',
      bloom: 'Streak in Bloom: +{n} if you are right.',
      ember: 'Bonfire lit: right in under 4 seconds is worth double.',
      banner: 'You are behind: a right answer is worth double.',
      harvest: 'Good Harvest: +{n} if you are right.',
      vine: 'If you miss, you lose only half your stake.',
      lantern: 'On the next one, {name} will not see the options.',
      skull: 'You can mark two answers.',
      frost: 'If you are right, coal or a gift for {name}.'
    },
    talentSolo: {
      valentine: 'No rival: +10 if you are right.',
      harlequin: 'No rival: +50 if you are right.',
      banner: 'No rival: a right answer earns you half more.',
      lantern: 'No rival: +50 if you are right.',
      blades: 'Double Slash: if you are right, you earn a third more.',
      frost: 'No rival: if you are right and coal comes up, you earn half more.'
    },
    talentGroup: { blades: 'Double Slash: if you are right, the leading rival loses a third of what you earn.' },
    talentKinds: ['Active ability', 'Passive ability'],
    talentWhen: 'Every 2 right answers load one use, up to {n} per duel.',
    talentAuto: 'It works on its own; there is nothing to tap.',
    talentLeft: ['', '1 right answer to go', '2 right answers to go'],
    talentReady: 'Ability ready!',
    talentSpent: 'You have no uses of your ability left in this duel.',
    talentBonus: '{name} +{n}',
    talentSpared: 'The shield saved {n} points',
    talentStolen: '{name}: rival loses {n}',
    talentCut: '{name}: {rival} loses {n}',
    talentLost: '{name} costs you {n}',
    talentRobbed: '{name} took {n} points from you in this duel.',
    talentGifted: '{name} gave you {n} points in this duel.',
    talentSaved: '{name}: you keep {n}',
    talentGives: '{name}: you give {n}',
    talentGiven: '{name} gives you {n}',
    talentNext: 'Not now: the next question has no options to cover.',
    talentTheme: 'Which theme do you want?',
    talentNoTheme: 'No new questions left from that theme. Pick another.',
    talentMark: 'Mark another answer, or tap the same one to keep just that.',
    talentVeiled: 'Spirits! {name} covered the options: pick blind.',
    talentBlind: '{name} cannot see the options on this question.',
    veiledOption: 'Option {letter}, covered',
    tutTalent: 'Your gladiator’s ability is active: every two right answers load one use. Today it is ready: {name}. {help} Tap here to use it.',
    tutTalentTold: 'Your gladiator’s ability is active: {name}. {help} Every two right answers load one use, and this button launches it.',
    tutPassive: 'Your gladiator’s ability is passive: {name}. {help}',
    tutMenuTalent: 'New: every gladiator has an ability in Trivia duels. Scrolls now work in other modes; the shop tells you which.',
    tutMenuKinds: 'The gladiators now have names. Leo and Nerea use an active ability: every two right answers load one use, up to two per duel. Martel and Gemina have a passive one: it works on its own on the two blow questions.',
    tutMenuBare: 'A change in Trivia: no more power-ups, your gladiator’s ability takes over. Your power-ups are safe and work in Torn Scroll and Conquest.'
  }
};

const TALENT_ART = 'v=1';
/** Trozos de arena/habilidades.webp: x, y, ancho y alto. */
const TALENT_PIECES = { lion: [4, 4, 366, 560], net: [384, 4, 560, 560], rocks: [[4, 580, 84, 84], [96, 580, 84, 84], [188, 580, 84, 84]], flames: [[284, 580, 100, 160], [392, 580, 100, 160], [500, 580, 100, 160]] };

/** seconds: lo que para el reloj una activa (como private.free_ms); uses: las veces por duelo, si no son dos; passive: es continua, y when, cuándo actúa: 'strike',
    en las preguntas del golpe (si no se dice), 'last', en la última, o 'all'. hold: dónde está el escudo o las armas que se le encienden, en cada postura y en píxeles de su hoja. */
const TALENTS = {
  lion: { seconds: 1.5, color: '#ffc23d', hold: { guard: [[1165, 285]], run: [[699, 300]], strike: [[1583, 290]], cheer: [[306, 341]], hurt: [[314, 757]], fallen: [[734, 827]] } },
  trident: { seconds: 3, color: '#5cc4ff' },
  mace: { passive: true, color: '#ff8a2e', hold: { guard: [[511, 66]], run: [[1034, 62]], strike: [[1800, 170]], cheer: [[62, 52]], hurt: [[68, 614]], fallen: [[554, 854]] } },
  blades: { passive: true, color: '#ff7a24', hold: { guard: [[438, 110], [822, 110]], run: [[968, 103], [1262, 124]], strike: [[1758, 145], [1634, 252]], cheer: [[41, 80], [387, 80]], hurt: [[21, 683], [476, 728]], fallen: [[765, 931], [890, 910]] } }
};

/** Grietas de un golpe en el centro, en un círculo de radio 1: ramas de puntos, y a qué distancia empieza cada una. */
const CRACKS = Array.from({ length: 8 }, (_, i) => {
  const branch = (angle, from, to, steps) => Array.from({ length: steps + 1 }, (_, j) => {
    const far = from + (to - from) * j / steps;
    const bend = angle + Math.sin(i * 7.3 + j * 2.6) * 0.2;
    return [Math.cos(bend) * far, Math.sin(bend) * far];
  });
  const angle = i / 8 * Math.PI * 2 + Math.sin(i * 5.1) * 0.2;
  const far = 0.72 + 0.28 * Math.abs(Math.sin(i * 3.7));
  return [{ from: 0.06, points: branch(angle, 0.06, far, 6) }, { from: 0.42, points: branch(angle + (i % 2 ? 0.34 : -0.34), 0.42, 0.4 + far * 0.44, 3) }];
}).flat();

Object.assign(ArenaScene.prototype, {
  /** Los dibujos de los lanzamientos: el león, la red y las piedras. */
  equip() {
    if (this.pieces) return;
    this.pieces = true;
    this.monthly = null;
    motor.load(`arena/habilidades.webp?${TALENT_ART}`).then((image) => { this.pieces = this.stage.picture(image, { mips: true }); }, () => { this.pieces = null; });
  },

  piece(from, x, y, wide, high, look) { if (this.pieces && this.pieces !== true) this.stage.sprite(this.pieces, x, y, wide, high, { from, ...look }); },

  /** Dónde tiene ahora mismo el escudo o las armas. */
  hold(f) {
    const [x, y, , , foot, sole] = f.body[f.pose];
    const size = f.tall / f.body.tall;
    return TALENTS[f.kind].hold[f.pose].map(([sx, sy]) => [f.x + f.face * (sx - x - foot) * size, f.floor - f.lift + (sy - y - sole) * size]);
  },

  /** Algo que se ve un momento. draw(k, step): k va de 0 a 1; back: por detrás de los gladiadores. */
  act(life, draw, back = false) { this.acts.push({ age: 0, life, draw, back }); },

  drawActs(step, back) {
    this.acts = this.acts.filter((act) => {
      if (act.back !== back) return true;
      act.age += step;
      if (act.age < 0) return true;
      const k = act.age / act.life;
      if (k < 1) act.draw(k, step);
      return k < 1;
    });
  },

  /** Un fogonazo. */
  flare(x, y, size, color) { this.act(0.28, (k) => this.stage.glow(x, y, size * (0.6 + 0.4 * k), color, 1 - k)); },

  /** Un nombre en grande a los pies de un gladiador, sin salirse. */
  shout(f, text, color = '#ffe28a') {
    const { stage, tall } = this;
    const look = { font: 'Cinzel, serif', weight: 900 };
    const isOther = Boolean(f.name) && f !== this.me; // en grupo, el de otro va sobre su cabeza, y lo sigue si está atacando
    const wish = isOther ? Math.max(12, Math.min(f.base.tall * 0.17, 26)) : Math.max(15, Math.min(tall * 0.2, 34));
    const wide = stage.glyph(text, wish, look).wide;
    const [from, to] = isOther && this.isAside && this.nook ? [-0.43, 0.43].map((k) => (f.way > 0 ? this.me : this.foe).home + this.nook * k) : [0, stage.width]; // por detrás del tablero, sin salirse del hueco
    const size = wish * Math.min(1, (to - from) * 0.94 / wide);
    const half = wide * size / wish / 2 + (this.nook && isOther ? 0 : 6);
    this.notes.push({ text, x: Math.max(from + half, Math.min(to - half, f.home)), y: isOther ? f.base.floor - f.base.tall * 1.3 : Math.min(stage.height - size, this.floor + tall * 0.1), age: 0, color, size, swell: 0.02, on: isOther && !this.isCasting ? f : null, half });
  },

  /* ---- La carga ---- */
  /** f.charge: de 0 a 1; f.talent: la que tiene puesta en esta pregunta. */
  charge(f, step) {
    const goal = f.talent ? 1 : f.charge;
    f.level += (goal - f.level) * Math.min(1, step * 3.5);
    f.isReady = Boolean(f.talent) || f.charge >= 1;
  },

  /** Lo que se ve en el suelo y por detrás. */
  under(f, step) {
    if (!f.sheet || f.level < 0.02) return;
    const { stage, tall, floor } = this;
    const { time } = stage;
    const { level } = f;
    if (f.kind === 'lion' && f.isReady && !f.ward && this.tall > 70) { // el león del escudo, a punto de salir
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + f.seed);
      const high = Math.min(tall * 1.25, floor * 0.98);
      this.piece(TALENT_PIECES.lion, f.x - f.way * tall * 0.22, floor - high * 0.53, high * 0.654, high, { flip: f.way < 0, alpha: 0.12 + 0.12 * pulse, add: 0.7 });
    }
    if (f.kind === 'trident') { // el charco
      const wide = tall * (0.2 + 0.32 * level);
      stage.oval(f.x, floor + tall * 0.012, wide * 1.05, wide * 0.24, '#0a3f6e', { alpha: 0.6 * Math.min(1, level * 2), soft: tall * 0.05 });
      stage.oval(f.x, floor + tall * 0.006, wide * 0.94, wide * 0.2, '#2c93d8', { alpha: 0.62 * Math.min(1, level * 2), soft: tall * 0.03 });
      for (let i = 0; i < 3; i++) { // ondas
        const k = (time * 0.5 + i / 3) % 1;
        stage.oval(f.x, floor + tall * 0.006, wide * (0.25 + 0.68 * k), wide * (0.25 + 0.68 * k) * 0.21, '#bfe9ff', { alpha: (1 - k) * 0.75 * level, ring: tall * 0.013, soft: tall * 0.008 });
      }
    }
    if (TALENTS[f.kind].float) this.halo(f, step, true);
    if (f.kind === 'mace') this.cracks(f.x, tall * (0.3 + 0.55 * level), Math.min(1, level * 1.6), f.isReady ? 0.55 + 0.35 * Math.sin(time * 4 + f.seed) : level * 0.35);
  },

  /** Lo que se ve por delante. */
  over(f, step) {
    const { stage, tall, floor } = this;
    const { time } = stage;
    const { level } = f;
    if (f.ward > 0) this.ward(f);
    if (level < 0.02 || f.pose === 'fallen') return;
    const pulse = 0.5 + 0.5 * Math.sin(time * (f.isReady ? 6 : 2.4) + f.seed);
    const spots = TALENTS[f.kind].hold ? this.hold(f) : [];
    if (f.kind === 'lion') { // se enciende el escudo
      const [[x, y]] = spots;
      stage.glow(x, y, tall * (0.3 + 0.35 * level + 0.08 * pulse), '#ffb41f', (0.12 + 0.24 * level) * (f.isReady ? 0.85 + 0.15 * pulse : 0.75));
      if (f.pose === 'guard') {
        const size = tall / FIGHTERS.lion.tall;
        stage.sprite(f.sheet, x, y, 146 * size, 212 * size, { from: [1092, 179, 146, 212], flip: f.face < 0, alpha: level * (0.24 + 0.3 * pulse), add: 1 });
      }
      if (f.isReady && Math.random() < step * 16) stage.spray(x + (Math.random() - 0.5) * tall * 0.26, y + tall * 0.15, { many: 1, color: '#ffd45e', speed: tall * 0.45, angle: -Math.PI / 2, open: 0.7, fall: -tall * 0.4, life: 0.8, size: tall * 0.05 });
    }
    if (TALENTS[f.kind].float) this.halo(f, step, false);
    if (f.kind === 'trident') this.water(f, step);
    if (f.kind === 'mace') {
      const [[x, y]] = spots;
      if (f.isReady) stage.glow(x, y, tall * (0.42 + 0.08 * pulse), '#ff7a1e', 0.55 + 0.2 * pulse);
      if (f.isReady) { // piedras que se levantan del suelo
        TALENT_PIECES.rocks.forEach((rock, i) => {
          const side = tall * (0.085 + 0.02 * i);
          const at = [-0.42, 0.36, 0.05][i];
          this.piece(rock, f.x + tall * at, floor - tall * (0.13 + 0.05 * Math.sin(time * 2.2 + i * 2)) * Math.min(1, level * 1.2), side, side, { turn: Math.sin(time * 1.4 + i * 3) * 0.5 });
        });
      }
      if (Math.random() < step * (f.isReady ? 14 : 4) * level) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.9, floor, { many: 1, color: '#ff9a3c', speed: tall * 0.4, angle: -Math.PI / 2, open: 0.6, fall: -tall * 0.3, life: 0.7, size: tall * 0.045 });
    }
    if (f.kind === 'blades') {
      spots.forEach(([x, y]) => {
        stage.glow(x, y, tall * (0.2 + 0.26 * level), '#ff6a1c', (0.2 + 0.4 * level) * (0.8 + 0.2 * pulse));
        const many = step * (f.isReady ? 46 : 14 * level);
        if (Math.random() < many) this.flame(x + (Math.random() - 0.5) * tall * 0.1, y + (Math.random() - 0.4) * tall * 0.26, tall * (f.isReady ? 0.17 : 0.1));
      });
    }
  },

  /** Una llama que sube y se apaga. */
  flame(x, y, size) {
    const [wide, high] = [0.62, 1];
    const from = TALENT_PIECES.flames[Math.floor(Math.random() * 3)];
    const draw = (part, px, py, now, turn, alpha) => this.piece(from, px + Math.sin(part.age * 14 + part.x) * now * 0.08, py - now * 0.45, now * wide * 1.35, now * high * 1.35, { alpha, add: 0.25, turn: Math.sin(part.age * 14 + part.x) * 0.14 });
    this.stage.spray(x, y, { many: 1, speed: this.tall * 0.24, angle: -Math.PI / 2, open: 0.6, fall: -this.tall * 0.9, life: 0.46, size: size * 1.25, grow: 0.35, draw });
  },

  /** El agua que le sube por las piernas, girando: más alta con cada acierto. */
  water(f, step) {
    const { stage, tall } = this;
    const { level } = f;
    this.ribbons(f, tall * (0.1 + 0.3 * level + (f.isReady ? 0.04 * Math.sin(stage.time * 3) : 0)), tall * (0.18 + 0.16 * level), tall * 0.075, Math.min(1, level * 1.6) * 0.8, 3.2);
    if (f.isReady && Math.random() < step * 14) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.7, this.floor - tall * 0.1, { many: 1, color: '#a9e2ff', speed: tall * 0.9, angle: -Math.PI / 2, open: 0.9, fall: tall * 2.2, life: 0.7, size: tall * 0.045 });
  },

  /** Cintas de agua que giran a su alrededor. */
  ribbons(f, high, wide, thick, alpha, speed) {
    const { stage, floor } = this;
    for (let i = 0; i < 6; i++) {
      const line = Array.from({ length: 13 }, (_, j) => { const u = j / 12; const a = i * 1.047 + u * 3.4 + stage.time * speed * f.way; return [f.x + Math.cos(a) * wide * (1 - 0.3 * u), floor - u * high + Math.sin(a) * wide * 0.12]; });
      stage.path(line, (u) => thick * Math.sin((0.12 + u * 0.88) * Math.PI), ['#1f7fc8', '#49b4f0', '#9adcff'][i % 3], { alpha: alpha * 0.78 });
    }
  },

  /** Las grietas del suelo. hot: cuánto fuego se ve dentro. */
  cracks(x, far, alpha, hot) {
    const { stage, tall, floor } = this;
    const spot = ([px, py]) => [x + px * far, floor + tall * 0.012 + py * far * 0.3];
    const thick = Math.min(tall * 0.085, far * 0.075);
    CRACKS.forEach(({ points, from }) => {
      const line = points.map(spot);
      const taper = (part) => (u) => thick * part * (1 - (from + u * (1 - from)) * 0.9);
      stage.path(line.map(([px, py]) => [px, py + thick * 0.16]), taper(1.15), '#ffdca0', { alpha: alpha * 0.55 }); // el borde que da la luz
      stage.path(line, taper(1), '#241006', { alpha });
      if (hot > 0) stage.path(line, taper(0.34), '#ff4d0a', { alpha: alpha * Math.min(1, hot) * 0.9 });
    });
    if (hot > 0) stage.oval(x, floor, far * 0.7, far * 0.16, '#ff7a1e', { alpha: hot * 0.3 * alpha, soft: far * 0.5, add: 0.8 });
  },

  /** El Escudo del León puesto: una cúpula dorada. */
  ward(f) {
    const { stage, tall, floor } = this;
    const pulse = 0.5 + 0.5 * Math.sin(stage.time * 3.2);
    const [x, y, wide] = [f.x, floor - tall * 0.5, tall * 0.64 * (0.7 + 0.3 * f.ward)];
    stage.disc(x, y, wide, '#ffb92e', { alpha: f.ward * (0.14 + 0.05 * pulse), soft: tall * 0.1, add: 0.6 });
    stage.disc(x, y, wide, '#ffe08a', { alpha: f.ward * 0.85, ring: tall * 0.02, soft: tall * 0.012, add: 0.5 });
    const arc = Array.from({ length: 9 }, (_, i) => { const a = -2.5 + i / 8 * 0.9 + (f.way < 0 ? 1.35 : 0); return [x + Math.cos(a) * wide * 0.86, y + Math.sin(a) * wide * 0.86]; });
    stage.path(arc, (u) => tall * 0.035 * Math.sin(u * Math.PI), '#fffbe8', { alpha: f.ward * 0.8 });
  },

  /** El escudo se rompe al salvarlo de un fallo. */
  shatter(f, note) {
    if (!f.ward && !note) return;
    if (f.kind !== 'lion') { this.cushion(f, note); return; }
    const { stage, tall, floor } = this;
    const shard = (part, x, y, size, turn, alpha) => stage.path([[x - Math.cos(turn) * size, y - Math.sin(turn) * size], [x + Math.cos(turn) * size, y + Math.sin(turn) * size]], (u) => size * 0.9 * (1 - u), part.color, { alpha });
    f.ward = 0;
    f.talent = '';
    f.charge = 0;
    ['#ffe9a0', '#ffc23d', '#d88a14'].forEach((color) => stage.spray(f.x + f.way * tall * 0.4, floor - tall * 0.5, { many: 12, color, speed: tall * 2.4, open: 5, fall: tall * 3.2, drag: 0.8, life: 0.9, size: tall * 0.08, grow: 0.7, spin: 9, add: 0, draw: shard }));
    arena.clang();
    if (note) this.notes.push({ text: note, x: f.home, y: floor - tall * 1.08, age: -0.12, color: '#ffd75e', size: tall * 0.2 });
  },

  /* ---- Las activas: el lanzamiento ---- */
  /** Los dos pueden usarla a la vez: se ven por turno. */
  perform(f, kind, target = null) {
    this.queue = (this.queue || Promise.resolve()).then(async () => {
      if (!f.sheet || f.talent !== kind || !this.wants(f)) return;
      const turn = ++this.turn;
      this.isBusy = this.isCasting = true;
      this.isAside = Boolean(f.name) && f !== this.me; // en grupo, la de otro no se pone por delante de la pregunta
      this.halt();
      this.front = f;
      Object.assign(f, { isRunning: false, face: f.way });
      f.lane.shout(f, TEXT[state.lang].talents[kind][0]);
      const { sheet } = f;
      await f.lane['cast_' + (f.kind || kind)](f, turn, target);
      this.isCasting = this.isAside = false;
      if (turn !== this.turn || f.sheet !== sheet) return;
      Object.assign(f, { pose: 'guard', still: false, lift: 0, face: f.way, isRunning: false });
      this.stage.go(f, { x: f.home }, 0.2);
      this.isBusy = false;
    }).catch(() => { this.isBusy = this.isCasting = this.isAside = false; });
  },

  /** León: sale el león del escudo, ruge y, al volver, deja una cúpula que lo protege. */
  async cast_lion(f, turn) {
    const { stage, tall, floor } = this;
    const [[sx, sy]] = this.hold(f);
    Object.assign(f, { pose: 'cheer', still: true, flat: 0.94 });
    stage.go(f, { flat: 1 }, 0.3, { how: 'back' });
    this.flare(sx, sy, tall * 1.1, '#ffd24a');
    const full = Math.min(tall * 1.7, floor * 0.98);
    this.act(1.3, (k, step) => {
      const grow = 1 - (1 - Math.min(1, k / 0.2)) ** 3;
      const end = Math.max(0, (k - 0.72) / 0.28);
      const roar = k > 0.24 && k < 0.72 ? 1 + 0.035 * Math.sin(k * 130) : 1;
      const high = full * (0.2 + 0.8 * grow) * roar * (1 - 0.78 * end ** 2);
      const goal = [f.x + f.way * tall * 0.3, floor - full * 0.53 + (full * 0.53 - tall * 0.42) * end];
      const [x, y] = [sx + (goal[0] - sx) * grow, sy + (goal[1] - sy) * grow];
      stage.glow(x, y, high * 1.15, '#ffb01f', 0.3 * (1 - end));
      this.piece(TALENT_PIECES.lion, x, y, high * 0.654, high, { flip: f.way < 0, alpha: Math.min(1, k * 14) });
      if (k > 0.22 && k < 0.6) this.piece(TALENT_PIECES.lion, x, y, high * 0.654, high, { flip: f.way < 0, alpha: 0.45 * Math.abs(Math.sin(k * 40)), add: 1 });
      if (Math.random() < step * 40) stage.spray(x + (Math.random() - 0.5) * high * 0.5, y + (Math.random() - 0.5) * high * 0.8, { many: 1, color: '#ffe08a', speed: tall * 0.5, life: 0.6, size: tall * 0.06 });
    });
    arena.clang();
    await this.wait(0.3);
    if (turn !== this.turn) return;
    arena.growl();
    this.shake = 0.5;
    const mouth = [f.x + f.way * tall * (0.3 + 0.12), floor - full * 0.83];
    [0, 0.11, 0.22, 0.33].forEach((late) => { // el rugido
      this.act(0.55, (k) => {
        const far = tall * (0.18 + 1.35 * k);
        const arc = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 1.5 + 0.12; return [mouth[0] + f.way * Math.cos(a) * far, mouth[1] + Math.sin(a) * far]; });
        stage.path(arc, (u) => tall * 0.075 * Math.sin(u * Math.PI) * (1 - k), '#ffe7a0', { alpha: (1 - k) * 0.95, add: 0.3 });
      });
      this.acts[this.acts.length - 1].age = -late;
    });
    stage.spray(mouth[0], mouth[1], { many: 22, color: '#ffcf5a', speed: tall * 2.6, angle: f.way > 0 ? 0.1 : Math.PI - 0.1, open: 1.3, drag: 1.4, life: 0.8, size: tall * 0.06 });
    await this.wait(0.62);
    if (turn !== this.turn) return;
    f.pose = 'guard';
    stage.go(f, { ward: 1 }, 0.32, { how: 'back' });
    arena.clang();
    await this.wait(0.34);
  },

  /** Tridente: la envuelve una ola y lanza la red. target(): dónde está el reloj, { x, y, size }; sin él, al suelo, delante. */
  async cast_trident(f, turn, target) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'guard', still: true });
    arena.splash();
    this.act(0.95, (k, step) => {
      const rise = Math.sin(Math.min(1, k * 1.7) * Math.PI / 2);
      const fade = Math.min(1, (1 - k) * 3);
      const high = tall * 1.02 * rise;
      this.ribbons(f, high, tall * 0.44, tall * 0.11, 0.8 * fade, 8);
      if (Math.random() < step * 70) stage.spray(f.x + (Math.random() - 0.5) * tall * 0.8, floor - Math.random() * high, { many: 1, color: '#c9efff', speed: tall * 1.1, angle: -Math.PI / 2, open: 2.2, fall: tall * 3, life: 0.6, size: tall * 0.05 });
    });
    await this.wait(0.55);
    if (turn !== this.turn) return;
    f.pose = 'strike';
    f.flat = 0.9;
    stage.go(f, { flat: 1 }, 0.25, { how: 'back' });
    arena.swish();
    stage.spray(f.x + f.way * tall * 0.4, floor - tall * 0.55, { many: 24, color: '#8fd8ff', speed: tall * 2.4, angle: f.way > 0 ? -0.4 : Math.PI + 0.4, open: 1.2, fall: tall * 3.5, life: 0.7, size: tall * 0.055 });
    const [x0, y0] = [f.x + f.way * tall * 0.55, floor - tall * 0.62];
    const goal = (target && target()) || { x: f.home + f.way * tall * 1.15, y: floor - tall * 0.06, size: tall * 0.95, flat: 0.55 };
    this.act(1.35, (k) => {
      const go = Math.min(1, k / 0.3);
      const on = 1 - (1 - go) ** 2;
      const x = x0 + (goal.x - x0) * on;
      const y = y0 + (goal.y - y0) * on - Math.sin(on * Math.PI) * tall * 0.4;
      const size = goal.size * (0.18 + 0.92 * on - 0.16 * Math.max(0, Math.min(1, (k - 0.3) / 0.12)));
      const alpha = goal.out ? Math.min(1, (1 - k) * 2) : Math.min(1, (1 - k) * 5);
      stage.save();
      stage.translate(x, y);
      stage.grow(1, 1 + ((goal.flat || 1) - 1) * on);
      this.piece(TALENT_PIECES.net, 0, 0, size, size, { turn: (1 - on) * 5 * f.way, alpha });
      stage.restore();
    });
    await this.wait(0.42);
    if (turn !== this.turn) return;
    stage.spray(goal.x, goal.y, { many: 18, color: '#bfeaff', speed: tall * 1.3, angle: -Math.PI / 2, open: 2.8, fall: tall * 2.6, life: 0.6, size: tall * 0.05 });
    sound.knock(300, 0.7, 0.08);
    f.pose = 'guard';
    await this.wait(0.35);
  },

  /* ---- Las continuas: son el golpe mismo, cuando acierta ---- */
  /** Maza: salta sobre el rival, da el mazazo y tiembla la tierra. land(): lo que le pasa al otro. */
  async smite_mace(f, b, turn, land) {
    const { stage, tall, floor } = this;
    Object.assign(f, { pose: 'cheer', still: true, flat: 0.88 });
    stage.go(f, { flat: 1 }, 0.2);
    arena.roar(0.4, 0.5, 120, 300);
    stage.go(f, { x: b.home - f.way * tall * 0.72 }, 0.42, { how: 'line' });
    await stage.go(f, { lift: Math.max(tall * 0.12, Math.min(tall * 0.45, floor - tall * 1.3)) }, 0.32, { how: 'out' });
    if (turn !== this.turn) return;
    f.pose = 'strike';
    await stage.go(f, { lift: 0 }, 0.1, { how: 'in' });
    if (turn !== this.turn) return;
    f.flat = 0.82;
    stage.go(f, { flat: 1 }, 0.35, { how: 'back' });
    this.quake(b.home, 1);
    land();
    await this.wait(0.62);
  },

  /** El suelo se abre: grietas con fuego, piedras y polvo. */
  quake(x, force) {
    const { stage, tall, floor } = this;
    const far = tall * 1.9 * force;
    this.act(1.5, (k) => {
      const open = 1 - (1 - Math.min(1, k / 0.12)) ** 3;
      this.cracks(x, far * open, Math.min(1, (1 - k) * 2.4), Math.max(0, 1.1 - k * 1.1));
    }, true);
    this.act(0.6, (k) => { // la onda que corre por el suelo
      const wide = tall * (0.2 + 1.9 * (1 - (1 - k) ** 2)) * force;
      stage.oval(x, floor, wide, wide * 0.2, '#ffd9a0', { alpha: (1 - k) * 0.8, ring: tall * 0.05 * (1 - k) + 1, soft: tall * 0.03 });
    }, true);
    this.flare(x, floor, tall * 1.7, '#ff9a3c');
    TALENT_PIECES.rocks.forEach((rock) => {
      const chunk = (part, px, py, size, turn, alpha) => this.piece(rock, px, Math.min(py, floor), size, size, { turn, alpha });
      stage.spray(x, floor - tall * 0.03, { many: 7, speed: tall * 3.9 * force, angle: -Math.PI / 2, open: 1.9, fall: tall * 6.5, life: 1.05, size: tall * 0.19, grow: 0.9, spin: 11, add: 0, draw: chunk });
    });
    stage.spray(x, floor, { many: 24, color: '#ff9a3c', speed: tall * 2.6, angle: -Math.PI / 2, open: 1.6, fall: tall * 3, life: 0.9, size: tall * 0.06 });
    for (let i = -2; i <= 2; i++) this.puff(x + i * tall * 0.35 * force, 5);
    this.shake = 0.9 * force;
    arena.boom();
  },

  /** Dos Espadas: carrera y dos tajos de fuego en cruz. */
  async smite_blades(f, b, turn, land) {
    const { stage, tall } = this;
    for (let i = 0; i < 12; i++) this.hold(f).forEach(([x, y]) => this.flame(x + (Math.random() - 0.5) * tall * 0.16, y + (Math.random() - 0.4) * tall * 0.4, tall * 0.2));
    arena.roar(0.45, 0.4, 700, 1800);
    Object.assign(f, { pose: 'run', isRunning: true, still: false });
    await stage.go(f, { x: b.home - f.way * tall * 0.62 }, Math.max(0.22, Math.min(0.4, Math.abs(b.home - f.x) / (tall * 7))), { how: 'in' });
    if (turn !== this.turn) return;
    for (const [i, tilt] of [-1, 1].entries()) {
      Object.assign(f, { pose: i ? 'cheer' : 'strike', still: true, isRunning: false, flat: 0.9 });
      stage.go(f, { flat: 1 }, 0.16, { how: 'back' });
      this.slash(b.home, this.floor - tall * 0.56, tilt, f.way, 1);
      arena.swish();
      sound.tone(i ? 1500 : 1150, { length: 0.16, volume: 0.12, slideTo: 420 });
      if (i) land(); else this.shake = 0.24;
      await this.wait(0.17);
      if (turn !== this.turn) return;
    }
    f.pose = 'strike';
    await this.wait(0.36);
  },

  /** Un tajo de fuego que se queda ardiendo un momento. tilt: hacia qué lado cae. */
  slash(x, y, tilt, way, force) {
    const { stage, tall } = this;
    const size = tall * 0.62 * force;
    const line = stage.curve(x - way * size, y - tilt * size * 0.8, x + way * size * 0.2, y - tilt * size * 0.05 - size * 0.22, x + way * size, y + tilt * size * 0.8, 16);
    this.act(0.75, (k, step) => {
      const shown = line.slice(0, Math.max(2, Math.ceil(line.length * Math.min(1, k / 0.13))));
      const thin = (u) => Math.sin(Math.min(1, u * 0.96 + 0.04) * Math.PI) * (1 - k * 0.75);
      stage.path(shown, (u) => size * 0.3 * thin(u), '#ff4a10', { alpha: 0.6 * (1 - k), add: 0.5 });
      stage.path(shown, (u) => size * 0.17 * thin(u), '#ffa52e', { alpha: 0.95 * (1 - k * k) });
      stage.path(shown, (u) => size * 0.075 * thin(u), '#fffbe0', { alpha: 1 - k * k });
      if (Math.random() < step * 60 * (1 - k)) { const [fx, fy] = shown[Math.floor(Math.random() * shown.length)]; this.flame(fx, fy, tall * 0.12); }
    });
  }
});

/** El botón de la habilidad y cuándo se puede usar. Las usadas van en listas de { n, kind, spared, stolen, haunts }: la del jugador, state.skills. */
const talent = {
  HITS: 2,   // aciertos que carga cada uso
  uses(kind = this.kind) { return TALENTS[kind].uses || 2; }, // por duelo (private.skill_uses)
  shown: '', // lo último que se anunció como listo

  /** ¿Vale en esta partida? Con amigos cerca, si las lleva el teléfono que creó la sala (NearRoom); en la práctica, una activa solo cuando se enseña. */
  allowed() {
    const { game, room } = state;
    return arena.is() && (!near.owns(game.id) || Boolean(room && room.talents)) && (!game.tutorial || tutorial.lends || this.passive());
  },

  get kind() { return state.skills.length ? state.skills[0].kind : arena.mine; },
  get hits() { return state.game.tutorial ? this.HITS : state.results.filter(Boolean).length; },
  passive(kind = this.kind) { return Boolean(TALENTS[kind].passive); },

  /** Las que manda el servidor de una partida: { n, kind, spared, list }, o null. */
  list(used) { return used ? used.list || [used] : []; },
  /** Puntos que salvaron o quitaron (en negativo, que dieron) hasta la pregunta n. */
  sum(list, what, n = Infinity) { return list.reduce((sum, use) => sum + (use.n <= n && use[what] || 0), 0); },
  at(list, n) { return list.find((use) => use.n === n); },

  /** Las preguntas del golpe (como private.strike_turn). */
  isStrike(n) { return state.game.tutorial ? n === 2 : (n === 2 || n === 5) && n <= duelLength(); },
  /** Que no hay que tocar nada; con Macario sí: marca dos. */
  alone() { return TALENTS[this.kind].byHand ? '' : t('talentAuto'); },
  /** ¿Actúa una continua en la pregunta n? */
  acts(kind, n) {
    const { when = 'strike' } = TALENTS[kind];
    return when === 'all' || (when === 'last' ? n === duelLength() : this.isStrike(n));
  },
  /** La que está puesta en la pregunta n. */
  live(list, kind, n) { return this.passive(kind) ? (this.acts(kind, n) ? kind : '') : this.at(list, n) ? kind : ''; },

  /** Cuánto lleva cargado el próximo uso, de 0 a 1; hits: aciertos. */
  load(list, kind, hits) {
    if (this.passive(kind)) return 0.3;
    if (list.length >= this.uses(kind)) return 0;
    return Math.min(1, hits / this.HITS - list.length);
  },

  /** El rival que está enfrente, el de la sala o el de la partida grabada; null si no hay (como private.facing). */
  get rival() { const { room, challenge } = state; return room ? (room.players ? null : room.rival || null) : challenge && challenge.points ? challenge : null; },
  /** ¿Hay un rival al que quitarle puntos? */
  get hasRival() { const { room, challenge } = state; return room ? !room.players && Boolean(room.rival) : Boolean(challenge); },

  /** Por qué no se puede usar ahora; '' si se puede. */
  why() {
    const round = state.round[state.current];
    if (this.passive()) return 'auto';
    if (this.at(state.skills, state.current + 1)) return 'on';
    if (state.skills.length >= this.uses()) return 'talentSpent';
    if (this.load(state.skills, this.kind, this.hits) < 1) return 'talentLeft';
    if (this.kind === 'lantern' && this.rival && state.current + 1 >= duelLength()) return 'talentNext';
    return state.phase !== 'question' || round.revealing || Number.isInteger(round.revealed) ? 'wait' : '';
  },

  /** Con cada cambio de la partida (renderGame). */
  draw(round) {
    const button = $('talent');
    const isShown = this.allowed() && !round.globe && !round.es.bank;
    button.hidden = !isShown;
    if (!isShown) return;
    const { kind, hits } = this;
    const isAuto = this.passive();
    const why = this.why();
    const isOn = Boolean(this.live(state.skills, kind, state.current + 1));
    const left = this.uses() - state.skills.length;
    const isReady = !isAuto && !isOn && why !== 'talentNext' && this.load(state.skills, kind, hits) === 1;
    const src = `arena/habilidad-${kind}.webp?${TALENT_ART}`;
    const image = button.querySelector('img');
    if (image.getAttribute('src') !== src) image.src = src;
    button.dataset.kind = kind;
    button.style.setProperty('--glow', TALENTS[kind].color);
    button.style.setProperty('--full', isAuto || isOn ? 0 : this.load(state.skills, kind, hits));
    button.classList.toggle('is-ready', isReady);
    button.classList.toggle('is-on', isOn);
    button.classList.toggle('is-auto', isAuto);
    button.classList.toggle('is-spent', ['talentSpent', 'talentNext'].includes(why));
    button.querySelector('.stock').hidden = isAuto || !left;
    button.querySelector('.stock').textContent = '×' + left;
    button.setAttribute('aria-disabled', String(Boolean(why)));
    button.setAttribute('aria-label', [this.about()[0], this.kindName(), this.about()[1], this.stateText()].filter(Boolean).join('. '));
    const key = [state.game.id, left].join();
    if (isReady && this.shown !== key && !state.game.tutorial) {
      this.shown = key;
      [659, 880, 1319].forEach((freq, i) => sound.tone(freq, { delay: 0.45 + i * 0.09, length: 0.4, volume: 0.13 }));
    }
  },

  about() { return TEXT[state.lang].talents[this.kind]; },
  /** «Habilidad activa» o «Habilidad continua». */
  kindName(kind = this.kind) { return TEXT[state.lang].talentKinds[this.passive(kind) ? 1 : 0]; },
  stateText() {
    if (this.passive()) return '';
    if (state.skills.length >= this.uses()) return t('talentSpent').replace(/\.$/, '');
    const missing = Math.max(0, this.HITS * (state.skills.length + 1) - this.hits);
    return missing ? TEXT[state.lang].talentLeft[missing] || '' : t('talentReady');
  },

  /** Lo que se lee al dejar el dedo sobre el botón. */
  tip() {
    const [name, help] = this.about();
    return [`${name} · ${this.kindName()}`, help + ' ' + (this.passive() ? this.alone() : t('talentWhen', { n: this.uses() }) + ' ' + this.stateText())];
  },

  /** Aviso bajo la pregunta: los espíritus de un rival, la segunda respuesta de Macario o la habilidad que está puesta. */
  note() {
    const { rival } = this;
    const round = state.round[state.current];
    const n = state.current + 1;
    if (this.isVeiled(round)) return t('talentVeiled', { name: rival ? rival.name : '' });
    if (Number.isInteger(round.marked)) return t('talentMark');
    if (!this.allowed()) return '';
    const kind = this.live(state.skills, this.kind, n);
    const blind = rival && (this.at(state.skills, n - 1) || {}).haunts ? t('talentBlind', { name: rival.name }) : '';
    if (!kind || (kind === 'valentine' && n > 1)) return blind;
    const { talentOn, talentSolo, talentGroup } = TEXT[state.lang];
    if (state.room && state.room.players && talentGroup[kind]) return talentGroup[kind];
    if (!this.hasRival && talentSolo[kind]) return talentSolo[kind];
    const [row, before] = [this.row(), state.results.filter(Boolean).length];
    if ((kind === 'bloom' && !row) || (kind === 'harvest' && !before) || (kind === 'vine' && !state.stake)) return '';
    if (kind === 'banner' && rival && duelPoints() >= this.standing(n - 1).score) return '';
    const text = talentOn[kind].replace('{name}', () => (rival || state.challenge || { name: '' }).name).replace('{n}', kind === 'bloom' ? 15 * Math.min(5, row) : 20 * before);
    return blind ? blind + ' ' + text : text;
  },

  /** Aciertos seguidos que lleva. */
  row() { const { results } = state; return results.length - 1 - results.lastIndexOf(false); },

  /** ¿Le tapan las opciones los espíritus de Jack? El servidor no las manda hasta que responde. */
  isVeiled(round) { return Boolean(round.haunted) && !['answered', 'idle'].includes(state.phase); },
  /** Ya respondió: se ven las opciones. */
  unveil(question) {
    const round = state.round[state.current];
    if (question && round.haunted) Object.keys(TEXT).forEach((lang) => { if (question[lang]) round[lang] = question[lang]; });
  },

  /** Macario marca dos en las preguntas del golpe: la primera se queda señalada. Da true si aún falta la otra. */
  marks(position) {
    const round = state.round[state.current];
    if (this.kind !== 'skull' || !this.allowed() || !this.isStrike(state.current + 1) || round.globe || round.marked === position) return false;
    if (Number.isInteger(round.marked)) { round.also = position; return false; }
    round.marked = position;
    sound.click();
    renderGame();
    return true;
  },

  /** Lo que sumó, salvó, quitó o dio en esta respuesta, y lo que le hizo la del rival. */
  outcome({ bonus, spared, stolen }) {
    const [name] = this.about();
    const { room, current } = state;
    const lost = this.robbed();
    const { victim } = this.at(state.skills, current + 1) || {};
    const prey = room && room.players && room.players[victim];
    const saved = this.kind === 'lion' ? 'talentSpared' : this.kind === 'harlequin' ? 'talentBonus' : 'talentSaved';
    return [bonus ? t('talentBonus', { name, n: bonus }) : '', spared > 0 ? t(saved, { name, n: spared }) : '', stolen ? t(prey ? 'talentCut' : stolen > 0 ? 'talentStolen' : 'talentGives', { name, rival: prey ? prey.name : '', n: Math.abs(stolen) }) : '',
      lost ? t(lost > 0 ? 'talentLost' : 'talentGiven', { name: this.theirs(), n: Math.abs(lost) }) : ''].filter(Boolean).join(' · ');
  },

  /** En una sala de grupo, quién le quitó puntos al jugador en la pregunta n: su nombre y su habilidad. */
  thieves(n) {
    const { players } = state.room;
    const me = players.findIndex((player) => player.me);
    return players.flatMap(({ name, skill }) => {
      const use = this.at(this.list(skill), n);
      return use && use.victim === me ? [{ name, ...use }] : [];
    });
  },

  /** Cómo se llama la habilidad del rival, o el rival mismo (what: 'fighterNames'). */
  theirs(what = 'talents') {
    const { rival } = this;
    const [use] = this.list(rival && rival.skill);
    const name = TEXT[state.lang][what][use ? use.kind : 'blades'];
    if (!Array.isArray(name)) return name;
    const { room, current } = state;
    return name[0] + (room && room.players ? ` (${this.thieves(current + 1).map((thief) => thief.name).join(', ')})` : '');
  },

  /** Lo que el rival le quitó en la pregunta que se ve. */
  robbed() {
    const { room, challenge, current } = state;
    if (room && room.players) return this.sum(this.thieves(current + 1), 'stolen');
    const use = this.at(this.list(room ? room.rival && room.rival.skill : challenge && challenge.points && challenge.skill), current + 1);
    return use ? use.stolen || 0 : 0;
  },

  /** Lo que el rival le lleva quitado, hasta donde se ha visto. */
  lost() {
    const { room, challenge } = state;
    if (room) return room.me.lost || 0;
    return challenge && challenge.points ? this.sum(this.list(challenge.skill), 'stolen', state.results.length) : 0;
  },

  /** Como private.rob: el rival grabado no puede apostar lo que pierde, así que su apuesta baja en la misma proporción. */
  rob({ score, points, bet = 0 }, stolen) {
    const last = points[points.length - 1] || 0;
    const sign = last > 0 ? 1 : -1;
    const base = Math.max(0, score - sign * bet - last);
    const left = Math.max(0, base - stolen);
    const stake = bet >= base ? left : Math.floor((bet * left) / base / 10) * 10;
    return { score: Math.max(0, left + last + sign * stake), bet: stake };
  },

  /** Ya se sabe qué hizo en la pregunta n: se apunta, y lo que quitó baja del puntaje y de la apuesta del rival grabado.
      skill: la que actuó; taken: lo que le quitó de verdad la del rival grabado, que en su día jugó contra otro. */
  land({ spared = 0, stolen = 0, rival = null, skill = null, taken = null }, n) {
    const use = this.at(state.skills, n);
    if (use) Object.assign(use, { spared, stolen });
    else if (skill) state.skills.push({ n, kind: skill, spared, stolen });
    const { challenge } = state;
    const theirs = challenge && !state.room && this.at(this.list(challenge.skill), n);
    if (theirs && taken !== null) theirs.stolen = taken;
    if (!stolen || !challenge || state.room || !Number.isFinite(challenge.score)) return;
    if (!challenge.points) { challenge.score = Math.max(0, challenge.score - stolen); return; }
    const { score, bet: stake } = rival || this.rob(challenge, stolen);
    challenge.score = score;
    if (challenge.bet !== undefined) challenge.bet = stake;
    this.balance();
  },

  /** Lo que ganó o perdió con su apuesta el rival grabado, para que el marcador acabe en su puntaje. */
  balance() {
    const { challenge } = state;
    challenge.bet_points = challenge.score - challenge.points.reduce((sum, value) => sum + value, this.sum(this.list(challenge.skill), 'spared') - this.sum(state.skills, 'stolen'));
  },

  /** Los espíritus de Jack cambiaron la partida grabada del rival. */
  cut({ points, bet: stake, score, cut = 0 }) {
    const { challenge } = state;
    challenge.points = points;
    if (challenge.bet !== undefined && stake !== undefined) challenge.bet = stake;
    challenge.score = score === undefined ? Math.max(0, challenge.score - cut) : score;
    this.balance();
  },

  /** category: el tema que eligió Baltasar. */
  use(category = '') {
    const why = this.why();
    if (why) {
      const [name, help] = this.about();
      if (why === 'auto') toast(`${name}: ${help} ${this.alone()}`);
      else if (why === 'talentLeft') toast(`${name}: ${t('talentWhen', { n: this.uses() })} ${this.stateText()}.`);
      else if (why !== 'on' && why !== 'wait') toast(t(why));
      return;
    }
    const { kind } = this;
    const { game } = state;
    if (kind === 'magus' && !category) { if (!game.tutorial) topics.open(); return; }
    const { seconds } = TALENTS[kind];
    const n = state.current + 1;
    const round = state.round[state.current];
    const before = state.skills;
    state.skills = [...before, { n, kind, spared: 0, stolen: 0, haunts: kind === 'lantern' && Boolean(this.rival) }];
    if (game.tutorial) {
      if (kind === 'clover') round.removed = tutorial.wrong();
      renderGame();
      coach.next();
      return;
    }
    clock.freeze(seconds);
    round.isSwapping = kind === 'magus'; // no se responde mientras llega la otra
    renderGame();
    const isHere = () => state.game === game && state.current + 1 === n;
    const request = online.call('use_skill', { p_game: game.id, p_n: n, ...(category && { p_category: category }) }, 1).then((result) => {
      if (state.game !== game) return;
      state.skills = this.list(result);
      if (result.removed) round.removed = result.removed;
      if (result.rival && !state.room) this.cut(result.rival);
      if (!result.question) return;
      Object.assign(round, result.question, { isSwapping: false, topic: category });
      if (isHere() && state.phase === 'question') beginQuestion(); // con el reloj entero
    }, (error) => {
      if (state.game !== game) return;
      state.skills = before;
      round.isSwapping = false;
      if (isHere() && state.phase === 'question') clock.freeze(-seconds);
      toast(t({ bad_category: 'talentNoTheme', skill_next: 'talentNext' }[error.message] || 'powerError'));
    }).then(() => { if (state.game === game && state.screen === 'game') renderGame(); });
    powerRequest = Promise.all([powerRequest, request]);
  },

  /** Cómo va el rival grabado tras la pregunta n: { hit, score }. */
  standing(n) {
    const { rival } = this;
    if (state.room) return { hit: Boolean(rival.hits[n - 1]), score: rival.score };
    const points = rival.points.slice(0, n);
    return { hit: points[n - 1] > 0, score: Math.max(0, points.reduce((sum, value) => sum + value, this.sum(this.list(rival.skill), 'spared', n) - this.sum(state.skills, 'stolen'))) };
  },

  /** La del jugador cuando no hay servidor, en la práctica y en los duelos sin internet: effect, con lo que lleva la partida. */
  reckon(isHit, points, speed, seconds) {
    const { kind, rival } = this;
    const n = state.current + 1;
    if (!this.allowed() || !(this.passive() ? this.acts(kind, n) : this.at(state.skills, n))) return { bonus: 0, spared: 0, stolen: 0, skill: null };
    return this.effect(kind, {
      isHit, points, speed, seconds, before: state.results.filter(Boolean).length, row: this.row(), stake: state.stake, isDouble: Number.isInteger(state.round[state.current].also),
      score: duelPoints(), rival: rival && { ...this.standing(n), before: this.standing(n - 1).score }
    });
  },

  /** Lo que hace una habilidad en una pregunta: como private.apply_skill y private.meet.
      points: lo que valió la pregunta; speed: lo que vale al responder entonces, sin el doble del golpe fuerte; seconds: lo que tardó; before y row: aciertos que
      llevaba, en total y seguidos; stake: lo apostado; isDouble: marcó dos (Macario); score: sus puntos de antes; rival: null si no hay uno solo enfrente. */
  effect(kind, { isHit, points, speed, seconds, before = 0, row = 0, stake = 0, isDouble = false, score = 0, rival = null }) {
    const out = { bonus: 0, spared: 0, stolen: 0, skill: null };
    const third = Math.round(points / 3);
    const isCoal = Math.random() < 2 / 3;
    if (kind === 'lion') { if (isHit) out.bonus = 50; else out.spared = Math.floor(speed / 2); }
    if (kind === 'ember' && isHit && seconds < 4) out.bonus = points;
    if (kind === 'harvest' && isHit) out.bonus = 20 * before;
    if (kind === 'mace' && isHit) out.bonus = third;
    if (kind === 'blades' && isHit) { if (rival) out.stolen = Math.min(third, rival.score); else out.bonus = third; } // a quien está en 0 no le quita nada
    if (kind === 'bloom' && isHit) out.bonus = 15 * Math.min(5, row);
    if (kind === 'vine' && !isHit) out.spared = Math.floor(stake / 2);
    if (kind === 'skull' && isDouble) out.skill = kind;
    if (kind === 'harlequin' && (rival ? !rival.hit : isHit)) out[isHit ? 'bonus' : 'spared'] = rival ? 100 : 50;
    if (kind === 'lantern' && !rival && isHit) out.bonus = 50;
    if (kind === 'banner' && isHit) out.bonus = !rival ? Math.round(points / 2) : score < rival.before ? points : 0;
    if (kind === 'valentine') {
      if (!rival) out.bonus = isHit ? 10 : 0;
      else if (rival.hit && isHit) out.bonus = 30;
      else if (rival.hit) out.spared = out.stolen = -Math.min(15, score) || 0;
    }
    if (kind === 'frost' && isHit) {
      if (!rival) out.bonus = isCoal ? Math.round(points / 2) : 0;
      else if (rival.score > 1) out.stolen = Math.round(rival.score / 3) * (isCoal ? 1 : -1);
    }
    if (!this.passive(kind) || out.bonus || out.spared || out.stolen) out.skill = kind;
    return out;
  },

  /** Adónde va lo que lanza, en puntos de la escena: al reloj, o a otra parte (id). Si no cae dentro de la escena, sale por arriba. */
  target(id = 'timer') {
    const { scene } = arena;
    const { stage } = scene;
    const own = $('arena').getBoundingClientRect();
    const at = $(id).getBoundingClientRect();
    const [x, y] = [(at.left + at.width / 2 - own.left) * stage.width / own.width, (at.top + at.height / 2 - own.top) * stage.height / own.height];
    if (y < 0 || y > stage.height) return { x: Math.max(0, Math.min(stage.width, x)), y: y < 0 ? -stage.height * 0.4 : stage.height * 1.5, size: scene.tall * 0.9, out: true };
    return { x, y, size: Math.max(90, Math.min(at.width * 0.5, 170)) };
  }
};
