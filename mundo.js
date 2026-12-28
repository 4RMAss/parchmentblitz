/* El planeta: en geografía, algunas preguntas no tienen opciones y se responden señalando el lugar en un globo en 3D.
   Gana más puntos quien más se acerca (private.near_points, en supabase/schema.sql). Lo dibuja motor.js; donde no hay WebGL,
   el mapa sale plano. Se carga antes que script.js. */
'use strict';

const MUNDO_TEXT = {
  es: {
    globeHelp: 'Gira el planeta y toca el lugar',
    globeAgain: 'Toca otro sitio para cambiarlo',
    globeSend: 'Aquí es',
    globeLabel: 'Planeta. Se gira con el dedo o con las flechas; Intro señala el centro.',
    globeCloser: 'Acercar',
    globeFarther: 'Alejar',
    globeRight: '¡En el blanco! {place}. +{points}',
    globeGood: '{place}: ¡a {km} km! +{points}',
    globeBad: '{place}: a {km} km. 0 puntos',
    globeLate: '¡Se agotó el tiempo! Era {place}',
    globeOn: '¡Está aquí! {place}',
    globeMe: 'Tú',
    globeKm: '{km} km',
    tutMenuGlobe: '¡Novedad en geografía! En cada partida, dos preguntas se responden en un planeta: gíralo, toca el lugar y pulsa «Aquí es». Cuanto más cerca, más puntos.'
  },
  en: {
    globeHelp: 'Spin the planet and tap the place',
    globeAgain: 'Tap another spot to change it',
    globeSend: 'Right here',
    globeLabel: 'Planet. Spin it with your finger or the arrow keys; Enter marks the centre.',
    globeCloser: 'Zoom in',
    globeFarther: 'Zoom out',
    globeRight: 'Bullseye! {place}. +{points}',
    globeGood: '{place}: only {km} km away! +{points}',
    globeBad: '{place}: {km} km away. 0 points',
    globeLate: 'Time is up! It was {place}',
    globeOn: 'It is right here! {place}',
    globeMe: 'You',
    globeKm: '{km} km',
    tutMenuGlobe: 'New in geography! In every game, two questions are answered on a planet: spin it, tap the place and press “Right here”. The closer you are, the more points.'
  }
};

const globe = {
  SECONDS: 20,       // como private.limit_ms
  RUSH: 8,           // segundos que quita «Prisa»; como private.rush
  round: null,       // la pregunta que se está viendo
  pin: null,         // lo que señaló el jugador: { lat, lon, age }
  place: null,       // el lugar correcto, cuando ya se sabe
  asked: {},         // imágenes pedidas
  rivals: [],        // lo que señalaron los demás: [{ lat, lon, name }]

  is(category) { return String(category).split('+').includes('geography'); },

  /** Lo que se envía al servidor; null si no señaló nada. */
  answer() { return this.pin && this.pin.lat.toFixed(3) + ',' + this.pin.lon.toFixed(3); },

  /** Prepara el globo antes de que haga falta: el mapa tarda en llegar. */
  prepare() {
    if (this.stage) { this.load(); return; }
    if (this.isFlat) return;
    try {
      const stage = new motor.Stage($('globeCanvas'), { sharp: 2, most: 1.6e6 });
      this.stage = stage;
      this.ball = new motor.Globe(stage, stage.picture(null));
      this.flags = [];
      this.stars = Array.from({ length: 30 }, (_, i) => [Math.random(), Math.random(), 0.5 + (i % 4) * 0.25]);
      this.load();
      stage.touch({
        down: () => { this.ball.spin = { lat: 0, lon: 0 }; this.ball.isIdle = false; this.last = null; },
        move: (spot, event, isDown) => {
          if (!isDown) return;
          const now = performance.now();
          if (this.last) this.ball.drag(spot.x - this.last.x, spot.y - this.last.y, Math.max(0.008, (now - this.last.now) / 1000));
          this.last = { ...spot, now };
        },
        up: () => { if (this.last && performance.now() - this.last.now > 90) this.ball.spin = { lat: 0, lon: 0 }; this.last = null; },
        tap: (spot) => this.put(this.ball.pick(spot.x, spot.y)),
        pinch: (k) => { this.last = null; this.grow(k); }
      });
    } catch { // sin WebGL: el mapa plano
      this.stage = null;
      this.isFlat = true;
      $('globeCanvas').hidden = true;
      $('globeFlat').hidden = false;
      $('globeFlat').querySelector('img').src = mapUrl('mundo');
    }
  },

  /** Lo que aún no haya llegado. Si falla la conexión, se vuelve a pedir en la siguiente pregunta. */
  load() {
    const get = (name, use, options) => {
      if (this.asked[name]) return;
      this.asked[name] = true;
      motor.load(mapUrl(name)).then((image) => use(this.stage.picture(image, options)), () => { this.asked[name] = false; });
    };
    get('mundo', (picture) => { this.ball.picture = picture; this.isReady = true; }, { mips: true });
    [0, 1, 2].forEach((seat) => get('bandera_' + seat, (picture) => { this.flags[seat] = picture; }));
  },

  grow(k) {
    if (!this.ball) return;
    this.ball.isIdle = false;
    this.ball.zoom = Math.max(1, Math.min(6, this.ball.zoom * k));
  },

  /** ¿Se puede señalar ahora mismo? */
  playing() { return state.phase === 'question' && !coach.step && this.round && !this.round.revealing && !this.round.place; },

  put(spot) {
    if (!spot || !this.playing()) return;
    this.pin = { ...spot, age: 0 };
    if (this.ball) this.ball.isIdle = false;
    sound.unlock();
    sound.knock(700, 0.8);
    sound.tone(330, { length: 0.09, volume: 0.2, slideTo: 220 });
    this.draw(this.round);
  },

  send() { if (this.pin && this.playing()) finishQuestion(null); },

  /** Se llama cada vez que se dibuja la partida. */
  draw(round) {
    this.prepare();
    if (this.round !== round) {
      this.round = round;
      this.pin = this.place = null;
      this.rivals = [];
      this.sent = '';
      if (this.ball) Object.assign(this.ball, { lat: 12, lon: -45, zoom: 1, spin: { lat: 0, lon: 0 }, isIdle: true });
    }
    if (this.stage) this.stage.start((step) => this.frame(step));
    if (round.place && !this.place) this.reveal(round.place);
    if (this.place) this.meet();
    const { place } = round;
    $('globeSend').hidden = Boolean(place);
    $('globeSend').disabled = !this.pin || !this.playing();
    $('globeHint').textContent = place ? '' : t(this.pin ? 'globeAgain' : 'globeHelp');
    if (!this.stage) this.drawFlat();
  },

  /** Los rivales: en una sala, los que ya respondieron; contra una partida ya jugada, lo que señaló entonces. */
  meet() {
    const { room, challenge } = state;
    const here = room && room.n === state.current + 1;
    const list = here && room.players ? room.players.filter((p) => !p.me && p.pin).map((p) => [p.name, p.pin])
      : here && room.rival && room.rival.pin ? [[room.rival.name, room.rival.pin]]
        : this.round.rivalPin && challenge ? [[challenge.name, this.round.rivalPin]] : [];
    if (list.length === this.rivals.length) return;
    this.rivals = list.map(([name, [lat, lon]], i) => this.rivals[i] || { name, lat, lon, age: -0.3 * i });
  },

  /** Enseña dónde estaba: la distancia se dibuja sobre el planeta. */
  reveal({ at, pin }) {
    const [lat, lon] = at;
    this.place = { lat, lon, age: -0.55, part: 0 };
    if (pin) this.pin = { lat: pin[0], lon: pin[1], age: (this.pin && this.pin.age) || 1 };
    if (!this.ball) return;
    const far = this.pin ? motor.kilometers(this.pin, this.place) / 6371 : 0; // en radianes
    // La vista queda entre los dos puntos y tan cerca como quepan
    const middle = this.pin && far < 2.8 ? motor.middle(this.pin, this.place) : this.place;
    this.ball.isIdle = false;
    this.ball.fly(middle.lat, middle.lon, 0.75, Math.max(1, Math.min(3.4, 0.55 / Math.sin(Math.max(0.05, Math.min(far, 3) / 2)))));
    this.stage.go(this.place, { part: 1 }, 0.7, { late: 0.6 });
  },

  frame(step) {
    const { stage, ball } = this;
    const { width: w, height: h } = stage;
    for (const [x, y, size] of this.stars) stage.disc(x * w, y * h, size, '#f4e4bc', { alpha: 0.25 + 0.2 * Math.sin(stage.time * 1.4 + x * 40) });
    if (ball.isIdle && this.isReady) ball.lon += 5 * step;
    Object.assign(ball, { x: w / 2, y: h / 2, radius: Math.min(w, h) / 2 * 0.93 });
    ball.draw(step);
    const { place, pin } = this;
    if (place && pin && place.part) {
      ball.arc(pin, place, 5, '#2b170c', place.part, { alpha: 0.7 });
      ball.arc(pin, place, 2.6, '#f3dc8c', place.part);
    }
    this.rivals.forEach((rival) => this.flag(rival, 1, step, rival.name));
    if (pin) this.flag(pin, 0, step, place && this.rivals.length ? t('globeMe') : '');
    if (place) {
      this.flag(place, 2, step);
      const at = ball.find(place.lat, place.lon);
      if (at.z > 0 && place.age > 0) stage.disc(at.x, at.y, 7 + 14 * ((stage.time * 0.9) % 1), '#9be07a', { ring: 2, alpha: 0.9 * (1 - (stage.time * 0.9) % 1) });
      if (pin && place.part === 1) this.label(t('globeKm', { km: ranks.number(this.round.place.km) }), w / 2, h - 18, 15, '#f3dc8c');
    }
  },

  /** Una bandera clavada en el suelo. seat: 0, la del jugador; 1, la de un rival; 2, el lugar correcto. */
  flag(spot, seat, step, name = '') {
    const picture = this.flags[seat];
    spot.age += step;
    const at = this.ball.find(spot.lat, spot.lon);
    if (!picture || at.z < 0.02 || spot.age <= 0) return;
    const drop = 1 - motor.ease.bounce(Math.min(1, spot.age / 0.45));
    const [wide, high] = [34, 41];
    this.stage.oval(at.x, at.y, 5 + 3 * drop, 3, '#000', { alpha: 0.45, soft: 3 });
    this.stage.sprite(picture, at.x + wide * 0.4, at.y - high / 2 - drop * 46, wide, high);
    if (name) this.label(name, at.x, at.y + 12, 12, '#f4e4bc');
  },

  label(text, x, y, size, color) {
    const { stage } = this;
    const look = { font: 'Lora, Georgia, serif', weight: 700, color };
    const { wide } = stage.glyph(text, size, look);
    const middle = Math.max(wide / 2 + 10, Math.min(stage.width - wide / 2 - 10, x));
    stage.box(middle, y, wide + 14, size * 1.6, size * 0.8, '#1b110c', { alpha: 0.82 });
    stage.text(text, middle, y, size, look);
  },

  drawFlat() {
    const spots = [this.pin && [this.pin, 0], ...this.rivals.map((rival) => [rival, 1]), this.place && [this.place, 2]].filter(Boolean);
    $('globeFlat').querySelectorAll('i').forEach((el) => el.remove());
    spots.forEach(([{ lat, lon }, seat]) => {
      const flag = document.createElement('i');
      flag.style.cssText = `left:${(lon + 180) / 3.6}%;top:${(90 - lat) / 1.8}%;background-image:url(${mapUrl('bandera_' + seat)})`;
      $('globeFlat').append(flag);
    });
  },

  /** Lo que se dice al responder. */
  outcome({ type, points }, place) {
    const name = place[state.lang];
    if (type === 'timeout') return t('globeLate', { place: name });
    return t(type === 'bad' ? 'globeBad' : place.km <= 50 ? 'globeRight' : 'globeGood', { place: name, km: ranks.number(place.km || 0), points });
  },

  /** Deja de dibujar cuando no se ve. */
  rest() {
    if (this.stage) this.stage.stop();
    this.round = null;
  },

  init() {
    $('globeSend').addEventListener('click', () => { sound.click(); this.send(); });
    $('globeCloser').addEventListener('click', () => { sound.click(); this.zoom(1.6); });
    $('globeFarther').addEventListener('click', () => { sound.click(); this.zoom(1 / 1.6); });
    $('globeCanvas').addEventListener('keydown', (event) => {
      const turn = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[event.key];
      if (turn) this.ball.drag(...turn);
      else if (event.key === 'Enter' || event.key === ' ') this.put({ lat: this.ball.lat, lon: this.ball.lon });
      else if (event.key === '+' || event.key === '-') this.zoom(event.key === '+' ? 1.6 : 1 / 1.6);
      else return;
      event.preventDefault();
    });
    $('globeFlat').addEventListener('click', (event) => {
      const box = event.currentTarget.getBoundingClientRect();
      this.put({ lat: 90 - (event.clientY - box.top) / box.height * 180, lon: (event.clientX - box.left) / box.width * 360 - 180 });
    });
  },

  zoom(k) {
    if (!this.ball) return;
    this.ball.isIdle = false;
    this.stage.go(this.ball, { zoom: Math.max(1, Math.min(6, this.ball.zoom * k)) }, 0.25);
  }
};
