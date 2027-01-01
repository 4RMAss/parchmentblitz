'use strict';

/* Guardianes que se ganan con misiones. Cada uno se presenta al llegar a un nivel y pone sus misiones; al cumplirlas
   se le puede retar a un duelo y, si se le vence, se une al jugador y cuida sus tierras. Sale uno el día 1 de cada mes, según la fiesta de ese mes. Desde entonces admite la
   revancha, que da plata una vez al día. Las reglas están en private.quest_tasks (supabase/schema.sql). El duelo usa
   la misma pantalla de preguntas que los asaltos de «Mi reino» (siege, en reinos.js). */
const QUEST_TEXT = {
  es: {
    boardTabs: 'Qué misiones ver',
    guardsTab: 'Guardianes',
    questIntro: 'Cada mes llega uno nuevo. No se venden: cumple sus misiones y véncelos en un duelo.',
    questAt: 'Aparece en el nivel {n}',
    questOpen: 'Sus misiones',
    questReady: 'Misiones cumplidas: ¡te espera!',
    questReadyToast: '¡Misiones cumplidas! {name} te espera para el duelo.',
    questOwn: 'Se unió a ti',
    questPays: 'Hoy puedes ganarle:',
    questPaid: 'Mañana volverá a darte plata.',
    questDuel: 'Retar',
    questAgain: 'Revancha',
    questNew: '¡Aparece un guardián!',
    questSee: 'Ver sus misiones',
    questLater: 'Luego',
    questSays: '«{words}»',
    questFinal: 'Duelo final',
    questJoined: '¡{name} se une a ti!',
    questJoinedText: 'Ya cuida una de tus tierras en «Mi reino».',
    questWon: '¡Ganaste la revancha!',
    questLost: '{name} resiste',
    questLostText: 'Acertaste {n} de las {need} que hacían falta.',
    questRetry: 'Intentar otra vez',
    questBack: 'Volver',
    questKingdom: 'Ver mi reino',
    questOffline: 'No se pudo empezar el duelo. Inténtalo de nuevo.',
    album: 'Guardianes',
    albumAll: 'Ver todos los guardianes',
    albumBack: 'Volver',
    albumCount: 'Tienes {n} de {total}. Defienden tu reino mientras no estás.',
    albumShopGo: 'Ver en la tienda',
    albumGroups: {
      free: ['Desde el principio', 'Tienes todos los que quieras.'],
      story: ['Del modo historia', 'No se venden: se ganan con todas las estrellas de una era.'],
      quests: ['De las misiones', 'No se venden: cumple sus misiones y véncelos en un duelo. Cada mes llega uno nuevo.'],
      shop: ['De la tienda', 'Se compran una vez y son tuyos para siempre.']
    },
    quitQuest: '¿Dejar el duelo? El guardián te seguirá esperando.',
    tutMenuQuests: 'En «Misiones» ganas monedas cada día. Además hay guardianes que no se venden, y cada mes llega uno nuevo: cumple sus misiones, véncelos y se unirán a ti.',
    questKinds: {
      history: '{n} aciertos de Historia',
      words: '{n} palabras acertadas en Pergamino Roto',
      creatures: '{n} aciertos de Pokémon, Yu-Gi-Oh! o Digimon',
      streak: 'Gana {n} duelos seguidos',
      again: 'Gánale la revancha al Monje',
      conquest: 'Juega {n} partidas de Conquista',
      crowns: 'Gana {n} partidas de Conquista',
      raids: 'Vence a {n} guardianes en Mi reino',
      myths: '{n} aciertos de Mitología',
      survival: 'Llega a {n} en Supervivencia',
      songs: '{n} aciertos de Música o Cine y series',
      friend: 'Gánales {n} veces a tus amigos',
      tools: '{n} aciertos de Ciencia',
      kingdom: '{n} aciertos en Mi reino',
      sun: '{n} aciertos de Historia, América o Perú',
      story: '{n} aciertos en el modo historia',
      world: '{n} aciertos de Geografía o de un continente',
      monsters: '{n} aciertos de Mitología o Cine y series',
      memory: '{n} aciertos de Historia o Música',
      wins: 'Gana {n} duelos',
      team: 'Consigue a otros {n} guardianes de misiones',
      days: 'Cumple {n} veces todas las misiones del día'
    },
    /* name: con su artículo; theme: de qué pregunta; hi: al presentarse; win, lose, again: al vencerlo, al perder y en la revancha */
    quests: {
      monk: {
        name: 'El Monje escriba', theme: 'Historia',
        hi: 'Guardo los libros de todos los reinos. Muéstrame que la historia vive en ti y te abriré mi biblioteca.',
        win: 'Tu memoria vale más que todos mis libros. Desde hoy vigilo tus tierras.',
        lose: 'De un error también se aprende. Repasa y vuelve.',
        again: 'Cada día sabes más. Toma, te lo has ganado.'
      },
      tamer: {
        name: 'La Domadora de bestias', theme: 'Pokémon, Yu-Gi-Oh! y Digimon',
        hi: 'Mis bestias no siguen a cualquiera. ¿A cuántas criaturas conoces de verdad?',
        win: 'Mis bestias ya te siguen… y yo también.',
        lose: 'Mi dragoncito se está riendo de ti. ¡Otra vez!',
        again: '¡Bien! Hoy las bestias cenan contentas.'
      },
      captain: {
        name: 'La Capitana de asedio', theme: 'Cultura general',
        hi: 'He tomado cien castillos. Demuéstrame en Conquista que sabes mandar.',
        win: 'Nadie me había vencido en mi terreno. Mi estandarte es tuyo.',
        lose: 'Una retirada a tiempo no es una derrota. ¡Reagrúpate!',
        again: 'Buena batalla. Aquí tienes tu parte del botín.'
      },
      minotaur: {
        name: 'El Minotauro', theme: 'Mitología',
        hi: 'Nadie sale de mi laberinto sin responder. ¿Te atreves a entrar?',
        win: 'Encontraste la salida… y a un aliado. Nadie pasará por tus tierras.',
        lose: 'Esta vez gana el laberinto. La puerta sigue abierta.',
        again: 'Ya conoces el camino. Llévate esto.'
      },
      golem: {
        name: 'El Gólem de piedra', theme: 'Todos los temas',
        hi: 'Duermo… desde hace… mil años. Solo despierto… por los mejores.',
        win: 'He… despertado. Ahora… tu reino… es mi castillo.',
        lose: 'Las piedras… tienen… paciencia.',
        again: 'Fuerte… como… la roca.'
      },
      cupid: {
        name: 'Cupido', theme: 'Música, cine y series',
        hi: 'El amor abre cualquier castillo y mis flechas nunca fallan. ¿Y tú? Cántame, cuéntame una película… y juega con tus amigos.',
        win: '¡Justo en el corazón! Desde hoy mis flechas defienden tus tierras.',
        lose: 'Una flecha perdida no es el fin. ¡Apunta otra vez!',
        again: 'Contigo da gusto fallar. Toma, con cariño.'
      },
      smith: {
        name: 'El Herrero', theme: 'Ciencia y cultura general',
        hi: 'Ningún reino se levanta sin trabajo. Arrímate a la fragua y muéstrame de qué estás hecho.',
        win: '¡Buen temple! Mi martillo ya trabaja para ti.',
        lose: 'El hierro se golpea muchas veces antes de ser espada. ¡Vuelve!',
        again: 'Trabajo bien hecho, trabajo bien pagado.'
      },
      inca: {
        name: 'El Guerrero del Sol', theme: 'Historia, América y Perú',
        hi: 'Mi pueblo celebra cada año la fiesta del Sol. Cuéntame qué sabes de los pueblos que vivieron bajo su luz.',
        win: 'El Sol brilla contigo. Mi escudo cuidará tu reino.',
        lose: 'El Sol también se oculta, y siempre vuelve a salir. Vuelve tú.',
        again: 'Que esta luz te acompañe en el camino.'
      },
      pirate: {
        name: 'La Pirata', theme: 'Geografía y los continentes',
        hi: '¡Ahoy! Tengo un mapa sin nombres y un loro que no ayuda. ¿Sabrás decirme dónde estamos?',
        win: '¡Que me aspen! Ya tienes capitana, y mi loro también se queda.',
        lose: '¡Al agua! Sécate y sube a bordo otra vez.',
        again: 'Un trato es un trato: aquí va tu parte del tesoro.'
      },
      pumpkin: {
        name: 'El Señor Calabaza', theme: 'Cine, series y mitología',
        hi: '¡Uuuh…! ¿Te asusté? Bueno, un poquito. En la noche de Halloween solo pasan los que conocen a mis monstruos.',
        win: '¡Me quedé sin trucos! Entonces va el trato: yo asusto a quien toque tus tierras.',
        lose: '¡Truco! Je, je, je… Prueba otra vez.',
        again: '¡Trato! No te lo comas todo de golpe.'
      },
      catrina: {
        name: 'La Catrina', theme: 'Historia y música',
        hi: 'Nadie se va del todo mientras alguien lo recuerde. Ven, cuéntame historias y pon música.',
        win: 'Qué hermosa memoria la tuya. Mis flores alumbrarán tu reino.',
        lose: 'No hay prisa: yo tengo toda la eternidad para esperarte.',
        again: 'Recordar siempre trae regalos.'
      },
      nicholas: {
        name: 'San Nicolás', theme: 'Todos los temas',
        hi: '¡Jo, jo, jo! He leído la lista y tu nombre está. Cumple un poco más y abriré el saco.',
        win: 'Este año el regalo soy yo: cuidaré tus tierras todo el año.',
        lose: '¡Uy, carbón! Tranquilo, el trineo sale otra vez.',
        again: 'En mi saco siempre queda algo para ti.'
      }
    }
  },
  en: {
    boardTabs: 'Which missions to see',
    guardsTab: 'Guardians',
    questIntro: 'A new one arrives every month. Not for sale: complete their missions and beat them in a duel.',
    questAt: 'Appears at level {n}',
    questOpen: 'Their missions',
    questReady: 'Missions completed: a duel awaits!',
    questReadyToast: 'Missions completed! {name} is waiting for the duel.',
    questOwn: 'Joined you',
    questPays: 'Win today:',
    questPaid: 'Silver again tomorrow.',
    questDuel: 'Duel',
    questAgain: 'Rematch',
    questNew: 'A guardian appears!',
    questSee: 'See the missions',
    questLater: 'Later',
    questSays: '“{words}”',
    questFinal: 'Final duel',
    questJoined: '{name} joins you!',
    questJoinedText: 'Now guarding one of your lands in “My Kingdom”.',
    questWon: 'You won the rematch!',
    questLost: '{name} holds on',
    questLostText: 'You got {n} of the {need} you needed.',
    questRetry: 'Try again',
    questBack: 'Back',
    questKingdom: 'See my kingdom',
    questOffline: 'The duel could not start. Please try again.',
    album: 'Guardians',
    albumAll: 'See all the guardians',
    albumBack: 'Back',
    albumCount: 'You have {n} of {total}. They defend your kingdom while you are away.',
    albumShopGo: 'See in the shop',
    albumGroups: {
      free: ['From the start', 'You have as many as you want.'],
      story: ['From Story mode', 'Not for sale: won with all the stars of an era.'],
      quests: ['From the missions', 'Not for sale: complete their missions and beat them in a duel. A new one arrives every month.'],
      shop: ['From the shop', 'Buy them once and they are yours forever.']
    },
    quitQuest: 'Leave the duel? The guardian will still be waiting for you.',
    tutMenuQuests: 'In “Missions” you earn coins every day. There are also guardians that are not for sale, and a new one arrives every month: complete their missions, beat them and they will join you.',
    questKinds: {
      history: '{n} right answers in History',
      words: '{n} words solved in Torn Scroll',
      creatures: '{n} right answers in Pokémon, Yu-Gi-Oh! or Digimon',
      streak: 'Win {n} duels in a row',
      again: 'Win the rematch against the Monk',
      conquest: 'Play {n} Conquest matches',
      crowns: 'Win {n} Conquest matches',
      raids: 'Beat {n} guardians in My Kingdom',
      myths: '{n} right answers in Mythology',
      survival: 'Reach {n} in Survival',
      songs: '{n} right answers in Music or Movies & TV',
      friend: 'Beat your friends {n} times',
      tools: '{n} right answers in Science',
      kingdom: '{n} right answers in My Kingdom',
      sun: '{n} right answers in History, America or Peru',
      story: '{n} right answers in Story mode',
      world: '{n} right answers in Geography or a continent',
      monsters: '{n} right answers in Mythology or Movies & TV',
      memory: '{n} right answers in History or Music',
      wins: 'Win {n} duels',
      team: 'Get {n} other mission guardians',
      days: 'Complete all the daily missions {n} times'
    },
    quests: {
      monk: {
        name: 'The Scribe Monk', theme: 'History',
        hi: 'I keep the books of every kingdom. Show me that history lives in you and I will open my library.',
        win: 'Your memory is worth more than all my books. From today, I watch over your lands.',
        lose: 'Mistakes teach too. Study and come back.',
        again: 'You know more every day. Here, you earned it.'
      },
      tamer: {
        name: 'The Beast Tamer', theme: 'Pokémon, Yu-Gi-Oh! and Digimon',
        hi: 'My beasts do not follow just anyone. How many creatures do you really know?',
        win: 'My beasts follow you now… and so do I.',
        lose: 'My little dragon is laughing at you. Again!',
        again: 'Good! The beasts will dine happily today.'
      },
      captain: {
        name: 'The Siege Captain', theme: 'General Knowledge',
        hi: 'I have taken a hundred castles. Show me in Conquest that you can lead.',
        win: 'Nobody had ever beaten me on my own ground. My banner is yours.',
        lose: 'A timely retreat is no defeat. Regroup!',
        again: 'A fine battle. Here is your share of the loot.'
      },
      minotaur: {
        name: 'The Minotaur', theme: 'Mythology',
        hi: 'Nobody leaves my labyrinth without answering. Do you dare come in?',
        win: 'You found the way out… and an ally. Nobody will cross your lands.',
        lose: 'The labyrinth wins this time. The door is still open.',
        again: 'You know the way by now. Take this.'
      },
      golem: {
        name: 'The Stone Golem', theme: 'Every theme',
        hi: 'I have slept… for a thousand… years. I only wake… for the best.',
        win: 'I… am awake. Now… your kingdom… is my castle.',
        lose: 'Stones… have… patience.',
        again: 'Strong… as… rock.'
      },
      cupid: {
        name: 'Cupid', theme: 'Music, movies and series',
        hi: 'Love opens any castle and my arrows never miss. Do yours? Sing to me, tell me about a movie… and play with your friends.',
        win: 'Right in the heart! From today my arrows defend your lands.',
        lose: 'One lost arrow is not the end. Aim again!',
        again: 'Losing to you is a pleasure. Here, with love.'
      },
      smith: {
        name: 'The Blacksmith', theme: 'Science and General Knowledge',
        hi: 'No kingdom rises without work. Come closer to the forge and show me what you are made of.',
        win: 'Fine steel! My hammer works for you now.',
        lose: 'Iron is struck many times before it becomes a sword. Come back!',
        again: 'A job well done is a job well paid.'
      },
      inca: {
        name: 'The Sun Warrior', theme: 'History, America and Peru',
        hi: 'Every year my people celebrate the festival of the Sun. Tell me what you know of the peoples who lived under its light.',
        win: 'The Sun shines with you. My shield will guard your kingdom.',
        lose: 'The Sun sets too, and always rises again. So can you.',
        again: 'May this light go with you on your way.'
      },
      pirate: {
        name: 'The Pirate', theme: 'Geography and the continents',
        hi: 'Ahoy! I have a map with no names and a parrot that is no help. Can you tell me where we are?',
        win: 'Shiver me timbers! You have a captain now, and the parrot stays too.',
        lose: 'Man overboard! Dry off and climb back on.',
        again: 'A deal is a deal: here is your share of the treasure.'
      },
      pumpkin: {
        name: 'Lord Pumpkin', theme: 'Movies, series and mythology',
        hi: 'Boooo…! Did I scare you? Maybe a little. On Halloween night, only those who know my monsters may pass.',
        win: 'I am out of tricks! So here is your treat: I will scare anyone who touches your lands.',
        lose: 'Trick! Heh, heh, heh… Try again.',
        again: 'Treat! Do not eat it all at once.'
      },
      catrina: {
        name: 'La Catrina', theme: 'History and music',
        hi: 'Nobody is ever truly gone while someone remembers them. Come, tell me stories and play some music.',
        win: 'What a beautiful memory you have. My flowers will light up your kingdom.',
        lose: 'There is no hurry: I have all eternity to wait for you.',
        again: 'Remembering always brings gifts.'
      },
      nicholas: {
        name: 'Saint Nicholas', theme: 'Every theme',
        hi: 'Ho, ho, ho! I read the list and your name is on it. Do a little more and I will open the sack.',
        win: 'This year the gift is me: I will watch over your lands all year.',
        lose: 'Oh dear, coal! Do not worry, the sleigh leaves again.',
        again: 'There is always something left for you in my sack.'
      }
    }
  }
};

const quests = {
  tab: 'missions', // lo que se ve en el aviso de misiones: 'missions' o 'guards'
  shown: null,     // guardián del aviso abierto

  get list() { return (missions.data && missions.data.guards) || []; },
  has(id) { return id in QUEST_TEXT.es.quests; },
  find(id) { return this.list.find((guard) => guard.id === id); },
  text(id) { return TEXT[state.lang].quests[id]; },
  /** Cuántos esperan ya el duelo. */
  get waiting() { return this.list.filter((guard) => guard.ready).length; },

  /** Avisa cuando se cumplen todas las misiones de uno. */
  announce(old, data) {
    const fresh = old && old.guards && data.guards && data.guards.find(({ id, ready }) => ready && old.guards.some((guard) => guard.id === id && !guard.ready));
    if (!fresh) return false;
    toast(t('questReadyToast', { name: this.text(fresh.id).name }));
    sound.success();
    return true;
  },

  /* ---- La pestaña ---- */
  show(tab) {
    this.tab = this.list.length ? tab : 'missions'; // hasta que sale el primero no hay pestañas
    $('missionTabs').hidden = !this.list.length;
    $('missionsDialog').classList.toggle('is-tabbed', this.list.length > 0);
    this.drawTabs();
    this.drawList();
  },

  drawTabs() {
    document.querySelectorAll('#missionTabs button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.tab === this.tab)));
    $('missionPage').hidden = this.tab !== 'missions';
    $('questPage').hidden = this.tab !== 'guards';
    const { waiting } = this;
    $('questBadge').hidden = !waiting;
    $('questBadge').textContent = waiting;
  },

  drawList() {
    const rank = ({ own, ready, open }) => (own ? 3 : ready ? 0 : open ? 1 : 2); // primero los que esperan; los que ya se unieron, al final
    $('questList').replaceChildren(...[...this.list].sort((a, b) => rank(a) - rank(b) || a.level - b.level).map((guard) => this.card(guard)));
  },

  card({ id, level, open, own, ready, again, silver, tasks }) {
    const item = document.createElement('li');
    item.className = 'quest-card' + (own ? ' is-own' : ready ? ' is-ready' : open ? '' : ' is-locked');
    item.dataset.guard = id;
    const image = Object.assign(new Image(), { className: 'guard-figure', src: figureUrl(id), alt: '' });
    const body = document.createElement('div');
    body.className = 'quest-body';
    const head = document.createElement('p');
    head.className = 'quest-name';
    const name = document.createElement('strong');
    name.textContent = TEXT[state.lang].items[id][0];
    const note = document.createElement('small');
    note.textContent = own ? t('questOwn') : ready ? t('questReady') : open ? t('questOpen') : t('questAt', { n: level });
    head.append(name, note);
    body.append(head);
    if (own) {
      const prize = document.createElement('p');
      prize.className = 'quest-prize';
      if (again) prize.append(t('questPays') + ' ', money('silver', silver)); else prize.textContent = t('questPaid');
      body.append(prize);
    } else if (open) {
      const list = document.createElement('ul');
      list.className = 'missions';
      list.append(...tasks.map(({ kind, goal, done }) => missions.row(this.task(kind, goal), done, goal, done >= goal, '', this.road(kind, id))));
      body.append(list);
    }
    if (own || ready) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-small' + (ready ? ' btn-primary' : '');
      button.textContent = t(own ? 'questAgain' : 'questDuel');
      button.setAttribute('aria-label', button.textContent + ': ' + name.textContent);
      button.addEventListener('click', () => this.play(id));
      body.append(button);
    }
    item.append(image, body);
    return item;
  },

  task(kind, goal) { return TEXT[state.lang].questKinds[kind].replace('{n}', goal); },

  /** A dónde lleva el botón «Jugar» de una misión del guardián id. */
  road(kind, id) {
    if (kind === 'again') return this.find('monk') && this.find('monk').own ? () => this.play('monk') : () => this.point('monk');
    if (kind === 'team') { // el primero de los demás que ya apareció
      const next = this.list.find((guard) => guard.open && !guard.own && guard.id !== id);
      return next ? () => this.point(next.id) : null;
    }
    return missions.road(kind);
  },

  /** Señala a un guardián en la lista. */
  point(id) {
    if (!$('missionsDialog').open) missions.open('guards');
    missions.aim($('questList').querySelector(`[data-guard="${id}"]`));
  },

  /* ---- El aviso: al presentarse y al acabar un duelo ---- */
  /** look: 'new' (sale de la sombra), 'joined' o ''; main y other: [texto, qué hace]. */
  popup(id, { look = '', title, words, lines = [], silver = 0, main, other }) {
    this.shown = id;
    $('questDialog').dataset.look = look;
    $('questArt').src = figureUrl(id);
    puppet.fetch(figureUrl('grande/' + id)); // para la cuenta atrás de su duelo
    $('questTitle').textContent = title;
    $('questWords').textContent = t('questSays', { words });
    $('questLines').hidden = !lines.length;
    $('questLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    $('questPrize').hidden = !silver;
    $('questPrize').replaceChildren(...(silver ? [money('silver', silver)] : []));
    [['questMain', main], ['questOther', other]].forEach(([button, [text, action]]) => {
      $(button).textContent = text;
      $(button).onclick = () => { $('questDialog').close(); action(); };
    });
    $('questDialog').showModal();
    $('questMain').focus();
  },

  /** En el menú principal, sin nada más en pantalla: se presenta el que acaba de aparecer. De uno en uno. */
  greet() {
    if (!online.user || missions.busy || lessons.seen('menu') < lessons.latest('menu')) return;
    const met = lessons.seen('quest');
    const guard = this.list.find(({ turn, open, own }) => open && !own && !(met & 1 << turn));
    if (!guard) return;
    lessons.learn('quest', met | 1 << guard.turn);
    const { id, tasks } = guard;
    sound.success();
    this.popup(id, {
      look: 'new', title: this.text(id).name, words: this.text(id).hi, lines: tasks.map(({ kind, goal }) => this.task(kind, goal)),
      main: [t('questSee'), () => missions.open('guards')], other: [t('questLater'), () => {}]
    });
  },

  /* ---- El duelo ---- */
  async play(id) {
    if (state.phase === 'loading' || !await readyName()) return;
    const { screen, phase } = state;
    state.phase = 'loading';
    let data = null;
    try { data = await online.call('start_quest', { p_guardian: id }, 2); } catch { toast(t('questOffline')); }
    state.phase = phase;
    if (!data || state.screen !== screen) return;
    if ($('missionsDialog').open) $('missionsDialog').close();
    siege.enter(data, { kind: 'quest', guardian: id, need: data.need, total: data.total });
  },

  /** La cuenta atrás: el guardián y de qué pregunta. */
  ready({ guardian, need, total }) {
    return { kicker: t('questFinal'), title: TEXT[state.lang].items[guardian][0], note: this.text(guardian).theme + ' · ' + t('siegeNeed', { need, total }) };
  },

  /** Al acabar o dejar un duelo, vuelve al menú principal. */
  back() {
    missions.dirty = true;
    menu.set('');
    showScreen('home');
  },

  finish({ guardian: id, need }, end, hits) {
    const { wallet } = online;
    const { won, first, silver } = end;
    if (wallet) {
      wallet.silver += silver;
      if (first && !wallet.owned.includes(id)) wallet.owned.push(id);
    }
    const text = this.text(id);
    const see = [t('questBack'), () => missions.open('guards')];
    this.popup(id, !won ? { title: t('questLost', { name: text.name }), words: text.lose, lines: [t('questLostText', { n: hits, need })], main: [t('questRetry'), () => this.play(id)], other: see }
      : first ? { look: 'joined', title: t('questJoined', { name: text.name }), words: text.win, lines: [t('questJoinedText')], main: [t('questKingdom'), () => kingdom.open()], other: see }
        : { title: t('questWon'), words: text.again, silver, lines: silver ? [] : [t('questPaid')], main: see, other: [t('questAgain'), () => this.play(id)] });
    siege.close(); // con el aviso ya abierto: en el menú principal no se abre ningún otro
    if (won) { music.ending('victoria'); celebrate(wallet && wallet.effect); } else music.ending('derrota');
  }
};

/* Todos los guardianes juntos: los que se tienen y cómo se consigue cada uno. En la tienda solo están los que se venden. */
const album = {
  from: 'home',    // pantalla a la que se vuelve
  loading: false,

  /** Grupos, por cómo se consiguen; los de las misiones, solo cuando ha salido el primero. */
  groups() {
    const guards = online.items.filter(({ kind }) => kind === 'guardian');
    return [
      ['free', [{ id: 'soldier' }]],
      ['story', guards.filter((item) => !isSold(item) && !quests.has(item.id))],
      ['quests', guards.filter((item) => quests.has(item.id))],
      ['shop', guards.filter(isSold)]
    ].filter(([, list]) => list.length);
  },

  has(id) { return id === 'soldier' || Boolean(online.wallet && online.wallet.owned.includes(id)); },

  async open() {
    if (state.screen !== 'guards') this.from = ['kingdom', 'shop'].includes(state.screen) ? state.screen : 'home';
    if ($('missionsDialog').open) $('missionsDialog').close();
    showScreen('guards');
    $('albumTitle').focus({ preventScroll: true });
    if (!online.items.length) await this.load();
  },

  async load() {
    this.loading = true;
    this.draw();
    await online.loadShop().catch(() => {});
    this.loading = false;
    if (state.screen === 'guards') this.draw();
  },

  back() { showScreen(this.from); },

  draw() {
    const groups = this.groups();
    const ready = online.items.length > 0;
    const all = groups.flatMap(([, list]) => list);
    $('albumMessage').textContent = ready ? '' : t(this.loading ? 'connecting' : 'shopError');
    $('albumRetry').hidden = ready || this.loading;
    $('albumCount').hidden = !ready;
    $('albumCount').textContent = t('albumCount', { n: all.filter(({ id }) => this.has(id)).length, total: all.length });
    $('albumList').replaceChildren(...(ready ? groups : []).map(([name, list]) => {
      const [title, help] = TEXT[state.lang].albumGroups[name];
      const section = document.createElement('section');
      section.className = 'parchment shop-group';
      section.dataset.group = name;
      const cards = document.createElement('ul');
      cards.className = 'album-list';
      cards.append(...list.map((item) => this.card(name, item)));
      section.append(Object.assign(document.createElement('h3'), { textContent: title }), Object.assign(document.createElement('p'), { textContent: help }), cards);
      return section;
    }));
  },

  card(group, item) {
    const { id } = item;
    const own = this.has(id);
    const quest = group === 'quests' && quests.find(id);
    const name = id === 'soldier' ? TEXT[state.lang].guardNames.soldier : TEXT[state.lang].items[id][0];
    const card = document.createElement('li');
    card.className = own ? 'is-own' : quest && quest.ready ? 'is-ready' : '';
    card.dataset.guard = id;
    const image = Object.assign(new Image(), { className: 'guard-figure', src: figureUrl(id), alt: '', loading: 'lazy' });
    const body = document.createElement('div');
    const head = document.createElement('p');
    head.className = 'quest-name';
    const say = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
    const isHere = own && online.kingdom && online.kingdom.guardian === id;
    const how = own ? t('ownedGuard') + (isHere ? '. ' + t('guardOnDuty') : '')
      : group === 'story' ? story.wins(id)
        : group === 'shop' ? (online.wallet && levelReached(online.wallet) < item.level ? t('levelBuy', { n: item.level }) : '')
          : !quest ? '' : quest.ready ? t('questReady') : quest.open ? t('questOpen') + ': ' + quest.tasks.filter(({ done, goal }) => done >= goal).length + '/' + quest.tasks.length : t('questAt', { n: quest.level });
    head.append(say('strong', name));
    if (how) head.append(say('small', how));
    body.append(head, say('p', kingdom.rule(id)));
    const [text, go] = { story: [t('story'), () => story.open()], quests: [t('missionsTitle'), () => missions.open('guards')], shop: [t('albumShopGo'), () => kingdom.shop('guardian')] }[group] || [];
    const foot = document.createElement('div');
    foot.className = 'album-foot';
    if (group === 'shop' && !own) foot.append(...CURRENCIES.filter((key) => item[key]).map((key) => money(key, item[key])));
    if (go && (!own || quest)) {
      const button = say('button', text);
      button.type = 'button';
      button.className = 'btn btn-small';
      button.setAttribute('aria-label', name + ': ' + text);
      button.addEventListener('click', go);
      foot.append(button);
    }
    if (foot.children.length) body.append(foot);
    card.append(image, body);
    return card;
  },

  /** Botón que trae aquí, para la tienda. */
  link() {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-small', textContent: t('albumAll') });
    button.addEventListener('click', () => this.open());
    return button;
  },

  init() {
    $('albumBack').addEventListener('click', () => this.back());
    $('albumRetry').addEventListener('click', () => this.load());
    $('questAlbum').addEventListener('click', () => this.open());
  }
};

document.querySelectorAll('#missionTabs button').forEach((button) => button.addEventListener('click', () => quests.show(button.dataset.tab)));
