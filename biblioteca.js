/* «La Biblioteca perdida», parte de «Pergamino Roto»: 12 láminas rotas en 9 trozos. Cada trozo se repara acertando una palabra, solo o con hasta
   dos amigos, y la lámina completa se queda en el álbum con su leyenda. `books` son el álbum y el taller; `TORN`, la forma de los trozos.
   Las láminas, los premios y las palabras los lleva el servidor (supabase/schema.sql); cada palabra se juega como un asalto (`siege`, en reinos.js).
   Se carga antes que script.js. */
'use strict';

const PLATES = ['griffin', 'tower', 'giant', 'george', 'sword', 'joust', 'robin', 'piper', 'vinland', 'stone', 'pharos', 'avalon'];
const BOOK_ART = 'v=1';

const BOOKS_TEXT = {
  es: {
    library: 'La Biblioteca perdida',
    bookCard: 'Repara láminas y descubre sus leyendas',
    bookCardGo: '{n} de 12 láminas reparadas',
    bookCardAll: '¡Las 12 láminas reparadas!',
    bookLoading: 'Abriendo la Biblioteca…',
    bookError: 'No se pudo abrir la Biblioteca. Revisa tu conexión.',
    bookBack: 'Volver a Pergamino Roto',
    bookTomes: ['Bestiario', 'Reyes y caballeros', 'Sabios y viajeros'],
    bookTome: 'Tomo {n}',
    bookTomeLocked: 'Completa el tomo {n} para abrir este',
    bookCount: 'Láminas reparadas: {n} de 12',
    bookPlate: 'Lámina {n}',
    bookPieces: '{n} de 9 trozos',
    bookNew: 'Sin empezar',
    bookPlates: ['El grifo y el oro', 'La torre de los dos dragones', 'El hueso del gigante', 'San Jorge y el dragón', 'La espada en la piedra', 'El mejor caballero del mundo', 'El arquero del bosque', 'El flautista de Hamelín', 'La tierra de Vinland', 'La piedra filosofal', 'El faro de Alejandría', 'La isla de Ávalon'],
    bookLegends: [
      'Los griegos contaban que los grifos, mitad águila y mitad león, guardaban el oro de unas montañas lejanas de Asia. Una historiadora cree que la leyenda nació de los esqueletos con pico del Protoceratops, un dinosaurio, que los viajeros encontraban en el desierto de Gobi.',
      'El rey Vortigern levantaba una torre que cada noche se derrumbaba. El joven Merlín le explicó por qué: debajo peleaban un dragón rojo y uno blanco. El rojo sigue hoy en la bandera de Gales.',
      'Cuentan que en 1443, al cavar los cimientos de una torre de la catedral de Viena, apareció un hueso enorme. Lo creyeron de un gigante y lo colgaron en la puerta. En realidad era de un mamut.',
      'Un dragón exigía cada día dos ovejas y, cuando se acabaron, una persona. Jorge lo venció y salvó a la princesa. La historia se hizo famosa en toda Europa gracias a «La leyenda dorada», un libro del siglo XIII.',
      'Solo el verdadero rey podía sacar la espada, y lo consiguió Arturo, un muchacho a quien nadie conocía. Muchos creen que era Excálibur, pero en varios relatos son dos espadas distintas: Excálibur se la dio la Dama del Lago.',
      'Guillermo el Mariscal no heredó tierras y se ganó la vida en los torneos. Al final de sus días contaba que había vencido a unos 500 caballeros. Terminó gobernando Inglaterra en nombre de un rey de nueve años.',
      'Robin Hood nació en las baladas inglesas de la Edad Media. En las primeras no era un noble, sino un hombre del pueblo que burlaba al sheriff de Nottingham. La flecha que parte en dos a otra llegó con las novelas, siglos después.',
      'Un flautista libró a Hamelín de las ratas y, como no le pagaron, se llevó a los niños. Los registros del pueblo recuerdan que 130 niños se marcharon en 1284. Las ratas entraron en el cuento casi tres siglos más tarde.',
      'Hacia el año 1000, el vikingo Leif Erikson llegó a una tierra que llamó Vinland: era América, casi 500 años antes que Colón. En Terranova se encontraron las casas de un poblado vikingo.',
      'Los alquimistas buscaban una piedra capaz de convertir el plomo en oro y de alargar la vida. Nunca la encontraron, pero de sus hornos y sus frascos nació buena parte de la química.',
      'Medía unos 100 metros y guiaba a los barcos con un gran fuego. Fue una de las siete maravillas del mundo antiguo. Varios terremotos lo derribaron, y con sus piedras se levantó una fortaleza que sigue en pie.',
      'Herido en su última batalla, el rey Arturo fue llevado a Ávalon, la isla de las manzanas, donde lo cuidó el hada Morgana. La leyenda dice que algún día volverá.'
    ],
    pieceSizes: ['Palabra corta', 'Palabra mediana', 'Palabra larga'],
    pieceLetters: ['hasta 5 letras', '6 o 7 letras', '8 letras o más'],
    pieceShort: ['corta', 'mediana', 'larga'],
    pieceLabel: 'Trozo {n}: {theme}, {size}',
    pieceDoneBy: 'Trozo {n}: lo reparó {name}',
    pieceHeld: '{name} lo está reparando',
    piecePick: 'Elige un trozo roto. Las palabras largas dan más plata.',
    pieceGo: 'Reparar este trozo',
    pieceWon: '¡Trozo reparado!',
    pieceLost: '¡Casi! El trozo ahora pide otro tema.',
    pieceGone: 'Ese trozo ya está reparado.',
    pieceOffline: 'No se pudo tomar el trozo. Revisa tu conexión.',
    pieceBreak: 'Se perdió la conexión. Vuelve a elegir el trozo.',
    seals: ['', 'Sello rojo', 'Sello de plata', 'Sello de oro'],
    sealNow: ['', 'Con {n} fallos: sello rojo', 'Con {n} fallos: sello de plata', 'Sin fallos: sello de oro'],
    sealOne: '1 fallo: sello de plata',
    pagePrize: 'Al completarla',
    pageDone: '¡Lámina reparada!',
    pageDoneBy: '¡{name} puso el último trozo!',
    pageNoPrize: 'Para llevarte una lámina hay que reparar al menos 2 de sus trozos.',
    pageTome: 'Tomo completo: +2 diamantes',
    pageAll: 'Las 12 láminas: +4 diamantes y el título «{title}»',
    pageGold: 'Incluye 10 de oro por el sello de oro',
    pageNext: 'Siguiente lámina',
    pageAgain: 'Mejorar sello',
    pageAgainNote: 'Sin fallos, el sello pasa a ser de oro y ganas 10 de oro.',
    pageBack: 'Biblioteca',
    pageGoneText: 'Esa lámina ya está completa o no existe.',
    pageFull: 'Esa lámina ya tiene 3 reparadores.',
    pageReady: 'Escribe la palabra antes de que se acabe el tiempo',
    pagePieces: '{n} trozos',
    pagePiece: '1 trozo',
    pageHelp: 'Pedir ayuda',
    pageHelpTitle: 'Reparar con amigos',
    pageHelpText: 'Hasta 3 jugadores pueden reparar esta lámina, a la vez o en distintos momentos. Quien repare 2 trozos o más se la lleva a su álbum.',
    pageHelpNone: 'Aún no tienes amigos en el juego. Mándales el código o el enlace.',
    pageAsked: 'Avisado',
    pageAsk: 'Avisar',
    pageHelpSent: 'Le llegará a sus Mensajes: {name}',
    pageCode: 'Código de la lámina',
    pageInvite: '{name} te pide ayuda para reparar la lámina «{plate}».',
    pageInviteText: '📜 {name} te pide ayuda en ParchmentBlitz para reparar la lámina «{plate}». Código: {code}',
    pageJoin: 'Ayudar a repararla',
    pageJoinHelp: 'Cada trozo se repara acertando una palabra. Con 2 trozos o más, la lámina también será tuya.',
    claimTitle: '¡Reparaste un trozo de una lámina!',
    claimWhole: '¡Completaste una lámina!',
    claimText: '«{plate}», {n} de 9 trozos',
    claimHint: 'Con 3 aciertos o más en una partida también reparas un trozo de la Biblioteca.',
    quitPage: '¿Dejar esta palabra? Contará como un fallo.',
    msgPage: '{name} te pide ayuda con una lámina',
    msgPageClosed: 'Ya no hace falta',
    msgPageGo: 'Ayudar',
    msgPlate: '{name} terminó una lámina que reparaste',
    tutBook1: 'Esta es la Biblioteca perdida. Sus 12 láminas se rompieron en trozos, y cada una esconde una leyenda. Empieza por la primera.',
    tutBook2: 'Las láminas están en tres tomos. Al completar un tomo se abre el siguiente y ganas 2 diamantes.',
    tutBook3: 'Cada lámina reparada te da un cofre de oro. Y al jugar una partida normal de Pergamino Roto con 3 aciertos o más, también reparas un trozo.',
    tutPage1: 'La lámina está rota en 9 trozos. Cada uno pide una palabra de un tema; los puntos dicen si es corta, mediana o larga.',
    tutPage2: 'Toca un trozo y repáralo. Si aciertas, el trozo vuelve a su sitio y ganas plata y puntos. Si fallas, cambia de tema.',
    tutPage3: 'El sello depende de tus fallos: sin ninguno es de oro; con uno o dos, de plata.',
    tutPage4: 'Con «Pedir ayuda» invitas a tus amigos. Quien repare al menos 2 trozos también se queda la lámina.',
    tutWordsBooks: 'Aquí está la Biblioteca perdida: repara láminas antiguas con palabras, solo o con amigos, y descubre su leyenda.',
    tutMenuBooks: 'Pergamino Roto ahora tiene la Biblioteca perdida: 12 láminas por reparar, solo o con amigos.'
  },
  en: {
    library: 'The Lost Library',
    bookCard: 'Mend plates and uncover their legends',
    bookCardGo: '{n} of 12 plates mended',
    bookCardAll: 'All 12 plates mended!',
    bookLoading: 'Opening the Library…',
    bookError: 'The Library could not be opened. Check your connection.',
    bookBack: 'Back to Torn Scroll',
    bookTomes: ['Bestiary', 'Kings and Knights', 'Sages and Travelers'],
    bookTome: 'Volume {n}',
    bookTomeLocked: 'Complete volume {n} to open this one',
    bookCount: 'Plates mended: {n} of 12',
    bookPlate: 'Plate {n}',
    bookPieces: '{n} of 9 pieces',
    bookNew: 'Not started',
    bookPlates: ['The Griffin and the Gold', 'The Tower of the Two Dragons', 'The Giant’s Bone', 'Saint George and the Dragon', 'The Sword in the Stone', 'The Best Knight in the World', 'The Archer of the Forest', 'The Pied Piper of Hamelin', 'The Land of Vinland', 'The Philosopher’s Stone', 'The Lighthouse of Alexandria', 'The Isle of Avalon'],
    bookLegends: [
      'The Greeks said that griffins, half eagle and half lion, guarded the gold of some far-off mountains in Asia. One historian thinks the legend was born from the beaked skeletons of Protoceratops, a dinosaur, that travelers found in the Gobi Desert.',
      'King Vortigern was building a tower that collapsed every night. Young Merlin told him why: a red dragon and a white one were fighting beneath it. The red one is still on the flag of Wales.',
      'They say that in 1443, while digging the foundations for a tower of Vienna’s cathedral, workers found a huge bone. People took it for a giant’s and hung it at the door. It was really a mammoth’s.',
      'A dragon demanded two sheep every day and, when they ran out, a person. George defeated it and saved the princess. The story became famous all over Europe thanks to “The Golden Legend”, a 13th-century book.',
      'Only the true king could draw the sword, and it was Arthur who did it, a boy nobody knew. Many believe it was Excalibur, but in several tales they are two different swords: Excalibur was given to him by the Lady of the Lake.',
      'William Marshal inherited no land and made his living at tournaments. At the end of his life he said he had beaten some 500 knights. He ended up ruling England in the name of a nine-year-old king.',
      'Robin Hood was born in the English ballads of the Middle Ages. In the first ones he was not a noble but a commoner who outwitted the Sheriff of Nottingham. The arrow that splits another in two came with the novels, centuries later.',
      'A piper rid Hamelin of its rats and, as he was not paid, he took the children away. The town’s records recall that 130 children left in 1284. The rats joined the tale almost three centuries later.',
      'Around the year 1000, the Viking Leif Erikson reached a land he called Vinland: it was America, almost 500 years before Columbus. The houses of a Viking settlement were found in Newfoundland.',
      'Alchemists searched for a stone that could turn lead into gold and make life longer. They never found it, but much of chemistry was born from their furnaces and flasks.',
      'It was about 100 meters tall and guided ships with a great fire. It was one of the seven wonders of the ancient world. Several earthquakes brought it down, and its stones were used to build a fortress that still stands.',
      'Wounded in his last battle, King Arthur was taken to Avalon, the isle of apples, where Morgan le Fay cared for him. Legend says that one day he will return.'
    ],
    pieceSizes: ['Short word', 'Medium word', 'Long word'],
    pieceLetters: ['up to 5 letters', '6 or 7 letters', '8 letters or more'],
    pieceShort: ['short', 'medium', 'long'],
    pieceLabel: 'Piece {n}: {theme}, {size}',
    pieceDoneBy: 'Piece {n}: mended by {name}',
    pieceHeld: '{name} is mending it',
    piecePick: 'Choose a torn piece. Long words give more silver.',
    pieceGo: 'Mend this piece',
    pieceWon: 'Piece mended!',
    pieceLost: 'So close! The piece now asks for another theme.',
    pieceGone: 'That piece is already mended.',
    pieceOffline: 'The piece could not be taken. Check your connection.',
    pieceBreak: 'The connection was lost. Choose the piece again.',
    seals: ['', 'Red seal', 'Silver seal', 'Gold seal'],
    sealNow: ['', '{n} misses: red seal', '{n} misses: silver seal', 'No misses: gold seal'],
    sealOne: '1 miss: silver seal',
    pagePrize: 'When complete',
    pageDone: 'Plate mended!',
    pageDoneBy: '{name} placed the last piece!',
    pageNoPrize: 'To keep a plate you have to mend at least 2 of its pieces.',
    pageTome: 'Volume complete: +2 diamonds',
    pageAll: 'All 12 plates: +4 diamonds and the title “{title}”',
    pageGold: 'Includes 10 gold for the gold seal',
    pageNext: 'Next plate',
    pageAgain: 'Improve seal',
    pageAgainNote: 'With no misses the seal turns gold and you win 10 gold.',
    pageBack: 'Library',
    pageGoneText: 'That plate is already complete or does not exist.',
    pageFull: 'That plate already has 3 menders.',
    pageReady: 'Write the word before time runs out',
    pagePieces: '{n} pieces',
    pagePiece: '1 piece',
    pageHelp: 'Ask for help',
    pageHelpTitle: 'Mend with friends',
    pageHelpText: 'Up to 3 players can mend this plate, together or at different times. Whoever mends 2 pieces or more keeps it in their album.',
    pageHelpNone: 'You have no friends in the game yet. Send them the code or the link.',
    pageAsked: 'Asked',
    pageAsk: 'Ask',
    pageHelpSent: 'It will arrive in their Messages: {name}',
    pageCode: 'Plate code',
    pageInvite: '{name} asks for your help to mend the plate “{plate}”.',
    pageInviteText: '📜 {name} asks for your help in ParchmentBlitz to mend the plate “{plate}”. Code: {code}',
    pageJoin: 'Help mend it',
    pageJoinHelp: 'Each piece is mended by guessing a word. With 2 pieces or more, the plate will be yours too.',
    claimTitle: 'You mended a piece of a plate!',
    claimWhole: 'You completed a plate!',
    claimText: '“{plate}”, {n} of 9 pieces',
    claimHint: 'With 3 hits or more in a game you also mend a piece of the Library.',
    quitPage: 'Leave this word? It will count as a miss.',
    msgPage: '{name} asks for your help with a plate',
    msgPageClosed: 'No longer needed',
    msgPageGo: 'Help',
    msgPlate: '{name} finished a plate you helped mend',
    tutBook1: 'This is the Lost Library. Its 12 plates were torn to pieces, and each one hides a legend. Start with the first.',
    tutBook2: 'The plates are in three volumes. Completing a volume opens the next one and gives you 2 diamonds.',
    tutBook3: 'Every plate you mend gives you a chest of gold. And a normal Torn Scroll game with 3 hits or more also mends a piece.',
    tutPage1: 'The plate is torn into 9 pieces. Each asks for a word on a theme; the dots tell if it is short, medium or long.',
    tutPage2: 'Tap a piece and mend it. If you get it right, the piece goes back in place and you win silver and points. If you miss, its theme changes.',
    tutPage3: 'The seal depends on your misses: with none it is gold; with one or two, silver.',
    tutPage4: '“Ask for help” invites your friends. Whoever mends at least 2 pieces keeps the plate too.',
    tutWordsBooks: 'Here is the Lost Library: mend old plates with words, alone or with friends, and uncover their legends.',
    tutMenuBooks: 'Torn Scroll now has the Lost Library: 12 plates to mend, alone or with friends.'
  }
};

/** Los 9 trozos de una lámina de 1280×960: siempre la misma rotura, así que se calcula una vez. */
const TORN = (() => {
  const [W, H] = [1280, 960];
  const chance = (i) => { const x = Math.sin(i * 78.233 + 4.7) * 43758.5453; return x - Math.floor(x); };
  const spot = (r, c) => [
    c * W / 3 + (c % 3 ? (chance(r * 7 + c * 3) - 0.5) * 96 : 0),
    r * H / 3 + (r % 3 ? (chance(r * 11 + c * 5 + 40) - 0.5) * 84 : 0)
  ];
  const rip = (a, b, seed) => { // de a (incluido) a b (sin él), con dientes de papel rasgado
    if (!seed) return [a];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const far = Math.hypot(dx, dy);
    const count = Math.round(far / 27);
    const bow = (chance(seed) - 0.5) * 74;
    return Array.from({ length: count }, (_, i) => {
      const part = i / count;
      const off = i ? Math.sin(part * Math.PI) * bow + (chance(seed * 31 + i) - 0.5) * 30 : 0;
      return [a[0] + dx * part - dy / far * off, a[1] + dy * part + dx / far * off];
    });
  };
  const across = [0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => rip(spot(r, c), spot(r, c + 1), r % 3 && 100 + r * 10 + c)));
  const down = [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => rip(spot(r, c), spot(r + 1, c), c % 3 && 200 + r * 10 + c)));
  const back = (line, end) => [end, ...line.slice(1).reverse()];
  const line = (points) => points.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L');
  const pieces = Array.from({ length: 9 }, (_, i) => {
    const [r, c] = [Math.floor(i / 3), i % 3];
    return 'M' + line([...across[r][c], ...down[r][c + 1], ...back(across[r + 1][c], spot(r + 1, c + 1)), ...back(down[r][c], spot(r + 1, c))]) + 'Z';
  });
  const seams = []; // [trozo, trozo, la rotura entre los dos]
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (c < 2) seams.push([r * 3 + c, r * 3 + c + 1, 'M' + line([...down[r][c + 1], spot(r + 1, c + 1)])]);
    if (r < 2) seams.push([r * 3 + c, r * 3 + c + 3, 'M' + line([...across[r + 1][c], spot(r + 1, c + 1)])]);
  }
  return {
    pieces,
    /** Las uniones de oro entre trozos puestos y el borde rasgado de los demás. */
    seams(done) {
      const joined = seams.filter(([a, b]) => done.includes(a + 1) && done.includes(b + 1));
      const torn = seams.filter(([a, b]) => done.includes(a + 1) !== done.includes(b + 1));
      return [joined, torn].map((list) => list.map(([, , d]) => d).join(''));
    },
    middle: (i) => [(i % 3 + 0.5) * W / 3, (Math.floor(i / 3) + 0.5) * H / 3]
  };
})();

const books = {
  owner: '',
  data: null,     // última respuesta de get_library: { open, chests, plates: { lámina: sello }, folios: { lámina: { id, done, friends } }, news }
  failed: false,
  plate: 0,       // la que está en el taller
  folio: null,    // cómo va, según el servidor; null: solo se lee su leyenda
  picked: 0,      // trozo elegido
  last: null,     // cómo acabó la última palabra: { won, at, silver, points }
  fresh: [],      // trozos recién puestos: entran con movimiento
  warm: '',       // lámina en la que ya se vio la cuenta atrás en esta visita
  asked: {},      // amigos avisados en esta visita, por lámina
  isBusy: false,
  pollId: 0,

  url: (n) => `biblioteca/${PLATES[n - 1]}.webp?${BOOK_ART}`,
  name: (n) => TEXT[state.lang].bookPlates[n - 1],
  tome: (n) => Math.ceil(n / 4),
  roman: (n) => ['I', 'II', 'III'][n - 1],
  seal(n) { return (this.data && this.data.plates[n]) || 0; },
  count() { return this.data ? Object.keys(this.data.plates).length : 0; },
  sealFor: (misses) => (misses === 0 ? 3 : misses <= 2 ? 2 : 1),
  doneIn: (folio) => folio.pieces.flatMap((piece, i) => (piece.done ? [i + 1] : [])),
  get me() { return this.folio && this.folio.players.find((player) => player.me); },
  player(seat) { return this.folio.players.find((player) => player.seat === seat); },

  /* ---- El álbum ---- */
  async open() {
    if (!await readyName()) return;
    this.owned();
    clearChallenge();
    showScreen('books');
    $('booksHead').focus({ preventScroll: true });
    await this.load();
    if (state.screen === 'books' && this.data) lessons.teach('library', () => this.tour(), () => state.screen !== 'books');
  },

  /** Si entró otra cuenta, lo guardado no es suyo. */
  owned() {
    if (this.owner !== online.user.id) Object.assign(this, { data: null, folio: null, asked: {}, warm: '' });
    this.owner = online.user.id;
  },

  async load() {
    this.failed = false;
    try {
      this.data = await online.call('get_library', {}, 1);
      online.books = { done: this.count(), total: PLATES.length };
      const { news } = this.data;
      if (news) { // láminas que terminó un amigo
        toast(t('msgPlate', { name: news[0].name || '—' }));
        online.loadShop().then(render).catch(() => {});
      }
    } catch { this.failed = !this.data; }
    if (state.screen === 'books') render();
  },

  /** Botón del menú de Pergamino Roto. */
  drawCard() {
    const n = (online.user && online.books && online.books.done) || 0;
    $('booksHint').textContent = n >= PLATES.length ? t('bookCardAll') : n ? t('bookCardGo', { n }) : t('bookCard');
  },

  /** Dibujo pequeño de una lámina con los trozos que ya tiene puestos; sin ninguno, solo su boceto. */
  thumb(n, done, id) {
    const [x, y] = [(n - 1) % 4 * -1280, Math.floor((n - 1) / 4) * -960];
    const isWhole = done.length === 9;
    const [, torn] = TORN.seams(done);
    return `<svg class="book-thumb" viewBox="0 0 1280 960" aria-hidden="true">`
      + (isWhole ? '' : `<image href="biblioteca/bocetos.webp?${BOOK_ART}" x="${x}" y="${y}" width="5120" height="2880"/><path class="book-rips" d="${TORN.seams([]).join('')}${TORN.pieces.join('')}"/>`)
      + (done.length ? `${isWhole ? '' : `<clipPath id="${id}"><path d="${done.map((at) => TORN.pieces[at - 1]).join('')}"/></clipPath>`}<image href="${this.url(n)}" width="1280" height="960"${isWhole ? '' : ` clip-path="url(#${id})"`}/><path class="book-torn" d="${torn}"/>` : '')
      + '</svg>';
  },

  drawSeal(kind) {
    const seal = document.createElement('i');
    seal.className = 'book-seal';
    seal.dataset.seal = kind;
    seal.setAttribute('role', 'img');
    seal.setAttribute('aria-label', TEXT[state.lang].seals[kind]);
    return seal;
  },

  draw() {
    const { data, failed } = this;
    $('booksMessage').textContent = data ? '' : t(failed ? 'bookError' : 'bookLoading');
    $('booksRetry').hidden = !failed || Boolean(data);
    $('booksCount').hidden = $('booksShelf').hidden = !data;
    if (!data) return;
    $('booksCount').replaceChildren(symbol('chest'), `${this.count()} / ${PLATES.length}`);
    $('booksCount').classList.toggle('is-open', this.count() === PLATES.length);
    $('booksCount').setAttribute('aria-label', t('bookCount', { n: this.count() }));
    refill($('booksShelf'), [1, 2, 3].map((tome) => {
      const isOpen = tome <= data.open;
      const shelf = document.createElement('section');
      shelf.className = 'book-tome';
      shelf.dataset.tome = tome;
      const head = document.createElement('h3');
      head.append(`${t('bookTome', { n: this.roman(tome) })} · ${TEXT[state.lang].bookTomes[tome - 1]}`);
      if (!isOpen) head.append(Object.assign(document.createElement('small'), { textContent: t('bookTomeLocked', { n: this.roman(tome - 1) }) }));
      const row = document.createElement('div');
      row.className = 'book-row';
      row.append(...[1, 2, 3, 4].map((i) => this.card((tome - 1) * 4 + i, isOpen)));
      shelf.append(head, row);
      return shelf;
    }));
  },

  card(n, isOpen) {
    const seal = this.seal(n);
    const folio = this.data.folios[n];
    const canOpen = isOpen || seal || folio; // ayudando a un amigo se puede reparar una lámina de un tomo cerrado
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'book-card';
    card.dataset.plate = n;
    card.classList.toggle('is-locked', !canOpen);
    card.setAttribute('aria-disabled', String(!canOpen));
    const done = folio && folio.done ? folio.done : [];
    card.innerHTML = this.thumb(n, seal && !folio ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : done, 'shelf-' + n);
    if (seal) card.append(this.drawSeal(seal));
    if (!canOpen) card.append(symbol('lock'));
    const name = Object.assign(document.createElement('strong'), { textContent: this.name(n) });
    const hint = folio ? t('bookPieces', { n: done.length }) : seal ? TEXT[state.lang].seals[seal] : canOpen ? t('bookNew') : t('bookPlate', { n });
    card.append(name, Object.assign(document.createElement('small'), { textContent: hint }));
    card.addEventListener('click', () => {
      if (coach.step && !coach.step.action) return;
      if (!this.data) return;
      if (canOpen) this.enter(n); else toast(t('bookTomeLocked', { n: this.roman(this.tome(n) - 1) }));
    });
    return card;
  },

  /** Abre una lámina: el taller o, si ya está en el álbum, su leyenda. */
  async enter(n, again = false) {
    if (this.isBusy) return;
    sound.unlock();
    sound.click();
    if (this.seal(n) && !this.data.folios[n] && !again) { this.show(n, null); return; }
    this.isBusy = true;
    let folio = null;
    try { folio = await online.call('open_plate', { p_plate: n }, 2); } catch { toast(t('bookError')); }
    this.isBusy = false;
    if (folio && ['books', 'page'].includes(state.screen)) this.show(n, folio);
  },

  show(n, folio) {
    Object.assign(this, { plate: n, picked: 0, last: null, fresh: [], by: '' });
    $('pageInfo').scrollTop = 0;
    if (!folio || folio.id !== (this.folio && this.folio.id)) this.warm = '';
    this.folio = folio;
    showScreen('page');
    $('pageName').focus({ preventScroll: true });
    this.poll();
    if (folio && !folio.finished) lessons.teach('page', () => this.tourPage(), () => state.screen !== 'page');
  },

  /* ---- El taller ---- */
  /** Si el texto del lado no cabe, se difumina por abajo para que se note que sigue. */
  fade() {
    const box = $('pageInfo');
    box.classList.toggle('has-more', box.scrollHeight - box.scrollTop - box.clientHeight > 4);
  },

  drawPage() {
    const { folio, plate, picked, last } = this;
    if (!plate) return;
    const isDone = !folio || folio.finished;
    const has = isDone && (!folio || folio.prize || folio.seal);
    $('screen-page').classList.toggle('is-done', isDone);
    $('screen-page').classList.toggle('is-picking', !isDone && Boolean(picked));
    requestAnimationFrame(() => this.fade());
    $('pageTome').textContent = t('bookPlate', { n: plate }) + ' · ' + TEXT[state.lang].bookTomes[this.tome(plate) - 1];
    $('pageName').textContent = this.name(plate);
    this.drawBoard();
    ['pageCount', 'pagePick', 'pageGo', 'pageHelp'].forEach((id) => { $(id).hidden = isDone; });
    ['pageLegend', 'pageNext'].forEach((id) => { $(id).hidden = !isDone; });
    this.drawCrew();
    this.drawPrizes();
    const seal = isDone ? (folio && folio.prize ? folio.prize.seal : this.seal(plate)) : this.sealFor(this.me ? this.me.misses : 0);
    $('pageSeal').hidden = isDone && !has;
    if (seal) {
      const misses = this.me ? this.me.misses : 0;
      $('pageSeal').replaceChildren(this.drawSeal(seal), isDone ? TEXT[state.lang].seals[seal] : misses === 1 ? t('sealOne') : TEXT[state.lang].sealNow[seal].replace('{n}', misses));
    }
    if (isDone) {
      $('pageLegend').textContent = TEXT[state.lang].bookLegends[plate - 1];
      $('pageNews').hidden = !folio;
      $('pageNews').classList.remove('is-bad');
      if (folio) $('pageNews').textContent = this.by ? t('pageDoneBy', { name: this.by }) : t('pageDone');
      const next = this.next();
      $('pageNext').hidden = !next;
      $('pageAgain').hidden = !has || this.seal(plate) === 3 || seal === 3;
      $('pageWear').hidden = true;
      if (this.count() === PLATES.length) this.drawWear();
      return;
    }
    $('pageAgain').hidden = $('pageWear').hidden = true;
    const done = this.doneIn(folio).length;
    $('pageCount').textContent = t('bookPieces', { n: done });
    $('pageCount').style.setProperty('--part', done / 9);
    const isNews = last && !picked;
    $('pageNews').hidden = !isNews;
    if (isNews) $('pageNews').textContent = t(last.won ? 'pieceWon' : 'pieceLost');
    $('pageNews').classList.toggle('is-bad', Boolean(isNews) && !last.won);
    $('pagePick').hidden = Boolean(isNews);
    const piece = picked && folio.pieces[picked - 1];
    const { categories, pieceSizes, pieceLetters } = TEXT[state.lang];
    if (piece) {
      $('pagePick').replaceChildren(symbol(piece.theme), Object.assign(document.createElement('strong'), { textContent: categories[piece.theme] }),
        Object.assign(document.createElement('span'), { textContent: `${pieceSizes[piece.size - 1]}: ${pieceLetters[piece.size - 1]}` }));
    } else $('pagePick').textContent = t('piecePick');
    $('pagePick').classList.toggle('is-picked', Boolean(piece));
    $('pageGo').disabled = !piece || this.isBusy;
    $('pageHelp').disabled = this.isBusy;
  },

  /** La lámina: lo puesto, con uniones de oro, y los huecos con lo que pide cada trozo. */
  drawBoard() {
    const { folio, plate, picked } = this;
    const done = folio ? this.doneIn(folio) : [];
    const isWhole = !folio || folio.finished;
    const fresh = this.fresh.filter((at) => done.includes(at));
    const set = done.filter((at) => !fresh.includes(at));
    const key = [plate, isWhole, done, fresh, state.lang].join('|');
    const art = $('pageArt');
    if (art.dataset.key !== key) {
      art.dataset.key = key;
      const [gold, torn] = TORN.seams(done);
      const clip = (id, list) => `<clipPath id="${id}"><path d="${list.map((at) => TORN.pieces[at - 1]).join('')}"/></clipPath>`;
      const image = (more) => `<image href="${this.url(plate)}" width="1280" height="960"${more}/>`;
      if (isWhole && !fresh.length) art.innerHTML = image('');
      else {
        const [x, y] = [(plate - 1) % 4 * -1280, Math.floor((plate - 1) / 4) * -960];
        art.innerHTML = `<defs>${clip('pageSet', set)}${fresh.map((at) => clip('pageFresh' + at, [at])).join('')}</defs>`
          + `<svg width="1280" height="960"><image class="page-draft" href="biblioteca/bocetos.webp?${BOOK_ART}" x="${x}" y="${y}" width="5120" height="2880"/></svg>`
          + TORN.pieces.map((d, i) => (done.includes(i + 1) ? '' : `<path class="page-gap" data-at="${i + 1}" d="${d}"/>`)).join('')
          + (set.length ? image(' clip-path="url(#pageSet)"') : '')
          + `<path class="page-torn" d="${torn}"/><path class="page-seam" d="${gold}"/><path class="page-shine" d="${gold}"/>`
          + fresh.map((at) => `<g class="page-fresh" data-at="${at}">${image(` clip-path="url(#pageFresh${at})"`)}<path class="page-edge" d="${TORN.pieces[at - 1]}"/></g>`).join('');
      }
      if (fresh.length) this.land();
    }
    art.querySelectorAll('.page-gap').forEach((gap) => gap.classList.toggle('is-picked', Number(gap.dataset.at) === picked));
    const spots = isWhole ? [] : folio.pieces.map((piece, i) => this.drawSpot(piece, i + 1));
    refill($('pageSpots'), spots.filter(Boolean));
  },

  /** El trozo recién ganado cae en su sitio y la unión se enciende. */
  land() {
    const { still } = effects;
    const { fresh } = this;
    const end = () => { if (this.fresh === fresh) { this.fresh = []; if (state.screen === 'page') this.drawBoard(); } };
    if (still.matches) { end(); return; }
    document.querySelectorAll('#pageArt .page-fresh').forEach((piece) => {
      const at = Number(piece.dataset.at);
      const [x, y] = TORN.middle(at - 1);
      piece.style.transformOrigin = `${x}px ${y}px`;
      piece.animate([
        { transform: `translate(${(1100 - x) * 0.5}px, -260px) rotate(${at % 2 ? 34 : -28}deg) scale(1.5)`, opacity: 0 },
        { transform: `translate(${(1100 - x) * 0.16}px, -70px) rotate(${at % 2 ? 9 : -8}deg) scale(1.22)`, opacity: 1, offset: 0.55 },
        { transform: 'none', opacity: 1 }
      ], { duration: 820, easing: 'cubic-bezier(.3, .1, .3, 1)' });
    });
    const shine = document.querySelector('#pageArt .page-shine');
    if (shine) shine.animate([{ opacity: 0 }, { opacity: 0, offset: 0.62 }, { opacity: 1, offset: 0.76 }, { opacity: 0 }], { duration: 1500 });
    setTimeout(() => { sound.knock(2400, 0.5, 0.12); sound.tone(620, { type: 'sine', delay: 0.05, length: 0.4, volume: 0.1, slideTo: 930 }); }, 640);
    setTimeout(end, 1520);
  },

  /** Lo que se toca: un hueco con su tema y su tamaño, o la cara de quien puso el trozo si son varios. */
  drawSpot(piece, at) {
    const { folio, picked } = this;
    const [x, y] = TORN.middle(at - 1);
    const place = `left:${(x / 12.8).toFixed(2)}%;top:${(y / 9.6).toFixed(2)}%`;
    const face = (player) => setAvatar(Object.assign(document.createElement('span'), { className: 'avatar' }), player.name || '?', player.avatar, player.frame);
    if (piece.done) {
      const by = folio.players.length > 1 && this.player(piece.by);
      if (!by) return null;
      const mark = document.createElement('span');
      mark.className = 'page-by';
      mark.style.cssText = place;
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', t('pieceDoneBy', { n: at, name: by.name }));
      mark.append(face(by));
      return mark;
    }
    const { categories, pieceShort } = TEXT[state.lang];
    const holder = piece.held === null ? null : this.player(piece.held);
    const spot = document.createElement('button');
    spot.type = 'button';
    spot.className = 'page-spot';
    spot.dataset.at = at;
    spot.style.cssText = place;
    spot.classList.toggle('is-held', Boolean(holder));
    spot.setAttribute('aria-pressed', String(at === picked));
    spot.setAttribute('aria-label', t('pieceLabel', { n: at, theme: categories[piece.theme], size: pieceShort[piece.size - 1] }) + (holder ? '. ' + t('pieceHeld', { name: holder.name }) : ''));
    if (holder) spot.append(face(holder), Object.assign(document.createElement('small'), { textContent: holder.name }));
    else {
      const dots = document.createElement('i');
      dots.dataset.size = piece.size;
      dots.append(...Array.from({ length: 3 }, () => document.createElement('b')));
      spot.append(symbol(piece.theme), Object.assign(document.createElement('small'), { textContent: categories[piece.theme] }), dots);
    }
    return spot;
  },

  /** Quiénes la reparan, si no está solo. */
  drawCrew() {
    const { folio } = this;
    const list = folio && folio.players.length > 1 ? folio.players : [];
    $('pageCrew').hidden = !list.length;
    refill($('pageCrew'), list.map((player) => {
      const row = document.createElement('li');
      row.append(setAvatar(Object.assign(document.createElement('span'), { className: 'avatar' }), player.name || '?', player.avatar, player.frame),
        Object.assign(document.createElement('strong'), { textContent: player.name || '—' }),
        Object.assign(document.createElement('small'), { textContent: player.pieces === 1 ? t('pagePiece') : t('pagePieces', { n: player.pieces }) }));
      return row;
    }));
  },

  /** Lo que da completarla o, al terminar, lo que dio. */
  drawPrizes() {
    const { folio, last } = this;
    const box = $('pagePrizes');
    const add = (currency, n) => { const el = money(currency, n); el.prepend('+'); return el; };
    const rows = [];
    if (last && last.won && (!this.picked || (folio && folio.finished))) {
      const gold = last.coins + (folio && folio.finished && folio.prize ? folio.prize.coins : 0); // el cofre va en la misma cuenta
      rows.push([add('silver', last.silver), gold > 0 && add('coins', gold), folio && folio.finished && folio.prize && folio.prize.diamonds > 0 && add('diamonds', folio.prize.diamonds)], [t('siegePoints', { n: last.points })]);
    }
    if (folio && folio.finished) {
      const { prize } = folio;
      if (!prize) rows.push([t('pageNoPrize')]);
      else {
        if (!last || !last.won) rows.push([prize.coins > 0 && add('coins', prize.coins), prize.diamonds > 0 && add('diamonds', prize.diamonds)]);
        if (prize.bonus) rows.push([t('pageGold')]);
        if (prize.tome) rows.push([t('pageTome')]);
        if (prize.all) rows.push([t('pageAll', { title: TEXT[state.lang].items.title_books[0] })]);
      }
    } else if (folio && !this.seal(this.plate) && !rows.length) rows.push([t('pagePrize') + ':', money('coins', folio.chest)]);
    else if (folio && !rows.length && this.seal(this.plate) < 3) rows.push([t('pageAgainNote')]);
    const lines = rows.map((row) => row.filter(Boolean)).filter((row) => row.length);
    box.hidden = !lines.length;
    refill(box, lines.map((row) => { const line = document.createElement('li'); line.append(...row); return line; }));
  },

  /** La que toca después de esta: a medias o sin empezar. */
  next() {
    if (!this.data) return 0;
    const free = PLATES.map((_, i) => i + 1).filter((n) => n !== this.plate && !this.seal(n) && this.tome(n) <= this.data.open);
    return free.find((n) => this.data.folios[n]) || free[0] || 0;
  },

  /** El título de la Biblioteca no está en la tienda: se pone y se quita aquí. */
  drawWear() {
    const { wallet } = online;
    const button = $('pageWear');
    button.hidden = !wallet || !wallet.owned.includes('title_books');
    if (button.hidden) return;
    button.textContent = t(wallet.title === 'title_books' ? 'storyUnwear' : 'storyWear');
    button.onclick = async () => { await shopCall('equip_item', { p_item: 'title_books' }); if (state.screen === 'page') this.drawWear(); };
  },

  /** Tocar un trozo lo elige; tocarlo otra vez, lo empieza. */
  pick(at) {
    const { folio } = this;
    const piece = folio && folio.pieces[at - 1];
    if (!piece || piece.done || this.isBusy) return;
    sound.unlock();
    if (piece.held !== null) { toast(t('pieceHeld', { name: this.player(piece.held).name })); return; }
    if (this.picked === at) { this.repair(); return; }
    sound.click();
    this.picked = at;
    this.last = null;
    render();
  },

  async repair() {
    const { folio, picked: at } = this;
    if (!at || !folio || this.isBusy || state.phase === 'loading') return;
    this.isBusy = true;
    clearTimeout(this.pollId);
    render();
    let got = null;
    try { got = await online.call('start_page', { p_id: folio.id, p_at: at, p_quick: this.warm === folio.id }, 2); } catch (error) {
      const why = { piece_done: 'pieceGone', page_done: 'pieceGone', page_gone: 'pageGoneText', rate_limit: 'rate_limit' }[error.message];
      if (error.message === 'piece_held') this.sync(); else toast(t(why || 'pieceOffline'));
      if (why) this.sync();
    }
    this.isBusy = false;
    if (state.screen !== 'page') return;
    if (!got) { render(); this.poll(); return; }
    const piece = folio.pieces[at - 1];
    this.warm = folio.id;
    siege.enter({ id: got.id, total: 1, question: got.question, starts_in: got.starts_in }, { kind: 'page', plate: this.plate, at, theme: got.theme, size: piece.size, need: 1, total: 1 });
  },

  /* ---- Lo que pide la partida ---- */
  headline({ plate, size }) { return this.name(plate) + ' · ' + TEXT[state.lang].pieceSizes[size - 1]; },

  ready({ plate, theme, size }) {
    const figure = ['griffin', 'dragon', 'mammoth', 'dragon_elder', 'soldier', 'knight', 'archer', 'bard', 'viking', 'alchemist', 'viking', 'sorceress'][plate - 1];
    const { categories, pieceSizes } = TEXT[state.lang];
    return { scene: 'book', art: figureUrl(figure), big: figureUrl('grande/' + figure), life: LIFE[figure] ? figure : 'guard', kicker: t('library'), title: this.name(plate),
      note: categories[theme] + ' · ' + pieceSizes[size - 1] + ' · ' + t('pageReady') };
  },

  finish(info, end) {
    this.last = null;
    if (end) this.take(end);
    siege.close();
  },

  /** Apunta cómo acabó una palabra. */
  take(end) {
    const { wallet } = online;
    this.last = end;
    this.picked = 0;
    this.accept(end.folio, end.won ? [end.at] : []);
    missions.dirty = true;
    if (wallet && end.won) {
      wallet.silver += end.silver;
      wallet.coins += end.coins;
      if (Number.isFinite(wallet.points)) wallet.points += end.points;
    }
  },

  /** Lo último que dice el servidor de la lámina. fresh: los trozos que entran ahora. */
  accept(folio, fresh = []) {
    const isEnd = folio.finished && !(this.folio && this.folio.id === folio.id && this.folio.finished);
    this.folio = folio;
    this.fresh = fresh;
    if (this.data) {
      if (folio.finished) delete this.data.folios[folio.plate];
      else this.data.folios[folio.plate] = { id: folio.id, done: this.doneIn(folio), friends: folio.players.length - 1 };
    }
    if (!isEnd) return;
    this.picked = 0;
    this.by = '';
    if (folio.prize) {
      if (this.data) {
        this.data.plates[folio.plate] = folio.prize.best;
        for (let tome = 1; tome <= 2; tome++) if (this.data.open === tome && PLATES.slice(tome * 4 - 4, tome * 4).every((_, i) => this.data.plates[tome * 4 - 3 + i])) this.data.open = tome + 1;
        online.books = { done: this.count(), total: PLATES.length };
      }
      online.loadShop().then(render).catch(() => {});
    }
  },

  /** Después de una palabra, o al dejarla a medias. */
  back() {
    showScreen('page');
    const { folio, last } = this;
    if (!last) { this.sync(); return; }
    if (folio.finished) this.party(); else if (last.won) sound.success();
    this.poll();
  },

  party() {
    const { folio } = this;
    if (folio.prize) {
      music.ending('victoria');
      celebrate(online.wallet && online.wallet.effect);
    }
    $('pageName').focus({ preventScroll: true });
  },

  /** Con amigos, la lámina se consulta cada pocos segundos: los trozos que ponen entran a la vista. */
  poll() {
    clearTimeout(this.pollId);
    const { folio } = this;
    if (state.screen !== 'page' || !folio || folio.finished || (folio.players.length < 2 && !this.asked[folio.id])) return;
    this.pollId = setTimeout(() => (document.hidden ? this.poll() : this.sync()), 4500);
  },

  async sync() {
    const { folio } = this;
    if (!folio) return;
    clearTimeout(this.pollId);
    let now = null;
    try { now = await online.call('folio_state', { p_id: folio.id }, 1); } catch (error) { if (error.message === 'page_gone') { this.folio = null; this.leave(); return; } }
    if (this.folio !== folio || this.isBusy || state.screen !== 'page') return; // mientras tanto pasó otra cosa
    if (now && JSON.stringify(now) !== JSON.stringify(folio)) {
      const had = this.doneIn(folio);
      const fresh = this.doneIn(now).filter((at) => !had.includes(at));
      this.last = fresh.length ? null : this.last;
      if (this.picked && (now.pieces[this.picked - 1].done || now.pieces[this.picked - 1].held !== null)) this.picked = 0;
      this.accept(now, fresh);
      if (now.finished) {
        const last = now.players.find((player) => player.seat === now.pieces[fresh[fresh.length - 1] - 1].by);
        this.by = last && !last.me ? last.name : '';
        this.party();
      }
      render();
    }
    this.poll();
  },

  /** Botón de atrás: del taller al álbum y del álbum al menú de Pergamino Roto. */
  leave() {
    if (this.isBusy) return;
    clearTimeout(this.pollId);
    if (state.screen === 'page') {
      const { plate } = this;
      showScreen('books');
      const card = $('booksShelf').querySelector(`[data-plate="${plate}"]`);
      if (card) { card.scrollIntoView({ block: 'center' }); card.focus({ preventScroll: true }); }
      this.load();
      return;
    }
    menu.set('words');
    showScreen('home');
    stage.top();
    $('booksOpen').focus({ preventScroll: true });
  },

  /* ---- Con amigos ---- */
  askHelp() {
    if (!this.folio || this.folio.finished) return;
    sound.click();
    $('helpDialog').showModal();
    this.drawHelp();
    social.poll();
  },

  drawHelp() {
    const { folio } = this;
    if (!$('helpDialog').open) return;
    if (!folio || folio.finished || state.screen !== 'page') { $('helpDialog').close(); return; }
    const isFull = folio.players.length >= 3;
    const asked = this.asked[folio.id] || [];
    const free = isFull || !online.friends ? [] : online.friends.friends.filter((friend) => !folio.players.some((player) => player.contact === friend.code));
    $('helpText').textContent = isFull ? t('pageFull') : t('pageHelpText') + (online.friends && !online.friends.friends.length ? ' ' + t('pageHelpNone') : '');
    refill($('helpFriends'), free.map((friend) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-small', disabled: asked.includes(friend.code) });
      button.dataset.code = friend.code;
      const name = document.createElement('span');
      name.append(friend.name, Object.assign(document.createElement('small'), { textContent: t(asked.includes(friend.code) ? 'pageAsked' : 'pageAsk') }));
      button.append(setAvatar(Object.assign(document.createElement('span'), { className: 'avatar' }), friend.name, friend.avatar, friend.frame), name);
      return button;
    }));
    $('helpShare').hidden = isFull;
    $('helpCode').textContent = folio.code;
    const link = roomLink(folio.code);
    $('helpField').value = link;
    $('helpField').hidden = !state.copyFallback;
    $('helpWhats').href = 'https://wa.me/?text=' + encodeURIComponent(t('pageInviteText', { name: online.nickname, plate: this.name(folio.plate), code: folio.code }) + '\n' + link);
  },

  async invite(code) {
    const { folio } = this;
    const friend = online.friends && online.friends.friends.find((one) => one.code === code);
    if (!friend || !folio) return;
    sound.click();
    this.asked[folio.id] = [...(this.asked[folio.id] || []), code];
    this.drawHelp();
    try {
      await online.call('invite_folio', { p_id: folio.id, p_code: code }, 1);
      toast(t('pageHelpSent', { name: friend.name }));
    } catch (error) {
      this.asked[folio.id] = this.asked[folio.id].filter((one) => one !== code);
      toast(t(error.message === 'page_full' ? 'pageFull' : 'friendError'));
      this.drawHelp();
    }
    this.poll();
  },

  /** Entra a ayudar en la lámina de otro, con su código. */
  async join(code) {
    if (this.isBusy || !await readyName()) return;
    this.isBusy = true;
    let folio = null;
    try { folio = await online.call('join_folio', { p_code: code }, 1); } catch (error) { toast(t({ page_gone: 'pageGoneText', page_full: 'pageFull' }[error.message] || 'startError')); }
    this.isBusy = false;
    if (!folio) return;
    clearChallenge();
    this.owned();
    this.folio = null;
    this.show(folio.plate, folio);
    this.load();
  },

  /* ---- Una partida normal también repara un trozo ---- */
  async claim() {
    const { game } = state;
    if (!online.user || !game || !game.id || pocket.hosts(game) || game.tutorial || game.siege || !state.category.startsWith('words')) return;
    const hits = state.results.filter(Boolean).length;
    if (hits < 3) { game.piece = { hint: true }; return; }
    let got = null;
    try { got = await online.call('claim_piece', { p_game: game.id }, 2); } catch { return; }
    if (!got) return;
    game.piece = got;
    this.owned();
    if (this.data) this.accept(got.folio); else if (got.folio.prize) online.loadShop().then(render).catch(() => {});
    missions.dirty = true;
    if (state.game !== game || state.screen !== 'results') return;
    render();
    sound.success();
  },

  /** En los resultados: el trozo que se reparó. */
  drawClaim() {
    const { piece } = state.game;
    const card = $('resultPiece');
    card.hidden = !piece;
    if (!piece) return;
    card.disabled = Boolean(piece.hint);
    if (piece.hint) { card.replaceChildren(Object.assign(document.createElement('span'), { textContent: t('claimHint') })); return; }
    const { folio } = piece;
    const done = this.doneIn(folio);
    const text = document.createElement('span');
    text.append(Object.assign(document.createElement('strong'), { textContent: t(folio.finished ? 'claimWhole' : 'claimTitle') }), t('claimText', { plate: this.name(folio.plate), n: done.length }));
    if (folio.prize && folio.prize.coins) { const won = money('coins', folio.prize.coins); won.prepend('+'); text.append(' ', won); }
    card.innerHTML = this.thumb(folio.plate, done, 'claimClip');
    card.append(text);
  },

  openClaim() {
    const { piece } = state.game || {};
    if (!piece || piece.hint) return;
    this.owned();
    if (state.game.live) live.leave();
    clearChallenge();
    state.game = null;
    state.phase = 'idle';
    this.folio = null;
    this.by = '';
    this.show(piece.folio.plate, piece.folio);
    this.load();
  },

  /* ---- Tutoriales ---- */
  async tour() {
    lessons.learn('library');
    const gone = coach.begin(() => state.screen !== 'books');
    await null;
    await coach.say('tutBook1', '.book-card[data-plate="1"]');
    if (gone()) return;
    await coach.say('tutBook2', '.book-tome[data-tome="2"] h3');
    if (gone()) return;
    await coach.say('tutBook3', '#booksCount', { next: 'tutMenuGo', last: true });
    stage.top();
  },

  async tourPage() {
    lessons.learn('page');
    const gone = coach.begin(() => state.screen !== 'page');
    await null;
    const spot = '#pageSpots .page-spot';
    await coach.say('tutPage1', spot);
    if (gone()) return;
    await coach.say('tutPage2', spot);
    if (gone()) return;
    await coach.say('tutPage3', '#pageSeal');
    if (gone()) return;
    await coach.say('tutPage4', '#pageHelp', { next: 'tutMenuGo', last: true });
  },

  init() {
    $('booksOpen').addEventListener('click', () => this.open());
    $('booksRetry').addEventListener('click', () => { this.failed = false; render(); this.load(); });
    $('booksHome').addEventListener('click', () => this.leave());
    $('booksLearn').addEventListener('click', () => { if (this.data) this.tour(); });
    $('pageBack').addEventListener('click', () => this.leave());
    $('pageInfo').addEventListener('scroll', () => this.fade(), { passive: true });
    $('pageSpots').addEventListener('click', (event) => {
      const spot = event.target.closest('.page-spot');
      if (spot && (!coach.step || coach.step.action)) this.pick(Number(spot.dataset.at));
    });
    $('pageGo').addEventListener('click', () => { sound.unlock(); this.repair(); });
    $('pageHelp').addEventListener('click', () => this.askHelp());
    $('pageNext').addEventListener('click', () => { const next = this.next(); if (next) this.enter(next); });
    $('pageAgain').addEventListener('click', () => this.enter(this.plate, true));
    $('helpFriends').addEventListener('click', (event) => { const button = event.target.closest('[data-code]'); if (button) this.invite(button.dataset.code); });
    $('helpCopy').addEventListener('click', () => copyLink($('helpField'), 'copied').then(() => this.drawHelp()));
    $('resultPiece').addEventListener('click', () => this.openClaim());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && state.screen === 'page') this.sync(); });
  }
};
