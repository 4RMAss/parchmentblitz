/* =========================================================
   ParchmentBlitz · Asedios
   Las partidas contra un guardián: los ataques y retos de «Mi reino»
   (ciudad.js), los niveles del modo historia (historia.js) y los duelos de
   las misiones (guardianes.js). Usan la pantalla de preguntas y las reglas
   están en el servidor (private.sieges, en supabase/schema.sql).
   ========================================================= */
const KINGDOM_TEXT = { // guardianes y tutoriales de «Pergamino Roto» y «Conquista»
  es: {
    guardNames: { soldier: 'Soldado', raptor: 'Raptor', mammoth: 'Mamut', chief: 'Jefe de la tribu', monk: 'Monje', tamer: 'Domadora', captain: 'Capitana', minotaur: 'Minotauro', golem: 'Gólem', cupid: 'Cupido', smith: 'Herrero', inca: 'Guerrero del Sol', pirate: 'Pirata', pumpkin: 'Calabaza', catrina: 'Catrina', nicholas: 'San Nicolás', knight: 'Caballero', sorceress: 'Hechicera', archer: 'Arquero', bard: 'Juglaresa', alchemist: 'Alquimista', viking: 'Vikingo', jester: 'Bufón', griffin: 'Grifo', dragon_baby: 'Dragón bebé', dragon_elder: 'Dragón anciano', dragon: 'Dragón adulto' },
    tutWords1: '¡Hola! Aquí el pergamino está roto y faltan letras. Completemos 2 palabras de práctica.',
    tutWords2: 'Lee la pregunta. Estas casillas son la respuesta y al empezar están vacías.',
    tutWords3: 'Toca las letras en orden. Si te equivocas, toca una casilla para quitar su letra. Tienes 25 segundos.',
    tutWordsGood: '¡Muy bien! Ganas 1 de plata por cada letra que pones tú, y el doble más 1 de oro si completas toda la palabra sin letras regaladas.',
    tutWordsBad: 'No pasa nada: la palabra era {word}. Si te trabas, a los 10 segundos empiezan a aparecer letras solas.',
    tutWords4: 'Los comodines ayudan: la lupa da un dato más y la «A» pone una letra. Toca la lupa.',
    tutWords5: 'Ahí está la pista. El reloj se congela 3 segundos cada vez que usas un comodín.',
    tutWords6: '¡Ya sabes jugar! Son 7 palabras por partida, o 10 si unes dos temas. Elige los que quieras, solo o con amigos. Cada 3 palabras te dan 1 de oro.',
    tutRealm1: 'En Conquista, tres señores luchan por este reino de 12 territorios. Tú eres el rojo.',
    tutRealm2: 'En tu turno atacas un territorio vecino. Toca {land}, el que está iluminado.',
    tutRealm3: 'Todos responden la misma pregunta. Si aciertas y el defensor falla, es tuyo. Si aciertan los dos, gana el más rápido.',
    tutRealmWon: '¡{land} es tuyo! Con más territorios ganas más puntos.',
    tutRealmLost: 'Esta vez {land} resistió. En una partida de verdad tendrás más turnos para intentarlo.',
    tutRealm4: 'Los castillos se atacan con números: gana quien más se acerque. Un castillo aguanta 3 derrotas, ¡también el tuyo!',
    tutRealm5: 'Tienes 4 comodines: Catalejo (dice entre qué números está), Alas (ataca lejos), Estandarte (elige el tema) y Fortaleza (refuerza un territorio). En las preguntas, el reloj se detiene al usarlos.',
    tutRealm6: 'Gana quien tenga más territorios después de 15 turnos o el último castillo en pie.',
    modeTutorial: 'Ver el tutorial'
  },
  en: {
    guardNames: { soldier: 'Soldier', raptor: 'Raptor', mammoth: 'Mammoth', chief: 'Tribe Chief', monk: 'Monk', tamer: 'Tamer', captain: 'Captain', minotaur: 'Minotaur', golem: 'Golem', cupid: 'Cupid', smith: 'Blacksmith', inca: 'Sun Warrior', pirate: 'Pirate', pumpkin: 'Pumpkin', catrina: 'Catrina', nicholas: 'St Nicholas', knight: 'Knight', sorceress: 'Sorceress', archer: 'Archer', bard: 'Bard', alchemist: 'Alchemist', viking: 'Viking', jester: 'Jester', griffin: 'Griffin', dragon_baby: 'Baby Dragon', dragon_elder: 'Elder Dragon', dragon: 'Adult Dragon' },
    tutWords1: 'Hello! Here the scroll is torn and letters are missing. Let us complete 2 practice words.',
    tutWords2: 'Read the question. These boxes are the answer, and they start out empty.',
    tutWords3: 'Tap the letters in order. If you make a mistake, tap a box to take its letter out. You have 25 seconds.',
    tutWordsGood: 'Well done! You earn 1 silver for each letter you place, and double plus 1 gold if you complete the word without free letters.',
    tutWordsBad: 'No problem: the word was {word}. If you get stuck, letters start to appear on their own after 10 seconds.',
    tutWords4: 'Power-ups help: the magnifying glass gives one more clue and the “A” fills in a letter. Tap the magnifying glass.',
    tutWords5: 'There is the hint. The clock freezes for 3 seconds each time you use a power-up.',
    tutWords6: 'Now you know how to play! There are 7 words per game, or 10 if you join two themes. Pick any you like, alone or with friends. Every 3 words give you 1 gold.',
    tutRealm1: 'In Conquest, three lords fight for this realm of 12 territories. You are the red one.',
    tutRealm2: 'On your turn you attack a neighboring territory. Tap {land}, the glowing one.',
    tutRealm3: 'Everyone answers the same question. If you are right and the defender is wrong, it is yours. If you are both right, the fastest wins.',
    tutRealmWon: '{land} is yours! More territories mean more points.',
    tutRealmLost: '{land} held this time. In a real game you will have more turns to try again.',
    tutRealm4: 'Castles are attacked with numbers: whoever gets closest wins. A castle withstands 3 defeats, and so does yours!',
    tutRealm5: 'You have 4 power-ups: Spyglass (tells you between which numbers it is), Wings (attack far away), Banner (choose the theme) and Fortress (reinforce a territory). During questions, the clock stops when you use one.',
    tutRealm6: 'Whoever has the most territories after 15 turns wins, or the last castle standing.',
    modeTutorial: 'See the tutorial'
  }
};

const GUARDIANS = ['raptor', 'mammoth', 'chief', 'monk', 'cupid', 'jester', 'bard', 'alchemist', 'tamer', 'smith', 'captain', 'archer', 'inca', 'viking', 'pirate', 'dragon_baby', 'pumpkin', 'catrina', 'minotaur', 'nicholas', 'golem', 'knight', 'sorceress', 'griffin', 'dragon_elder', 'dragon']; // del más débil al más fuerte, después del soldado

const siege = {
  /** Pide la partida y entra en ella. kind: 'raid', atacar una ciudad; 'cure', reparar un edificio. */
  async start(kind, ask, info) {
    if (state.phase === 'loading') return;
    state.phase = 'loading';
    let data = null;
    await kingdom.run(async () => { data = await ask(); });
    state.phase = 'idle';
    if (!data || state.screen !== 'kingdom') return;
    this.enter(data, { ...info, kind, guardian: data.guardian, need: data.need, total: data.total });
  },

  /** Empieza la ronda. También las del modo historia, los duelos de las misiones y los niveles de la mina, que se pueden retomar a medias. */
  async enter(data, info) {
    clearTimeout(advanceId);
    clearChallenge();
    state.room = null;
    state.game = { id: data.id, live: false, total: data.total, siege: info };
    resetDuel();
    const { question } = data;
    state.round = Array(question.n).fill(question);
    state.current = question.n - 1;
    state.score = data.score || 0;
    state.results = Array.from({ length: state.current }, (_, i) => i < state.score); // de lo anterior solo se sabe cuántas acertó
    state.phase = 'loading';
    effects.image('efectos');
    if (await countIn(data.starts_in, starter.siege(info))) this.ask();
  },

  ask() {
    const seconds = state.round[state.current].limit / 1000;
    beginQuestion(seconds, seconds);
  },

  async check(game, position, elapsed, text) {
    const { current } = state;
    const isWord = Boolean(state.round[current].es.bank);
    let result;
    try {
      await powerRequest;
      result = await online.call('answer_siege', { p_id: game.id, p_n: current + 1, p_choice: position, p_elapsed_ms: elapsed, ...(isWord && { p_text: text }) }, 2);
    } catch {
      if (state.game === game) this.abort();
      return;
    }
    if (state.game !== game) return; // se retiró
    if (result.retry) { words.again(true); return; }
    clock.stop();
    state.score = result.score;
    state.results.push(result.hit);
    showOutcome({ points: result.hit ? 1 : 0, correct: result.correct, timed_out: result.timed_out, word: result.word }, position);
    this.blow(game.siege, position, result);
    advanceId = setTimeout(() => {
      if (!result.question) { this.finish(game.siege, result.end, result.score); return; }
      state.round.push(result.question);
      state.current++;
      this.ask();
    }, result.question ? 1300 : CONFIG.FEEDBACK_MS); // la misma pausa que en supabase/schema.sql
  },

  /** Quien gana la pregunta golpea: el jugador, desde su respuesta, o el guardián, con lo suyo. */
  blow({ kind, guardian, need }, position, { hit, score }) {
    if (!['raid', 'quest'].includes(kind) || !effects.on) return;
    if (!this.blows) this.blows = new EffectBlows();
    const option = document.querySelectorAll('#options .option')[position];
    const mine = option && option.offsetWidth ? option : document.querySelector('.question-card');
    if (hit) this.blows.strike(mine, $('rivalAvatar'), { isLast: score === need });
    else this.blows.strike($('rivalAvatar'), mine, { guardian });
  },

  /** Vuelve al reino; en el modo historia, al camino; en la mina, al túnel, y en un duelo de las misiones, al menú principal. */
  close() {
    clearTimeout(advanceId);
    clock.stop();
    const kind = state.game && state.game.siege.kind;
    state.game = null;
    state.phase = 'idle';
    if (kind === 'story') return story.back();
    if (kind === 'quest') return quests.back();
    if (kind === 'mine') return mine.back();
    if (kind === 'page') return books.back();
    Object.assign(kingdom, { other: null, panel: null });
    showScreen('kingdom');
    kingdom.show(true);
    return kingdom.load();
  },

  abort() {
    toast(t({ mine: 'mineOffline', page: 'pieceBreak' }[state.game.siege.kind] || 'siegeOffline'));
    this.close();
  },

  async quit() {
    await online.call('leave_siege', { p_id: state.game.id }, 1).catch(() => {});
    this.close();
  },

  finish(info, end, hits) {
    if (info.kind === 'story') { story.finish(info, end, hits); return; }
    if (info.kind === 'quest') { quests.finish(info, end, hits); return; }
    if (info.kind === 'mine') { mine.finish(info, end, hits); return; }
    if (info.kind === 'page') { books.finish(info, end); return; }
    const { kind, guardian, need, target } = info;
    const isRaid = kind === 'raid';
    const good = isRaid ? end.won : hits >= need;
    const guard = kingdom.guard(guardian);
    if (online.wallet && isRaid) {
      online.wallet.coins += end.coins;
      online.wallet.silver += end.silver;
      kingdom.shot = false;
      if (Number.isFinite(online.wallet.points)) online.wallet.points += end.points;
    }
    this.close();
    if (good) { music.ending('victoria'); if (isRaid) celebrate(online.wallet && online.wallet.effect); } else music.ending('derrota');
    $('siegeArt').hidden = !isRaid;
    if (isRaid) $('siegeArt').src = figureUrl(guardian);
    $('siegeArt').classList.toggle('beaten', isRaid && good);
    $('siegeTitle').textContent = t(isRaid ? good ? 'siegeWon' : 'siegeLost' : good ? 'cured' : 'curedNot');
    $('siegeText').textContent = isRaid ? t(good ? 'siegeWonText' : 'siegeLostText', { guard, n: hits, need }) : good ? target : t('curedNotText', { n: hits, need });
    const lines = [end.loot > 0 && t('siegeLoot', { n: end.loot }), end.burned > 0 && t('siegeBurned', { n: end.burned }), end.points && t('siegePoints', { n: end.points })].filter(Boolean);
    $('siegeLines').hidden = !lines.length;
    $('siegeLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    const won = [['silver', end.silver], ['coins', end.coins]].filter(([, n]) => n);
    $('siegePrize').hidden = !won.length;
    $('siegePrize').replaceChildren(...won.map(([currency, n]) => money(currency, n)));
    $('siegeOk').textContent = t('siegeOk');
    $('siegeDialog').showModal();
  },

  /** Lo que se lee encima de la pregunta. */
  headline(info) {
    if (info.kind === 'story') return t('storyLevel', { n: info.level }) + ' · ' + story.name(info.level);
    if (info.kind === 'quest') return quests.text(info.guardian).theme;
    if (info.kind === 'mine') return mine.headline(info);
    if (info.kind === 'page') return books.headline(info);
    return info.kind === 'raid' ? t('siegeRaid') + ' · ' + info.target : t('siegeCure', { what: info.target });
  },

  /** Barra del guardián, en el sitio del rival. */
  drawBar() {
    const { kind, guardian, need, total, target } = state.game.siege;
    const isQuest = kind === 'quest';
    $('rivalBar').hidden = !isQuest && kind !== 'raid';
    if ($('rivalBar').hidden) return;
    $('rivalName').textContent = TEXT[state.lang].guardNames[guardian];
    setAvatar($('rivalAvatar'), 'G', figureUrl(guardian), '');
    $('rivalState').textContent = t('siegeNeed', { need, total });
    $('rivalPlace').textContent = isQuest ? t('questFinal') : target;
  },

  /** Comentario después de cada respuesta. */
  outcomeText({ type }) { return t(type === 'good' && state.game.siege.kind === 'cure' ? 'curing' : { good: 'runGood', bad: 'runBad', timeout: 'runTimeout' }[type]); }
};
