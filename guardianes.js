'use strict';

/* Guardianes que se ganan con misiones. Cada uno se presenta al llegar a un nivel y pone sus misiones; al cumplirlas
   se le puede retar a un duelo y, si se le vence, se une al jugador y cuida sus tierras. Desde entonces admite la
   revancha, que da plata una vez al día. Las reglas están en private.quest_tasks (supabase/schema.sql). El duelo usa
   la misma pantalla de preguntas que los asaltos de «Mi reino» (siege, en reinos.js). */
const QUEST_TEXT = {
  es: {
    boardTabs: 'Qué misiones ver',
    guardsTab: 'Guardianes',
    questIntro: 'No se venden: cumple sus misiones y véncelos en un duelo.',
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
    questWins: 'Se gana en «Misiones»',
    quitQuest: '¿Dejar el duelo? El guardián te seguirá esperando.',
    tutMenuQuests: 'En «Misiones» ganas monedas cada día. Además, al subir de nivel aparecen guardianes que no se venden: cumple sus misiones, véncelos y se unirán a ti.',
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
      team: 'Consigue a los otros {n}',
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
      }
    }
  },
  en: {
    boardTabs: 'Which missions to see',
    guardsTab: 'Guardians',
    questIntro: 'Not for sale: complete their missions and beat them in a duel.',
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
    questWins: 'Won in “Missions”',
    quitQuest: 'Leave the duel? The guardian will still be waiting for you.',
    tutMenuQuests: 'In “Missions” you earn coins every day. Also, as you level up, guardians that are not for sale appear: complete their missions, beat them and they will join you.',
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
      team: 'Get the other {n}',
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
    $('questList').replaceChildren(...this.list.map((guard) => this.card(guard)));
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
      list.append(...tasks.map(({ kind, goal, done }) => missions.row(this.task(kind, goal), done, goal, done >= goal)));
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

  /* ---- El aviso: al presentarse y al acabar un duelo ---- */
  /** look: 'new' (sale de la sombra), 'joined' o ''; main y other: [texto, qué hace]. */
  popup(id, { look = '', title, words, lines = [], silver = 0, main, other }) {
    this.shown = id;
    $('questDialog').dataset.look = look;
    $('questArt').src = figureUrl(id);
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
    const at = this.list.findIndex((guard, i) => i >= met && guard.open && !guard.own);
    if (at < 0) return;
    lessons.learn('quest', at + 1);
    const { id, tasks } = this.list[at];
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

document.querySelectorAll('#missionTabs button').forEach((button) => button.addEventListener('click', () => quests.show(button.dataset.tab)));
