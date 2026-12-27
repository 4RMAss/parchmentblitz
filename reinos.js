/* =========================================================
   ParchmentBlitz · Mi reino
   El reino permanente de cada jugador: un castillo y tres territorios con
   sus aldeas, defendidos por guardianes. Las reglas están en el servidor
   (supabase/schema.sql); aquí, el mapa, los asedios y su tutorial.
   ========================================================= */
const KINGDOM_TEXT = {
  es: {
    kingdom: 'Mi reino',
    kingdomArt: 'reino',
    kingdomCard: 'Levanta aldeas, pon guardianes y ataca otros reinos',
    kingdomVillages: '{n} aldeas',
    kingdomReady: '{what} por recoger',
    kingdomNews: '¡Te atacaron! Ataques nuevos: {n}',
    kingdomOf: 'Reino de {name}',
    kingdomNamed: 'Reino {name}',
    nameTitle: '¿Cómo se llamará tu reino?',
    nameTitleNew: '¿Qué nombre nuevo tendrá tu reino?',
    nameLabelRealm: 'Reino',
    nameHelpRealm: 'De 2 a 10 letras. Todos verán este nombre. Elígelo bien: cambiarlo después cuesta monedas.',
    nameHelpNew: 'Elige cómo pagar el cambio.',
    nameFound: 'Fundar mi reino',
    nameChange: 'Cambiar nombre',
    nameDone: '¡Larga vida al Reino {name}!',
    kingdomError: 'No se pudo cargar el reino.',
    bandits: ['Bandidos del bosque', 'Mercenarios del norte', 'Señor de los dragones', 'Camelot'],
    landNames: ['Castillo', 'Valle del Trigo', 'Bosque Viejo', 'Puerto Faro'],
    landRename: 'Ponerle nombre',
    landNameTitle: '¿Cómo se llamará esta tierra?',
    landNameLabel: 'Nombre',
    landNameHelp: 'De 2 a 10 letras. Todos lo verán y puedes cambiarlo gratis cuando quieras. Déjalo vacío para volver al original.',
    landNameSave: 'Guardar',
    landNamed: 'Esta tierra se llama {land}.',
    landOf: '{land} de {name}',
    banditsShort: ['Bandidos', 'Mercenarios', 'Dragones', 'Camelot'],
    landRuins: 'En ruinas',
    landVillages: '{n} de {max} aldeas',
    landWall: 'muralla: {n} de {max}',
    landNoWall: 'sin muralla',
    guardNames: { soldier: 'Soldado', raptor: 'Raptor', mammoth: 'Mamut', chief: 'Jefe de la tribu', monk: 'Monje', tamer: 'Domadora', captain: 'Capitana', minotaur: 'Minotauro', golem: 'Gólem', cupid: 'Cupido', smith: 'Herrero', inca: 'Guerrero del Sol', pirate: 'Pirata', pumpkin: 'Calabaza', catrina: 'Catrina', nicholas: 'San Nicolás', knight: 'Caballero', sorceress: 'Hechicera', archer: 'Arquero', bard: 'Juglaresa', alchemist: 'Alquimista', viking: 'Vikingo', jester: 'Bufón', griffin: 'Grifo', dragon_baby: 'Dragón bebé', dragon_elder: 'Dragón anciano', dragon: 'Dragón adulto' },
    soldierRule: 'Hace 5 preguntas. Lo vence quien acierte 3',
    kingdomSafe: 'En paz {time}: nadie puede atacarte. La paz termina si atacas.',
    kingdomHeld: 'Hoy ya cayó un territorio: no puede caer otro en {time}.',
    kingdomFell: 'Tu reino cayó. Compra un pueblo en la tienda para volver a levantarlo.',
    kingdomPick: 'Toca un territorio para cuidarlo.',
    kingdomPickRival: 'Toca el territorio que quieras atacar. Puedes atacar cada uno una vez al día.',
    kingdomIsles: 'Las aldeas que ganes al atacar otros reinos las pones donde quieras: en tus territorios o en las islas del mapa. Una isla con 20 aldeas crece y le caben 30.',
    lostTo: '{name} tiene {villages} que eran de aquí.',
    lostBack: 'Ir a recuperarlas',
    collect: 'Recoger {what}',
    collected: 'Recogiste {what} de tu reino.',
    kingdomAnd: ' y ',
    goldOf: '{n} de oro',
    works: 'Obras',
    workUp: 'En pie',
    workUse: '{about}. ¿Usar una?',
    workWalls: 'Levanta antes una muralla: el cuartel refuerza las que están en pie.',
    workFull: 'Tus murallas ya tienen el refuerzo.',
    workPeace: 'Tu reino ya está en paz.',
    workRest: 'La próxima, en {time}',
    raidTower: 'Tiene una torre de vigía: el primer asalto que ganes solo la derribará a ella.',
    raidMoat: 'Tiene un foso: si fallas, dejarás ahí 30 de plata.',
    raidFarm: 'Tiene una granja real.',
    shot: 'Usar catapulta: golpes dobles',
    shotOn: 'Catapulta lista: golpes dobles',
    shotHelp: 'Se gasta solo si ganas · {stock}',
    shotDone: 'Solo una al día',
    collectHelp: 'Cada 4 aldeas dan 1 de plata al día. Se juntan hasta 3 días.',
    build: 'Construir aldeas',
    buildHelp: '7 preguntas: cada acierto levanta una aldea. Hoy te quedan {n}.',
    buildFull: 'Ya no caben más aldeas.',
    buildNone: 'Ya construiste 3 veces hoy. Mañana podrás otra vez.',
    putWall: 'Poner muralla',
    putVillage: 'Levantar un pueblo',
    landRuined: 'destruidas: {n}',
    ruinedText: 'Aldeas destruidas: {n}. Un rival las ganó, pero no logró quedárselas.',
    repair: 'Reparar gratis', repairTime: 'Tarda {time}', repairNow: 'Reparar ya con un pueblo',
    repairing: 'Reparando {villages}: faltan {time}.',
    repairStarted: 'Reparación en marcha. Estará lista en {time}.',
    kingdomRuined: '{n} por reparar',
    haveStock: 'tienes {n}',
    buyInShop: 'Comprar en la tienda',
    changeGuard: 'Cambiar guardián',
    guardPick: '¿Quién defenderá {land}?',
    guardBusy: 'Ahora está en {land}',
    guardHere: 'Está aquí',
    raid: 'Atacar',
    raidsLeft: 'Hoy te quedan {n} ataques.',
    raidPrize: 'Si ganas, por cada acierto le quitas una aldea y luego eliges dónde ponerla en tu reino. La muralla se rompe primero.',
    raidBack: 'Estas aldeas eran tuyas: si ganas, puedes ponerlas otra vez en tu reino. La muralla se rompe primero.',
    raidTitle: 'Reinos para atacar',
    raidNone: 'Ahora no hay reinos para atacar. Vuelve en un rato.',
    raidTried: 'Atacado hoy',
    raidSee: 'Ver',
    raidRest: 'En paz',
    raidOpen: 'Atacar otro reino',
    raidFriend: 'Atacar su reino',
    raidFriendSafe: 'El reino de {name} está en paz {time} más: nadie puede atacarlo.',
    raidFriendNone: 'El reino de {name} no se puede atacar ahora.',
    raidPeace: 'Si atacas, tu reino deja de estar en paz. ¿Atacar?',
    castleClosed: 'El castillo solo se puede atacar cuando no le quede ninguna tierra en pie.',
    logTitle: 'Últimas batallas',
    logNone: 'Aún no hay batallas.',
    logMineWon: 'Atacaste {land} de {name} y ganaste',
    logMineLost: 'Atacaste {land} de {name} y su guardián resistió',
    logTheirsWon: '{name} atacó {land} y ganó',
    logTheirsLost: '{name} atacó {land} y tu guardián resistió',
    logBroken: '{n} de muralla',
    logBlocked: 'lo detuvo la torre',
    logToll: 'foso: {n} de plata',
    logTaken: '{n} aldeas',
    logOne: '1 aldea',
    logFelled: '¡territorio caído!',
    revenge: 'Vengarse',
    agoNow: 'hace un momento',
    agoMinutes: 'hace {n} min',
    agoHours: 'hace {n} h',
    agoDays: 'hace {n} d',
    friendTag: 'Amigo',
    backToMine: 'Volver a mi reino',
    siegeNeed: 'Acierta {need} de {total}',
    siegeRaid: 'Atacando {land}',
    siegeBuild: 'Construyendo en {land}',
    siegeVillage: '¡Una aldea más! Ya son {n}.',
    siegeWon: '¡Venciste!',
    siegeLost: 'El guardián resistió',
    siegeWonText: 'Derrotaste al guardián ({guard}) con {n} aciertos.',
    siegeLostText: '{guard}: necesitabas {need} aciertos y lograste {n}.',
    siegeBroken: 'Muralla rota: {n}',
    siegeBlocked: 'La torre de vigía dio la alarma y detuvo tu asalto. Cayó la torre: la próxima vez no estará.',
    siegeToll: 'Se te cayeron {n} de plata en el foso',
    siegeGained: 'Ganaste {villages}. Ahora colócalas en tu reino.',
    siegeFreed: '¡Le quitaste {land} por completo!',
    placeOpen: 'Colocar aldeas ganadas ({n})',
    placeNow: 'Colocar mis aldeas',
    placeLater: 'Después',
    placeTitle: '¿Dónde pones tus aldeas?',
    placeHelp: 'Ganaste {villages} de {land}. Cada aldea es una pregunta: si aciertas, se queda en tu reino; si fallas, {miss}.',
    placeMissOwner: 'vuelve destruida a su dueño', placeMissMine: 'queda destruida en su tierra y tendrás que repararla', placeMissLost: 'se pierde',
    placeNew: 'Tierra nueva en una isla',
    placeFull: 'Ya no caben más',
    placeLeft: 'Te quedan {n} por repartir',
    placeAll: 'Ya repartiste todas',
    placeMore: 'Una más en {land}',
    placeLess: 'Una menos en {land}',
    placeGo: 'Responder {n} preguntas',
    placeGoOne: 'Responder 1 pregunta',
    placeBad: 'Esa aldea no se quedó.',
    placeDone: '¡Aldeas en su sitio!',
    placeDoneText: 'Pusiste {n} de {total} aldeas.',
    placeNone: 'No se quedó ninguna aldea',
    placeLostOwner: 'Vuelven destruidas a su dueño: {n}. Podrá repararlas.',
    placeLostMine: 'Quedan destruidas en su tierra: {n}. Ya puedes repararlas.',
    placeLost: 'Se perdieron: {n}.',
    quitPlace: '¿Dejarlo aquí? Pierdes la aldea de esta pregunta; las que faltan las guardas para después.',
    siegeFelled: '¡{land} quedó en ruinas!',
    siegeBuilt: '¡Aldeas nuevas!',
    siegeBuiltText: 'Levantaste {n} en {land}.',
    siegeBuiltNone: 'Esta vez no se levantó ninguna aldea.',
    siegePoints: '+{n} puntos para el ranking',
    siegeOk: 'Volver al reino',
    quitRaid: '¿Retirarte del ataque? Cuentan los aciertos que llevas.',
    quitBuild: '¿Dejar de construir? Se quedan las aldeas que ya levantaste.',
    siegeOffline: 'Se perdió la conexión. Cuentan los aciertos que llevabas.',
    kingdomTutorial: '¿Cómo funciona?',
    errors: {
      kingdom_gone: 'Ese reino ya no está disponible.', kingdom_safe: 'Ese reino está en paz ahora.', land_ruins: 'Ese territorio está en ruinas.',
      castle_closed: 'El castillo solo se puede atacar cuando no le quede ninguna tierra en pie.', land_held: 'Ese reino ya perdió un territorio hoy: su última aldea resiste.',
      already_raided: 'Ya atacaste ese territorio hoy. Mañana podrás otra vez.', raid_limit: 'Ya hiciste tus 10 ataques de hoy.', land_full: 'Ya no caben más aldeas.',
      land_name_length: 'El nombre debe tener entre 2 y 10 letras.', realm_name_length: 'El nombre debe tener entre 2 y 10 letras.', realm_name_taken: 'Ya hay un reino con ese nombre. Prueba con otro.',
      bad_target: 'Ese sitio ya no está disponible.', loot_gone: 'Esas aldeas ya no están guardadas.', build_limit: 'Ya construiste 3 veces hoy.', no_powerups: 'No te queda ninguno. Los venden en la tienda.',
      catapult_day: 'Ya usaste una catapulta hoy.', truce_on: 'Tu reino ya está en paz.', truce_rest: 'Hay que esperar 3 días entre una tregua y otra.'
    },
    tutKingdom1: 'Este es tu reino: un castillo y 3 territorios. Es tuyo para siempre y sigue aquí aunque cierres el juego.',
    tutKingdom2: 'Las casitas son tus aldeas. Caben 50 en cada territorio y dan plata todos los días. A partir de 20, las casas se hacen más grandes.',
    tutKingdomGrow: 'Tus tierras ahora son más grandes: caben 50 aldeas en cada territorio, y a partir de 20 las casas crecen. Una isla con 20 aldeas también crece y pasa a tener sitio para 30.',
    landGrew: '¡{land} creció! Ahora caben {n} aldeas.',
    tutKingdom3: 'El retrato es el guardián. Cuando alguien te ataca, tiene que ganarle respondiendo preguntas. Toca un territorio.',
    tutKingdom4: 'Aquí lo cuidas: levanta aldeas respondiendo preguntas, ponle nombre, una muralla, obras como la torre o la granja, u otro guardián. En «Guardianes» están todos y cómo se consigue cada uno: los más poderosos hacen más preguntas y más difíciles.',
    tutKingdom5: 'No te preocupes: solo puedes perder 1 territorio al día. Si queda en ruinas, recupera sus aldeas atacando a quien las tiene o levántalo con un pueblo de la tienda. Las aldeas destruidas se reparan gratis, con un poco de espera.',
    tutKingdomMend: 'Si un rival gana aldeas tuyas pero falla al colocarlas, te vuelven destruidas. Toca ese territorio para repararlas gratis: tarda media hora por aldea. Con un pueblo de la tienda, se reparan al momento.',
    tutKingdomDragons: '¡Llegaron mis mayores! En la tienda hay dragones de tres edades: yo, que soy el bebé; el adulto, el más fuerte de todos, y el anciano, que hace las preguntas más difíciles del juego.',
    tutKingdomAlbum: 'Nuevo: en «Guardianes» están todos juntos, los que tienes y los que te faltan, y cómo se consigue cada uno. En la tienda quedan solo los que se compran.',
    tutKingdomWorks: '¡Nuevas obras! Toca una de tus tierras para levantar una torre de vigía, un foso o una granja que da oro. En el castillo están el cuartel y la tregua, y al atacar puedes usar una catapulta. Mira en Camelot cómo se ven.',
    tutKingdom6: 'Y aquí eliges a quién atacar: a tus amigos, a otros jugadores o a los bandidos. Las aldeas que ganes las repartes en tu reino: una pregunta por cada una. También ganas oro, plata y puntos para el ranking de reinos. Si dice «En paz», hay que esperar.',
    tutKingdom7: '¡Eso es todo! Al día puedes atacar 10 veces, una por territorio, y construir 3 veces. Empieza por los Bandidos del bosque, que son los más fáciles. El reto mayor es Camelot, el reino del rey Arturo: 20 o más tierras y 6 dragones.',
    tutKingdomGo: 'A reinar',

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
    kingdom: 'My Kingdom',
    kingdomArt: 'kingdom',
    kingdomCard: 'Build villages, post guardians and raid other kingdoms',
    kingdomVillages: '{n} villages',
    kingdomReady: '{what} to collect',
    kingdomNews: 'You were attacked! New attacks: {n}',
    kingdomOf: 'Kingdom of {name}',
    kingdomNamed: '{name} Kingdom',
    nameTitle: 'What will your kingdom be called?',
    nameTitleNew: 'What will the new name of your kingdom be?',
    nameLabelRealm: 'Kingdom',
    nameHelpRealm: '2 to 10 letters. Everyone will see this name. Choose well: changing it later costs coins.',
    nameHelpNew: 'Choose how to pay for the change.',
    nameFound: 'Found my kingdom',
    nameChange: 'Change name',
    nameDone: 'Long live the {name} Kingdom!',
    kingdomError: 'Could not load the kingdom.',
    bandits: ['Forest Bandits', 'Northern Mercenaries', 'Dragon Lord', 'Camelot'],
    landNames: ['Castle', 'Wheat Vale', 'Old Forest', 'Lighthouse Port'],
    landRename: 'Give it a name',
    landNameTitle: 'What will this land be called?',
    landNameLabel: 'Name',
    landNameHelp: '2 to 10 letters. Everyone will see it, and you can change it for free at any time. Leave it empty to go back to the original.',
    landNameSave: 'Save',
    landNamed: 'This land is called {land}.',
    landOf: '{name}’s {land}',
    banditsShort: ['Bandits', 'Mercenaries', 'Dragons', 'Camelot'],
    landRuins: 'In ruins',
    landVillages: '{n} of {max} villages',
    landWall: 'wall: {n} of {max}',
    landNoWall: 'no wall',
    guardNames: { soldier: 'Soldier', raptor: 'Raptor', mammoth: 'Mammoth', chief: 'Tribe Chief', monk: 'Monk', tamer: 'Tamer', captain: 'Captain', minotaur: 'Minotaur', golem: 'Golem', cupid: 'Cupid', smith: 'Blacksmith', inca: 'Sun Warrior', pirate: 'Pirate', pumpkin: 'Pumpkin', catrina: 'Catrina', nicholas: 'St Nicholas', knight: 'Knight', sorceress: 'Sorceress', archer: 'Archer', bard: 'Bard', alchemist: 'Alchemist', viking: 'Viking', jester: 'Jester', griffin: 'Griffin', dragon_baby: 'Baby Dragon', dragon_elder: 'Elder Dragon', dragon: 'Adult Dragon' },
    soldierRule: 'Asks 5 questions. Beaten with 3 right answers',
    kingdomSafe: 'At peace for {time}: no one can attack you. Peace ends if you attack.',
    kingdomHeld: 'A territory fell today: no other can fall for {time}.',
    kingdomFell: 'Your kingdom fell. Buy a town in the shop to raise it again.',
    kingdomPick: 'Tap a territory to look after it.',
    kingdomPickRival: 'Tap the territory you want to attack. You can attack each one once a day.',
    kingdomIsles: 'The villages you win by attacking other kingdoms go wherever you want: in your territories or on the islands of the map. An island with 20 villages grows and holds 30.',
    lostTo: '{name} holds {villages} that came from here.',
    lostBack: 'Go win them back',
    collect: 'Collect {what}',
    collected: 'You collected {what} from your kingdom.',
    kingdomAnd: ' and ',
    goldOf: '{n} gold',
    works: 'Buildings',
    workUp: 'Standing',
    workUse: '{about}. Use one?',
    workWalls: 'Raise a wall first: the barracks strengthen the ones that stand.',
    workFull: 'Your walls are already strengthened.',
    workPeace: 'Your kingdom is already at peace.',
    workRest: 'Next one in {time}',
    raidTower: 'It has a watchtower: the first attack you win will only bring the tower down.',
    raidMoat: 'It has a moat: if you fail, you will leave 30 silver there.',
    raidFarm: 'It has a royal farm.',
    shot: 'Use a catapult: double hits',
    shotOn: 'Catapult ready: double hits',
    shotHelp: 'Used up only if you win · {stock}',
    shotDone: 'Only one a day',
    collectHelp: 'Every 4 villages give 1 silver a day. It adds up for 3 days at most.',
    build: 'Build villages',
    buildHelp: '7 questions: each right answer raises a village. Left today: {n}.',
    buildFull: 'There is no room for more villages.',
    buildNone: 'You have built 3 times today. You can again tomorrow.',
    putWall: 'Raise a wall',
    putVillage: 'Found a town',
    landRuined: 'in ruins: {n}',
    ruinedText: 'Villages in ruins: {n}. A rival won them but could not keep them.',
    repair: 'Repair for free', repairTime: 'It takes {time}', repairNow: 'Repair now with a town',
    repairing: 'Repairing {villages}: {time} left.',
    repairStarted: 'Repairs under way. They will be done in {time}.',
    kingdomRuined: '{n} to repair',
    haveStock: 'you have {n}',
    buyInShop: 'Buy in the shop',
    changeGuard: 'Change guardian',
    guardPick: 'Who will defend {land}?',
    guardBusy: 'Now at {land}',
    guardHere: 'Posted here',
    raid: 'Attack',
    raidsLeft: 'Attacks left today: {n}.',
    raidPrize: 'If you win, each right answer takes a village, and then you choose where to put it in your kingdom. The wall breaks first.',
    raidBack: 'These villages were yours: if you win, you can put them back in your kingdom. The wall breaks first.',
    raidTitle: 'Kingdoms to attack',
    raidNone: 'There are no kingdoms to attack now. Come back in a while.',
    raidTried: 'Attacked today',
    raidSee: 'View',
    raidRest: 'At peace',
    raidOpen: 'Attack another kingdom',
    raidFriend: 'Attack their kingdom',
    raidFriendSafe: '{name}’s kingdom is at peace for {time} more: nobody can attack it.',
    raidFriendNone: '{name}’s kingdom cannot be attacked right now.',
    raidPeace: 'If you attack, your kingdom is no longer at peace. Attack?',
    castleClosed: 'The castle can only be attacked when it has no land left standing.',
    logTitle: 'Latest battles',
    logNone: 'No battles yet.',
    logMineWon: 'You attacked {land} of {name} and won',
    logMineLost: 'You attacked {land} of {name} and its guardian held',
    logTheirsWon: '{name} attacked {land} and won',
    logTheirsLost: '{name} attacked {land} and your guardian held',
    logBroken: '{n} of wall',
    logBlocked: 'stopped by the tower',
    logToll: 'moat: {n} silver',
    logTaken: '{n} villages',
    logOne: '1 village',
    logFelled: 'territory fallen!',
    revenge: 'Revenge',
    agoNow: 'just now',
    agoMinutes: '{n} min ago',
    agoHours: '{n} h ago',
    agoDays: '{n} d ago',
    friendTag: 'Friend',
    backToMine: 'Back to my kingdom',
    siegeNeed: 'Get {need} of {total} right',
    siegeRaid: 'Attacking {land}',
    siegeBuild: 'Building in {land}',
    siegeVillage: 'One more village! Now {n}.',
    siegeWon: 'Victory!',
    siegeLost: 'The guardian held',
    siegeWonText: 'You beat the guardian ({guard}) with {n} right answers.',
    siegeLostText: '{guard}: you needed {need} right answers and got {n}.',
    siegeBroken: 'Wall broken: {n}',
    siegeBlocked: 'The watchtower raised the alarm and stopped your attack. The tower fell: it will not be there next time.',
    siegeToll: 'You dropped {n} silver in the moat',
    siegeGained: 'You won {villages}. Now put them in your kingdom.',
    siegeFreed: 'You took all of {land}!',
    placeOpen: 'Place won villages ({n})',
    placeNow: 'Place my villages',
    placeLater: 'Later',
    placeTitle: 'Where will your villages go?',
    placeHelp: 'You won {villages} from {land}. Each village is a question: answer right and it stays in your kingdom; miss and it {miss}.',
    placeMissOwner: 'goes back to its owner in ruins', placeMissMine: 'is left in ruins on its land, for you to repair', placeMissLost: 'is lost',
    placeNew: 'New land on an island',
    placeFull: 'No room left',
    placeLeft: '{n} left to place',
    placeAll: 'All of them are placed',
    placeMore: 'One more in {land}',
    placeLess: 'One less in {land}',
    placeGo: 'Answer {n} questions',
    placeGoOne: 'Answer 1 question',
    placeBad: 'That village did not stay.',
    placeDone: 'Villages in place!',
    placeDoneText: 'You placed {n} of {total} villages.',
    placeNone: 'No village stayed',
    placeLostOwner: 'Back to their owner in ruins: {n}. They can be repaired.',
    placeLostMine: 'Left in ruins on their land: {n}. You can repair them now.',
    placeLost: 'Lost: {n}.',
    quitPlace: 'Stop here? You lose the village of this question; the remaining ones are saved for later.',
    siegeFelled: '{land} is in ruins!',
    siegeBuilt: 'New villages!',
    siegeBuiltText: 'You raised {n} in {land}.',
    siegeBuiltNone: 'No village was raised this time.',
    siegePoints: '+{n} ranking points',
    siegeOk: 'Back to the kingdom',
    quitRaid: 'Retreat from the attack? The right answers you have will count.',
    quitBuild: 'Stop building? You keep the villages you have raised.',
    siegeOffline: 'The connection was lost. The right answers you had will count.',
    kingdomTutorial: 'How does it work?',
    errors: {
      kingdom_gone: 'That kingdom is no longer available.', kingdom_safe: 'That kingdom is at peace now.', land_ruins: 'That territory is in ruins.',
      castle_closed: 'The castle can only be attacked when it has no land left standing.', land_held: 'That kingdom already lost a territory today: its last village holds.',
      already_raided: 'You already attacked that territory today. You can again tomorrow.', raid_limit: 'You have made your 10 attacks for today.', land_full: 'There is no room for more villages.',
      land_name_length: 'The name must have 2 to 10 letters.', realm_name_length: 'The name must have 2 to 10 letters.', realm_name_taken: 'There is already a kingdom with that name. Try another one.',
      bad_target: 'That place is no longer available.', loot_gone: 'Those villages are no longer saved.', build_limit: 'You have built 3 times today.', no_powerups: 'You have none left. They are sold in the shop.',
      catapult_day: 'You have already used a catapult today.', truce_on: 'Your kingdom is already at peace.', truce_rest: 'You have to wait 3 days between truces.'
    },
    tutKingdom1: 'This is your kingdom: a castle and 3 territories. It is yours forever and stays here even when you close the game.',
    tutKingdom2: 'The little houses are your villages. Each territory holds 50, and they give you silver every day. From 20 on, the houses get bigger.',
    tutKingdomGrow: 'Your lands are bigger now: each territory holds 50 villages, and from 20 on the houses grow. An island with 20 villages grows too and then has room for 30.',
    landGrew: '{land} has grown! It now holds {n} villages.',
    tutKingdom3: 'The portrait is the guardian. Whoever attacks you has to beat it by answering questions. Tap a territory.',
    tutKingdom4: 'Here you look after it: raise villages by answering questions, give it a name, a wall, buildings like the tower or the farm, or another guardian. “Guardians” shows them all and how to get each one: the most powerful ask more questions, and harder ones.',
    tutKingdom5: 'Do not worry: you can only lose 1 territory a day. If it ends up in ruins, win its villages back from whoever holds them or raise it with a town from the shop. Ruined villages are repaired for free, with a short wait.',
    tutKingdomMend: 'If a rival wins villages from you but fails to place them, they come back in ruins. Tap that territory to repair them for free: it takes half an hour per village. With a town from the shop, they are repaired at once.',
    tutKingdomDragons: 'My elders have arrived! The shop has dragons of three ages: me, the baby; the adult, the strongest of all, and the elder, who asks the hardest questions in the game.',
    tutKingdomAlbum: 'New: “Guardians” shows them all together, the ones you have and the ones you are missing, and how to get each one. The shop now has only the ones for sale.',
    tutKingdomWorks: 'New buildings! Tap one of your lands to raise a watchtower, a moat or a farm that gives gold. The castle has the barracks and the truce, and when you attack you can use a catapult. Go and see them in Camelot.',
    tutKingdom6: 'And here you choose whom to attack: your friends, other players or the bandits. You place the villages you win in your kingdom: one question for each. You also win gold, silver and points for the kingdom ranking. If it says “At peace”, you have to wait.',
    tutKingdom7: 'That is all! Each day you can attack 10 times, once per territory, and build 3 times. Start with the Forest Bandits, the easiest ones. The greatest challenge is Camelot, King Arthur’s kingdom: 20 or more lands and 6 dragons.',
    tutKingdomGo: 'Rule',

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

/* ---------- Mapa ---------- */
const KINGDOM_MAP = {
  width: 824, height: 746,
  coast: 'M18 258L16 249L14 239L16 229L24 222L25 212L25 203L24 193L17 185L21 177L26 169L27 160L32 151L35 142L43 137L48 129L54 122L63 119L67 110L75 106L83 102L90 96L96 89L104 84L113 81L120 75L121 65L126 58L131 50L139 45L144 38L152 33L155 24L163 24L171 25L178 20L185 16L193 17L200 14L208 14L215 16L221 21L228 26L236 29L244 31L253 28L261 32L270 29L275 22L284 20L292 21L300 25L306 32L310 39L319 41L323 48L326 56L333 59L341 61L346 69L354 72L359 79L366 85L363 93L365 102L371 97L376 92L384 90L391 92L398 93L404 89L411 86L417 83L422 85L427 84L432 85L436 87L441 91L446 90L449 95L454 97L462 99L470 101L476 96L484 93L492 95L499 94L507 96L514 95L521 91L529 90L537 90L545 92L552 90L559 87L567 88L575 90L579 83L583 77L589 72L596 68L604 65L612 66L618 61L624 56L630 50L633 42L641 40L648 37L654 31L657 24L666 23L673 19L673 30L679 38L676 47L673 56L673 66L670 75L676 83L681 92L688 97L694 104L703 106L709 114L718 118L727 123L732 131L735 141L734 150L738 159L744 166L748 175L756 179L763 185L772 188L780 192L781 201L782 210L785 218L789 226L798 230L804 236L806 245L810 254L805 261L800 266L793 271L786 274L783 282L777 287L771 293L770 301L762 303L755 305L748 309L740 309L733 314L727 319L719 317L710 317L703 321L696 324L691 331L688 338L681 343L675 347L667 345L659 349L656 356L650 361L649 369L644 374L638 380L631 383L626 390L624 397L623 403L621 409L621 415L621 421L622 428L619 433L617 439L615 445L608 445L602 447L598 452L592 455L587 460L584 465L583 471L577 476L581 483L579 491L583 498L585 505L585 513L581 520L582 528L580 535L582 544L581 552L580 560L576 567L581 574L586 581L589 588L595 594L594 602L589 608L587 615L580 620L575 626L572 634L566 638L560 643L555 650L550 656L546 663L547 672L549 679L549 687L548 695L546 703L538 698L529 700L520 702L512 705L503 706L495 708L487 708L478 710L472 718L463 721L454 726L445 724L435 723L426 722L418 717L410 712L401 715L394 720L384 721L377 727L367 726L359 730L349 731L340 732L332 728L323 726L315 721L308 716L300 712L291 708L283 704L274 703L278 696L278 688L279 680L274 673L271 666L269 658L275 652L275 644L280 637L285 631L284 623L288 615L289 607L287 600L281 594L281 585L276 578L276 570L278 562L280 554L278 546L272 540L267 533L259 530L257 523L255 515L248 512L244 505L245 497L240 490L238 483L238 476L233 474L228 474L224 471L220 468L217 464L215 460L213 455L209 452L209 444L213 437L215 430L214 422L211 416L208 409L205 402L199 397L191 394L184 389L182 381L178 375L170 373L163 367L156 373L147 372L141 367L137 362L134 355L129 349L124 344L117 340L111 337L105 333L102 325L102 317L101 309L98 302L91 297L87 290L79 287L73 282L67 278L61 273L55 268L49 263L41 262L34 261L25 263Z',
  // Centro y contorno de cada territorio, y sitio de sus 20 aldeas: caen primero las de las orillas
  lands: [
    { x: 416, y: 327, d: 'M209 452L209 444L213 437L215 430L214 422L211 416L208 409L205 402L199 397L203 387L211 380L216 370L222 361L229 352L234 343L244 338L251 329L259 322L268 315L274 307L280 298L285 288L291 279L296 269L304 262L307 251L308 240L309 229L307 218L313 209L319 199L322 189L323 177L331 170L337 161L344 152L352 144L353 133L355 122L359 111L365 102L371 97L376 92L384 90L391 92L398 93L404 89L411 86L417 83L422 85L427 84L432 85L436 87L441 91L446 90L449 95L454 97L459 107L465 116L469 126L471 137L479 145L484 156L487 167L490 177L498 185L506 192L516 198L524 205L531 214L540 221L545 231L553 239L559 248L564 258L564 269L569 279L572 290L574 300L579 310L581 321L587 330L593 339L597 350L602 359L606 370L610 380L617 388L624 397L623 403L621 409L621 415L621 421L622 428L619 433L617 439L615 445L608 445L602 447L598 452L592 455L587 460L584 465L583 471L577 476L566 474L556 472L545 468L534 468L523 468L512 467L501 468L490 472L479 473L469 478L459 480L449 485L438 487L428 491L418 495L408 499L397 497L386 496L376 491L366 487L355 488L345 486L334 487L323 486L313 481L303 477L292 477L281 473L270 473L260 471L249 475L238 476L233 474L228 474L224 471L220 468L217 464L215 460L213 455Z',
      homes: [[-94, 37], [102, -12], [-99, -48], [31, 100], [74, -122], [94, 55], [-115, -7], [110, -66], [-18, -126], [-17, 127], [-64, -122], [73, 115], [136, 26], [-103, 94], [-146, 20], [43, -148], [-50, -154], [8, -173], [-180, 78], [-19, -202]] },
    { x: 191, y: 186, d: 'M18 258L16 249L14 239L16 229L24 222L25 212L25 203L24 193L17 185L21 177L26 169L27 160L32 151L35 142L43 137L48 129L54 122L63 119L67 110L75 106L83 102L90 96L96 89L104 84L113 81L120 75L121 65L126 58L131 50L139 45L144 38L152 33L155 24L163 24L171 25L178 20L185 16L193 17L200 14L208 14L215 16L221 21L228 26L236 29L244 31L253 28L261 32L270 29L275 22L284 20L292 21L300 25L306 32L310 39L319 41L323 48L326 56L333 59L341 61L346 69L354 72L359 79L366 85L363 93L365 102L359 111L355 122L353 133L352 144L344 152L337 161L331 170L323 177L322 189L319 199L313 209L307 218L309 229L308 240L307 251L304 262L296 269L291 279L285 288L280 298L274 307L268 315L259 322L251 329L244 338L234 343L229 352L222 361L216 370L211 380L203 387L199 397L191 394L184 389L182 381L178 375L170 373L163 367L156 373L147 372L141 367L137 362L134 355L129 349L124 344L117 340L111 337L105 333L102 325L102 317L101 309L98 302L91 297L87 290L79 287L73 282L67 278L61 273L55 268L49 263L41 262L34 261L25 263Z',
      homes: [[-23, -68], [-72, 0], [75, -15], [-86, -35], [90, 26], [38, -87], [-8, 98], [-77, -71], [39, 102], [84, -72], [119, -32], [-128, 16], [30, -127], [-13, -133], [-60, 123], [80, -121], [17, 146], [-140, 50], [-29, 149], [136, -71]] },
    { x: 639, y: 202, d: 'M454 97L462 99L470 101L476 96L484 93L492 95L499 94L507 96L514 95L521 91L529 90L537 90L545 92L552 90L559 87L567 88L575 90L579 83L583 77L589 72L596 68L604 65L612 66L618 61L624 56L630 50L633 42L641 40L648 37L654 31L657 24L666 23L673 19L673 30L679 38L676 47L673 56L673 66L670 75L676 83L681 92L688 97L694 104L703 106L709 114L718 118L727 123L732 131L735 141L734 150L738 159L744 166L748 175L756 179L763 185L772 188L780 192L781 201L782 210L785 218L789 226L798 230L804 236L806 245L810 254L805 261L800 266L793 271L786 274L783 282L777 287L771 293L770 301L762 303L755 305L748 309L740 309L733 314L727 319L719 317L710 317L703 321L696 324L691 331L688 338L681 343L675 347L667 345L659 349L656 356L650 361L649 369L644 374L638 380L631 383L626 390L624 397L617 388L610 380L606 370L602 359L597 350L593 339L587 330L581 321L579 310L574 300L572 290L569 279L564 269L564 258L559 248L553 239L545 231L540 221L531 214L524 205L516 198L506 192L498 185L490 177L487 167L484 156L479 145L471 137L469 126L465 116L459 107Z',
      homes: [[65, 13], [-67, 9], [30, -66], [-72, -36], [79, -22], [-32, -76], [70, -53], [-64, -69], [-94, -15], [14, -95], [-31, 98], [40, 99], [-100, -50], [111, 20], [-34, -109], [-6, 120], [-4, -122], [-95, -79], [124, 49], [-126, -73]] },
    { x: 422, y: 593, d: 'M238 476L238 483L240 490L245 497L244 505L248 512L255 515L257 523L259 530L267 533L272 540L278 546L280 554L278 562L276 570L276 578L281 585L281 594L287 600L289 607L288 615L284 623L285 631L280 637L275 644L275 652L269 658L271 666L274 673L279 680L278 688L278 696L274 703L283 704L291 708L300 712L308 716L315 721L323 726L332 728L340 732L349 731L359 730L367 726L377 727L384 721L394 720L401 715L410 712L418 717L426 722L435 723L445 724L454 726L463 721L472 718L478 710L487 708L495 708L503 706L512 705L520 702L529 700L538 698L546 703L548 695L549 687L549 679L547 672L546 663L550 656L555 650L560 643L566 638L572 634L575 626L580 620L587 615L589 608L594 602L595 594L589 588L586 581L581 574L576 567L580 560L581 552L582 544L580 535L582 528L581 520L585 513L585 505L583 498L579 491L581 483L577 476L566 474L556 472L545 468L534 468L523 468L512 467L501 468L490 472L479 473L469 478L459 480L449 485L438 487L428 491L418 495L408 499L397 497L386 496L376 491L366 487L355 488L345 486L334 487L323 486L313 481L303 477L292 477L281 473L270 473L260 471L249 475Z',
      homes: [[1, -65], [65, 26], [-73, 0], [-66, -35], [43, -67], [80, -15], [14, 101], [84, -62], [-78, -72], [103, 25], [-41, 100], [-107, 27], [-116, -11], [70, -93], [134, -7], [-118, -68], [-84, 107], [126, -54], [132, -89], [-148, -94]] }
  ],
  // Tierras conquistadas: hasta 4 islas, con el contorno y las aldeas alrededor de su centro
  isles: [[36, 446], [772, 446], [50, 650], [748, 650]],
  wideIsles: [[10, 440], [806, 440], [16, 694], [800, 694]], // en cuanto una crece, más separadas
  minis: [[-70, 330], [895, 330], [112, 505], [713, 505], [-70, 520], [895, 520], [-70, 710], [895, 710],
    [112, 695], [713, 695], [127, 880], [317, 880], [507, 880], [698, 880], [-70, 140], [895, 140], [-70, 900], [895, 900], [412, 1070], [180, 1070], [644, 1070],
    [-70, 1090], [895, 1090], [412, 1260], [222, 1260], [602, 1260], [32, 1260], [792, 1260]], // las de Camelot, más pequeñas: una por cada guardián que sale
  boats: [['barco', 36, 74, 46], ['barco', 772, 100, 54]],
  isle: 'M85 0L80 10L80 21L78 31L72 40L65 48L57 54L47 59L39 66L33 76L23 82L11 83L0 86L-12 88L-23 84L-34 79L-44 73L-50 63L-57 54L-68 50L-78 43L-82 33L-85 22L-89 11L-90 0L-88 -11L-86 -22L-79 -32L-70 -39L-66 -49L-62 -59L-52 -66L-41 -69L-31 -72L-20 -73L-10 -74L0 -77L11 -79L21 -75L32 -75L46 -77L59 -74L68 -66L76 -56L80 -45L82 -32L85 -22L88 -11Z',
  isleHomes: [[40, -26], [-27, -39], [47, 7], [27, 35], [-40, 22], [-47, -11], [10, -45], [-10, 41], [-70, -5], [-59, -37], [38, -56], [3, -66], [-62, 27], [-3, 62], [62, -31], [70, 1], [-32, -59], [59, 33], [32, 55], [-38, 52]],
  rubble: '<path class="ash" d="M-9 8l3-6 5 3 4-5 6 8z"/>',
  house: `<image href="${figureUrl('house')}" x="-17" y="-24" width="34" height="37"/>`,
  ruin: `<image href="${figureUrl('ruin')}" x="-20" y="-22" width="40" height="35"/>`,
  hamlet: `<image href="${figureUrl('hamlet')}" x="-24" y="-28" width="48" height="42"/>`,
  town: `<image href="${figureUrl('town')}" x="-30" y="-31" width="60" height="45"/>`,
  heap: `<image href="${figureUrl('rubble')}" x="-42" y="-30" width="84" height="60"/>`,

  /** Hay sitio para 20 casas. Las aldeas de más no se amontonan: hacen crecer las que ya están, de la 21 a la 40 a caserío y luego a pueblo. */
  home(villages, i, ruined = 0) { return i >= villages ? i < villages + ruined ? this.ruin : this.rubble : i < villages - 40 ? this.town : i < villages - 20 ? this.hamlet : this.house; },

  /** Avisa de que hay aldeas por reparar. */
  mend: '<g class="mend"><circle r="21"/><path d="M-11 -8l6-5 13 7 3 6-5 3-4-4-10 13-4-3 9-13z"/></g>',

  /** La vista se ensancha si hay islas, y más si alguna creció. last: la última tierra de Camelot, que crece hacia abajo. */
  view(hasIsles, isBig, isWide, last) { return isBig ? '-160 0 1145 ' + (Math.max(900, ...this.minis.slice(0, last - 3).map(([, y]) => y)) + 105) : isWide ? '-114 0 1044 838' : hasIsles ? '-62 0 934 746' : '0 0 824 746'; },

  face(guardian, wall, transform) {
    return `<g class="face" transform="${transform}"><circle class="plate" r="45"/><image href="${artUrl('guard_' + guardian)}" x="-42" y="-42" width="84" height="84" clip-path="url(#fiefFace)"/>${wall ? `<image class="wall" href="${figureUrl('wall')}" x="-80" y="22" width="160" height="66"/>` : ''}</g>`;
  },

  /** Las obras de una tierra, junto a su guardián: detrás, la torre y la granja; delante, el foso. */
  works: { tower: [-98, -92, 50, 110], farm: [40, -72, 84, 67], moat: [34, 14, 78, 73] },
  work(kind, [x, y, width, height] = this.works[kind]) { return `<image class="work" href="${figureUrl(kind)}" x="${x}" y="${y}" width="${width}" height="${height}"/>`; },
  guard(land, transform) {
    const { guardian, wall, tower, farm, moat } = land;
    return `<g transform="${transform}">${tower ? this.work('tower') : ''}${farm ? this.work('farm') : ''}${this.face(guardian, wall, 'scale(1)')}${moat ? this.work('moat') : ''}</g>`;
  },

  /** Una tierra conquistada; sin ella, el sitio que ocuparía. */
  colony([x, y, size], land, turn, isMini) {
    const shape = (name) => `<path class="${name}" d="${this.isle}" transform="rotate(${turn * 90})"/>`;
    if (!land) return `<g class="isle-free" transform="translate(${x} ${y})">${shape('spot')}</g>`;
    const homes = this.isleHomes.slice(0, land.villages).map(([x, y], i) => [x, y, i]).sort((a, b) => a[1] - b[1]).map(([x, y, i]) => `<g class="home" transform="translate(${x} ${y}) scale(.68)">${this.home(land.villages, i)}</g>`).join('');
    const tone = land.from.at > 3 ? land.from.at % 3 + 1 : land.from.at; // el color del territorio de origen
    return `<g class="isle${isMini ? ' mini' : ''}${land.grown ? ' grown' : ''}" transform="translate(${x} ${y}) scale(${size})">${shape('shore')}${shape('shore near')}${shape('shore sand')}
      <g class="fief from-${tone}" data-fief="${land.at}" role="button" tabindex="0">${shape('ground')}${shape('soil')}</g>${shape('outline')}
      <g class="hold">${homes}${this.guard(land, `translate(0 ${land.wall ? -10 : -4}) scale(.62)`)}<text class="land-name isle-name" data-at="${land.at}" y="94"></text></g></g>`;
  },

  /** Dónde se apoya una tierra conquistada: [x, y, tamaño]. */
  spot(at, land, isBig, isWide) {
    const [x, y] = (isBig ? this.minis : isWide ? this.wideIsles : this.isles)[at - 4];
    return [x, y, isBig ? land && land.grown ? .92 : .74 : land && land.grown ? 1.3 : 1];
  },

  /** Sitio en el mapa de la casa i de una tierra. */
  homeAt(land, i, isBig, isWide) {
    if (land.at < 4) { const { x, y, homes } = this.lands[land.at]; return { x: x + homes[i][0], y: y + homes[i][1], size: 1 }; }
    const [x, y, size] = this.spot(land.at, land, isBig, isWide);
    return { x: x + this.isleHomes[i][0] * size, y: y + this.isleHomes[i][1] * size, size: size * .68 };
  },

  /** Lo que se mueve sobre el mapa (ver efectos.js): el mar, los barcos y el humo de las casas; el de las ruinas es negro. */
  scene(all, isMine, isBig, isWide) {
    const chimneys = [];
    for (const land of all) {
      const { villages, ruined = 0 } = land;
      for (let i = 0; i < Math.min(20, villages + ruined); i++) {
        const { x, y, size } = this.homeAt(land, i, isBig, isWide);
        const [left, top] = i >= villages ? [0, -14] : i < villages - 40 ? [-10, -30] : i < villages - 20 ? [-1, -28] : [-9, -24];
        chimneys.push({ x: x + left * size, y: y + top * size, size: 17 * size, soot: i >= villages });
      }
      if (!villages && land.at < 4) chimneys.push({ x: this.lands[land.at].x + 8, y: this.lands[land.at].y - 22, size: 24, soot: true });
    }
    const isles = [];
    for (let i = 0; i < (isBig ? this.minis : this.isles).length; i++) {
      const land = all.find(({ at }) => at === i + 4);
      if (!land && !isMine) continue;
      const [x, y, size] = this.spot(i + 4, land, isBig, isWide);
      const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][i % 4];
      isles.push({ d: this.isle, move: [cos * size, sin * size, -sin * size, cos * size, x, y], isFree: !land });
    }
    return { coasts: [{ d: this.coast }, ...isles], boats: this.boats.map(([, ...boat]) => boat), chimneys };
  },

  /** lands: [{ villages, wall, guardian }], el castillo primero. colonies: las conquistadas. */
  svg(lands, colonies, isMine, isBig, isWide, isSafe) {
    return `<defs>${this.lands.map((land, i) => `<clipPath id="fief${i}"><path d="${land.d}"/></clipPath>`).join('')}<clipPath id="fiefFace"><circle r="40"/></clipPath><clipPath id="kingdomCoast"><path d="${this.coast}"/></clipPath>
      <pattern id="meadow" patternUnits="userSpaceOnUse" x="-344" y="-200" width="689" height="400"><image href="${mapUrl('tierra')}" width="689" height="400"/></pattern></defs>
      ${['', ' near', ' sand'].map((kind) => `<path class="shore${kind}" d="${this.coast}"/>`).join('')}
      <image href="${mapUrl('tierra')}" x="-230" width="1286" height="746" clip-path="url(#kingdomCoast)"/>
      <g class="boats">${this.boats.map(REALM_MAP.sprite).join('')}</g>
      ${this.lands.map((land, i) => `<g class="fief" data-fief="${i}" role="button" tabindex="0"><path class="soil" d="${land.d}"/><path class="rim" d="${land.d}" clip-path="url(#fief${i})"/></g>`).join('')}
      <path class="outline" d="${this.coast}"/>
      ${this.lands.map((land, i) => {
        const { villages, wall, ruined = 0 } = lands[i];
        const inRuins = !villages;
        const homes = land.homes.map(([x, y], n) => [x, y, n]).sort((a, b) => a[1] - b[1]) // las de más abajo tapan a las otras
          .map(([x, y, n]) => `<g class="home${n < villages + ruined ? '' : ' gone'}" transform="translate(${x} ${y})">${this.home(villages, n, ruined)}</g>`).join('');
        const face = this.guard(lands[i], i ? `translate(0 ${wall ? -10 : 0})` : `translate(0 ${wall ? 16 : 22}) scale(.72)`);
        return `<g class="hold${inRuins ? ' ruins' : ''}" transform="translate(${land.x} ${land.y})">${homes}
          ${i ? '' : `${isSafe ? this.work('truce', [-86, -232, 172, 134]) : ''}${lands.some((one) => one.wall > 10) ? this.work('barracks', [48, -106, 96, 78]) : ''}<image class="castle" href="${figureUrl('castle')}" x="-60" y="-158" width="120" height="154"/>`}
          ${inRuins && i ? this.heap : inRuins ? '' : face}${isMine && ruined ? `<g transform="translate(${i ? '36 -34' : '32 2'})">${this.mend}</g>` : ''}
          <text class="land-name" data-at="${i}" y="${wall ? 92 : 79}"></text></g>`;
      }).join('')}
      ${(isBig ? this.minis : this.isles).map((_, i) => { const land = colonies.find((one) => one.at === i + 4); return land || isMine ? this.colony(this.spot(i + 4, land, isBig, isWide), land, i, isBig) : ''; }).join('')}`;
  }
};

/* ---------- La pantalla ---------- */
const kingdom = {
  mine: null,     // última respuesta de get_kingdom con el propio
  other: null,    // el reino ajeno que se está viendo
  list: null,     // reinos para atacar
  raids: 0,
  at: null,       // territorio elegido
  busy: false,
  failed: false,

  get shown() { return this.other || this.mine; },
  /** Dueño del reino. */
  who({ bandit, name }) { return bandit ? TEXT[state.lang].bandits[bandit - 1] : name; },
  name(item) { return item.bandit ? this.who(item) : item.realm ? t('kingdomNamed', { name: item.realm }) : t('kingdomOf', { name: item.name }); },
  /** Nombre de un territorio: el que le puso su dueño o, si no, el de siempre. El de una tierra conquistada dice de quién era. */
  land({ at, from, title }) {
    if (title) return title;
    const land = from && from.title || TEXT[state.lang].landNames[(from ? from.at : at) % 4];
    const name = from && this.who(from);
    return name ? t('landOf', { land, name }) : land;
  },
  ownerShort({ bandit, name }) { return bandit ? TEXT[state.lang].banditsShort[bandit - 1] : name; },
  /** Los territorios de un reino y sus tierras conquistadas. */
  all(item) { return [...item.lands, ...item.colonies]; },
  find(item, at) { return this.all(item).find((land) => land.at === at); },
  villages(item) { return this.all(item).reduce((sum, land) => sum + land.villages, 0); },
  stock(kind) { return online.wallet.unlimited ? '∞' : online.wallet.powers[kind]; },
  time(seconds) {
    const minutes = Math.max(1, Math.ceil(seconds / 60));
    return minutes >= 60 ? Math.floor(minutes / 60) + '\u00a0h' + (minutes % 60 && minutes < 600 ? '\u00a0' + minutes % 60 + '\u00a0min' : '') : minutes + '\u00a0min';
  },

  async open() {
    if (!await readyName()) return;
    this.other = null;
    this.at = null;
    showScreen('kingdom');
    $('kingdomTitle').focus({ preventScroll: true });
    await this.load();
    if (state.screen !== 'kingdom' || !this.mine) return;
    if (!this.mine.realm) this.openName(); else this.teach();
  },

  /** Desde la lista de amigos: abre el reino de uno para atacarlo. */
  async raidFriend(name) {
    await this.open();
    if (state.screen !== 'kingdom' || !this.mine || !this.mine.realm || coach.step) return; // primero, el nombre y el tutorial
    const item = (this.list || []).find((one) => one.friend && one.name === name);
    if (!item) toast(t('raidFriendNone', { name }));
    else if (item.safe) toast(t('raidFriendSafe', { name, time: this.time(item.safe) }));
    else if (item.tried) toast(TEXT[state.lang].errors.already_raided);
    else await this.see(item.id);
  },

  teach() { if (state.screen === 'kingdom') lessons.teach('kingdom', () => this.tour(), () => state.screen !== 'kingdom'); },

  /* ---- Nombre ---- */
  async openName() {
    if (!this.mine) await this.load(); // desde la tienda
    if (!this.mine) { toast(t('kingdomError')); return; }
    const isNew = !this.mine.realm;
    $('realmNameTitle').textContent = t(isNew ? 'nameTitle' : 'nameTitleNew');
    $('realmNameHelp').textContent = t(isNew ? 'nameHelpRealm' : 'nameHelpNew');
    $('realmNameInput').value = '';
    $('realmNameError').textContent = '';
    $('realmNameFree').hidden = !isNew;
    const item = online.items.find(({ id }) => id === 'kingdom_name');
    $('realmNamePrices').hidden = isNew;
    $('realmNamePrices').replaceChildren(...(isNew || !item ? [] : CURRENCIES.map((currency) => {
      const button = priceButton(currency, item[currency], t('nameChange'));
      button.addEventListener('click', () => this.saveName(currency));
      return button;
    })));
    $('realmNameDialog').showModal();
  },

  async saveName(currency = null) {
    if (this.busy) return;
    const name = cleanName($('realmNameInput').value);
    const item = online.items.find(({ id }) => id === 'kingdom_name');
    const { errors } = TEXT[state.lang];
    const fail = (text) => { $('realmNameError').textContent = text; $('realmNameInput').focus(); };
    if (name.length < 2) { fail(errors.realm_name_length); return; }
    if (currency && online.wallet[currency] < item[currency]) { fail(t('not_enough')); return; }
    this.busy = true;
    try {
      this.take(await online.call('name_kingdom', { p_name: name, p_currency: currency }));
      $('realmNameDialog').close();
      toast(t('nameDone', { name: this.mine.realm }));
      sound.success();
    } catch (error) { fail(errors[error.message] || t(error.message === 'not_enough' ? 'not_enough' : 'startError')); }
    this.busy = false;
    render();
    if (this.mine.realm) this.teach();
  },

  async load() {
    this.failed = false;
    try {
      const [mine, near] = await Promise.all([online.call('get_kingdom', {}, 1), online.call('list_kingdoms', {}, 1)]);
      this.take(mine);
      this.list = near.list || [];
    } catch { this.failed = !this.mine; }
    if (state.screen === 'kingdom') render();
  },

  /** Guarda el reino propio y la bolsa, que vienen juntos. */
  take(mine) {
    this.mine = mine;
    this.raids = mine.raids;
    if (mine.wallet) online.wallet = mine.wallet;
    online.kingdom = { name: mine.realm, villages: this.villages(mine), silver: mine.silver, gold: mine.gold, news: 0, ruined: mine.lands.reduce((sum, land) => sum + (land.mend ? 0 : land.ruined), 0) };
    clearTimeout(this.mendId); // al acabar una reparación, se ve
    const next = Math.min(...mine.lands.map((land) => land.mend || Infinity));
    if (next < 3600) this.mendId = setTimeout(() => { if (state.screen === 'kingdom') this.load(); }, (next + 1) * 1000);
  },

  /** Hace una llamada y pinta el resultado; los errores se explican. */
  async run(call) {
    if (this.busy) return;
    this.busy = true;
    this.draw();
    try { await call(); } catch (error) {
      toast(TEXT[state.lang].errors[error.message] || t('startError'));
      if (TEXT[state.lang].errors[error.message]) await this.load();
    }
    this.busy = false;
    if (state.screen === 'kingdom') render();
  },

  see(id, at = null) {
    return this.run(async () => {
      this.other = await online.call('get_kingdom', { p_id: id }, 1);
      this.raids = this.other.raids;
      this.at = at;
      stage.top();
    });
  },

  toMine() {
    this.other = null;
    this.at = null;
    render();
  },

  pick(at) {
    if (coach.step && !coach.step.action) return;
    this.at = at;
    this.draw();
    if (coach.step) coach.next();
    else $('kingdomPanel').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },

  /** Botón atrás. true si se sale de la pantalla. */
  back() {
    if (!this.other) return true;
    this.toMine();
    return false;
  },

  collect() {
    return this.run(async () => {
      const { silver, gold, wallet } = await online.call('collect_silver');
      Object.assign(this.mine, { silver: 0, gold: 0 });
      online.wallet = wallet;
      if (online.kingdom) Object.assign(online.kingdom, { silver: 0, gold: 0 });
      if (!silver && !gold) return;
      toast(t('collected', { what: this.harvest({ silver, gold }) }));
      sound.success();
    });
  },

  /** Muralla o pueblo; si no tiene, a la tienda. */
  async repair() {
    const { at } = this;
    await this.run(async () => {
      this.take(await online.call('repair_land', { p_at: at }));
      toast(t('repairStarted', { time: this.time(this.find(this.mine, at).mend) }));
      sound.success();
    });
  },

  async supply(kind) {
    if (!online.wallet.unlimited && !online.wallet.powers[kind]) { this.shop('supply'); return; }
    const { at } = this;
    await this.run(async () => {
      this.take(await online.call('use_supply', { p_kind: kind, p_at: at }));
      sound.success();
    });
  },

  async shop(kind) {
    await openShop();
    const group = document.querySelector(`#shopList [data-kind="${kind}"]`);
    if (group) group.scrollIntoView({ block: 'start' });
  },

  /* ---- Nombre de un territorio ---- */
  openLandName() {
    const land = this.find(this.mine, this.at);
    const input = $('landNameInput');
    input.value = land.title || '';
    input.placeholder = this.land({ ...land, title: null });
    $('landNameError').textContent = '';
    $('landNameDialog').showModal();
    input.select();
  },

  async saveLandName() {
    if (this.busy) return;
    const { at } = this;
    const name = cleanName($('landNameInput').value);
    const { errors } = TEXT[state.lang];
    const fail = (text) => { $('landNameError').textContent = text; $('landNameInput').focus(); };
    if (name && name.length < 2) { fail(errors.land_name_length); return; }
    this.busy = true;
    try {
      this.take(await online.call('name_land', { p_at: at, p_name: name }));
      $('landNameDialog').close();
      toast(t('landNamed', { land: this.land(this.find(this.mine, at)) }));
      sound.success();
    } catch (error) { fail(errors[error.message] || t('startError')); }
    this.busy = false;
    render();
  },

  /* ---- Colocar las aldeas ganadas ---- */
  /** A quién vuelven las que no se logren colocar. */
  owner(from) { return from.mine ? 'Mine' : from.name ? 'Owner' : 'Lost'; },

  /** Abre el reparto de unas aldeas guardadas; sin id, las más antiguas. */
  openPlaces(id) {
    if (!this.mine) return;
    const loot = this.mine.loot.find((one) => one.id === id) || this.mine.loot[0];
    if (!loot) return;
    const places = this.all(this.mine).map(({ at, from, title, villages, max }) => ({ at, from, title, villages, max, room: this.room(at) - villages }));
    if (loot.spot !== null && !this.find(this.mine, loot.spot)) places.push({ at: loot.spot, from: loot.from, room: this.room(loot.spot), isNew: true });
    this.placing = { loot, places: places.map((place) => ({ ...place, count: 0 })) };
    const { places: rows } = this.placing;
    const first = rows.find(({ at }) => at === (loot.spot === null ? loot.from.at : loot.spot)); // de entrada, todas a la tierra de donde vienen
    if (first) {
      first.count = Math.min(first.room, loot.villages);
      rows.sort((a, b) => (b === first) - (a === first));
    }
    this.drawPlaces();
    if (!$('placeDialog').open) $('placeDialog').showModal();
    $('placeList').scrollTop = 0;
  },

  drawPlaces() {
    const { loot, places } = this.placing;
    const used = places.reduce((sum, { count }) => sum + count, 0);
    const left = loot.villages - used;
    $('placeHelp').textContent = t('placeHelp', { villages: this.count(loot.villages), land: this.land(loot), miss: t('placeMiss' + this.owner(loot.from)) });
    $('placeLeft').textContent = left ? t('placeLeft', { n: left }) : t('placeAll');
    $('placeGo').textContent = used === 1 ? t('placeGoOne') : t('placeGo', { n: used });
    $('placeGo').disabled = !used || this.busy;
    if ($('placeList').children.length !== places.length || $('placeList').dataset.id !== loot.id + state.lang) {
      $('placeList').dataset.id = loot.id + state.lang;
      $('placeList').replaceChildren(...places.map((place) => {
        const land = this.land(place);
        const row = document.createElement('li');
        const step = (by, label) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'step';
          button.textContent = by > 0 ? '+' : '−';
          button.setAttribute('aria-label', t(label, { land }));
          button.addEventListener('click', () => { place.count += by; sound.click(); this.drawPlaces(); });
          return button;
        };
        const count = Object.assign(document.createElement('output'), { className: 'step-count' });
        row.append(this.lines(land, ' '), step(-1, 'placeLess'), count, step(1, 'placeMore'));
        return row;
      }));
    }
    [...$('placeList').children].forEach((row, i) => {
      const { room, count, isNew, villages, max } = places[i];
      row.querySelector('small').textContent = isNew ? t('placeNew') : room ? t('landVillages', { n: villages, max }) : t('placeFull');
      row.querySelector('output').textContent = count;
      const [less, more] = row.querySelectorAll('.step');
      less.disabled = !count;
      more.disabled = !left || count >= room;
    });
  },

  /* ---- Guardianes ---- */
  openGuards() {
    this.drawGuards();
    $('guardDialog').showModal();
  },

  drawGuards() {
    const lands = this.all(this.mine);
    const here = this.find(this.mine, this.at);
    $('guardTitle').textContent = t('guardPick', { land: this.land(here) });
    $('guardList').replaceChildren(...['soldier', ...GUARDIANS.filter((id) => online.wallet.owned.includes(id))].map((id) => {
      const post = id !== 'soldier' && lands.find((land) => land.guardian === id);
      const isHere = here.guardian === id;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = isHere;
      button.append(this.figure(id), this.lines(TEXT[state.lang].guardNames[id], isHere ? t('guardHere') : post ? t('guardBusy', { land: this.land(post) }) : this.rule(id)));
      button.addEventListener('click', () => {
        $('guardDialog').close();
        this.run(async () => this.take(await online.call('set_guardian', { p_at: this.at, p_guardian: id === 'soldier' ? null : id })));
      });
      item.append(button);
      return item;
    }));
  },

  // qué exige: los de la tienda llevan allí mismo su descripción
  rule(guardian) { return guardian === 'soldier' ? t('soldierRule') : TEXT[state.lang].items[guardian][1]; },

  figure(guardian) {
    const image = new Image();
    image.alt = '';
    image.className = 'guard-figure';
    image.src = figureUrl(guardian);
    return image;
  },

  lines(title, detail) {
    const box = document.createElement('span');
    box.className = 'lines';
    box.append(Object.assign(document.createElement('strong'), { textContent: title }));
    if (detail) box.append(Object.assign(document.createElement('small'), { textContent: detail }));
    return box;
  },

  button(text, detail, onClick, { primary = false, off = false } = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-small' + (primary ? ' btn-primary' : '');
    button.textContent = text;
    if (detail) button.append(Object.assign(document.createElement('small'), { textContent: detail }));
    button.disabled = off || this.busy;
    button.addEventListener('click', () => { sound.unlock(); onClick(); });
    return button;
  },

  /* ---- Pintar ---- */
  draw() {
    const { shown, other, mine } = this;
    $('kingdomTitle').textContent = other ? this.name(other) : mine && mine.realm ? this.name(mine) : t('kingdom');
    renderPurse($('kingdomPurse'));
    $('kingdomMessage').hidden = Boolean(shown);
    $('kingdomMessage').textContent = shown ? '' : t(this.failed ? 'kingdomError' : 'connecting');
    $('kingdomRetry').hidden = Boolean(shown) || !this.failed;
    $('kingdomBody').hidden = !shown;
    $('kingdomMine').hidden = Boolean(other) || !mine;
    if (other || !mine) $('kingdomLoot').hidden = true;
    $('kingdomBack').hidden = !other;
    $('kingdomGuards').hidden = Boolean(other) || !mine;
    $('kingdomTour').hidden = $('kingdomRename').hidden = Boolean(other) || !mine;
    if (!shown) return;

    const { lands, colonies } = shown;
    const map = $('kingdomMap');
    const key = [state.lang, shown.id, shown.safe > 0, ...this.all(shown).map((land) => [land.at, land.villages, land.ruined, land.grown, land.wall > 0, land.wall > 10, land.tower, land.moat, land.farm, land.guardian, land.title, land.from && this.who(land.from)])].join();
    const isBig = shown.bandit === 4; // Camelot
    const isWide = colonies.some((land) => land.grown);
    if (map.dataset.key !== key) {
      map.dataset.key = key;
      map.setAttribute('viewBox', KINGDOM_MAP.view(!other || colonies.length, isBig, isWide, Math.max(0, ...colonies.map((land) => land.at))));
      map.innerHTML = KINGDOM_MAP.svg(lands, colonies, !other, isBig, isWide, shown.safe > 0);
      map.querySelectorAll('.land-name').forEach((el) => { // los escriben los jugadores: siempre como texto
        const land = this.find(shown, Number(el.dataset.at));
        el.textContent = land.title || (land.from ? this.ownerShort(land.from) : '') || this.land(land);
      });
    }
    map.querySelectorAll('[data-fief]').forEach((el) => {
      const at = Number(el.dataset.fief);
      el.classList.toggle('is-on', at === this.at);
      const land = this.find(shown, at);
      el.setAttribute('aria-label', this.land(land) + ': ' + this.state(land));
      el.setAttribute('aria-pressed', String(at === this.at));
    });
    if (!this.scene) this.scene = new EffectScene(map, () => !$('screen-kingdom').hidden && !$('kingdomBody').hidden, () => !document.querySelector('dialog[open]'));
    this.scene.set(KINGDOM_MAP.scene(this.all(shown), !other, isBig, isWide));
    this.showBuilt(isBig, isWide);
    const isDown = !this.villages(shown);
    const note = other ? '' : isDown ? t('kingdomFell') : shown.safe ? t('kingdomSafe', { time: this.time(shown.safe) }) : shown.held ? t('kingdomHeld', { time: this.time(shown.held) }) : '';
    $('kingdomNote').hidden = !note;
    $('kingdomNote').textContent = note;
    this.drawPanel();
    if (other) return;
    $('kingdomCollect').hidden = !mine.silver && !mine.gold;
    $('kingdomCollect').disabled = this.busy;
    $('kingdomCollect').textContent = t('collect', { what: this.harvest(mine) });
    const saved = mine.loot.reduce((sum, { villages }) => sum + villages, 0);
    $('kingdomLoot').hidden = !saved;
    $('kingdomLoot').disabled = this.busy;
    $('kingdomLoot').textContent = t('placeOpen', { n: saved });
    $('raidCount').textContent = t('raidsLeft', { n: this.raids });
    this.drawList();
    this.drawLog();
    if ($('guardDialog').open) this.drawGuards();
  },

  /** Las aldeas que han aparecido desde la última vez que se vio este reino se levantan entre polvo. */
  showBuilt(isBig, isWide) {
    const { shown } = this;
    const now = Object.fromEntries(this.all(shown).map((land) => [land.at, land.villages]));
    const old = this.built;
    this.built = { id: shown.id, now };
    if (!old || old.id !== shown.id) return;
    const spots = this.all(shown).flatMap((land) => (land.villages > (old.now[land.at] || 0) ? Array.from({ length: land.villages - (old.now[land.at] || 0) }, (_, i) => KINGDOM_MAP.homeAt(land, (land.villages - 1 - i) % 20, isBig, isWide)) : []));
    this.scene.build(spots.slice(0, 8).map(({ x, y, size }) => ({ x, y, size: 44 * size })));
  },

  /** Lo que dan las aldeas y las granjas: «12 de plata y 5 de oro». */
  harvest({ silver, gold }) { return [silver && moneyText('silver', silver), gold && t('goldOf', { n: gold })].filter(Boolean).join(t('kingdomAnd')); },

  count(n) { return n === 1 ? t('logOne') : t('logTaken', { n }); },

  /** Las que caben: en una isla, 30 aunque todavía no haya crecido. */
  room(at) { return at > 3 ? 30 : 50; },

  state({ villages, wall, max, ruined }) {
    return [villages ? t('landVillages', { n: villages, max }) : t('landRuins'), ruined && t('landRuined', { n: ruined }), villages && (wall ? t('landWall', { n: wall, max: wall > 10 ? 15 : 10 }) : t('landNoWall'))].filter(Boolean).join(' · ');
  },

  drawPanel() {
    const { shown, other, at } = this;
    const panel = $('kingdomPanel');
    const land = at !== null && this.find(shown, at);
    if (!land) { // sin elegir, o ya se perdió
      panel.replaceChildren(Object.assign(document.createElement('p'), { textContent: t(other ? 'kingdomPickRival' : 'kingdomPick') }));
      if (!other && !shown.colonies.length) panel.append(Object.assign(document.createElement('p'), { textContent: t('kingdomIsles') }));
      if (!other) panel.append(this.button(t('raidOpen'), t('raidsLeft', { n: this.raids }), () => $('raidHead').scrollIntoView({ block: 'start', behavior: 'smooth' }), { primary: true, off: !this.raids }));
      return;
    }
    const head = document.createElement('div');
    head.className = 'land-head';
    const { guardNames } = TEXT[state.lang];
    if (land.villages) head.append(this.figure(land.guardian));
    head.append(this.lines(this.land(land), this.state(land)));
    if (!other) {
      const rename = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn', textContent: t(land.title ? 'nameChange' : 'landRename') });
      rename.addEventListener('click', () => this.openLandName());
      head.lastChild.append(rename);
    }
    const parts = [head];
    const say = (text) => parts.push(Object.assign(document.createElement('p'), { textContent: text }));
    if (land.villages) say(guardNames[land.guardian] + '. ' + this.rule(land.guardian) + '.');
    if (other) this.raidPanel(land, say, parts); else this.carePanel(land, say, parts);
    panel.replaceChildren(...parts);
  },

  raidPanel(land, say, parts) {
    if (!land.villages) return;
    const { other, at } = this;
    const isClosed = at === 0 && this.all(other).some((item) => item.at && item.villages);
    if (isClosed) { say(t('castleClosed')); return; }
    if (land.villages === 1 && !land.wall && other.held) { say(TEXT[state.lang].errors.land_held); return; }
    say(t(land.from && land.from.mine ? 'raidBack' : 'raidPrize'));
    for (const [has, text, kind] of [[land.tower, 'raidTower', 'tower'], [land.moat, 'raidMoat', 'moat'], [land.farm, 'raidFarm', 'farm']]) {
      if (!has) continue;
      say(t(text));
      const line = parts[parts.length - 1];
      line.className = 'work-note';
      line.prepend(Object.assign(new Image(), { alt: '', src: figureUrl(kind) }));
    }
    parts.push(this.button(t('raid'), t('raidsLeft', { n: this.raids }), async () => {
      if (this.mine && this.mine.safe && !await ask(t('raidPeace'))) return;
      siege.start('attack');
    }, { primary: true, off: !this.raids || land.tried }));
    if (land.tried) { say(TEXT[state.lang].errors.already_raided); return; }
    const isReady = this.hasShot();
    const shot = this.button(t(isReady && this.shot ? 'shotOn' : 'shot'), this.mine && this.mine.shot ? t('shotDone') : this.stock('catapult') ? t('shotHelp', { stock: t('haveStock', { n: this.stock('catapult') }) }) : t('buyInShop'), () => {
      if (!this.stock('catapult')) { this.shop('supply'); return; }
      this.shot = !this.shot;
      this.draw();
    }, { off: Boolean(this.mine && this.mine.shot) });
    shot.prepend(Object.assign(new Image(), { alt: '', src: figureUrl('catapult') }));
    shot.classList.add('shot');
    shot.setAttribute('aria-pressed', String(isReady && Boolean(this.shot)));
    parts.push(shot);
  },

  /** Tiene una catapulta y todavía no ha usado la de hoy. */
  hasShot() { return Boolean(this.stock('catapult') && this.mine && !this.mine.shot); },

  carePanel(land, say, parts) {
    const { builds } = this.mine;
    const taken = this.mine.lost.find((one) => one.at === this.at); // aldeas de aquí que tiene otro
    if (taken) {
      say(t('lostTo', { name: taken.name, villages: this.count(taken.villages) }));
      parts.push(this.button(t('lostBack'), t('raidsLeft', { n: this.raids }), () => this.see(taken.kingdom, taken.spot), { off: !this.raids }));
    }
    const stockOf = (kind) => (this.stock(kind) ? t('haveStock', { n: this.stock(kind) }) : t('buyInShop'));
    if (land.ruined) {
      if (land.mend) say(t('repairing', { villages: this.count(land.ruined), time: this.time(land.mend) }));
      else {
        say(t('ruinedText', { n: land.ruined }));
        parts.push(this.button(t('repair'), t('repairTime', { time: this.time(Math.min(480, land.ruined * 30) * 60) }), () => this.repair(), { primary: true }));
      }
      parts.push(this.button(t('repairNow'), stockOf('village'), () => this.supply('village')));
    } else if (!land.villages) parts.push(this.button(t('putVillage'), stockOf('village'), () => this.supply('village'), { primary: true }));
    if (!land.villages) return;
    const isFull = land.villages >= this.room(this.at);
    parts.push(this.button(t('build'), isFull ? t('buildFull') : builds ? t('buildHelp', { n: builds }) : t('buildNone'), () => siege.start('build'), { primary: !land.ruined || Boolean(land.mend), off: isFull || !builds }));
    const row = document.createElement('div');
    row.className = 'action-row';
    if (!land.wall) row.append(this.button(t('putWall'), stockOf('wall'), () => this.supply('wall')));
    row.append(this.button(t('changeGuard'), '', () => this.openGuards()));
    parts.push(row, this.drawWorks(land));
  },

  /** Obras de una tierra propia: torre, foso y granja; en el castillo, en vez de la granja, lo que vale para todo el reino. */
  drawWorks(land) {
    const { mine } = this;
    const walls = this.all(mine).filter(({ wall }) => wall);
    const isTired = mine.truce > 0;
    const list = [['tower', land.tower && 'workUp'], ['moat', land.moat && 'workUp'], ...(land.at ? [['farm', land.farm && 'workUp']]
      : [['barracks', !walls.length ? 'workWalls' : walls.every(({ wall }) => wall >= 15) && 'workFull'], ['truce', mine.safe ? 'workPeace' : isTired && 'workRest']])];
    const box = document.createElement('div');
    box.className = 'works';
    const grid = document.createElement('div');
    box.append(Object.assign(document.createElement('h3'), { textContent: t('works') }), grid);
    for (const [kind, stop] of list) {
      const [name, about] = TEXT[state.lang].items[kind];
      const isUp = stop === 'workUp';
      const button = this.button(name, isUp ? t('workUp') : stop === 'workRest' ? t(stop, { time: this.time(mine.truce) }) : this.stock(kind) ? t('haveStock', { n: this.stock(kind) }) : t('buyInShop'), async () => {
        if (stop) toast(t(stop, { time: this.time(mine.truce) }));
        else if (!this.stock(kind)) this.shop('supply');
        else if (await ask(t('workUse', { about }))) this.supply(kind);
      });
      button.prepend(Object.assign(new Image(), { alt: '', src: figureUrl(kind) }));
      button.classList.toggle('is-up', isUp);
      button.classList.toggle('is-off', Boolean(stop) && !isUp);
      button.disabled = isUp || button.disabled;
      grid.append(button);
    }
    return box;
  },

  drawList() {
    const rows = (this.list || []).map((item) => {
      const row = document.createElement('li');
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.setAttribute('aria-hidden', 'true');
      const best = this.all(item).filter((land) => land.villages).map((land) => land.guardian).sort((a, b) => GUARDIANS.indexOf(b) - GUARDIANS.indexOf(a))[0];
      setAvatar(avatar, this.name(item), item.bandit ? 'guard_' + best : item.avatar, item.frame);
      const villages = this.villages(item);
      row.append(avatar, this.lines(this.name(item), [item.realm && item.name, item.friend && t('friendTag'), t('kingdomVillages', { n: villages })].filter(Boolean).join(' · ')));
      if (item.tried || item.safe) row.append(Object.assign(document.createElement('span'), { className: 'owned', textContent: item.tried ? t('raidTried') : t('raidRest') + ' ' + this.time(item.safe) }));
      else {
        const see = this.button(t('raidSee'), '', () => this.see(item.id));
        see.className = 'buy';
        see.setAttribute('aria-label', t('raidSee') + ': ' + this.name(item));
        row.append(see);
      }
      return row;
    });
    $('raidList').replaceChildren(...rows);
    $('raidEmpty').hidden = Boolean(rows.length);
  },

  ago(seconds) {
    return seconds < 90 ? t('agoNow') : seconds < 5400 ? t('agoMinutes', { n: Math.round(seconds / 60) })
      : seconds < 129600 ? t('agoHours', { n: Math.round(seconds / 3600) }) : t('agoDays', { n: Math.round(seconds / 86400) });
  },

  drawLog() {
    const { log } = this.mine;
    $('kingdomLog').replaceChildren(...log.slice(0, 8).map((entry) => {
      const row = document.createElement('li');
      row.classList.toggle('is-new', entry.new);
      row.classList.toggle('good', entry.mine === entry.won);
      const lost = [entry.blocked && t('logBlocked'), entry.toll > 0 && t('logToll', { n: (entry.mine ? '−' : '+') + entry.toll }), entry.broken && t('logBroken', { n: entry.broken }), entry.taken && (entry.mine ? '+' : '−') + this.count(entry.taken), entry.felled && t('logFelled')].filter(Boolean);
      row.append(this.lines(t((entry.mine ? 'logMine' : 'logTheirs') + (entry.won ? 'Won' : 'Lost'), { name: this.who(entry), land: this.land({ ...entry, from: entry.place }) }), [this.ago(entry.ago), ...lost].join(' · ')));
      if (!entry.mine && entry.open) {
        const button = this.button(t('revenge'), '', () => this.see(entry.kingdom));
        button.className = 'buy';
        row.append(button);
      }
      return row;
    }));
    $('logEmpty').hidden = Boolean(log.length);
  },

  /** Tarjeta del inicio. */
  drawCard() {
    const data = online.kingdom;
    const { wallet } = online;
    const art = `menu/${t('kingdomArt')}.webp?v=1`; // el nombre va en la ilustración; en el medallón, su guardián más fuerte
    if ($('kingdomArt').getAttribute('src') !== art) $('kingdomArt').src = art;
    $('cardGuard').hidden = !wallet;
    if (wallet) {
      const face = artUrl('guard_' + (GUARDIANS.filter((id) => wallet.owned.includes(id)).pop() || 'soldier'));
      if ($('cardGuard').getAttribute('src') !== face) $('cardGuard').src = face;
    }
    $('kingdomName').classList.toggle('sr-only', !(data && data.name));
    $('kingdomHint').hidden = Boolean(data && data.name); // quien ya le puso nombre sabe de qué va
    $('kingdomName').textContent = data && data.name ? t('kingdomNamed', { name: data.name }) : t('kingdom');
    $('kingdomStats').hidden = !data;
    if (!data) return;
    $('kingdomStats').textContent = data.news ? t('kingdomNews', { n: data.news }) : t('kingdomVillages', { n: data.villages }) + (data.ruined ? ' · ' + t('kingdomRuined', { n: data.ruined }) : data.silver || data.gold ? ' · ' + t('kingdomReady', { what: this.harvest(data) }) : '');
    $('kingdomOpen').classList.toggle('is-news', data.news > 0);
  },

  /** Tutorial, sobre el reino de verdad. */
  async tour() {
    lessons.learn('kingdom');
    this.other = null;
    this.at = null;
    render();
    const gone = coach.begin(() => state.screen !== 'kingdom');
    const steps = [['tutKingdom1', '#kingdomMap'], ['tutKingdom2', '#kingdomMap'], ['tutKingdom3', '#kingdomMap', { action: true }], ['tutKingdom4', '#kingdomPanel'],
      ['tutKingdom5', '#kingdomMap'], ['tutKingdom6', '#raidHead'], ['tutKingdom7', null, { next: 'tutKingdomGo', last: true }]];
    for (const [key, target, options] of steps) {
      await coach.say(key, target, options);
      if (gone()) return;
    }
    stage.top();
  },

  init() {
    const on = (id, handler) => $(id).addEventListener('click', () => { sound.unlock(); handler(); });
    on('kingdomOpen', () => this.open());
    on('kingdomRetry', () => { this.failed = false; render(); this.load(); });
    on('kingdomCollect', () => this.collect());
    on('kingdomBack', () => this.toMine());
    on('kingdomTour', () => this.tour());
    on('kingdomRename', () => this.openName());
    $('realmNameForm').addEventListener('submit', (event) => { event.preventDefault(); if (!$('realmNameFree').hidden) this.saveName(); });
    $('realmNameInput').addEventListener('input', ({ target }) => { // «Reino» ya lo pone el juego
      const short = target.value.replace(/^\s*((el|the)\s+)?(reino|kingdom)(\s+of)?\s+/i, '').slice(0, CONFIG.MAX_NAME);
      if (short !== target.value) target.value = short;
    });
    on('realmNameCancel', () => $('realmNameDialog').close());
    $('realmNameDialog').addEventListener('close', () => { if (state.screen === 'kingdom' && !this.mine.realm) showScreen('home'); }); // sin nombre no hay reino
    on('kingdomHome', () => showScreen('home'));
    on('guardAlbum', () => { $('guardDialog').close(); album.open(); });
    on('kingdomGuards', () => album.open());
    $('siegeDialog').addEventListener('close', () => { if (state.screen === 'kingdom') $('kingdomTitle').focus({ preventScroll: true }); });
    $('landNameForm').addEventListener('submit', (event) => { event.preventDefault(); kingdom.saveLandName(); });
    $('landNameCancel').addEventListener('click', () => $('landNameDialog').close());
    $('kingdomLoot').addEventListener('click', () => { sound.unlock(); kingdom.openPlaces(); });
    $('placeGo').addEventListener('click', () => { sound.unlock(); $('placeDialog').close(); siege.start('place'); });
    const fiefAt = (event) => { const el = event.target.closest('[data-fief]'); return el ? Number(el.dataset.fief) : -1; };
    const map = $('kingdomMap');
    map.addEventListener('click', (event) => { const at = fiefAt(event); if (at >= 0) this.pick(at); });
    map.addEventListener('keydown', (event) => {
      if (!['Enter', ' '].includes(event.key) || fiefAt(event) < 0) return;
      event.preventDefault();
      this.pick(fiefAt(event));
    });
  }
};
const GUARDIANS = ['raptor', 'mammoth', 'chief', 'monk', 'cupid', 'jester', 'bard', 'alchemist', 'tamer', 'smith', 'captain', 'archer', 'inca', 'viking', 'pirate', 'dragon_baby', 'pumpkin', 'catrina', 'minotaur', 'nicholas', 'golem', 'knight', 'sorceress', 'griffin', 'dragon_elder', 'dragon']; // del más débil al más fuerte, después del soldado

/* ---------- Asedios y obras: usan la pantalla de preguntas ---------- */
const siege = {
  async start(kind) {
    if (state.phase === 'loading') return;
    const { at, shown, placing } = kingdom;
    const target = kingdom.name(shown);
    state.phase = 'loading';
    let data = null;
    await kingdom.run(async () => {
      data = await (kind === 'attack' ? online.call('start_raid', { p_kingdom: shown.id, p_at: at, p_catapult: Boolean(kingdom.shot && kingdom.hasShot()) }, 2) : kind === 'build' ? online.call('start_build', { p_at: at }, 2)
        : online.call('start_place', { p_loot: placing.loot.id, p_counts: Array.from({ length: 8 }, (_, i) => (placing.places.find((place) => place.at === i) || { count: 0 }).count) }, 2));
    });
    state.phase = 'idle';
    if (!data || state.screen !== 'kingdom') return;
    this.enter(data, { kind, lands: kind === 'place' ? data.spots.map((spot) => placing.places.find((place) => place.at === spot)) : [kingdom.find(shown, at)], target, guardian: data.guardian, need: data.need, total: data.total, origin: kind === 'place' ? placing.loot.from : null });
  },

  /** Empieza la ronda. También las del modo historia y los duelos de las misiones. */
  async enter(data, info) {
    clearTimeout(advanceId);
    clearChallenge();
    state.room = null;
    state.game = { id: data.id, live: false, total: data.total, siege: info };
    resetDuel();
    state.round = [data.question];
    state.phase = 'loading';
    effects.image('efectos');
    if (await countIn(data.starts_in, starter.siege(info))) this.ask();
  },

  /** Territorio de la pregunta en curso: al colocar aldeas, cada una va al suyo. */
  land({ lands }) {
    return kingdom.land(lands[state.current] || lands[0]);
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
    game.siege.villages = result.villages;
    if (result.grew) (game.siege.grew = game.siege.grew || []).push(t('landGrew', { land: this.land(game.siege), n: kingdom.room(4) }));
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
    if (!['attack', 'quest'].includes(kind) || !effects.on) return;
    if (!this.blows) this.blows = new EffectBlows();
    const option = document.querySelectorAll('#options .option')[position];
    const mine = option && option.offsetWidth ? option : document.querySelector('.question-card');
    if (hit) this.blows.strike(mine, $('rivalAvatar'), { isLast: score === need });
    else this.blows.strike($('rivalAvatar'), mine, { guardian });
  },

  /** Vuelve al reino; en el modo historia, al camino, y en un duelo de las misiones, al menú principal. */
  close() {
    clearTimeout(advanceId);
    clock.stop();
    const kind = state.game && state.game.siege.kind;
    state.game = null;
    state.phase = 'idle';
    if (kind === 'story') return story.back();
    if (kind === 'quest') return quests.back();
    kingdom.other = null;
    showScreen('kingdom');
    return kingdom.load();
  },

  abort() {
    toast(t('siegeOffline'));
    this.close();
  },

  async quit() {
    await online.call('leave_siege', { p_id: state.game.id }, 1).catch(() => {});
    this.close();
  },

  finish(info, end, hits) {
    if (info.kind === 'story') { story.finish(info, end, hits); return; }
    if (info.kind === 'quest') { quests.finish(info, end, hits); return; }
    const { kind, lands: [first], guardian, need, total } = info;
    const isRaid = kind === 'attack';
    const isPlace = kind === 'place';
    const land = kingdom.land(first);
    const guard = TEXT[state.lang].guardNames[guardian];
    if (online.wallet && isRaid) {
      online.wallet.coins += end.coins;
      online.wallet.silver += end.silver - end.toll;
      kingdom.shot = false;
      if (Number.isFinite(online.wallet.points)) online.wallet.points += end.points;
    }
    kingdom.at = isRaid || isPlace && !end.taken ? null : first.at;
    const loaded = this.close();
    const good = isRaid ? end.won : end.taken > 0;
    if (good) { music.ending('victoria'); celebrate(online.wallet && online.wallet.effect); } else music.ending('derrota');
    $('siegeArt').hidden = !isRaid && !good;
    $('siegeArt').src = figureUrl(isRaid ? guardian : 'village');
    $('siegeArt').classList.toggle('beaten', isRaid && good);
    $('siegeTitle').textContent = isPlace ? t(good ? 'placeDone' : 'placeNone') : t(isRaid ? good ? 'siegeWon' : 'siegeLost' : good ? 'siegeBuilt' : 'build');
    $('siegeText').textContent = isRaid ? t(good ? 'siegeWonText' : 'siegeLostText', { guard, n: hits, need })
      : isPlace ? t('placeDoneText', { n: end.taken, total }) : good ? t('siegeBuiltText', { n: kingdom.count(end.taken), land }) : t('siegeBuiltNone');
    const missed = isPlace ? total - end.taken : 0;
    const lines = [...(info.grew || []), end.blocked && t('siegeBlocked'), end.toll > 0 && t('siegeToll', { n: end.toll }), isRaid && end.broken && t('siegeBroken', { n: end.broken }), isRaid && end.taken && t('siegeGained', { villages: kingdom.count(end.taken) }),
      end.felled && t(first.from ? 'siegeFreed' : 'siegeFelled', { land }), missed && t('placeLost' + (end.broken ? kingdom.owner(info.origin) : ''), { n: missed }), end.points && t('siegePoints', { n: end.points })].filter(Boolean);
    $('siegeLines').hidden = !lines.length;
    $('siegeLines').replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    const won = [['silver', end.silver], ['coins', end.coins]].filter(([, n]) => n);
    $('siegePrize').hidden = !won.length;
    $('siegePrize').replaceChildren(...won.map(([currency, n]) => money(currency, n)));
    const hasLoot = Boolean(isRaid && end.loot);
    $('siegePlace').hidden = !hasLoot;
    $('siegePlace').onclick = async () => {
      $('siegeDialog').close();
      await loaded; // hace falta saber dónde caben
      if (state.screen === 'kingdom' && !kingdom.other) kingdom.openPlaces(end.loot);
    };
    $('siegeOk').textContent = t(hasLoot ? 'placeLater' : 'siegeOk');
    $('siegeOk').classList.toggle('btn-primary', !hasLoot);
    $('siegeDialog').showModal();
    if (hasLoot) $('siegePlace').focus();
  },

  /** Lo que se lee encima de la pregunta. */
  headline(info) {
    if (info.kind === 'story') return t('storyLevel', { n: info.level }) + ' · ' + story.name(info.level);
    if (info.kind === 'quest') return quests.text(info.guardian).theme;
    return t(info.kind === 'attack' ? 'siegeRaid' : 'siegeBuild', { land: this.land(info) });
  },

  /** Barra del guardián, en el sitio del rival. */
  drawBar() {
    const { kind, guardian, need, total, target } = state.game.siege;
    const isQuest = kind === 'quest';
    $('rivalBar').hidden = !isQuest && kind !== 'attack';
    if ($('rivalBar').hidden) return;
    $('rivalName').textContent = TEXT[state.lang].guardNames[guardian];
    setAvatar($('rivalAvatar'), 'G', figureUrl(guardian), '');
    $('rivalState').textContent = t('siegeNeed', { need, total });
    $('rivalPlace').textContent = isQuest ? t('questFinal') : this.land(state.game.siege) + ' · ' + target;
  },

  /** Comentario después de cada respuesta. */
  outcomeText({ type }) {
    const { kind, villages } = state.game.siege;
    return type === 'good' && villages && kind !== 'attack' ? t('siegeVillage', { n: villages }) : type !== 'good' && kind === 'place' ? t('placeBad') : t({ good: 'runGood', bad: 'runBad', timeout: 'runTimeout' }[type]);
  }
};
