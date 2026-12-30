/* =========================================================
   ParchmentBlitz · Mi reino
   La ciudad de cada jugador, en una cuadrícula: se construye con lo que da
   la trivia, los amigos la ayudan y los rivales la atacan. Las reglas están
   en el servidor (supabase/schema.sql); aquí, el mapa y sus menús. El mapa
   lo dibuja el motor gráfico (motor.js); los ataques, reinos.js.
   ========================================================= */
const CITY_TEXT = {
  es: {
    kingdom: 'Mi reino',
    kingdomArt: 'reino',
    kingdomCard: 'Construye tu ciudad medieval con lo que ganas en la trivia',
    kingdomLevel: 'Nivel {n}',
    kingdomReady: 'por cobrar: {n}',
    kingdomHarmed: 'por reparar: {n}',
    kingdomNews: '¡Te atacaron! Ataques nuevos: {n}',
    kingdomOf: 'Reino de {name}',
    kingdomNamed: 'Reino {name}',
    kingdomError: 'No se pudo cargar el reino.',
    cityNoMap: 'Este navegador no puede dibujar el mapa. Prueba con otro, como Chrome, o con la aplicación.',
    cityExit: 'Volver al menú',
    cityOpen: 'Mi ciudad: nivel, castillo y novedades',
    cityMap: 'Mapa de la ciudad',
    bandits: ['Bandidos del bosque', 'Mercenarios del norte', 'Señor de los dragones', 'Camelot'],
    banditsShort: ['Bandidos', 'Mercenarios', 'Dragones', 'Camelot'],

    statEnergy: 'Energía real', statSupplies: 'Suministros', statPeople: 'Población', statDefence: 'Defensa',
    aboutEnergy: 'Construir, cobrar y cosechar gastan energía. Vuelve sola, 1 cada 15 minutos, y mucho antes jugando: 1 por partida, 1 cada 2 aciertos y 3 más si ganas.',
    aboutEnergyIn: 'La próxima, en {time}.',
    aboutSupplies: 'Los dan las granjas. Cada comercio gasta suministros para abrir. Caben {n}.',
    aboutPeople: 'Viven {n} personas y {jobs} ya trabajan en los comercios. Con más viviendas podrás abrir más.',
    aboutGold: 'Hoy tus comercios pueden darte {n} de oro más. El máximo del día es {room}: sube 4 por cada nivel del reino y mucho más con los tesoros que construyas.',
    moreGold: 'Subir el máximo', goldRoom: 'Tu máximo es de {n} de oro al día', factRoom: '+{n} de oro al día en el máximo de tus comercios',
    roads: 'Caminos y calles', roadsTab: 'Caminos', road_path: 'Camino', road_street: 'Adoquines', road_dig: 'Quitar', roadAuto: 'Automático', roadSave: 'Guardar',
    roadHelp: 'Es gratis. Traza con un dedo; con dos, mueves el mapa.', roadSaved: 'Tus calles están listas', roadLeave: '¿Salir sin guardar las calles?',
    roadAutoAsk: '¿Quieres que las calles se tracen solas? Se borrarán las que pusiste en esta tierra.', roadAutoDone: 'Las calles se trazan solas',
    goPlay: 'Jugar trivia',

    build: 'Construir', collectAll: 'Recoger todo', collected: 'Recogiste {what}.', collectedNone: 'Comercios abiertos.', collectTired: 'Te faltó energía para {n} más.',
    collectWhat: { coins: '{n} de oro', silver: '{n} de plata', supplies: '{n} suministros', energy: '{n} de energía' },
    buildTabs: { home: 'Viviendas', shop: 'Comercios', farm: 'Granjas', vault: 'Tesoro', decor: 'Adornos y defensa' },
    buildTabHelp: { home: 'Dan habitantes, que trabajan en los comercios y pagan impuestos.', shop: 'Dan oro. Necesitan trabajadores y suministros.', farm: 'Dan suministros para los comercios.', vault: 'Suben el oro que tus comercios pueden darte al día, y los impuestos. Haz los que quieras: cada uno cuesta un poco más.', decor: 'Los adornos aumentan lo que ganan los edificios cercanos. Las defensas protegen tu oro.' },
    land: 'Terreno',
    cityLands: ['Pradera', 'Muelle', 'Bosque', 'Montaña'],
    landsTitle: 'Las tierras de tu reino', landsTitleOther: 'Las tierras de {name}', landsSwitch: 'Cambiar de tierra',
    landsAbout: ['Campos abiertos y mucho sol', 'Junto al mar, con barco y faro', 'Entre pinos y luciérnagas', 'Nieve y picos helados'],
    landPick: '¿En qué tierra estará tu castillo?', landPickHelp: 'Se elige una sola vez. Toda tu ciudad va contigo, y después podrás añadir las otras tres tierras.',
    landPickAsk: '¿Tu castillo estará aquí: {land}? No se puede cambiar después.', landPicked: 'Tu castillo ya está en su tierra: {land}.',
    landCastle: 'Castillo principal', landHere: 'La estás viendo', landGuard: '{guard} · defensa {n}', landNotYet: 'Todavía no es suya',
    landGives: { supplies: 'Da {n} suministros cada {hours}\u00a0h', silver: 'Da {n} de plata cada {hours}\u00a0h', energy: 'Da {n} de energía cada {hours}\u00a0h', coins: 'Da {n} de oro cada {hours}\u00a0h' },
    landOpens: 'Se abre en el nivel {n} del reino', landWon: '¡Nueva tierra en tu reino: {land}!', landsOwned: '{n} de 4. Cada una tiene su fortaleza y su guardián.', landsSee: 'Ver',
    fortTitle: 'Fortaleza: {land}', fortReady: 'Lista para cobrar', fortWait: 'Podrás cobrar otra vez en {time}', fortGuard: 'La cuida: {guard} · defensa {n}',
    landHelp: 'Toca una parcela con cartel para añadirla a tu reino.',
    landFree: 'Tienes parcelas gratis: {n}',
    landBuy: '¿Añadir esta parcela?',
    landLevel: 'La siguiente parcela se abre en el nivel {n} del reino.',
    landDone: '¡Tu reino creció!',
    landNone: 'Tu reino ya llega hasta donde alcanza la vista.',
    needLevel: 'Nivel {n}',
    placeHelp: 'Arrástralo o toca dónde quieres ponerlo.',
    placeBad: 'Ahí no cabe.',
    placeNone: 'No queda sitio libre. Añade terreno o mueve algo.',
    placeBuild: 'Construir aquí',
    placeMove: 'Mover aquí',
    placeCancel: 'Cancelar', placeTurn: 'Girar',
    moatAsk: '¿Cavar el foso por {price} y {n} de energía? Rodea tu castillo; lo que esté en medio se muda solo al sitio libre más cercano. Tarda {time}.',
    bridgeAsk: '¿Construir el puente levadizo por {price} y {n} de energía? Va en la puerta de tu castillo. Tarda {time}.',
    fixedStarted: '¡Manos a la obra! Estará listo en {time}.', needFirst: 'Primero: {what}', planHave: 'Ya lo tienes', bridgeUp: 'Subir el puente', bridgeDown: 'Bajar el puente',

    plans: {
      castle: ['Castillo', 'El corazón de tu reino'],
      hut: ['Cabaña'], cottage: ['Casa de campo'], stone: ['Casa de piedra'], timber: ['Casa de entramado'], guild: ['Casa gremial'], manor: ['Mansión noble'], palace: ['Palacio'],
      bakery: ['Panadería'], tavern: ['Taberna'], smithy: ['Herrería'], tailor: ['Sastrería'], alchemist: ['Alquimista'], market: ['Mercado'], goldsmith: ['Orfebre'],
      garden: ['Huerta'], farm: ['Granja'], mill: ['Molino'], vineyard: ['Viñedo'], pond: ['Estanque'], stable: ['Establo'], granary: ['Granero', 'Caben 300 suministros más'],
      flowers: ['Flores'], well: ['Pozo'], wall: ['Muralla'], statue: ['Estatua'], tower: ['Torre'], fountain: ['Fuente'], barracks: ['Cuartel', '1 pergamino de guerra más al día (hasta 2)'], moat: ['Foso', 'Agua alrededor de tu castillo'], bridge: ['Puente levadizo', 'Sube y baja cuando lo tocas'], cathedral: ['Catedral'],
      chest: ['Cofre real'], treasury: ['Torre del tesoro'], mint: ['Casa de la moneda'], vault: ['Bóveda real'], collector: ['Casa del recaudador'], townhall: ['Ayuntamiento'], exchequer: ['Palacio de Hacienda'], canal: ['Canal con puente'], plaza: ['Plaza de agua']
    },
    factHome: '+{n} habitantes',
    factShop: '{n} de oro cada {time}',
    factNeeds: '{people} trabajadores · {supplies} suministros',
    factFarm: '{n} suministros cada {time}',
    factBonus: '+{n} % a lo que esté a {reach} casillas',
    factDefence: '+{n} de defensa', factWork: 'Tarda {time}',

    working: 'En obras: faltan {time}',
    shopBusy: 'Abierto: {n} de oro en {time}',
    farmBusy: 'Creciendo: {n} suministros en {time}',
    bonusNow: '+{n} % por los adornos cercanos',
    shopReady: 'Listo para cobrar', farmReady: 'Listo para cosechar',
    shopClosed: 'Cerrado: necesita {n} suministros',
    shopOpen: 'Abrir', shopTake: 'Cobrar', farmTake: 'Cosechar',
    opened: '¡{what}: abierto!',
    move: 'Mover', sell: 'Derribar',
    sellAsk: '¿Derribar {what}? Recuperas {price}.',
    harmFire: '¡Se incendió! No funciona hasta que lo repares.', harmPlague: 'Tiene plaga. No funciona hasta que lo cures.',
    mending: 'Reparándose: faltan {time}',
    mendNow: 'Reparar ya', mendWait: 'Reparar gratis', mendWaitTime: 'Tarda 6 horas', mendQuiz: 'Responder el reto', mendQuizHelp: '2 aciertos de 3',
    mendStarted: 'Reparación en marcha. Estará lista en 6 horas.',
    cured: '¡Como nuevo!',
    curedNot: 'No salió esta vez',
    curedNotText: 'Hacían falta {need} aciertos y lograste {n}. Puedes intentarlo otra vez o repararlo de otra forma.',
    siegeCure: 'Reparando: {what}',
    quitCure: '¿Dejar el reto? El edificio seguirá dañado.',
    curing: '¡Bien hecho!',

    tax: 'Cobrar impuestos',
    taxHelp: 'Cada 2 habitantes dan 1 de plata al día, y más con casas de impuestos. Ahora son {n} al día y se juntan hasta {days} días.',
    factTax: 'Impuestos: +{n} %, y se guardan {days} días más', factTax1: 'Impuestos: +{n} %, y se guardan 1 día más',
    taxReady: 'Hay {n} de plata por cobrar', taxHere: 'Tu reino da {n} de plata al día y guarda hasta {days} días',
    taxNone: 'Aún no hay impuestos por cobrar.',
    castleGuard: 'Defiende: {guard}',
    changeGuard: 'Cambiar guardián',
    guardPick: '¿Quién defenderá tu ciudad?',
    guardPickLand: '¿Quién cuidará esta tierra: {land}?', guardAway: 'Ahora cuida: {land}. Si lo eliges, se cambian el puesto.',
    guardHere: 'Está aquí', guardOnDuty: 'Defiende tu ciudad',
    soldierRule: 'Hace 5 preguntas. Lo vence quien acierte 3',
    itemUse: 'Usar', itemBuy: 'Comprar', haveStock: 'tienes {n}',
    itemRest: 'La próxima, en {time}',
    itemTruce: 'Tu reino está en paz',
    itemFull: 'Ya casi no cabe más energía',
    itemDone: { truce: 'La niebla esconde tu reino durante 24 horas.', energy: '+20 de energía', grain: '+100 suministros' },
    nextTitle: 'Pronto podrás construir',
    levelUp: '¡Tu reino subió al nivel {n}!',
    levelUpHelp: 'Energía llena y {n} de plata de premio.',
    levelUpNew: 'Ya puedes construir: {what}.',
    ok: 'Entendido',

    folk: 'Vecinos',
    folkNone: 'Ahora no hay ciudades para visitar.',
    tagHelp: 'Ayudar', tagPeace: 'En paz', tagTried: 'Atacada hoy', tagLevel: 'Nv. {n}',
    kingdomSafe: 'En paz {time}: nadie puede atacarte',
    helpLeft: 'Toca un edificio para ayudar. Te quedan {n}.',
    helpNone: 'Hoy ya ayudaste en esta ciudad.',
    helpDone: '¡Ayudaste! Los dos ganan 1 de energía.',
    raid: 'Atacar',
    raidRule: 'Acierta {need} de 5 preguntas para vencer',
    raidPrize: 'Si ganas, te llevas oro de sus comercios',
    raidPrizeBot: 'Si ganas, te llevas parte de su oro.',
    raidWars: 'Pergaminos de guerra: {n}',
    raidWarsNone: 'Ya usaste tus pergaminos de hoy. Mañana tendrás más; también los hay en la tienda.',
    raidSafe: 'Está en paz {time} más: nadie puede atacarla.',
    raidTried: 'Ya la atacaste hoy. Mañana podrás otra vez.',
    raidDefence: 'Defensa {n}: salva parte del oro',
    raidFriend: 'Atacar su reino',
    raidFriendNone: 'El reino de {name} no se puede visitar ahora.',
    raidPeace: 'Si atacas, tu reino deja de estar en paz. ¿Atacar?',
    shot: 'Usar catapulta', shotOn: 'Catapulta lista', shotHelp: 'Un acierto menos · {stock}', shotDone: 'Solo una al día',
    backToMine: 'Volver a mi ciudad',
    siegeRaid: 'Atacando la ciudad',
    siegeNeed: 'Acierta {need} de {total}',
    siegeWon: '¡Venciste!', siegeLost: 'El guardián resistió',
    siegeWonText: 'Derrotaste al guardián ({guard}) con {n} aciertos.',
    siegeLostText: '{guard}: necesitabas {need} aciertos y lograste {n}.',
    siegeLoot: 'Te llevaste {n} de oro de sus comercios',
    siegeBurned: 'Edificios en llamas: {n}',
    siegePoints: '+{n} puntos para el ranking',
    siegeOk: 'Volver al reino',
    quitRaid: '¿Retirarte del ataque? Cuentan los aciertos que llevas.',
    siegeOffline: 'Se perdió la conexión. Cuentan los aciertos que llevabas.',

    logTitle: 'Novedades', logNone: 'Aún no hay novedades.',
    logRaidWon: 'Atacaste a {name} y ganaste', logRaidLost: 'Atacaste a {name} y su guardián resistió',
    logAttackWon: '{name} atacó tu ciudad y ganó', logAttackLost: '{name} atacó tu ciudad y tu guardián resistió',
    logHelp: '{name} te ayudó: {what}', logFire: 'Se incendió: {what}', logPlague: 'Llegó una plaga: {what}',
    logGold: 'oro: {n}', logBurned: 'en llamas: {n}',
    revenge: 'Visitar',
    agoNow: 'hace un momento', agoMinutes: 'hace {n} min', agoHours: 'hace {n} h', agoDays: 'hace {n} d',

    nameTitle: '¿Cómo se llamará tu reino?', nameTitleNew: '¿Qué nombre nuevo tendrá tu reino?', nameLabelRealm: 'Reino',
    nameHelpRealm: 'De 2 a 10 letras. Todos verán este nombre. Elígelo bien: cambiarlo después cuesta monedas.', nameHelpNew: 'Elige cómo pagar el cambio.',
    nameFound: 'Fundar mi reino', nameChange: 'Cambiar nombre', nameDone: '¡Larga vida al Reino {name}!',

    trialOpen: 'Probar: diseña tu ciudad',
    trialTitle: 'Tu ciudad de prueba',
    trialHelp: 'Toca un edificio para moverlo. Al registrarte, tu ciudad quedará como la dejes aquí.',
    trialJoin: 'Registrarme y jugar',
    trialSaved: 'Tu diseño ya está en tu reino.',

    cityTutorial: '¿Cómo funciona?',
    tutCity1: '¡Tu reino ahora es una ciudad! Es tuya para siempre: la construyes con lo que ganas jugando trivia.',
    tutCity2: 'Este es tu castillo. Mueve el mapa con un dedo y acércalo con dos. Toca cualquier edificio para verlo, moverlo o cobrarlo.',
    tutCity3: 'Esta es tu energía: construir, cobrar y cosechar gastan 1 o más. Se llena sola poco a poco, y mucho más rápido jugando y ganando.',
    tutCity4: 'Los suministros salen de las granjas y los comercios los gastan para abrir. La población son tus trabajadores: con más casas podrás abrir más comercios.',
    tutCity5: 'Aquí construyes: viviendas, comercios, granjas, adornos, murallas y torres. Hay algo nuevo casi en cada nivel, hasta el 100. En «Terreno» añades parcelas.',
    tutCity6: 'Aquí están los reinos de tus amigos y 4 reinos rivales. A un amigo puedes ayudarlo en 3 edificios al día. También puedes atacar un reino: 5 preguntas de su guardián y te llevas parte de su oro.',
    tutCity7: 'Empieza por tocar los edificios que tienen un icono encima: ya están listos. Si pasas 2 días sin venir, algo se puede incendiar. ¡Y visita Camelot, la ciudad del rey Arturo!',
    tutCityLands: 'Tu reino tiene 4 tierras: pradera, muelle, bosque y montaña. Con este botón pasas de una a otra. Cada una tiene su fortaleza, con un guardián en la cima, y da un premio cada pocas horas.',
    tutCityGold: 'Tus comercios dan oro hasta un máximo al día. Para subirlo, construye en «Tesoro» cofres, torres y bóvedas: cuantos más tengas, más oro. Se pagan con plata. Ahí también están las casas donde se juntan más impuestos.',
    tutCityCollect: 'Con «Recoger todo» cobras de una vez todo lo que está listo en tus cuatro tierras: oro, impuestos, cosechas y fortalezas. El número dice cuántas cosas te esperan. Cada comercio y cada cosecha gastan 1 de energía, como siempre.',
    tutCityRoads: 'En «Caminos» trazas las calles de tu reino con el dedo, de tierra o de adoquines. Es gratis, y si no quieres hacerlo se trazan solas.',
    tutCityMoat: 'En «Adornos y defensa» están el foso y el puente levadizo de tu castillo: tardan en construirse, pero defienden mucho. Y al colocar o mover un edificio, «Girar» lo pone mirando al otro lado.',
    tutCityMoved: 'Tus aldeas ahora son casas, y tus murallas, torres y granjas siguen aquí como edificios. Tu guardián más fuerte defiende la ciudad.',
    tutCityGo: 'A reinar',

    errors: {
      kingdom_gone: 'Ese reino ya no está disponible.', kingdom_safe: 'Ese reino está en paz ahora.', already_raided: 'Ya atacaste esa ciudad hoy. Mañana podrás otra vez.',
      raid_limit: 'Ya usaste tus pergaminos de guerra de hoy.', bad_target: 'Eso ya no está disponible.', no_powerups: 'No te queda ninguno. Los venden en la tienda.',
      catapult_day: 'Ya usaste una catapulta hoy.', truce_on: 'Tu reino ya está en paz.', truce_rest: 'Hay que esperar 3 días entre una tregua y otra.',
      realm_name_length: 'El nombre debe tener entre 2 y 10 letras.', realm_name_taken: 'Ya hay un reino con ese nombre. Prueba con otro.',
      city_energy: 'No te queda energía. Se recarga jugando.', city_spot: 'Ahí no cabe.', city_level: 'Todavía no tienes el nivel que hace falta.',
      city_people: 'Faltan trabajadores: construye más viviendas.', city_homes: 'No puedes: la gente que vive ahí trabaja en tus comercios.', city_early: 'Todavía no está listo.',
      city_harm: 'Está dañado: repáralo primero.', city_full: 'Ya no cabe más.', city_cap: 'Tus comercios ya dieron todo el oro de hoy. Para que den más, construye tesoros.',
      city_supplies: 'Faltan suministros: cosecha tus granjas.', city_have: 'Eso ya está construido.', city_needs: 'Primero hay que terminar el foso.', city_first: 'Primero derriba el puente levadizo.', city_room: 'No queda sitio para mover lo que estorba. Añade terreno primero.', help_limit: 'Hoy ya no puedes ayudar más.', help_none: 'Ese edificio no necesita ayuda ahora.', not_owned: 'Todavía no tienes ese guardián.'
    }
  },
  en: {
    kingdom: 'My Kingdom',
    kingdomArt: 'kingdom',
    kingdomCard: 'Build your medieval city with what you earn in trivia',
    kingdomLevel: 'Level {n}',
    kingdomReady: 'to collect: {n}',
    kingdomHarmed: 'to repair: {n}',
    kingdomNews: 'You were attacked! New attacks: {n}',
    kingdomOf: 'Kingdom of {name}',
    kingdomNamed: 'Kingdom of {name}',
    kingdomError: 'The kingdom could not be loaded.',
    cityNoMap: 'This browser can’t draw the map. Try another one, such as Chrome, or the app.',
    cityExit: 'Back to the menu',
    cityOpen: 'My city: level, castle and news',
    cityMap: 'City map',
    bandits: ['Forest bandits', 'Northern mercenaries', 'Lord of the dragons', 'Camelot'],
    banditsShort: ['Bandits', 'Mercenaries', 'Dragons', 'Camelot'],

    statEnergy: 'Royal energy', statSupplies: 'Supplies', statPeople: 'Population', statDefence: 'Defence',
    aboutEnergy: 'Building, collecting and harvesting use energy. It comes back by itself, 1 every 15 minutes, and much sooner by playing: 1 per game, 1 for every 2 right answers and 3 more if you win.',
    aboutEnergyIn: 'Next one in {time}.',
    aboutSupplies: 'Farms make them. Each shop uses supplies to open. You can store {n}.',
    aboutPeople: '{n} people live here and {jobs} already work in the shops. With more homes you can open more.',
    aboutGold: 'Today your shops can still give you {n} gold. The daily limit is {room}: it goes up by 4 with each kingdom level and much more with the treasures you build.',
    moreGold: 'Raise the limit', goldRoom: 'Your limit is {n} gold a day', factRoom: '+{n} gold a day to your shops’ limit',
    roads: 'Paths & streets', roadsTab: 'Paths', road_path: 'Path', road_street: 'Cobbles', road_dig: 'Remove', roadAuto: 'Automatic', roadSave: 'Save',
    roadHelp: 'It is free. Draw with one finger; use two to move the map.', roadSaved: 'Your streets are ready', roadLeave: 'Leave without saving the streets?',
    roadAutoAsk: 'Do you want the streets to draw themselves? The ones you made on this land will be erased.', roadAutoDone: 'The streets draw themselves',
    goPlay: 'Play trivia',

    build: 'Build', collectAll: 'Collect all', collected: 'You collected {what}.', collectedNone: 'Shops opened.', collectTired: 'You ran out of energy for {n} more.',
    collectWhat: { coins: '{n} gold', silver: '{n} silver', supplies: '{n} supplies', energy: '{n} energy' },
    buildTabs: { home: 'Homes', shop: 'Shops', farm: 'Farms', vault: 'Treasure', decor: 'Decoration & defence' },
    buildTabHelp: { home: 'They bring people, who work in the shops and pay taxes.', shop: 'They give gold. They need workers and supplies.', farm: 'They make supplies for the shops.', vault: 'They raise the gold your shops can give you each day, and the taxes. Build as many as you like: each one costs a little more.', decor: 'Decorations raise what nearby buildings earn. Defences protect your gold.' },
    land: 'Land',
    cityLands: ['Meadow', 'Harbor', 'Forest', 'Mountain'],
    landsTitle: 'The lands of your kingdom', landsTitleOther: 'The lands of {name}', landsSwitch: 'Switch lands',
    landsAbout: ['Open fields and plenty of sun', 'By the sea, with a ship and a lighthouse', 'Among pines and fireflies', 'Snow and icy peaks'],
    landPick: 'Which land will your castle be in?', landPickHelp: 'You choose only once. Your whole city goes with you, and later you can add the other three lands.',
    landPickAsk: 'Will your castle be here: {land}? You can’t change it later.', landPicked: 'Your castle now stands in its land: {land}.',
    landCastle: 'Main castle', landHere: 'You are here', landGuard: '{guard} · defense {n}', landNotYet: 'Not theirs yet',
    landGives: { supplies: 'Gives {n} supplies every {hours}\u00a0h', silver: 'Gives {n} silver every {hours}\u00a0h', energy: 'Gives {n} energy every {hours}\u00a0h', coins: 'Gives {n} gold every {hours}\u00a0h' },
    landOpens: 'Opens at kingdom level {n}', landWon: 'A new land in your kingdom: {land}!', landsOwned: '{n} of 4. Each one has its own fortress and guardian.', landsSee: 'See',
    fortTitle: 'Fortress: {land}', fortReady: 'Ready to collect', fortWait: 'You can collect again in {time}', fortGuard: 'Guarded by: {guard} · defense {n}',
    landHelp: 'Tap a plot with a sign to add it to your kingdom.',
    landFree: 'You have free plots: {n}',
    landBuy: 'Add this plot?',
    landLevel: 'The next plot opens at kingdom level {n}.',
    landDone: 'Your kingdom has grown!',
    landNone: 'Your kingdom already reaches as far as the eye can see.',
    needLevel: 'Level {n}',
    placeHelp: 'Drag it or tap where you want it.',
    placeBad: 'It does not fit there.',
    placeNone: 'There is no free space left. Add land or move something.',
    placeBuild: 'Build here',
    placeMove: 'Move here',
    placeCancel: 'Cancel', placeTurn: 'Rotate',
    moatAsk: 'Dig the moat for {price} and {n} energy? It goes around your castle; anything in the way moves by itself to the nearest free spot. It takes {time}.',
    bridgeAsk: 'Build the drawbridge for {price} and {n} energy? It goes at your castle gate. It takes {time}.',
    fixedStarted: 'To work! It will be ready in {time}.', needFirst: 'First: {what}', planHave: 'You already have it', bridgeUp: 'Raise the bridge', bridgeDown: 'Lower the bridge',

    plans: {
      castle: ['Castle', 'The heart of your kingdom'],
      hut: ['Hut'], cottage: ['Cottage'], stone: ['Stone House'], timber: ['Timber House'], guild: ['Guild House'], manor: ['Noble Manor'], palace: ['Palace'],
      bakery: ['Bakery'], tavern: ['Tavern'], smithy: ['Smithy'], tailor: ['Tailor'], alchemist: ['Alchemist'], market: ['Market'], goldsmith: ['Goldsmith'],
      garden: ['Garden'], farm: ['Farm'], mill: ['Mill'], vineyard: ['Vineyard'], pond: ['Fish Pond'], stable: ['Stable'], granary: ['Granary', 'Stores 300 more supplies'],
      flowers: ['Flowers'], well: ['Well'], wall: ['Wall'], statue: ['Statue'], tower: ['Tower'], fountain: ['Fountain'], barracks: ['Barracks', '1 more War Scroll a day (up to 2)'], moat: ['Moat', 'Water around your castle'], bridge: ['Drawbridge', 'Goes up and down when you tap it'], cathedral: ['Cathedral'],
      chest: ['Royal Chest'], treasury: ['Treasure Tower'], mint: ['Mint'], vault: ['Royal Vault'], collector: ['Tax House'], townhall: ['Town Hall'], exchequer: ['Exchequer Palace'], canal: ['Canal & Bridge'], plaza: ['Water Plaza']
    },
    factHome: '+{n} people',
    factShop: '{n} gold every {time}',
    factNeeds: '{people} workers · {supplies} supplies',
    factFarm: '{n} supplies every {time}',
    factBonus: '+{n}% to anything within {reach} squares',
    factDefence: '+{n} defence',

    working: 'Under construction: {time} left',
    shopBusy: 'Open: {n} gold in {time}',
    farmBusy: 'Growing: {n} supplies in {time}',
    bonusNow: '+{n}% from nearby decorations',
    shopReady: 'Ready to collect', farmReady: 'Ready to harvest',
    shopClosed: 'Closed: needs {n} supplies',
    shopOpen: 'Open', shopTake: 'Collect', farmTake: 'Harvest',
    opened: '{what}: open!',
    move: 'Move', sell: 'Demolish',
    sellAsk: 'Demolish {what}? You get back {price}.',
    harmFire: 'It caught fire! It won’t work until you repair it.', harmPlague: 'It has the plague. It won’t work until you cure it.',
    mending: 'Being repaired: {time} left',
    mendNow: 'Repair now', mendWait: 'Repair for free', mendWaitTime: 'Takes 6 hours', mendQuiz: 'Take the challenge', mendQuizHelp: '2 right answers out of 3',
    mendStarted: 'Repairs are under way. They will be done in 6 hours.',
    cured: 'As good as new!',
    curedNot: 'Not this time',
    curedNotText: 'You needed {need} right answers and got {n}. You can try again or repair it another way.',
    siegeCure: 'Repairing: {what}',
    quitCure: 'Leave the challenge? The building will stay damaged.',
    curing: 'Well done!',

    tax: 'Collect taxes',
    taxHelp: 'Every 2 people give 1 silver a day, and more with tax houses. It is {n} a day now, and it builds up for {days} days.',
    factTax: 'Taxes: +{n}%, and they build up {days} more days', factTax1: 'Taxes: +{n}%, and they build up 1 more day',
    taxReady: '{n} silver to collect', taxHere: 'Your kingdom gives {n} silver a day and keeps up to {days} days',
    taxNone: 'No taxes to collect yet.',
    castleGuard: 'Defended by: {guard}',
    changeGuard: 'Change guardian',
    guardPick: 'Who will defend your city?',
    guardHere: 'Already here', guardOnDuty: 'Defends your city',
    soldierRule: 'Asks 5 questions. 3 right answers beat him',
    itemUse: 'Use', itemBuy: 'Buy', haveStock: 'you have {n}',
    itemRest: 'Next one in {time}',
    itemTruce: 'Your kingdom is at peace',
    itemFull: 'There is hardly any room for more energy',
    itemDone: { truce: 'The fog hides your kingdom for 24 hours.', energy: '+20 energy', grain: '+100 supplies' },
    nextTitle: 'Soon you can build',
    levelUp: 'Your kingdom reached level {n}!',
    levelUpHelp: 'Full energy and {n} silver as a reward.',
    levelUpNew: 'You can now build: {what}.',
    ok: 'Got it',

    folk: 'Neighbours',
    folkNone: 'There are no cities to visit right now.',
    tagHelp: 'Help', tagPeace: 'At peace', tagTried: 'Attacked today', tagLevel: 'Lv. {n}',
    kingdomSafe: 'At peace for {time}: nobody can attack you',
    helpLeft: 'Tap a building to help. You have {n} left.',
    helpNone: 'You already helped this city today.',
    helpDone: 'You helped! You both get 1 energy.',
    raid: 'Attack',
    raidRule: 'Get {need} of 5 questions right to win',
    raidPrize: 'If you win, you take gold from their shops',
    raidPrizeBot: 'If you win, you take part of their gold.',
    raidWars: 'War Scrolls: {n}',
    raidWarsNone: 'You used today’s scrolls. You get more tomorrow; the shop has them too.',
    raidSafe: 'At peace for {time} more: nobody can attack it.',
    raidTried: 'You already attacked it today. Try again tomorrow.',
    raidDefence: 'Defence {n}: saves part of the gold',
    raidFriend: 'Attack their kingdom',
    raidFriendNone: '{name}’s kingdom can’t be visited right now.',
    raidPeace: 'If you attack, your kingdom is no longer at peace. Attack?',
    shot: 'Use a catapult', shotOn: 'Catapult ready', shotHelp: 'One answer fewer · {stock}', shotDone: 'Only one a day',
    backToMine: 'Back to my city',
    siegeRaid: 'Attacking the city',
    siegeNeed: 'Get {need} of {total} right',
    siegeWon: 'You won!', siegeLost: 'The guardian held',
    siegeWonText: 'You beat the guardian ({guard}) with {n} right answers.',
    siegeLostText: '{guard}: you needed {need} right answers and got {n}.',
    siegeLoot: 'You took {n} gold from the shops',
    siegeBurned: 'Buildings on fire: {n}',
    siegePoints: '+{n} points for the ranking',
    siegeOk: 'Back to the kingdom',
    quitRaid: 'Retreat from the attack? The answers you got right still count.',
    siegeOffline: 'The connection was lost. The answers you got right still count.',

    logTitle: 'News', logNone: 'No news yet.',
    logRaidWon: 'You attacked {name} and won', logRaidLost: 'You attacked {name} and the guardian held',
    logAttackWon: '{name} attacked your city and won', logAttackLost: '{name} attacked your city and your guardian held',
    logHelp: '{name} helped you: {what}', logFire: 'Caught fire: {what}', logPlague: 'Hit by the plague: {what}',
    logGold: 'gold: {n}', logBurned: 'on fire: {n}',
    revenge: 'Visit',
    agoNow: 'just now', agoMinutes: '{n} min ago', agoHours: '{n} h ago', agoDays: '{n} d ago',

    nameTitle: 'What will your kingdom be called?', nameTitleNew: 'What will your kingdom’s new name be?', nameLabelRealm: 'Kingdom of',
    nameHelpRealm: '2 to 10 letters. Everyone will see this name. Choose well: changing it later costs coins.', nameHelpNew: 'Choose how to pay for the change.',
    nameFound: 'Found my kingdom', nameChange: 'Change name', nameDone: 'Long live the Kingdom of {name}!',

    trialOpen: 'Try it: design your city',
    trialTitle: 'Your trial city',
    trialHelp: 'Tap a building to move it. When you sign up, your city will stay the way you leave it here.',
    trialJoin: 'Sign up and play',
    trialSaved: 'Your design is now in your kingdom.',

    cityTutorial: 'How does it work?',
    tutCity1: 'Your kingdom is now a city! It is yours forever: you build it with what you earn playing trivia.',
    tutCity2: 'This is your castle. Move the map with one finger and zoom with two. Tap any building to see it, move it or collect from it.',
    tutCity3: 'This is your energy: building, collecting and harvesting use 1 or more. It slowly fills by itself, and much faster by playing and winning.',
    tutCity4: 'Supplies come from farms, and shops use them to open. The population are your workers: with more homes you can open more shops.',
    tutCity5: 'Here you build: homes, shops, farms, decorations, walls and towers. There is something new at almost every level, up to 100. In “Land” you add plots.',
    tutCity6: 'Here are your friends’ kingdoms and 4 rival kingdoms. You can help a friend with 3 buildings a day. You can also attack a kingdom: 5 questions from its guardian and you take part of the gold.',
    tutCity7: 'Start by tapping the buildings with an icon above them: they are ready. If you stay away for 2 days, something may catch fire. And visit Camelot, King Arthur’s city!',
    tutCityLands: 'Your kingdom has 4 lands: meadow, harbor, forest and mountain. This button takes you from one to another. Each one has a fortress, with a guardian on top, and gives a prize every few hours.',
    tutCityGold: 'Your shops give gold up to a daily limit. To raise it, build chests, towers and vaults in “Treasure”: the more you have, the more gold. They are paid with silver. The houses that gather more taxes are there too.',
    tutCityCollect: '“Collect all” gathers at once everything that is ready in your four lands: gold, taxes, harvests and fortresses. The number tells how many things are waiting. Each shop and each harvest uses 1 energy, as always.',
    tutCityRoads: 'In “Paths” you draw the streets of your kingdom with your finger, dirt or cobblestone. It is free, and if you would rather not, they draw themselves.',
    tutCityMoat: 'In “Decorations and defense” you will find the moat and the drawbridge for your castle: they take time to build, but they defend a lot. And when you place or move a building, “Rotate” makes it face the other way.',
    tutCityMoved: 'Your villages are now homes, and your walls, towers and farms are still here as buildings. Your strongest guardian defends the city.',
    tutCityGo: 'Time to reign',

    errors: {
      kingdom_gone: 'That kingdom is no longer available.', kingdom_safe: 'That kingdom is at peace right now.', already_raided: 'You already attacked that city today. Try again tomorrow.',
      raid_limit: 'You already used today’s War Scrolls.', bad_target: 'That is no longer available.', no_powerups: 'You have none left. The shop sells them.',
      catapult_day: 'You already used a catapult today.', truce_on: 'Your kingdom is already at peace.', truce_rest: 'You must wait 3 days between truces.',
      realm_name_length: 'The name must have 2 to 10 letters.', realm_name_taken: 'There is already a kingdom with that name. Try another one.',
      city_energy: 'You are out of energy. Play to recharge it.', city_spot: 'It does not fit there.', city_level: 'You have not reached the level you need yet.',
      city_people: 'You need more workers: build more homes.', city_homes: 'You can’t: the people who live there work in your shops.', city_early: 'It is not ready yet.',
      city_harm: 'It is damaged: repair it first.', city_full: 'There is no more room.', city_cap: 'Your shops already gave all of today’s gold. Build treasures to get more.',
      city_supplies: 'You need supplies: harvest your farms.', city_have: 'That is already built.', city_needs: 'The moat has to be finished first.', city_first: 'Demolish the drawbridge first.', city_room: 'There is no room to move what is in the way. Add land first.', help_limit: 'You can’t help any more today.', help_none: 'That building doesn’t need help right now.', not_owned: 'You don’t have that guardian yet.'
    }
  }
};

/* ---------- El mapa ----------
   36 × 36 casillas en 81 parcelas de 4 × 4. Cada casilla es un rombo de 64 × 37 unidades del dibujo. */
const CITY_SHEET = 'ciudad/edificios.webp?v=2';
const MORE_SHEET = 'ciudad/extras.webp?v=1'; // los tesoros, las casas de impuestos y los adornos con agua
const CITY_ICONS = 'castle works sign hut cottage stone timber guild manor palace bakery tavern smithy tailor alchemist market goldsmith garden farm mill vineyard pond stable granary flowers well wall statue tower fountain barracks cathedral sack energy war build xp bucket plague people coin silver gem moat bridge lands chest treasury mint vault canal plaza collector townhall exchequer path street dig'.split(' '); // en este orden en ciudad/iconos.webp, 8 por fila
/** Cada dibujo en la lámina (el castillo y las fortalezas, en tierras.js): x, y, ancho y alto; dónde está su esquina de delante, de 0 a 1; qué parte de su ancho ocupa la base, y cuánto sube. */
const CITY_ART = {
  mill: [983, 12, 709, 990, 0.5, 0.74, 4],
  palace: [1704, 12, 699, 829, 0.55, 0.98, 2],
  cathedral: [2415, 12, 685, 793, 0.489, 1, 1],
  guild: [3112, 12, 547, 768, 0.492, 0.96, 1, 0.65, 0.03],
  alchemist: [12, 1038, 603, 748, 0.45, 0.87, 3, 0.22, 0.03],
  timber: [627, 1038, 571, 650, 0.5, 0.92, 1, 0.68, 0.03],
  statue: [1210, 1038, 273, 649, 0.51, 1.1, 1],
  tailor: [1495, 1038, 640, 648, 0.45, 0.82, 1, 0.29, 0.04],
  cottage: [2147, 1038, 565, 636, 0.52, 0.93, 1, 0.62, 0.03],
  goldsmith: [2724, 1038, 603, 631, 0.45, 0.87, 1.5, 0.2, 0.35],
  granary: [3339, 1038, 714, 628, 0.488, 0.96, 1],
  market: [12, 1798, 699, 617, 0.5, 0.98, 1],
  stone: [723, 1798, 565, 606, 0.5, 0.93, 1, 0.67, 0.03],
  tavern: [1300, 1798, 640, 602, 0.42, 0.82, 1, 0.3, 0.04],
  bakery: [1952, 1798, 625, 601, 0.44, 0.84, 1, 0.22, 0.03],
  works: [2589, 1798, 571, 584, 0.5, 0.92, 2],
  tower: [3172, 1798, 316, 582, 0.51, 0.95, 0],
  barracks: [12, 2427, 625, 568, 0.53, 0.84, 1, 0.59, 0.04],
  fountain: [649, 2427, 515, 565, 0.505, 1.02, 5],
  hut: [1176, 2427, 571, 549, 0.49, 0.92, 1],
  farm: [1759, 2427, 685, 546, 0.575, 1, 1],
  manor: [2456, 2427, 699, 542, 0.51, 0.98, 1, 0.2, 0.05],
  smithy: [3167, 2427, 625, 539, 0.44, 0.84, 1, 0.23, 0.04],
  stable: [12, 3007, 685, 518, 0.68, 1, 1],
  vineyard: [709, 3007, 685, 474, 0.507, 1, 1],
  pond: [1406, 3007, 685, 455, 0.506, 1, 1],
  sign: [2103, 3007, 250, 405, 0.5, 1, 0],
  well: [2365, 3007, 294, 405, 0.51, 1.02, 4],
  garden: [2671, 3007, 525, 368, 0.506, 1, 1],
  pine: [3208, 3007, 250, 342, 0.507, 1.3, 5],
  wall: [3470, 3007, 300, 311, 0.505, 1, 0],
  oak: [3782, 3007, 250, 270, 0.528, 1, 5],
  bucket: [12, 3537, 190, 250],
  energy: [214, 3537, 190, 244],
  flowers: [416, 3537, 294, 221, 0.5, 1.02, 5],
  bush: [722, 3537, 250, 215, 0.5, 1.2, 5],
  sack: [984, 3537, 190, 209],
  rocks: [1186, 3537, 250, 186, 0.5, 1.2, 5],
  xp: [1448, 3537, 190, 185],
  war: [1650, 3537, 190, 176],
  build: [1852, 3537, 190, 173],
  plague: [2054, 3537, 190, 168],
  people: [2256, 3537, 190, 163],
  coin: [2458, 3537, 150, 150],
  gem: [2620, 3537, 145, 150],
  silver: [2777, 3537, 150, 149],
  flame: [2939, 3537, 89, 138],
  flameLeft: [3040, 3537, 115, 138],
  flameRight: [3167, 3537, 81, 138],
  gullUp: [3260, 3537, 129, 138],
  puff: [3401, 3537, 138, 134],
  gullDown: [3551, 3537, 138, 106]
};
const MORE_ART = {
  chest: [1711, 12, 284, 244, 0.5, 1.08, 5.5],
  treasury: [12, 12, 316, 582, 0.51, 0.95, 0],
  mint: [340, 12, 633, 610, 0.446, 0.83, 0.65],
  vault: [985, 12, 714, 655, 0.488, 0.96, -1.5],
  canal: [12, 634, 640, 384, 0.497, 1, -1.5],
  plaza: [985, 679, 540, 317, 0.5, 1.25, 3.4],
  collector: [12, 1034, 633, 644, 0.45, 0.82, 0.8],
  townhall: [657, 1034, 714, 649, 0.51, 0.98, 0.7],
  exchequer: [1383, 1010, 653, 775, 0.55, 0.92, 1.5]
};
/** Dónde brilla el agua de cada dibujo, de 0 a 1. */
const CITY_WATER = {
  canal: [[0.33, 0.35], [0.38, 0.45], [0.3, 0.42], [0.57, 0.66], [0.66, 0.72], [0.72, 0.79], [0.61, 0.73]],
  plaza: Array.from({ length: 9 }, (_, i) => [0.5 + Math.cos(i * 0.7) * 0.354, 0.5 + Math.sin(i * 0.7) * 0.34])
};

class CityMap {
  constructor(canvas, { onTap, onPlace }) {
    Object.assign(this, { canvas, onTap, onPlace, city: null, things: [], rises: [], ghost: null, plots: null, brush: null, cam: { x: 0, y: 666, zoom: 1 }, speed: null, drag: null, focus: null, land: 1, built: [] });
    this.pictures = {};
    this.roads = new CityRoads(this);
    this.lands = new CityLands(this);
    this.stage = new motor.Stage(canvas, { sharp: 3, most: 3.2e6 });
    this.stage.touch({
      down: (spot, event) => this.press(spot, event),
      move: (spot, event, isDown) => { if (isDown) this.pull(spot, event); },
      up: (spot) => { this.drag = null; this.lift(spot); },
      tap: (spot) => this.touch(spot),
      pinch: (ratio, at, dx, dy) => this.zoom(ratio, at, dx, dy)
    });
  }

  /* ---- Medidas ---- */
  static spot(x, y) { return [(x - y) * 32, (x + y) * 18.5]; }
  static cell(px, py) { return [px / 64 + py / 37, py / 37 - px / 64]; }
  static plot(x, y) { return x < 0 || y < 0 || x > 35 || y > 35 ? -1 : (y >> 2) * 9 + (x >> 2); }
  static size(kind) { return kingdom.plan(kind).size; }
  static art(kind) { return LAND_ART[kind] || MORE_ART[kind] || CITY_ART[kind]; }
  /** La lámina en la que está un dibujo, y su silueta. */
  sheetOf(kind) { return LAND_ART[kind] ? this.lands.sheet : MORE_ART[kind] ? this.more : this.sheet; }
  maskOf(kind) { return LAND_ART[kind] ? this.lands.mask : MORE_ART[kind] ? this.moreMask : this.mask; }

  /** Las imágenes; se piden al entrar en el reino. Falla si no llegan. */
  async load() {
    if (!this.loading) {
      this.loading = Promise.all([motor.load(CITY_SHEET), motor.load('ciudad/suelo.webp?v=1'), motor.load(ROAD_SHEET), motor.load(MORE_SHEET), this.lands.load()]).then(([sheet, ground, roads, more, lands]) => {
        this.sheet = this.big(sheet);
        this.more = this.big(more);
        this.streets = this.big(roads);
        this.ground = this.stage.picture(ground, { tile: true, mips: true });
        [this.mask, this.moreMask, this.lands.mask] = [sheet, more, lands].map((image) => { // para saber qué dibujo se tocó
          const small = Object.assign(document.createElement('canvas'), { width: image.width / 8, height: image.height / 8 });
          const pen = small.getContext('2d', { willReadFrequently: true });
          pen.drawImage(image, 0, 0, small.width, small.height);
          return pen.getImageData(0, 0, small.width, small.height);
        });
      });
      this.loading.catch(() => { this.loading = null; });
    }
    await this.loading;
  }

  /** Una lámina grande. En teléfonos con poca memoria, a la mitad; sus medidas siguen siendo las mismas. */
  big(image) {
    const { width, height } = image;
    if (!(navigator.deviceMemory < 4)) return this.stage.picture(image, { mips: true });
    const half = Object.assign(document.createElement('canvas'), { width: width / 2, height: height / 2 });
    half.getContext('2d').drawImage(image, 0, 0, half.width, half.height);
    return Object.assign(this.stage.picture(half, { mips: true }), { width, height });
  }

  start() { if (this.sheet) this.stage.start((step) => this.draw(step)); }
  stop() { this.stage.stop(); }

  /** Pone una tierra de una ciudad en el mapa. place: sus parcelas y su guardián. keep: es la misma, y no se mueve la vista. */
  show(city, place, keep) {
    const old = keep ? new Map(this.things.filter((one) => one.id).map((one) => [one.id, one])) : new Map();
    Object.assign(this, { city, place, land: place.n, own: new Set(place.plots), built: city.buildings.filter((one) => (one.land || 1) === place.n) });
    const things = this.built.map((one) => {
      const thing = old.get(one.id) || { id: one.id, pop: 0 };
      return Object.assign(thing, { kind: one.k, x: one.x, y: one.y, size: CityMap.size(one.k), turned: Boolean(one.turned), data: one });
    });
    things.push({ id: 0, kind: place.n === (city.home || 1) ? 'castle' : 'fort' + place.n, x: 16, y: 16, size: 4, pop: 0, data: {} });
    this.roads.update();
    this.things = [...things, ...this.wild(), ...this.roads.props];
    this.sort();
    this.edges = this.fence();
    if (!keep) this.home(true);
  }

  /** Después de tocar las calles. */
  redraw() {
    this.roads.update();
    this.things = [...this.things.filter(({ id }) => id !== undefined), ...this.wild(), ...this.roads.props];
    this.sort();
  }

  /** De atrás adelante. Los estanques, que son planos, antes que lo que tienen encima: los puentes y su gente. */
  sort() {
    const near = ({ kind, x, y, size }) => x + y + (kind === 'pond' ? 0.99 : size);
    this.things.sort((a, b) => near(a) - near(b) || a.x - b.x);
  }

  /** Árboles y piedras en lo que no es del jugador. */
  wild() { return this.lands.wild().filter(({ plot, x, y }) => !this.own.has(plot) && !this.roads.blocks(x + 0.4, y + 0.4)); }

  /** Bordes de lo que es suyo: [x1, y1, x2, y2] en casillas. */
  fence() {
    const has = (bx, by) => bx >= 0 && by >= 0 && bx < 9 && by < 9 && this.own.has(by * 9 + bx);
    return [...this.own].flatMap((plot) => {
      const [bx, by] = [plot % 9, Math.floor(plot / 9)];
      const [x, y] = [bx * 4, by * 4];
      return [!has(bx, by - 1) && [x, y, x + 4, y], !has(bx + 1, by) && [x + 4, y, x + 4, y + 4], !has(bx, by + 1) && [x, y + 4, x + 4, y + 4], !has(bx - 1, by) && [x, y, x, y + 4]].filter(Boolean);
    });
  }

  /** Parcelas pegadas a las suyas. */
  near() {
    return Array.from({ length: 81 }, (_, i) => i).filter((i) => !this.own.has(i) && !this.lands.isSea(i) && [...this.own].some((o) => Math.abs(Math.floor(o / 9) - Math.floor(i / 9)) + Math.abs(o % 9 - i % 9) === 1));
  }

  /** ¿Cabe ahí? Como private.spot_free. */
  fits(x, y, size, but = null) {
    if (x < 0 || y < 0 || x + size > 36 || y + size > 36) return false;
    for (const [cx, cy] of [[x, y], [x + size - 1, y], [x, y + size - 1], [x + size - 1, y + size - 1]]) if (!this.own.has(CityMap.plot(cx, cy))) return false;
    return !this.things.some((one) => one.id !== undefined && one.id !== but && one.x < x + size && x < one.x + one.size && one.y < y + size && y < one.y + one.size);
  }

  /** El hueco libre más cercano a un punto del mapa, o null. */
  gap(size, but, [cx, cy] = CityMap.cell(this.cam.x, this.cam.y)) {
    let best = null;
    for (let x = 0; x <= 36 - size; x++) for (let y = 0; y <= 36 - size; y++) {
      const far = Math.hypot(x + size / 2 - cx, y + size / 2 - cy);
      if ((!best || far < best.far) && this.fits(x, y, size, but)) best = { x, y, far };
    }
    return best;
  }

  /* ---- Vista ---- */
  /** Cuánto se aleja y se acerca la vista. Con pantallas muy finas se acerca menos: los dibujos se verían borrosos. */
  get reach() {
    const { width, height, scale } = this.stage;
    return { low: Math.max(0.3, Math.min(width / 2500, height / 1500)), high: Math.max(1.7, Math.min(2.4, 4.4 / scale)) };
  }

  /** Vuelve al castillo, con la ciudad entera a la vista. covered: lo que tapa la ficha a la derecha, en píxeles. */
  home(now, covered = 0) {
    const { stage } = this;
    if (!stage.width) stage.fit();
    const zoom = Math.max(0.55, Math.min(1.5, (stage.width - covered) / 560, stage.height / 556));
    const to = { x: covered / 2 / zoom, y: 600, zoom }; // con sitio arriba para el guardián, que está en la cima
    this.speed = null;
    if (now) Object.assign(this.cam, to); else stage.go(this.cam, to, 0.5);
  }

  /** Lleva la vista a unas casillas. */
  look(x, y, zoom = this.cam.zoom) {
    const [px, py] = CityMap.spot(x, y);
    this.speed = null;
    return this.stage.go(this.cam, { x: px, y: py, zoom }, 0.45);
  }

  keep() {
    const { cam } = this;
    const spots = [...this.own].map((plot) => CityMap.spot(plot % 9 * 4 + 2, Math.floor(plot / 9) * 4 + 2));
    const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
    cam.x = Math.max(Math.min(...xs) - 160, Math.min(Math.max(...xs) + 160, cam.x));
    cam.y = Math.max(Math.min(...ys) - 120, Math.min(Math.max(...ys) + 120, cam.y));
  }

  zoom(ratio, at, dx, dy) {
    const { cam, stage, reach } = this;
    const zoom = Math.max(reach.low, Math.min(reach.high, cam.zoom * ratio));
    const [ox, oy] = [at.x - stage.width / 2, at.y - stage.height / 2];
    cam.x += ox / cam.zoom - ox / zoom - dx / zoom;
    cam.y += oy / cam.zoom - oy / zoom - dy / zoom;
    cam.zoom = zoom;
    this.keep();
  }

  /** De un punto del mapa a píxeles de la página, para señalarlo. */
  page(x, y) {
    const { cam, stage } = this;
    const [px, py] = CityMap.spot(x, y);
    return [(px - cam.x) * cam.zoom + stage.width / 2, (py - cam.y) * cam.zoom + stage.height / 2];
  }

  /* ---- Toques ---- */
  press(spot, event) {
    const { ghost } = this;
    this.speed = null;
    this.stage.moves = this.stage.moves.filter(({ target }) => target !== this.cam);
    this.from = { x: event.clientX, y: event.clientY, at: performance.now() };
    if (this.brush) { this.brush.last = CityMap.cell(spot.x, spot.y).map(Math.floor); return; }
    if (!ghost) return;
    const [x, y] = CityMap.cell(spot.x, spot.y);
    const { x: gx, y: gy, size } = ghost;
    const inside = x > gx - 0.5 && y > gy - 0.5 && x < gx + size + 0.5 && y < gy + size + 0.5;
    if (inside || this.hits(ghost, spot)) this.drag = { x: x - gx, y: y - gy };
  }

  pull(spot, event) {
    if (this.brush) { this.stroke(spot); return; }
    if (this.drag) {
      const [x, y] = CityMap.cell(spot.x, spot.y);
      this.moveGhost(Math.round(x - this.drag.x), Math.round(y - this.drag.y));
      return;
    }
    if (!this.from) return;
    const { cam, from } = this;
    const now = performance.now();
    const [dx, dy] = [(event.clientX - from.x) / cam.zoom, (event.clientY - from.y) / cam.zoom];
    cam.x -= dx;
    cam.y -= dy;
    this.keep();
    const time = Math.max(8, now - from.at) / 1000;
    this.speed = { x: -dx / time, y: -dy / time, at: now };
    this.from = { x: event.clientX, y: event.clientY, at: now };
  }

  /* ---- Trazar calles ---- */
  /** Con el dedo: pinta las casillas por las que pasa, sin saltos ni esquinas sueltas. */
  stroke(spot) {
    const { brush } = this;
    if (!brush.last) return;
    if (!brush.before) { brush.before = new Map(brush.cells); this.paint([brush.last]); }
    const to = CityMap.cell(spot.x, spot.y).map(Math.floor);
    const path = [];
    let [x, y] = brush.last;
    while ((x !== to[0] || y !== to[1]) && path.length < 90) {
      if (Math.abs(to[0] - x) > Math.abs(to[1] - y)) x += Math.sign(to[0] - x); else y += Math.sign(to[1] - y);
      path.push([x, y]);
    }
    brush.last = to;
    if (path.length) this.paint(path);
  }

  /** Al levantar el dedo. Sin sitio, es que se puso otro para mover el mapa: lo pintado sin querer se deshace. */
  lift(spot) {
    const { brush } = this;
    if (!brush) return;
    if (!spot && brush.before) { brush.cells = brush.before; this.redraw(); }
    brush.before = brush.last = null;
  }

  paint(spots) {
    const { brush, roads } = this;
    const { cells, tool } = brush;
    let changes = 0;
    spots.forEach(([x, y]) => {
      const at = x + 36 * y;
      if (!roads.isOpen(x, y) || (tool === 'dig' ? !cells.has(at) : cells.get(at) === (tool === 'street'))) return;
      if (tool === 'dig') cells.delete(at); else cells.set(at, tool === 'street');
      changes++;
    });
    if (!changes) return;
    brush.changed = true;
    this.redraw();
    sound.knock(tool === 'dig' ? 210 : tool === 'street' ? 520 : 340, 0.35, 0.05);
    this.onPlace();
  }

  moveGhost(x, y) {
    const { ghost } = this;
    const top = 36 - ghost.size;
    [x, y] = [Math.max(0, Math.min(top, x)), Math.max(0, Math.min(top, y))];
    if (x === ghost.x && y === ghost.y) return;
    Object.assign(ghost, { x, y, ok: this.fits(x, y, ghost.size, ghost.id) });
    this.onPlace();
  }

  /** ¿El punto cae en la parte pintada de un dibujo? */
  hits(thing, { x, y }) {
    if (thing.kind === 'moat') return false;
    const [l, t, w, h] = this.frameOf(thing);
    if (x < l || y < t || x > l + w || y > t + h) return false;
    if (thing.kind === 'bridge') return this.lands.isOnBridge(x, y);
    const look = this.look2(thing);
    const art = CityMap.art(look);
    const part = (x - l) / w;
    const [mx, my] = [Math.round((art[0] + (this.isFlipped(thing) ? 1 - part : part) * art[2]) / 8), Math.round((art[1] + (y - t) / h * art[3]) / 8)];
    const { data, width } = this.maskOf(look);
    return data[(my * width + mx) * 4 + 3] > 60;
  }

  touch(spot) {
    const [x, y] = CityMap.cell(spot.x, spot.y);
    if (this.brush) { this.paint([[Math.floor(x), Math.floor(y)]]); return; }
    if (this.ghost) { this.moveGhost(Math.round(x - this.ghost.size / 2), Math.round(y - this.ghost.size / 2)); return; }
    if (this.plots) {
      const plot = CityMap.plot(Math.floor(x), Math.floor(y));
      this.onTap({ plot: this.plots.includes(plot) ? plot : null });
      return;
    }
    const mine = this.things.filter((one) => one.id !== undefined);
    const bubble = mine.find((one) => one.bubble && Math.hypot(spot.x - one.bubble.x, spot.y - one.bubble.y) < one.bubble.r * 1.25);
    const under = mine.filter((one) => x >= one.x && y >= one.y && x < one.x + one.size && y < one.y + one.size).sort((a, b) => a.size - b.size); // en el foso cabe todo el castillo
    this.onTap({ thing: bubble || mine.reverse().find((one) => this.hits(one, spot)) || under[0] || null });
  }

  /* ---- Dibujo ---- */
  /** Dibujo que le toca ahora: en obras, el andamio. */
  look2({ kind, id, data }) { return id && kingdom.left(data, 'work') > 0 ? 'works' : kind; }
  /** Girado: el mismo dibujo, mirando al otro lado. */
  isFlipped(thing) { return Boolean(thing.turned) && this.look2(thing) === thing.kind; }

  /** Izquierda, arriba, ancho y alto de un dibujo. */
  frameOf(thing) {
    if (thing.art) return CityRoads.frame(thing);
    if (thing.kind === 'moat' || thing.kind === 'bridge') return CityLands.FRAMES[thing.kind];
    const { x, y, size, big = 1 } = thing;
    const [, , w, h, at, base, up] = CityMap.art(this.look2(thing));
    const wide = size * 64 / base * big;
    const high = wide * h / w;
    const [fx, fy] = CityMap.spot(x + size, y + size);
    return [fx - (this.isFlipped(thing) ? 1 - at : at) * wide, fy - up * size - high, wide, high];
  }

  part(name, x, y, wide, look) {
    const [l, t, w, h] = CITY_ART[name];
    this.stage.sprite(this.sheet, x, y, wide, wide * h / w, { ...look, from: [l, t, w, h] });
  }

  diamond(x1, y1, x2, y2, tint, picture = null) {
    const { stage } = this;
    const corners = [CityMap.spot(x1, y1), CityMap.spot(x2, y1), CityMap.spot(x1, y2), CityMap.spot(x2, y2)];
    stage.use(picture || stage.white);
    stage.quad(corners.flatMap(([x, y]) => (picture ? [x, y, x / 400, y / 400] : [x, y, 0.5, 0.5])), 0, 0, 0, 0, 0, tint);
  }

  draw(step) {
    const { stage, cam, city } = this;
    if (!city) return;
    const { speed } = this;
    if (speed && !this.from) { // sigue un poco al soltar
      if (performance.now() - speed.at > 1200) this.speed = null;
      cam.x += speed.x * step;
      cam.y += speed.y * step;
      const slow = Math.exp(-step * 5);
      speed.x *= slow;
      speed.y *= slow;
      this.keep();
    }
    stage.view(cam.zoom, stage.width / 2 - cam.x * cam.zoom, stage.height / 2 - cam.y * cam.zoom);
    const [halfW, halfH] = [stage.width / 2 / cam.zoom, stage.height / 2 / cam.zoom];
    const [left, top, right, bottom] = [cam.x - halfW, cam.y - halfH, cam.x + halfW, cam.y + halfH];
    this.lands.drawGround(left, top, right, bottom);
    if (this.plots) this.drawPlots();
    if (this.ghost || this.brush) this.drawGrid();
    const seen = this.things.filter((one) => {
      if (this.ghost && one.id && one.id === this.ghost.id) return false;
      one.frame = this.frameOf(one);
      const [l, t, w, h] = one.frame;
      return l < right && l + w > left && t < bottom && t + h > top - 40;
    });
    seen.forEach((one) => { if (one.id !== undefined) this.drawYard(one); });
    this.roads.drawTiles(left, top, right, bottom);
    this.lands.drawMoat();
    if (this.focus !== null) this.things.filter(({ id, kind }) => id === this.focus && kind !== 'bridge').forEach(({ x, y, size }) => this.outline(x, y, size, '#ffd23e'));
    if (!this.brush) this.roads.walk(step);
    const crowd = this.roads.crowd().sort((a, b) => a.x + a.y - b.x - b.y);
    seen.forEach((one) => {
      while (crowd.length && one.kind !== 'pond' && crowd[0].x + crowd[0].y < one.x + one.y + one.size) this.roads.drawPerson(crowd.shift());
      if (one.art) this.roads.drawProp(one); else if (['boat', 'lighthouse', 'peak'].includes(one.kind)) this.lands.drawOut(one); else if (!['moat', 'bridge'].includes(one.kind)) this.drawThing(one);
    });
    crowd.forEach((one) => this.roads.drawPerson(one));
    if (this.ghost) this.drawGhost();
    seen.forEach((one) => { if (one.id !== undefined && !this.brush) this.drawBubble(one, step); });
    if (this.plots) this.drawSigns();
    this.drawSky(step, left, right, top, bottom);
    this.lands.drawAir(left, right, top, bottom);
    this.drawRises(step);
    stage.drawParts(step);
  }

  /** Tierra pisada y sombra bajo un edificio. */
  drawYard({ kind, x, y, size }) {
    const { stage } = this;
    const [cx, cy] = CityMap.spot(x + size / 2, y + size / 2);
    if (kind === 'moat' || kind === 'bridge') return;
    if (kind === 'wall') { stage.oval(cx, cy + 3, 74, 44, '#2c3512', { alpha: 0.35, soft: 16 }); return; }
    stage.oval(cx, cy + 2, size * 56, size * 33, '#b99a5c', { alpha: 0.42, soft: 26 });
    stage.oval(cx + size * 4, cy + 4, size * 50, size * 28, '#33361a', { alpha: 0.38, soft: 24 });
  }

  outline(x, y, size, color, alpha = 0.95) {
    const corners = [CityMap.spot(x, y), CityMap.spot(x + size, y), CityMap.spot(x + size, y + size), CityMap.spot(x, y + size)];
    corners.forEach(([x1, y1], i) => { const [x2, y2] = corners[(i + 1) % 4]; this.stage.line(x1, y1, x2, y2, 3.4, color, { alpha }); });
  }

  drawThing(one) {
    const { stage } = this;
    const [l, t, w, h] = one.frame || this.frameOf(one);
    const look = this.look2(one);
    const art = CityMap.art(look);
    const isFlipped = this.isFlipped(one);
    const base = t + h;
    const { harm } = one.data || {};
    stage.save();
    stage.translate(l + w / 2, base);
    if (one.pop) stage.grow(1 + one.pop * 0.12, 1 - one.pop * 0.16);
    if (one.id === undefined && !LAND_STILL.includes(one.kind)) { // el bosque se mece
      stage.oval(0, -6, w * 0.7, w * 0.3, '#2c3512', { alpha: 0.35, soft: 12 });
      stage.turn(Math.sin(stage.time * 0.8 + one.x * 3) * 0.012);
    }
    stage.sprite(this.sheetOf(look), 0, -h / 2, w, h, { from: art.slice(0, 4), flip: isFlipped, alpha: this.brush && one.id !== undefined ? 0.5 : 1, color: harm === 'fire' ? '#a08a80' : harm === 'plague' ? '#b9c98f' : '#fff' });
    stage.restore();
    if (one.id === undefined) return;
    if (one.id === 0) {
      if (!this.brush) this.drawGuard(l + w * LAND_TOPS[look][0], t + h * LAND_TOPS[look][1]);
      this.lands.drawBridge();
    }
    if (!effects.on) return;
    if (CITY_WATER[look]) CITY_WATER[look].forEach(([wx, wy], i) => {
      const beat = Math.sin(stage.time * 1.5 + i * 2.4 + one.id);
      if (beat > 0) stage.oval(l + (isFlipped ? 1 - wx : wx) * w + Math.sin(stage.time * 0.6 + i) * 2.5, t + wy * h, 7 + beat * 3, 1.4, '#ffffff', { alpha: beat * 0.42, soft: 3 });
    });
    if (harm === 'fire') this.drawFire(one, l + w / 2, base, w, h);
    else if (harm === 'plague') this.drawPuffs(l + w / 2, base - h * 0.5, w * 0.3, 'spores', one.id);
    else if (kingdom.isOpen(one)) this.drawPuffs(l + w * (isFlipped ? 1 - (art[7] || 0.5) : art[7] || 0.5), t + h * (art[8] || 0.12), w * 0.12, 'smoke', one.id);
  }

  /** Humo de las chimeneas o esporas de la plaga: tres nubecillas que suben. */
  drawPuffs(x, y, size, look, seed) {
    const { stage } = this;
    for (let i = 0; i < 3; i++) {
      const k = (stage.time * 0.28 + i / 3 + seed * 0.37) % 1;
      const wide = size * (0.6 + k * 1.3);
      if (look === 'smoke') this.part('puff', x + Math.sin(k * 4 + i) * 5 + k * 9, y - k * 34, wide, { alpha: 0.5 * Math.min(1, k * 5) * (1 - k), color: '#d8d2c6' });
      else stage.disc(x + Math.sin(seed + i * 2.1 + stage.time * 0.7) * size, y - k * 26, wide * 0.3, '#8fae2c', { alpha: 0.5 * (1 - k), soft: wide * 0.2 });
    }
  }

  drawFire(one, x, base, w, h) {
    const { stage } = this;
    this.drawPuffs(x, base - h * 0.7, w * 0.26, 'smoke', one.id);
    [[-0.26, 0.42, 0.3], [0.2, 0.5, 0.34], [-0.02, 0.68, 0.36]].forEach(([dx, dy, size], i) => {
      const beat = Math.sin(stage.time * 9 + i * 2 + one.id);
      stage.glow(x + dx * w, base - dy * h, w * 0.5, '#ff7a1a', 0.22 + beat * 0.05);
      this.part(['flame', 'flameLeft', 'flameRight'][Math.floor(stage.time * 7 + i) % 3], x + dx * w, base - dy * h, w * size * (1 + beat * 0.06), { turn: beat * 0.05 });
    });
  }

  /** El guardián, en la cima del castillo o de la fortaleza. */
  drawGuard(x, base) {
    const { stage, place } = this;
    const name = place.guardian || 'soldier';
    if (!this.pictures[name]) {
      this.pictures[name] = { picture: null };
      motor.load(figureUrl(name)).then((image) => { this.pictures[name].picture = stage.picture(image); }, () => {});
    }
    const { picture } = this.pictures[name];
    if (!picture) return;
    const scale = Math.min(96 / picture.width, 84 / picture.height);
    const [w, h] = [picture.width * scale, picture.height * scale];
    const breath = 1 + Math.sin(stage.time * 2) * 0.012;
    stage.oval(x, base - 2, w * 0.36, w * 0.12, '#2c2410', { alpha: 0.5, soft: 7 });
    stage.sprite(picture, x, base - h * breath / 2, w, h * breath);
  }

  /** Lo que se puede hacer con un edificio, en una burbuja encima. */
  drawBubble(one, step) {
    const { stage } = this;
    const sign = kingdom.sign(one);
    one.bubble = null;
    const [l, t, w, h] = one.frame;
    const x = l + w / 2;
    if (sign && sign.bar !== undefined) { // una obra: lo que lleva
      const [bx, by] = one.kind === 'moat' ? CityMap.spot(21, 21) : one.kind === 'bridge' ? CityMap.spot(18.7, 21) : [x, t + h * 0.1];
      stage.box(bx, by, 66, 13, 6.5, '#1b110c', { alpha: 0.85 });
      stage.box(bx - 31 + 30 * sign.bar, by, Math.max(6, 60 * sign.bar), 8, 4, '#e0b23c');
      return;
    }
    if (!sign) return;
    const small = Math.max(1, 0.62 / this.cam.zoom); // de lejos, no se encogen tanto
    const r = 19 * small;
    const y = (one.id === 0 ? t + h * 0.56 : Math.max(t - 4 * small, t + h - one.size * 60 - 24)) + Math.sin(stage.time * 2.6 + one.x + one.y * 2) * 3;
    one.bubble = { x, y, r };
    one.wait = one.busy ? Math.min(1, (one.wait || 0) + step * 6) : 0;
    const grow = 1 - 0.4 * one.wait;
    stage.disc(x, y + 3, r * grow, '#1b110c', { alpha: 0.35, soft: 5 });
    stage.disc(x, y, r * grow, sign.alert ? '#8f2030' : '#8a5a1c');
    stage.disc(x, y, r * 0.88 * grow, sign.alert ? '#ffd9c2' : '#fbeecb');
    this.part(sign.icon, x, y, r * (sign.wide || 1.25) * grow);
  }

  /* ---- Colocar y ampliar ---- */
  drawGrid() {
    const { stage } = this;
    this.own.forEach((plot) => {
      const [x, y] = [plot % 9 * 4, Math.floor(plot / 9) * 4];
      for (let i = 0; i < 4; i++) {
        const [a, b, c, d] = [CityMap.spot(x + i, y), CityMap.spot(x + i, y + 4), CityMap.spot(x, y + i), CityMap.spot(x + 4, y + i)];
        stage.line(...a, ...b, 1.2, '#fff6d8', { alpha: 0.4 });
        stage.line(...c, ...d, 1.2, '#fff6d8', { alpha: 0.4 });
      }
    });
  }

  drawGhost() {
    const { stage, ghost } = this;
    const { x, y, size, ok, reach } = ghost;
    if (reach) this.outline(x - reach, y - reach, size + reach * 2, '#ffe9a0', 0.5);
    this.diamond(x, y, x + size, y + size, stage.tint(ok ? '#3fbf6a' : '#e0344a', 0.45));
    this.outline(x, y, size, ok ? '#c9ffd8' : '#ffc2c8');
    const [l, t, w, h] = this.frameOf(ghost);
    const lift = this.drag ? 9 : 4 + Math.sin(stage.time * 4) * 2;
    stage.sprite(this.sheetOf(ghost.kind), l + w / 2, t + h / 2 - lift, w, h, { from: CityMap.art(ghost.kind).slice(0, 4), flip: ghost.turned, alpha: 0.92, color: ok ? '#fff' : '#ffb0b0' });
  }

  drawPlots() {
    const { stage } = this;
    const beat = 0.3 + Math.sin(stage.time * 3) * 0.08;
    this.plots.forEach((plot) => {
      const [x, y] = [plot % 9 * 4, Math.floor(plot / 9) * 4];
      this.diamond(x, y, x + 4, y + 4, stage.tint(plot === this.plotOn ? '#ffe27a' : '#fff2c4', plot === this.plotOn ? 0.55 : beat));
      this.outline(x + 0.08, y + 0.08, 3.84, plot === this.plotOn ? '#ffd23e' : '#f6e3ad', 0.9);
    });
  }

  drawSigns() {
    this.plots.forEach((plot) => {
      const [x, y] = CityMap.spot(plot % 9 * 4 + 2, Math.floor(plot / 9) * 4 + 2);
      this.stage.oval(x, y + 22, 60, 24, '#2c3512', { alpha: 0.4, soft: 10 });
      this.part('sign', x, y - 14, 62);
    });
  }

  /* ---- Cielo y avisos ---- */
  /** Sombras de nubes y dos gaviotas. */
  drawSky(step, left, right, top, bottom) {
    const { stage } = this;
    if (!effects.on || effects.level < 2) return;
    for (let i = 0; i < 3; i++) {
      const x = -1500 + (stage.time * 16 + i * 1100) % 3300;
      stage.oval(x, 420 + i * 260, 620, 260, '#1c2a10', { alpha: 0.13, soft: 130 });
    }
    for (let i = 0; i < 2; i++) {
      const k = (stage.time * 0.022 + 0.1 + i * 0.6) % 1;
      const [x, y] = [-1300 + k * 2600, 560 + i * 190 + Math.sin(k * 9) * 60];
      if (x < left - 60 || x > right + 60 || y < top - 80 || y > bottom + 80) continue;
      stage.oval(x + 30, y + 90, 30, 10, '#1c2a10', { alpha: 0.25, soft: 6 });
      this.part(Math.sin(stage.time * 7 + i) > 0 ? 'gullUp' : 'gullDown', x, y, 40, { flip: false });
    }
  }

  /** Un número que sube desde un edificio. */
  rise(thing, icon, text, row = 0) {
    if (!thing || !thing.frame) return;
    const [l, t, w, h] = thing.frame;
    this.rises.push({ x: l + w / 2, y: Math.max(t, t + h - thing.size * 60), row, icon, text, age: -row * 0.08 });
  }

  drawRises(step) {
    const { stage } = this;
    const k = Math.max(1, 0.8 / this.cam.zoom);
    this.rises = this.rises.filter((one) => {
      one.age += step;
      if (one.age < 0) return true;
      const part = one.age / 1.5;
      if (part >= 1) return false;
      const [y, alpha] = [one.y + (one.row * 28 - motor.ease.out(part) * 62) * k, Math.min(1, (1 - part) * 3)];
      const look = { font: "'Cinzel', serif", weight: 900, alpha };
      const wide = stage.glyph(one.text, 25 * k, look).wide;
      stage.text(one.text, one.x + 15 * k + 1.5, y + 2, 25 * k, { ...look, color: '#1b110c' });
      stage.text(one.text, one.x + 15 * k, y, 25 * k, { ...look, color: '#fff3cf' });
      if (one.icon) this.part(one.icon, one.x - wide / 2 - 2 * k, y, 27 * k, { alpha });
      return true;
    });
  }

  /** Salta y suelta brillos: se cobró, se construyó… */
  cheer(thing, color = '#ffd873', many = 14) {
    if (!thing || !thing.frame) return;
    thing.pop = 1;
    this.stage.go(thing, { pop: 0 }, 0.55, { how: 'bounce' });
    const [l, t, w, h] = thing.frame;
    if (effects.on) this.stage.spray(l + w / 2, t + h * 0.55, { many, color, speed: 130, angle: -Math.PI / 2, open: 2.6, fall: 220, size: 12, life: 0.9 });
  }
}

/* ---------- La ciudad y sus menús ---------- */
const TRIAL = { // la de prueba, de quien aún no se registró: los edificios de private.starter
  plans: { hut: ['home', 2], garden: ['farm', 2], bakery: ['shop', 2], flowers: ['decor', 1] },
  spots: [['hut', 14, 18], ['hut', 12, 20], ['garden', 20, 14], ['bakery', 20, 16], ['flowers', 18, 21], ['flowers', 21, 19]]
};

const kingdom = {
  mine: null,     // última respuesta de get_city con la propia
  other: null,    // la ciudad ajena que se visita
  trial: null,    // la de prueba, sin registrarse
  list: null,     // vecinos
  plans: {},
  panel: null,    // lo que se ve abajo: { thing }, { plot }, { about } o { up }
  drawer: false,  // el menú de construir
  tab: 'home',
  shot: false,    // atacar con catapulta
  busy: false,
  failed: false,
  line: Promise.resolve(), // lo que se toca se envía por orden
  land: null,     // la tierra que se ve; null: la del castillo

  get shown() { return this.trial || this.other || this.mine; },
  /** La tierra que se ve: { n, plots, guardian… }. */
  get here() { const { shown } = this; return shown && (shown.lands ? shown.lands[(this.land || shown.home) - 1] : { n: 1, plots: shown.plots, guardian: shown.guardian }); },
  get isHome() { const { shown } = this; return !shown.lands || this.here.n === shown.home; },
  landName(n) { return TEXT[state.lang].cityLands[n - 1]; },
  /** Segundos que faltan para cobrar en una fortaleza. */
  wait({ wait = 0 }, { at } = this.mine) { return Math.max(0, wait - (performance.now() - at) / 1000); },
  plan(kind) { return this.plans[kind]; },
  /** Dueño de una ciudad. */
  who({ bandit, name }) { return bandit ? TEXT[state.lang].bandits[bandit - 1] : name; },
  name(item) { return item.bandit ? this.who(item) : item.realm ? t('kingdomNamed', { name: item.realm }) : t('kingdomOf', { name: item.name }); },
  what(kind) { return TEXT[state.lang].plans[kind][0]; },
  guard(id) { return TEXT[state.lang].guardNames[id || 'soldier']; },
  stock(kind) { return online.wallet.unlimited ? '∞' : online.wallet.powers[kind] || 0; },
  time(seconds) {
    const minutes = Math.max(1, Math.ceil(seconds / 60));
    return t(minutes < 60 ? 'minutes' : minutes % 60 && minutes < 600 ? 'hours' : 'hoursOnly', { h: Math.floor(minutes / 60), m: minutes % 60 }).replace(/ /g, '\u00a0');
  },
  ago(seconds) {
    const minutes = Math.floor(seconds / 60);
    return minutes < 2 ? t('agoNow') : minutes < 60 ? t('agoMinutes', { n: minutes }) : minutes < 1440 ? t('agoHours', { n: Math.floor(minutes / 60) }) : t('agoDays', { n: Math.floor(minutes / 1440) });
  },

  /* ---- Tiempos: el servidor da segundos y aquí corren ---- */
  /** Segundos que quedan de obra ('work'), para cobrar ('left') o de reparación ('mend'). undefined: no hay. */
  left(data, key) {
    if (!data || data[key] === undefined) return undefined;
    return key === 'left' && data.harm ? data.left : Math.max(0, data[key] - (performance.now() - data.at) / 1000);
  },
  energy() {
    const { energy, energy_in: next, energy_room: room, at } = this.mine;
    const gone = (performance.now() - at) / 1000;
    return next === null || gone < next ? energy : Math.max(energy, Math.min(room, energy + 1 + Math.floor((gone - next) / 900)));
  },
  isOpen({ id, kind, data }) { return Boolean(id && this.plan(kind).kind === 'shop' && !data.harm && !this.left(data, 'work') && this.left(data, 'left') > 0); },

  /** ¿Tiene algo que dar esta fortaleza, y cabe? */
  isFull(place) {
    const { mine } = this;
    return !this.wait(place) && (place.gives !== 'supplies' || mine.supplies < mine.store) && (place.gives !== 'energy' || this.energy() + place.amount < 100);
  },

  /** Lo que «Recoger todo» puede recoger ahora mismo: sin gastar energía (free), gastando 1 por cada cosa (paid) y comercios que solo hay que abrir (shut). */
  ready() {
    const { mine } = this;
    const room = mine.store - mine.supplies; // lo que apenas cabría en el almacén no cuenta
    const out = { free: 0, paid: 0, shut: 0 };
    if (mine.tax >= Math.max(1, Math.floor(mine.people / 4))) out.free++;
    mine.lands.forEach((place) => { if (place.plots && place.gives && this.isFull(place) && (place.gives !== 'supplies' || room * 2 >= place.amount)) out.free++; });
    mine.buildings.forEach((data) => {
      const plan = this.plan(data.k);
      if (!['shop', 'farm'].includes(plan.kind) || data.harm || this.left(data, 'work') > 0) return;
      const left = this.left(data, 'left');
      if (plan.kind === 'farm') out.paid += !left && data.gives > 0 && room * 2 >= data.gives;
      else if (left === undefined) out.shut += mine.supplies >= plan.supplies;
      else out.paid += !left && mine.gold_left > 0;
    });
    return out;
  },

  /** Lo que flota sobre un edificio. */
  sign(one) {
    const { id, kind, data } = one;
    const { mine, other, trial } = this;
    if (trial) return null;
    const plan = id && this.plan(kind);
    const work = this.left(data, 'work');
    const mend = this.left(data, 'mend');
    if (other) {
      if (!id || !other.friend || !other.helps || !(data.harm || work > 0 || this.left(data, 'left') > 0)) return work > 0 ? { bar: 1 - work / (plan.work * 60) } : null;
      return data.harm ? { icon: data.harm === 'fire' ? 'bucket' : 'plague', alert: true } : { icon: 'energy' };
    }
    if (!id && !this.isHome) return this.isFull(this.here) ? { icon: { supplies: 'sack', silver: 'silver', energy: 'energy', coins: 'coin' }[this.here.gives] } : null;
    const hasTax = mine.tax >= Math.max(1, Math.floor(mine.people / 4));
    if (!id) return hasTax ? { icon: 'silver' } : null;
    if (mend !== undefined) return { bar: 1 - mend / 21600 };
    if (data.harm) return { icon: data.harm === 'fire' ? 'bucket' : 'plague', alert: true };
    if (work > 0) return { bar: Math.min(1, 1 - work / (plan.work * 60)) };
    const left = this.left(data, 'left');
    if (plan.kind === 'shop') return left === undefined ? { icon: 'sack', alert: true } : left > 0 || !mine.gold_left ? null : { icon: 'coin' };
    if (plan.days) return hasTax ? { icon: 'silver' } : null;
    return plan.kind === 'farm' && !left && mine.supplies < mine.store ? { icon: 'sack' } : null;
  },

  /* ---- Entrar y salir ---- */
  async open() {
    if (!online.user && !CONFIG.GUESTS) { this.openTrial(); return; }
    if (!await readyName()) return;
    Object.assign(this, { other: null, trial: null, panel: null, drawer: false, land: null });
    showScreen('kingdom');
    $('kingdomTitle').focus({ preventScroll: true });
    await this.load();
    if (state.screen !== 'kingdom' || !this.mine) return;
    if (!this.mine.realm) { this.openName(); return; }
    await this.showing;
    this.begin();
  },

  /** Lo primero, la tierra del castillo; después, el tutorial. */
  begin() { if (state.screen !== 'kingdom') return; if (this.mine.settled) this.teach(); else this.openLands(true); },

  /** Antes de registrarse: se colocan los primeros edificios y el diseño se guarda en el teléfono. */
  openTrial() {
    let spots = null;
    try { spots = JSON.parse(store.get('city')); } catch { /* no había */ }
    if (!Array.isArray(spots) || spots.length !== TRIAL.spots.length) spots = TRIAL.spots;
    this.plans = Object.fromEntries(Object.entries(TRIAL.plans).map(([id, [kind, size]]) => [id, { id, kind, size, bonus: 0 }]));
    this.trial = { plots: [30, 31, 32, 39, 40, 41, 48, 49, 50], guardian: 'soldier', buildings: spots.map(([k, x, y, turned], i) => ({ id: i + 1, k, x, y, turned, at: 0 })) };
    Object.assign(this, { other: null, panel: null, drawer: false, land: null });
    showScreen('kingdom');
    this.show(false);
  },

  /** Desde la lista de amigos: visita su ciudad. */
  async raidFriend(name) {
    await this.open();
    if (state.screen !== 'kingdom' || !this.mine || !this.mine.realm || !this.mine.settled || coach.step) return; // primero, el nombre, la tierra y el tutorial
    const item = (this.list || []).find((one) => one.friend && one.name === name);
    if (item) await this.see(item.id); else toast(t('raidFriendNone', { name }));
  },

  teach() { if (state.screen === 'kingdom') lessons.teach('city', () => this.tour(), () => state.screen !== 'kingdom'); },

  /** Botón atrás. true si se sale de la pantalla. */
  back() {
    if (this.map && this.map.brush) this.leaveRoads();
    else if (this.map && (this.map.ghost || this.map.plots)) this.cancel();
    else if (this.drawer || this.panel) this.close();
    else if (this.other) this.toMine();
    else return true;
    return false;
  },

  /** Al salir de la pantalla, el mapa descansa. */
  rest() {
    if (this.map) { this.map.stop(); this.map.ghost = this.map.plots = this.map.brush = null; }
    clearInterval(this.tickId);
    this.tickId = 0;
  },

  /* ---- Datos ---- */
  async load(quiet) {
    this.failed = false;
    try {
      const [mine, near] = await Promise.all([online.call('get_city', { p_lands: true }, 1), quiet && this.list ? { list: this.list } : online.call('list_cities', {}, 1)]);
      this.list = near.list || [];
      this.take(mine);
      const spots = store.get('city');
      if (spots) { // la que diseñó antes de registrarse
        store.set('city', '');
        if (!mine.xp && mine.level === 1) {
          try { this.take(await online.call('city_layout', { p_spots: JSON.parse(spots).map(([k, x, y, turned]) => ({ k, x, y, turned: Boolean(turned) })) })); toast(t('trialSaved')); } catch { /* se queda la del comienzo */ }
        }
      }
    } catch { this.failed = !this.mine; }
    if (state.screen === 'kingdom') render();
  },

  stamp(city) {
    const at = performance.now();
    city.at = at;
    city.buildings = city.buildings.filter(({ k }) => TEXT.es.plans[k]); // los que esta versión aún no conoce, no se ven
    city.buildings.forEach((one) => { one.at = at; });
    return city;
  },

  /** Guarda la ciudad propia y la bolsa, que vienen juntas. */
  take(mine) {
    const isFirst = !this.mine;
    this.mine = this.stamp(mine);
    this.plans = Object.fromEntries(mine.plans.filter(({ id }) => TEXT.es.plans[id]).map((plan) => [plan.id, plan]));
    if (mine.wallet) online.wallet = mine.wallet;
    this.sum();
    if (!this.other && !this.trial) this.show(!isFirst);
  },

  /** Lo que se cuenta en el menú, y el aviso de cuando termine una obra. */
  sum() {
    const { mine } = this;
    const ready = mine.buildings.filter((data) => { if (this.plan(data.k).days) return false; const sign = this.sign({ id: data.id, kind: data.k, data }); return sign && sign.icon && !sign.alert; }).length + mine.lands.filter((place) => place.plots && place.gives && this.isFull(place)).length;
    online.kingdom = { name: mine.realm, level: mine.level, guardian: mine.guardian, ready, harmed: mine.buildings.filter(({ harm }) => harm).length, news: 0 };
    clearTimeout(this.soonId);
    const next = Math.min(...mine.buildings.flatMap(({ work, mend }) => [work, mend]).filter((n) => n > 0));
    if (next < 7200) this.soonId = setTimeout(() => { if (state.screen === 'kingdom' && this.mine && !coach.step) this.load(true); }, (next + 1) * 1000);
  },

  /** Lleva la ciudad que se ve al mapa. keep: sin mover la vista. */
  show(keep) { this.showing = this.paint(keep); return this.showing; },

  async paint(keep) {
    if (state.screen !== 'kingdom') return;
    if (!this.map && !this.noMap) {
      try {
        this.map = new CityMap($('cityMap'), { onTap: (what) => this.touch(what), onPlace: () => this.drawPanel() });
        this.map.stage.slower = () => { if (effects.on) effects.slower(); };
      } catch { this.noMap = true; }
    }
    if (!this.map) return;
    try { await this.map.load(); } catch { this.failed = true; }
    if (state.screen !== 'kingdom' || !this.shown) return;
    const { lands } = this.map;
    const isSame = keep && this.map.city && this.map.land === this.here.n;
    const had = isSame && lands.hasBridge;
    if (!this.failed) {
      this.map.show(this.shown, this.here, isSame);
      this.map.start();
      if (!isSame) lands.swing(0, true);
      if (lands.hasBridge && !had && (!this.other || this.other.friend)) { // el puente baja para el dueño y sus amigos
        const { shown } = this;
        setTimeout(() => { if (state.screen === 'kingdom' && this.shown === shown && lands.hasBridge) lands.swing(1); }, 900);
      }
    }
    if (!this.tickId) this.tickId = setInterval(() => this.tick(), 1000);
    this.draw();
    if (this.other && !isSame && !this.failed && stage.low) this.map.home(true, $('cityCard').offsetWidth); // la ficha del rival tapa un lado: la ciudad se corre al otro
  },

  tick() {
    if (state.screen !== 'kingdom') return;
    if (this.mine && !this.trial) { this.drawStats(); this.drawSweep(); }
    (this.live || []).forEach((update) => update());
  },

  /** Lo que cambió en la ciudad propia después de tocar algo. */
  apply({ city, wallet, building, buildings, gain = {} }, thing) {
    const { mine } = this;
    Object.assign(mine, city, { at: performance.now() });
    online.wallet = wallet;
    if (buildings) { buildings.forEach((one) => { one.at = performance.now(); }); mine.buildings = buildings; } // pudieron cambiar todos de sitio
    else if (building && !this.other) {
      building.at = performance.now();
      const at = mine.buildings.findIndex(({ id }) => id === building.id);
      if (at < 0) mine.buildings.push(building); else mine.buildings[at] = building;
    }
    this.sum();
    if (this.map && this.map.city) {
      if (!this.other) this.map.show(mine, this.here, true);
      const one = thing || building && this.map.things.find(({ id }) => id === building.id);
      const gains = [['coins', 'coin'], ['silver', 'silver'], ['supplies', 'sack'], ['energy', 'energy'], ['xp', 'xp']].filter(([key]) => gain[key]);
      gains.forEach(([key, icon], i) => this.map.rise(one, icon, '+' + gain[key], i));
      if (gains.length) this.map.cheer(one);
    }
    if (gain.up) this.panel = { up: gain.up };
  },

  coin() { sound.tone(1175, { type: 'sine', length: 0.1, volume: 0.16 }); sound.tone(1568, { type: 'sine', delay: 0.07, length: 0.22, volume: 0.16 }); },

  /** Hace una llamada y pinta el resultado; los errores se explican. */
  async run(call) {
    if (this.busy) return;
    this.busy = true;
    this.draw();
    try { await call(); } catch (error) { await this.excuse(error); }
    this.busy = false;
    if (state.screen === 'kingdom') render();
  },

  async excuse(error) {
    const text = TEXT[state.lang].errors[error.message];
    toast(text || t(error.message === 'not_enough' ? 'not_enough' : 'startError'));
    if (error.message === 'city_energy') this.panel = { about: 'energy' };
    else if (text) await this.load(true);
  },

  /* ---- Tocar el mapa ---- */
  touch({ thing, plot }) {
    if (coach.step && !coach.step.action) return;
    sound.unlock();
    if (this.map.plots) {
      this.map.plotOn = plot;
      this.panel = plot === null ? null : { plot };
      this.draw();
      return;
    }
    if (this.trial) { if (thing && thing.id) this.place(thing.kind, thing); return; }
    if (!thing) { this.close(); return; }
    const sign = this.sign(thing);
    if (this.other) {
      if (sign && sign.icon) this.help(thing);
      else if (thing.id) this.pick(thing); else this.close();
      return;
    }
    if (sign && sign.icon && (!sign.alert || sign.icon === 'sack')) this.act(thing);
    else if (thing.id || !this.isHome) this.pick(thing);
    else this.openCity();
    if (thing.kind === 'bridge' && this.map.lands.hasBridge) this.lift();
  },

  pick(thing) {
    sound.click();
    this.panel = { thing: thing.id };
    this.drawer = false;
    this.draw();
  },

  close() {
    this.panel = null;
    this.drawer = false;
    this.draw();
  },

  /** Sube o baja el puente levadizo. */
  lift() {
    const { lands } = this.map;
    this.isUp = lands.gate.open > 0.5;
    lands.swing(this.isUp ? 0 : 1);
    this.draw();
  },

  /** Cobrar, abrir, cosechar o, en el castillo, los impuestos; en las fortalezas, su premio. */
  act(thing, land = this.here.n) {
    const { mine } = this;
    if (thing.busy) return;
    const { errors } = TEXT[state.lang];
    const plan = thing.id && this.plan(thing.kind);
    const opens = plan && plan.kind === 'shop' && thing.data.left === undefined;
    const isTax = plan && plan.days; // los impuestos son de todo el reino: se cobran en el castillo o en cualquiera de sus casas
    if (opens && mine.supplies < plan.supplies) { toast(errors.city_supplies); this.pick(thing); return; }
    if (plan && !opens && !isTax && this.energy() < 1) { this.panel = { about: 'energy' }; this.draw(); return; }
    thing.busy = true;
    sound.click();
    this.line = this.line.then(async () => {
      try {
        const out = await online.call('city_tap', { p_id: isTax ? null : thing.id || null, p_land: isTax ? mine.home : land });
        this.apply(out, thing);
        if (opens) { toast(t('opened', { what: this.what(thing.kind) })); if (this.map) this.map.cheer(thing); }
        if (out.gain.up) sound.success(); else this.coin();
      } catch (error) { await this.excuse(error); }
      thing.busy = false;
      if (state.screen === 'kingdom') render();
    });
  },

  /** «Recoger todo»: lo que esté listo en todas sus tierras, de una vez. */
  collect() {
    if (this.sweeping) return;
    const { free, paid, shut } = this.ready();
    sound.click();
    if (paid && !free && !shut && this.energy() < 1) { this.panel = { about: 'energy' }; this.draw(); return; }
    this.sweeping = true;
    this.drawSweep();
    this.line = this.line.then(async () => {
      try {
        const out = await online.call('city_collect', {});
        const { map } = this;
        const seen = map && map.city && !this.other ? [...out.taken, { id: 0, silver: out.gain.silver }].flatMap(({ id, ...gives }) => {
          const thing = map.things.find((one) => one.id === id);
          return thing && thing.frame ? [[thing, Object.entries(gives).filter(([, n]) => n)]] : [];
        }) : [];
        this.apply(out);
        seen.forEach(([thing, gives]) => { gives.forEach(([key, n]) => map.rise(thing, { coins: 'coin', silver: 'silver', supplies: 'sack' }[key], '+' + n)); if (gives.length) map.cheer(thing, undefined, 8); });
        const got = Object.entries(TEXT[state.lang].collectWhat).filter(([key]) => out.gain[key]).map(([key, text]) => text.replace('{n}', out.gain[key]));
        const rest = this.energy() < 1 ? this.ready().paid : 0;
        if (got.length || out.buildings) toast([got.length ? t('collected', { what: new Intl.ListFormat(state.lang).format(got) }) : t('collectedNone'), rest && t('collectTired', { n: rest })].filter(Boolean).join(' '));
        else toast(TEXT[state.lang].errors.city_early);
        if (out.gain.up) sound.success(); else if (got.length) this.coin();
      } catch (error) { await this.excuse(error); }
      this.sweeping = false;
      if (state.screen === 'kingdom') render();
    });
  },

  help(thing) {
    if (thing.busy) return;
    thing.busy = true;
    sound.click();
    const { other } = this;
    this.line = this.line.then(async () => {
      try {
        const out = await online.call('city_help', { p_kingdom: other.id, p_id: thing.id });
        other.helps = out.helps;
        out.building.at = performance.now();
        other.buildings[other.buildings.findIndex(({ id }) => id === thing.id)] = out.building;
        const near = this.list.find(({ id }) => id === other.id);
        if (near) near.helps = out.helps;
        if (this.other === other) this.map.show(other, this.here, true);
        this.apply(out, thing);
        toast(t('helpDone'));
        this.coin();
      } catch (error) { toast(TEXT[state.lang].errors[error.message] || t('startError')); }
      thing.busy = false;
      if (state.screen === 'kingdom') render();
    });
  },

  /* ---- Construir y mover ---- */
  /** Pone un edificio en la mano. thing: uno que ya está, para moverlo. */
  place(kind, thing = null, near, turned = false) {
    const { map } = this;
    if (!map || !map.city) return;
    const plan = this.plan(kind);
    const spot = thing || map.gap(plan.size, null, near);
    if (!spot) { toast(t('placeNone')); return; }
    sound.click();
    map.ghost = { id: thing ? thing.id : null, kind, x: spot.x, y: spot.y, size: plan.size, ok: true, reach: plan.bonus ? plan.reach : 0, turned: thing ? Boolean(thing.turned) : turned };
    Object.assign(this, { panel: null, drawer: false });
    map.focus = null;
    map.look(spot.x + plan.size / 2, spot.y + plan.size / 2, Math.max(0.8, map.cam.zoom));
    this.draw();
  },

  cancel() {
    const { map } = this;
    const { ghost } = map;
    const wasNew = ghost && ghost.id === null;
    map.ghost = map.plots = null;
    this.panel = null;
    this.drawer = Boolean(wasNew);
    this.draw();
  },

  /** Confirma el sitio. */
  async settle() {
    const { map } = this;
    const { ghost } = map;
    if (!ghost || !ghost.ok || this.busy) return;
    const { id, kind, x, y, turned } = ghost;
    if (this.trial) {
      Object.assign(this.trial.buildings.find((one) => one.id === id), { x, y, turned });
      store.set('city', JSON.stringify(this.trial.buildings.map((one) => [one.k, one.x, one.y, Boolean(one.turned)])));
      map.ghost = null;
      map.show(this.trial, this.here, true);
      sound.click();
      this.draw();
      return;
    }
    await this.run(async () => {
      const out = await (id === null ? online.call('city_build', { p_kind: kind, p_x: x, p_y: y, p_land: this.here.n, p_turned: turned }) : online.call('city_move', { p_id: id, p_x: x, p_y: y, p_turned: turned }));
      map.ghost = null;
      this.apply(out);
      if (out.gain.up) sound.success();
      sound.knock(500, 0.9, 0.09);
      sound.knock(320, 0.7, 0.12);
      const plan = this.plan(kind);
      if (id === null && plan.size === 1 && !out.gain.up && this.can(plan) === '' && state.screen === 'kingdom') this.place(kind, null, [x + 1.4, y + 0.5], turned); // flores y murallas se ponen de varias en varias
    });
  },

  /** El foso y el puente levadizo tienen su sitio: no hay que elegirlo. */
  async raise(plan) {
    const [currency, n] = this.price(plan);
    const time = this.time(plan.work * 60);
    if (!await ask(t(plan.id + 'Ask', { price: moneyText(currency, n), n: plan.energy, time }))) return;
    await this.run(async () => {
      const out = await online.call('city_build', { p_kind: plan.id, p_x: null, p_y: null });
      Object.assign(this, { land: null, drawer: false, panel: null }); // va en la tierra del castillo
      this.apply(out);
      this.map.home();
      toast(t('fixedStarted', { time }));
      sound.knock(300, 0.9, 0.12);
      sound.knock(220, 0.8, 0.16);
    });
  },

  /** Lo que ya hay de un edificio que es único. */
  only(id) { return this.mine.buildings.find((one) => one.k === id); },

  /** Lo que cuesta construirlo: los tesoros, más por cada uno que ya se tiene. */
  price(plan) {
    const [currency, n] = this.base(plan);
    return [currency, n + Math.floor(n * (plan.rise ? plan.rise * this.mine.buildings.filter(({ k }) => k === plan.id).length : 0) / 100)];
  },
  base({ coins, silver }) { return coins === null ? ['silver', silver] : ['coins', coins]; },

  /** Por qué no se puede construir algo ahora; '' si se puede. */
  can(plan) {
    const { mine } = this;
    const [currency, n] = this.price(plan);
    if (plan.fixed && this.only(plan.id)) return 'have';
    if (plan.level > mine.level && !mine.all) return 'level';
    if (plan.needs && !(this.only(plan.needs) && !this.left(this.only(plan.needs), 'work'))) return 'first';
    if (plan.kind === 'shop' && mine.jobs + plan.people > mine.people) return 'people';
    if (online.wallet[currency] < n) return 'money';
    return this.energy() < plan.energy ? 'energy' : '';
  },

  choose(plan) {
    const why = this.can(plan);
    const { errors } = TEXT[state.lang];
    if (!why) { if (plan.fixed) this.raise(plan); else this.place(plan.id); return; }
    if (why === 'energy') { this.drawer = false; this.panel = { about: 'energy' }; this.draw(); return; }
    toast(why === 'have' ? errors.city_have : why === 'first' ? errors.city_needs : why === 'level' ? t('needLevel', { n: plan.level }) : why === 'people' ? errors.city_people : t('not_enough'));
  },

  async sell(thing) {
    const plan = this.plan(thing.kind);
    const [currency, n] = this.base(plan);
    if (!await ask(t('sellAsk', { what: this.what(thing.kind), price: moneyText(currency, Math.floor(n / 4)) }))) return;
    await this.run(async () => {
      const out = await online.call('city_sell', { p_id: thing.id });
      this.mine.buildings = this.mine.buildings.filter(({ id }) => id !== thing.id);
      this.panel = null;
      this.map.rise(thing, currency === 'coins' ? 'coin' : 'silver', '+' + Math.floor(n / 4));
      this.apply(out);
      sound.knock(240, 0.9, 0.16);
    });
  },

  mend(thing, now) {
    return this.run(async () => {
      this.apply(await online.call('city_mend', { p_id: thing.id, p_now: now }));
      if (now) { this.panel = null; this.map.cheer(this.map.things.find(({ id }) => id === thing.id), '#9fe8ff'); sound.success(); }
      toast(t(now ? 'cured' : 'mendStarted'));
    });
  },

  /* ---- Terreno ---- */
  openLand() {
    const { map } = this;
    if (!map || !map.city) return;
    map.plots = map.near();
    map.plotOn = null;
    Object.assign(this, { drawer: false, panel: null });
    if (!map.plots.length) { map.plots = null; toast(t('landNone')); }
    else map.stage.go(map.cam, { zoom: Math.max(map.reach.low, Math.min(map.cam.zoom, map.stage.width / 1300, map.stage.height / 760)) }, 0.5);
    this.draw();
  },

  buyLand(currency) {
    const { plot } = this.panel;
    return this.run(async () => {
      const out = await online.call('city_plot', { p_plot: plot, p_currency: currency, p_land: this.here.n });
      this.map.plots = null;
      this.panel = null;
      this.apply(out);
      this.map.look(plot % 9 * 4 + 2, Math.floor(plot / 9) * 4 + 2);
      toast(t('landDone'));
      sound.success();
    });
  },

  /* ---- Calles ---- */
  /** Se empieza con las que hay, aunque se hubieran trazado solas. */
  openRoads() {
    const { map } = this;
    if (!map || !map.city) return;
    this.cancelAll();
    map.focus = null;
    map.brush = { tool: 'path', cells: new Map([...map.roads.cells.values()].filter(({ far }) => !far).map(({ x, y, paved }) => [x + 36 * y, Boolean(paved)])), changed: false };
    map.redraw();
    map.stage.go(map.cam, { zoom: Math.max(0.85, map.cam.zoom) }, 0.4);
    this.draw();
    if (document.documentElement.matches('.low:not(.min-768)')) toast(t('roadHelp')); // en la ficha no cabe
  },

  /** Sale sin guardar; si se cambió algo, pregunta. */
  async leaveRoads() {
    if (this.map.brush.changed && !await ask(t('roadLeave')) || !this.map.brush) return;
    this.cancelAll();
    this.draw();
  },

  /** isAuto: que vuelvan a trazarse solas. */
  async saveRoads(isAuto) {
    const { map } = this;
    if (isAuto && !await ask(t('roadAutoAsk')) || !map.brush) return;
    const cells = isAuto ? null : [...map.brush.cells].map(([at, paved]) => at + (paved ? 2000 : 0));
    await this.run(async () => {
      const out = await online.call('city_roads', { p_land: this.here.n, p_cells: cells });
      map.brush = null;
      this.apply(out);
      toast(t(isAuto ? 'roadAutoDone' : 'roadSaved'));
      sound.success();
    });
  },

  roadCard({ tool, changed }) {
    const { mine } = this;
    const pick = (id) => {
      const isLocked = id === 'street' && mine.level < mine.road_level && !mine.all;
      const button = this.button(t('road_' + id), () => { if (isLocked) { toast(t('needLevel', { n: mine.road_level })); return; } sound.click(); this.map.brush.tool = id; this.draw(); }, { icon: id });
      button.setAttribute('aria-pressed', String(tool === id));
      button.classList.toggle('is-locked', isLocked);
      return button;
    };
    return { title: t('roads'), lines: [t('roadHelp')], look: 'roads', buttons: [pick('path'), pick('street'), pick('dig'),
      this.button(t('roadAuto'), () => this.saveRoads(true)), this.button(t('roadSave'), () => this.saveRoads(false), { primary: true, off: !changed })] };
  },

  /* ---- Las cuatro tierras ---- */
  /** isFirst: para elegir dónde estará el castillo. */
  openLands(isFirst = false) {
    this.choosing = isFirst;
    this.drawLands();
    if (!$('landDialog').open) $('landDialog').showModal();
    $('landList').scrollTop = 0;
  },

  /** Pasa a ver otra tierra. */
  visit(n) {
    $('landDialog').close();
    sound.click();
    if (n === this.here.n) return;
    this.cancelAll();
    this.land = n;
    this.show(false);
  },

  /** El castillo se queda en esta tierra para siempre. */
  async pickLand(n) {
    const land = this.landName(n);
    if (this.busy || !await ask(t('landPickAsk', { land }))) return;
    await this.run(async () => {
      const out = await online.call('city_settle', { p_land: n });
      this.choosing = false;
      this.land = null;
      $('landDialog').close();
      this.apply(out);
      await this.show(false);
      toast(t('landPicked', { land }));
      sound.success();
    });
    if (this.mine.settled) this.teach();
  },

  buyRegion(n, currency) {
    return this.run(async () => {
      const out = await online.call('city_land', { p_land: n, p_currency: currency });
      this.land = n;
      $('landDialog').close();
      this.apply(out);
      await this.show(false);
      toast(t('landWon', { land: this.landName(n) }));
      sound.success();
    });
  },

  drawLands() {
    const { shown, mine, other, choosing } = this;
    $('landTitle').textContent = choosing ? t('landPick') : other ? t('landsTitleOther', { name: this.who(other) }) : t('landsTitle');
    $('landHelp').hidden = !choosing;
    $('landHelp').textContent = t('landPickHelp');
    $('landClose').textContent = t(choosing ? 'cityExit' : 'close');
    $('landList').replaceChildren(...(choosing ? [1, 2, 3, 4].map((n) => ({ n })) : shown.lands).map((place) => {
      const { n, plots, level, gives } = place;
      const isOwn = choosing || Boolean(plots);
      const isHome = choosing || n === shown.home;
      const isHere = !choosing && n === this.here.n;
      const item = document.createElement('li');
      item.className = 'land' + (isOwn ? '' : ' is-closed') + (isHere ? ' is-here' : '');
      const view = document.createElement(isOwn ? 'button' : 'div');
      view.className = 'land-view';
      const picture = Object.assign(document.createElement('span'), { className: 'land-pic' });
      picture.style.backgroundPosition = `${(n - 1) / 3 * 100}% ${isHome ? 100 : 0}%`;
      const gift = gives && TEXT[state.lang].landGives[gives].replace('{n}', place.amount).replace('{hours}', place.hours);
      const lines = choosing ? [TEXT[state.lang].landsAbout[n - 1]]
        : plots ? [isHome ? t('landCastle') : !other && gift, t('landGuard', { guard: this.guard(place.guardian), n: place.defence }), isHere && t('landHere')]
          : other ? [t('landNotYet')] : [gift, mine.level < level && !mine.all && t('landOpens', { n: level })];
      view.append(picture, this.lines(this.landName(n), lines));
      if (plots) {
        const face = Object.assign(document.createElement('span'), { className: 'avatar' });
        setAvatar(face, '', artUrl('guard_' + (place.guardian || 'soldier')), '');
        picture.append(face);
      }
      if (isOwn) {
        view.type = 'button';
        if (isHere) view.setAttribute('aria-current', 'true');
        view.addEventListener('click', () => { sound.unlock(); if (choosing) this.pickLand(n); else this.visit(n); });
      }
      item.append(view);
      if (!isOwn && !other && (mine.level >= level || mine.all)) {
        const row = Object.assign(document.createElement('div'), { className: 'land-prices' });
        row.append(...[['coins', place.coins], ['diamonds', place.diamonds]].map(([currency, price]) => {
          const button = priceButton(currency, price, this.landName(n));
          button.disabled = this.busy;
          button.addEventListener('click', () => { if (online.wallet[currency] < price) toast(t('not_enough')); else this.buyRegion(n, currency); });
          return button;
        }));
        item.append(row);
      }
      return item;
    }));
  },

  /** El botón para pasar de una tierra a otra. */
  drawLandButton() {
    const { shown, mine, map } = this;
    const isOff = !shown || !shown.lands || !mine || !mine.settled || this.drawer || Boolean(map && (map.ghost || map.plots)) || this.other && shown.lands.filter(({ plots }) => plots).length < 2;
    $('cityLand').hidden = Boolean(isOff);
    if (isOff) return;
    const { n } = this.here;
    $('cityLandName').textContent = this.landName(n);
    $('cityLandArt').style.backgroundPosition = `${(n - 1) / 3 * 100}% ${this.isHome ? 100 : 0}%`;
    $('cityLand').setAttribute('aria-label', t('landsSwitch') + ' (' + this.landName(n) + ')');
  },

  /* ---- Vecinos ---- */
  see(id) {
    return this.run(async () => {
      const other = this.stamp(await online.call('get_city', { p_id: id, p_lands: true }, 1));
      Object.assign(this, { other, panel: null, drawer: false, shot: false, land: null });
      if (this.map) this.map.ghost = this.map.plots = null;
      await this.show(false);
    });
  },

  toMine() {
    Object.assign(this, { other: null, panel: null, land: null });
    this.show(false);
    render();
  },

  async attack() {
    const { other, mine } = this;
    const { n } = this.here;
    if (mine.safe > 0 && !await ask(t('raidPeace'))) return;
    siege.start('raid', () => online.call('start_attack', { p_kingdom: other.id, p_catapult: Boolean(this.shot && this.hasShot()), p_land: n }, 2), { target: this.name(other) + ' · ' + this.landName(n) });
  },

  quiz(thing) { siege.start('cure', () => online.call('start_cure', { p_id: thing.id }, 2), { target: this.what(thing.kind), what: thing.kind }); },
  hasShot() { return Boolean(this.stock('catapult') && this.mine && !this.mine.shot); },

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
    if (this.mine.realm) this.begin();
  },

  async shop(kind) {
    await openShop();
    const group = document.querySelector(`#shopList [data-kind="${kind}"]`);
    if (group) group.scrollIntoView({ block: 'start' });
  },

  /* ---- Guardián ---- */
  // qué exige: los de la tienda llevan allí mismo su descripción
  rule(guardian) { return guardian === 'soldier' ? t('soldierRule') : TEXT[state.lang].items[guardian][1]; },

  figure(guardian) {
    const image = new Image();
    image.className = 'guard-figure';
    image.alt = '';
    image.src = figureUrl(guardian);
    return image;
  },

  openGuards(land = this.mine.home) {
    this.guardLand = land;
    this.drawGuards();
    $('guardDialog').showModal();
  },

  drawGuards() {
    const { mine, guardLand } = this;
    const at = Object.fromEntries(mine.lands.filter(({ plots }) => plots).map((place) => [place.guardian || 'soldier', place.n]));
    $('guardTitle').textContent = guardLand === mine.home ? t('guardPick') : t('guardPickLand', { land: this.landName(guardLand) });
    $('guardList').replaceChildren(...['soldier', ...GUARDIANS.filter((id) => online.wallet.owned.includes(id))].map((id) => {
      const isHere = (mine.lands[guardLand - 1].guardian || 'soldier') === id;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = isHere;
      button.append(this.figure(id), this.lines(this.guard(id), isHere ? t('guardHere') : [this.rule(id), id !== 'soldier' && at[id] && t('guardAway', { land: this.landName(at[id]) })]));
      button.addEventListener('click', () => {
        $('guardDialog').close();
        this.run(async () => this.apply(await online.call('city_guardian', { p_guardian: id === 'soldier' ? null : id, p_land: guardLand })));
      });
      item.append(button);
      return item;
    }));
  },

  /* ---- Piezas de los menús ---- */
  /** Un dibujo de ciudad/iconos.webp. */
  pic(name) {
    const at = Math.max(0, CITY_ICONS.indexOf(name));
    const el = document.createElement('span');
    el.className = 'city-pic';
    el.setAttribute('aria-hidden', 'true');
    el.style.backgroundPosition = `${at % 8 / 7 * 100}% ${Math.floor(at / 8) / Math.max(1, Math.ceil(CITY_ICONS.length / 8) - 1) * 100}%`;
    return el;
  },

  lines(title, detail) {
    const box = document.createElement('span');
    box.className = 'lines';
    box.append(Object.assign(document.createElement('strong'), { textContent: title }));
    [].concat(detail || []).filter(Boolean).forEach((text) => {
      const line = document.createElement('small');
      if (typeof text === 'function') { line.textContent = text(); this.live.push(() => { const now = text(); if (line.textContent !== now) line.textContent = now; }); } else line.append(text);
      box.append(line);
    });
    return box;
  },

  button(content, onClick, { detail = '', primary = false, off = false, icon = '' } = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-small' + (primary ? ' btn-primary' : '');
    if (icon) button.append(this.pic(icon));
    button.append(content);
    if (detail) { const small = document.createElement('small'); small.append(detail); button.append(small); }
    button.disabled = off || this.busy;
    button.addEventListener('click', () => { sound.unlock(); onClick(); });
    return button;
  },

  /** Lo que da un edificio. */
  facts(plan, isNew = false) {
    const extra = TEXT[state.lang].plans[plan.id][1];
    return [plan.kind === 'home' && t('factHome', { n: plan.people }), plan.kind === 'shop' && t('factShop', { n: plan.gold, time: this.time(plan.cycle * 60) }), plan.kind === 'shop' && t('factNeeds', plan),
      plan.kind === 'farm' && t('factFarm', { n: plan.supplies, time: this.time(plan.cycle * 60) }), plan.bonus && t('factBonus', { n: plan.bonus, reach: plan.reach }), plan.defence && t('factDefence', { n: plan.defence }), plan.room && t('factRoom', { n: plan.room }), plan.days && t(plan.days > 1 ? 'factTax' : 'factTax1', { n: plan.tax, days: plan.days }), isNew && plan.fixed && t('factWork', { time: this.time(plan.work * 60) }), extra].filter(Boolean);
  },

  /* ---- Pintar ---- */
  draw() {
    const { mine, other, trial, shown, map } = this;
    const isWaiting = !shown || !this.noMap && !(map && map.sheet);
    const isTiny = document.documentElement.matches('.low:not(.min-600)'); // no cabe «Reino»
    $('kingdomMessage').hidden = !isWaiting && !this.noMap;
    $('kingdomMessage').textContent = this.noMap ? t('cityNoMap') : this.failed ? t('kingdomError') : t('connecting');
    $('kingdomRetry').hidden = !this.failed;
    $('city').classList.toggle('is-other', Boolean(other));
    $('kingdomTitle').textContent = trial ? t('trialTitle') : shown ? isTiny && shown.realm || this.name(shown) : t('kingdom');
    $('cityId').disabled = !mine || Boolean(other || trial);
    $('cityId').setAttribute('aria-label', t('cityOpen'));
    $('kingdomHome').setAttribute('aria-label', t(other ? 'backToMine' : 'cityExit'));
    $('cityMap').setAttribute('aria-label', t('cityMap'));
    $('cityBadge').hidden = !(mine && !other && !trial && this.fresh());
    $('cityStats').hidden = !mine || Boolean(trial);
    if (shown) {
      setAvatar($('cityFace'), '', artUrl('guard_' + (this.here.guardian || 'soldier')), '');
      $('cityLevel').textContent = trial ? '' : t('kingdomLevel', { n: shown.level });
      $('cityBar').hidden = Boolean(other || trial);
      if (!other && !trial) $('cityBar').firstElementChild.style.width = (mine.next ? 100 * mine.xp / mine.next : 100) + '%';
    }
    if (mine && !trial) this.drawStats();
    if (map) map.focus = this.panel && this.panel.thing !== undefined ? this.panel.thing : null;
    this.drawPanel();
    this.drawFoot();
    this.drawLandButton();
    if ($('landDialog').open) this.drawLands();
    if ($('cityDialog').open) this.drawCity();
    if ($('guardDialog').open) this.drawGuards();
  },

  fresh() { return this.mine.news.filter((one) => one.new && !this.mine.read).length; },

  drawStats() {
    const { mine } = this;
    const chips = [['energy', this.energy() + '/' + mine.energy_room], ['supplies', mine.supplies + '/' + mine.store], ['people', mine.jobs + '/' + mine.people]];
    if ($('cityStats').children.length !== 6) {
      $('cityStats').replaceChildren(...[['energy', 'energy', 'statEnergy'], ['supplies', 'sack', 'statSupplies'], ['people', 'people', 'statPeople'], ['coins', 'coin'], ['silver', 'silver'], ['diamonds', 'gem']].map(([id, icon]) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.dataset.stat = id;
        chip.append(this.pic(icon), document.createElement('b'));
        chip.addEventListener('click', () => {
          if (coach.step || this.trial) return;
          sound.click();
          if (id === 'silver' || id === 'diamonds') { openShop(); return; }
          this.cancelAll();
          this.panel = { about: id };
          this.draw();
        });
        return chip;
      }));
    }
    const { wallet } = online;
    const values = { ...Object.fromEntries(chips), coins: wallet.coins, silver: wallet.silver, diamonds: wallet.diamonds };
    [...$('cityStats').children].forEach((chip) => {
      const { stat } = chip.dataset;
      const value = String(values[stat]);
      const name = { energy: t('statEnergy'), supplies: t('statSupplies'), people: t('statPeople') }[stat];
      const label = name ? name + ': ' + value : moneyText(stat, wallet[stat]);
      if (chip.lastChild.textContent !== value) { chip.lastChild.textContent = value; }
      if (chip.getAttribute('aria-label') !== label) chip.setAttribute('aria-label', label);
    });
    $('cityStats').firstElementChild.classList.toggle('is-low', this.energy() < 1);
  },

  cancelAll() {
    const { map } = this;
    const had = map && map.brush;
    if (map) map.ghost = map.plots = map.brush = null;
    if (had && map.city) map.redraw();
    this.drawer = false;
    this.panel = null;
  },

  /** La tarjeta de abajo. */
  drawPanel() {
    const { panel, map, other, trial, mine } = this;
    const box = $('cityCard');
    this.live = [];
    let parts = null;
    if (map && map.ghost) parts = this.placeCard(map.ghost);
    else if (map && map.brush) parts = this.roadCard(map.brush);
    else if (this.drawer) parts = null;
    else if (panel && panel.up) parts = this.upCard(panel.up);
    else if (panel && panel.about) parts = this.aboutCard(panel.about);
    else if (panel && panel.plot !== undefined) parts = this.plotCard();
    else if (map && map.plots) parts = { pic: 'sign', title: t('land'), lines: [mine.free_plots ? t('landFree', { n: mine.free_plots }) : '', mine.free_plots || mine.level >= this.here.plot.level || mine.all ? t('landHelp') : t('landLevel', { n: this.here.plot.level })], buttons: [this.button(t('placeCancel'), () => this.cancel())] };
    else if (panel && panel.thing !== undefined) {
      const thing = map && map.things.find(({ id }) => id === panel.thing);
      if (thing) parts = thing.id ? this.thingCard(thing) : this.fortCard(thing); else this.panel = null;
    } else if (other) parts = this.rivalCard();
    else if (trial) parts = { pic: 'castle', title: t('trialTitle'), lines: [t('trialHelp')], buttons: [this.button(t('trialJoin'), () => signIn(), { primary: true })] };
    box.hidden = !parts;
    $('cityFoot').hidden = Boolean(parts && !(other && !panel)) || this.drawer || Boolean(trial) || !mine;
    $('cityDrawer').hidden = !this.drawer;
    if (this.drawer) this.drawDrawer();
    if (!parts) return;
    const head = document.createElement('div');
    head.className = 'city-card-head';
    head.append(...(parts.figure || parts.pic ? [parts.figure || this.pic(parts.pic)] : []), this.lines(parts.title, parts.lines));
    const row = document.createElement('div');
    row.className = 'city-card-buttons';
    row.append(...parts.buttons.filter(Boolean));
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'city-x';
    close.textContent = '×';
    close.setAttribute('aria-label', t('close'));
    close.addEventListener('click', () => { sound.click(); if (map && map.brush) this.leaveRoads(); else if (map && (map.ghost || map.plots)) this.cancel(); else this.close(); });
    const canClose = panel || map && (map.ghost || map.plots || map.brush);
    box.replaceChildren(head, row, ...(canClose ? [close] : []));
    box.dataset.look = parts.look || '';
  },

  placeCard({ id, kind, ok }) {
    const plan = this.plan(kind);
    const [currency, n] = id === null ? this.price(plan) : [];
    return { pic: kind, title: this.what(kind), lines: [t(ok ? 'placeHelp' : 'placeBad')], look: 'place', buttons: [
      this.button(t(id === null ? 'placeBuild' : 'placeMove'), () => this.settle(), { primary: true, off: !ok, detail: id === null ? this.cost(currency, n, plan.energy) : '' }),
      this.button(t('placeTurn'), () => { this.map.ghost.turned = !this.map.ghost.turned; sound.knock(420, 0.7, 0.07); }),
      this.button(t('placeCancel'), () => this.cancel())] };
  },

  /** Una fortaleza de las otras tierras. */
  fortCard(thing) {
    const { here, mine } = this;
    const isReady = this.isFull(here);
    const gift = TEXT[state.lang].landGives[here.gives].replace('{n}', here.amount).replace('{hours}', here.hours);
    return { figure: this.figure(here.guardian || 'soldier'), title: t('fortTitle', { land: this.landName(here.n) }),
      lines: [gift, this.wait(here) ? () => (this.wait(here) ? t('fortWait', { time: this.time(this.wait(here)) }) : t('fortReady')) : isReady ? t('fortReady') : TEXT[state.lang].errors.city_full,
        t('fortGuard', { guard: this.guard(here.guardian), n: here.defence })],
      buttons: [this.button(t('shopTake'), () => this.act(thing), { primary: true, off: !isReady }), this.button(t('changeGuard'), () => this.openGuards(here.n))] };
  },

  cost(currency, n, energy) {
    const box = document.createElement('span');
    box.className = 'city-cost';
    box.append(money(currency, n));
    if (energy) box.append(this.pic('energy'), String(energy));
    return box;
  },

  thingCard(thing) {
    const { mine, other } = this;
    const { kind, data } = thing;
    const plan = this.plan(kind);
    const work = this.left(data, 'work');
    const mend = this.left(data, 'mend');
    const left = this.left(data, 'left');
    const lines = [];
    const buttons = [];
    const wait = (key, text) => () => (this.left(data, key) > 0 ? text(this.time(this.left(data, key))) : '');
    if (work > 0) lines.push(wait('work', (time) => t('working', { time })));
    else if (data.harm) {
      lines.push(t(data.harm === 'fire' ? 'harmFire' : 'harmPlague'));
      if (mend !== undefined) lines.push(wait('mend', (time) => t('mending', { time })));
      if (!other) {
        const cost = 10 + mine.level;
        buttons.push(this.button(t('mendQuiz'), () => this.quiz(thing), { primary: true, detail: t('mendQuizHelp') }),
          this.button(t('mendNow'), () => (online.wallet.silver < cost ? toast(t('not_enough')) : this.mend(thing, true)), { detail: money('silver', cost) }),
          mend === undefined && this.button(t('mendWait'), () => this.mend(thing, false), { detail: t('mendWaitTime') }));
      }
    } else if (plan.kind === 'shop') {
      lines.push(left === undefined ? t('shopClosed', { n: plan.supplies }) : left > 0 ? wait('left', (time) => t('shopBusy', { n: data.gives, time })) : t('shopReady'));
      if (!other && !(left > 0)) buttons.push(this.button(t(left === undefined ? 'shopOpen' : 'shopTake'), () => this.act(thing), { primary: true, off: left === undefined ? mine.supplies < plan.supplies : !mine.gold_left }));
      if (!other && left === 0 && !mine.gold_left) {
        lines.push(TEXT[state.lang].errors.city_cap);
        if (this.plans.chest) buttons.push(this.button(t('moreGold'), () => this.openBuild('vault'), { primary: true }));
      }
    } else if (plan.kind === 'farm') {
      lines.push(left > 0 ? wait('left', (time) => t('farmBusy', { n: data.gives, time })) : t('farmReady'));
      if (!other && !(left > 0)) buttons.push(this.button(t('farmTake'), () => this.act(thing), { primary: true, off: mine.supplies >= mine.store }));
    }
    if (!['shop', 'farm'].includes(plan.kind) || work > 0) lines.push(...this.facts(plan));
    if (data.bonus && !data.harm) lines.push(t('bonusNow', { n: data.bonus }));
    if (plan.room && !other) lines.push(t('goldRoom', { n: mine.gold_room }));
    if (plan.days && !other && !(work > 0)) {
      lines.push(mine.tax ? t('taxReady', { n: mine.tax }) : t('taxNone'), t('taxHere', { n: mine.tax_day, days: mine.tax_days }));
      buttons.push(this.button(t('shopTake'), () => this.act(thing), { primary: true, off: !mine.tax }));
    }
    if (!other) {
      if (kind === 'bridge' && !(work > 0)) buttons.push(this.button(t(this.isUp ? 'bridgeDown' : 'bridgeUp'), () => this.lift(), { primary: true }));
      if (!plan.fixed) buttons.push(this.button(t('move'), () => this.place(kind, thing)));
      if (!data.harm) buttons.push(this.button(t('sell'), () => this.sell(thing)));
    }
    return { pic: kind, title: this.what(kind), lines, buttons };
  },

  plotCard() {
    const { mine } = this;
    const { coins, diamonds, level } = this.here.plot;
    if (mine.free_plots) return { pic: 'sign', title: t('landBuy'), lines: [t('landFree', { n: mine.free_plots })], buttons: [this.button(t('itemUse'), () => this.buyLand(null), { primary: true })] };
    if (mine.level < level && !mine.all) return { pic: 'sign', title: t('land'), lines: [t('landLevel', { n: level })], buttons: [] };
    return { pic: 'sign', title: t('landBuy'), lines: [], buttons: [['coins', coins], ['diamonds', diamonds]].map(([currency, n]) => {
      const button = priceButton(currency, n, t('landBuy'));
      button.disabled = this.busy;
      button.addEventListener('click', () => { if (online.wallet[currency] < n) toast(t('not_enough')); else this.buyLand(currency); });
      return button;
    }) };
  },

  aboutCard(what) {
    const { mine } = this;
    const play = this.button(t('goPlay'), () => { showScreen('home'); menu.open('trivia'); }, { primary: true });
    if (what === 'energy') {
      const n = this.stock('energy');
      return { pic: 'energy', title: t('statEnergy') + ': ' + this.energy() + '/' + mine.energy_room, lines: [t('aboutEnergy'),
        () => { const next = mine.energy_in === null || this.energy() >= mine.energy_room ? 0 : 900 - ((performance.now() - mine.at) / 1000 + 900 - mine.energy_in) % 900; return next ? t('aboutEnergyIn', { time: this.time(next) }) : ''; }],
      buttons: [play, this.itemButton('energy', n)] };
    }
    if (what === 'supplies') return { pic: 'sack', title: t('statSupplies') + ': ' + mine.supplies, lines: [t('aboutSupplies', { n: mine.store })], buttons: [this.button(t('build'), () => this.openBuild('farm'), { primary: true }), this.itemButton('grain', this.stock('grain'))] };
    if (what === 'people') return { pic: 'people', title: t('statPeople') + ': ' + mine.people, lines: [t('aboutPeople', { n: mine.people, jobs: mine.jobs })], buttons: [this.button(t('build'), () => this.openBuild('home'), { primary: true })] };
    return { pic: 'coin', title: moneyText('coins', online.wallet.coins), lines: [t('aboutGold', { n: mine.gold_left, room: mine.gold_room })], buttons: [this.button(TEXT[state.lang].buildTabs.shop, () => this.openBuild('shop'), { primary: true }), this.plans.chest && this.button(TEXT[state.lang].buildTabs.vault, () => this.openBuild('vault'), { primary: true })] };
  },

  /** Usar un objeto de la tienda, o ir a comprarlo. */
  itemButton(kind, n) {
    const name = TEXT[state.lang].items[kind][0];
    return this.button(name, () => (n ? this.useItem(kind) : this.shop('supply')), { detail: n ? t('itemUse') + ' · ' + t('haveStock', { n }) : t('itemBuy') });
  },

  useItem(kind) {
    return this.run(async () => {
      this.apply(await online.call('city_item', { p_kind: kind }));
      if (this.panel && this.panel.about) this.panel = null;
      toast(TEXT[state.lang].itemDone[kind]);
      sound.success();
    });
  },

  upCard(level) {
    const news = Object.values(this.plans).filter((plan) => plan.level === level);
    return { pic: news[0] ? news[0].id : 'castle', title: t('levelUp', { n: level }), look: 'up', lines: [t('levelUpHelp', { n: 20 + 2 * level }), news.length && t('levelUpNew', { what: news.map(({ id }) => this.what(id)).join(', ') })],
      buttons: [this.button(t('ok'), () => this.close(), { primary: true })] };
  },

  rivalCard() {
    const { other, mine, here } = this;
    const { free, extra } = other.wars;
    const need = here.need - (this.shot && this.hasShot() ? 1 : 0);
    const closed = other.safe > 0 ? t('raidSafe', { time: this.time(other.safe) }) : other.tried ? t('raidTried') : !free && !extra ? t('raidWarsNone') : '';
    const lines = [other.friend && t(other.helps ? 'helpLeft' : 'helpNone', { n: other.helps }), closed || t('raidRule', { need }) + '. ' + t(other.bandit ? 'raidPrizeBot' : 'raidPrize'),
      !closed && here.defence > 0 && !other.bandit && t('raidDefence', { n: here.defence })];
    const buttons = [this.button(t('raid'), () => this.attack(), { primary: !other.friend || !other.helps, off: Boolean(closed), detail: closed ? '' : t('raidWars', { n: free + extra }) })];
    if (!closed && this.stock('catapult')) {
      const shot = this.button(t(this.shot ? 'shotOn' : 'shot'), () => { this.shot = !this.shot; this.draw(); }, { off: mine.shot, detail: mine.shot ? t('shotDone') : t('shotHelp', { stock: t('haveStock', { n: this.stock('catapult') }) }) });
      shot.setAttribute('aria-pressed', String(this.shot));
      buttons.push(shot);
    }
    buttons.push(this.button(t('backToMine'), () => this.toMine()));
    return { figure: this.figure(here.guardian || 'soldier'), title: this.guard(here.guardian), lines, buttons, look: 'rival' };
  },

  /* ---- Menú de construir ---- */
  openBuild(tab = this.tab) {
    this.cancelAll();
    this.tab = tab;
    this.drawer = true;
    this.draw();
    $('cityPlans').scrollLeft = 0;
  },

  drawDrawer() {
    const { mine } = this;
    const names = TEXT[state.lang].buildTabs;
    const side = (icon, name, onClick) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'is-land';
      button.append(this.pic(icon), name);
      button.addEventListener('click', () => { sound.click(); onClick(); });
      return button;
    };
    const land = side('sign', t('land'), () => this.openLand());
    if (mine.free_plots) land.append(Object.assign(document.createElement('span'), { className: 'badge', textContent: mine.free_plots }));
    $('cityTabs').replaceChildren(...Object.keys(names).filter((id) => id !== 'vault' || this.plans.chest).map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(this.tab === id));
      button.textContent = names[id];
      button.addEventListener('click', () => { sound.click(); this.tab = id; this.drawDrawer(); $('cityPlans').scrollLeft = 0; });
      return button;
    }), ...(mine.road_level ? [side('path', t('roadsTab'), () => this.openRoads())] : []), land);
    $('cityTabHelp').textContent = TEXT[state.lang].buildTabHelp[this.tab];
    const at = $('cityPlans').scrollLeft;
    $('cityPlans').replaceChildren(...Object.values(this.plans).filter(({ kind }) => kind === this.tab).map((plan) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      const why = this.can(plan);
      const isLocked = ['level', 'have', 'first'].includes(why);
      button.className = 'city-plan' + (isLocked ? ' is-locked' + (why === 'level' ? ' is-unknown' : '') : why ? ' is-short' : '');
      button.append(this.pic(plan.id), Object.assign(document.createElement('strong'), { textContent: this.what(plan.id) }));
      const facts = document.createElement('small');
      facts.append(...this.facts(plan, true).flatMap((text, i) => (i ? [document.createElement('br'), text] : [text])));
      button.append(facts);
      button.append(isLocked ? Object.assign(document.createElement('span'), { className: 'city-lock', textContent: why === 'have' ? t('planHave') : why === 'first' ? t('needFirst', { what: this.what(plan.needs) }) : t('needLevel', { n: plan.level }) }) : this.cost(...this.price(plan), plan.energy));
      button.addEventListener('click', () => { sound.unlock(); this.choose(plan); });
      item.append(button);
      return item;
    }));
    $('cityPlans').scrollLeft = at;
  },

  /* ---- Barra de vecinos ---- */
  drawSweep() {
    if ($('cityFoot').hidden || this.other) return;
    const { free, paid, shut } = this.ready();
    const n = free + paid + shut;
    $('cityCollect').disabled = !n || Boolean(this.sweeping);
    $('cityCollectBadge').hidden = !n;
    $('cityCollectBadge').textContent = n;
  },

  drawFoot() {
    if ($('cityFoot').hidden) return;
    const { list, other } = this;
    $('cityBuild').hidden = Boolean(other);
    $('cityCollect').hidden = Boolean(other);
    this.drawSweep();
    const key = JSON.stringify([state.lang, other && other.id, (list || []).map(({ id, helps, safe, tried, level }) => [id, helps, safe > 0, tried, level])]);
    if ($('cityFolk').dataset.key === key) return;
    $('cityFolk').dataset.key = key;
    $('cityFolk').replaceChildren(...(list || []).map((item) => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      if (other && other.id === item.id) button.setAttribute('aria-current', 'true');
      const face = document.createElement('span');
      face.className = 'avatar';
      if (item.bandit) setAvatar(face, '', artUrl('guard_' + (item.guardian || 'soldier')), ''); else setAvatar(face, item.name, item.avatar, item.frame);
      const canHelp = item.friend && item.helps > 0;
      const tag = document.createElement('em');
      tag.textContent = canHelp ? t('tagHelp') : item.safe > 0 ? t('tagPeace') : item.tried ? t('tagTried') : t('tagLevel', { n: item.level });
      tag.className = canHelp ? 'is-help' : item.safe > 0 || item.tried ? 'is-off' : '';
      button.append(face, Object.assign(document.createElement('strong'), { textContent: item.bandit ? TEXT[state.lang].banditsShort[item.bandit - 1] : item.name }), tag);
      button.setAttribute('aria-label', this.name(item) + ', ' + t('kingdomLevel', { n: item.level }) + '. ' + tag.textContent);
      button.addEventListener('click', () => { sound.unlock(); sound.click(); this.see(item.id); });
      row.append(button);
      return row;
    }));
    if (list && !list.length) $('cityFolk').append(Object.assign(document.createElement('li'), { textContent: t('folkNone') }));
  },

  /* ---- Castillo: nivel, impuestos, guardián, objetos y novedades ---- */
  openCity() {
    if (!this.mine) return;
    this.cancelAll();
    this.draw();
    this.drawCity();
    $('cityDialog').showModal();
    $('cityPage').scrollTop = 0;
    this.mine.read = true;
  },

  drawCity() {
    const { mine } = this;
    this.live = this.live || [];
    $('cityName').textContent = this.name(mine);
    $('cityFacts').textContent = [t('kingdomLevel', { n: mine.level }) + (mine.next ? ` (${mine.xp}/${mine.next})` : ''), t('statDefence') + ': ' + mine.defence].join(' · ');
    $('cityPeace').hidden = !(mine.safe > 0);
    $('cityPeace').textContent = t('kingdomSafe', { time: this.time(mine.safe) });
    const row = (art, title, detail, button) => {
      const item = document.createElement('li');
      item.append(art, this.lines(title, detail), ...(button ? [button] : []));
      return item;
    };
    const small = (...args) => { const button = this.button(...args); button.className = 'buy'; return button; };
    const { items } = TEXT[state.lang];
    const item = (kind, off, note) => {
      const n = this.stock(kind);
      const art = new Image();
      art.src = figureUrl(kind);
      art.alt = '';
      art.className = 'city-item';
      return row(art, items[kind][0], [items[kind][1], note || t('haveStock', { n })], small(t(n ? 'itemUse' : 'itemBuy'), () => (n ? this.useItem(kind) : ($('cityDialog').close(), this.shop('supply'))), { off: Boolean(n && off) }));
    };
    const next = Object.values(this.plans).filter(({ level }) => level > mine.level).sort((a, b) => a.level - b.level).slice(0, 3);
    const silver = mine.tax ? moneyText('silver', mine.tax) : t('taxNone');
    $('cityRows').replaceChildren(
      row(this.pic('silver'), t('tax'), [silver, t('taxHelp', { n: mine.tax_day || Math.round(mine.people / 2), days: mine.tax_days || 3 })], small(t('shopTake'), () => { $('cityDialog').close(); this.act(this.map ? this.map.things.find(({ id }) => id === 0) : { id: 0, kind: 'castle', data: {} }, mine.home); }, { off: !mine.tax })),
      row(this.figure(mine.guardian), t('castleGuard', { guard: this.guard(mine.guardian) }), this.rule(mine.guardian), small(t('changeGuard'), () => this.openGuards(mine.home))),
      row(this.pic('lands'), t('landsTitle'), t('landsOwned', { n: mine.lands.filter(({ plots }) => plots).length }), small(t('landsSee'), () => { $('cityDialog').close(); this.openLands(); })),
      item('truce', mine.safe > 0 || mine.truce > 0, mine.safe > 0 ? t('itemTruce') : mine.truce > 0 ? t('itemRest', { time: this.time(mine.truce) }) : ''),
      item('energy', this.energy() > 79, this.energy() > 79 ? t('itemFull') : ''), item('grain'));
    $('cityNextTitle').hidden = !next.length;
    $('cityNext').replaceChildren(...next.map((plan) => row(this.pic(plan.id), this.what(plan.id), [t('needLevel', { n: plan.level }), this.facts(plan)[0]])));
    this.drawNews(row, small);
  },

  drawNews(row, small) {
    const { news } = this.mine;
    $('cityNews').replaceChildren(...news.slice(0, 12).map((one) => {
      const name = this.who(one);
      const isWar = one.what === 'raid' || one.what === 'attack';
      const what = one.kind && this.what(one.kind);
      const title = isWar ? t('log' + (one.what === 'raid' ? 'Raid' : 'Attack') + (one.won ? 'Won' : 'Lost'), { name }) : t({ help: 'logHelp', fire: 'logFire', plague: 'logPlague' }[one.what], { name, what });
      const details = [this.ago(one.ago), isWar && this.landName(one.land || 1), isWar && one.gold > 0 && t('logGold', { n: (one.what === 'raid' ? '+' : '−') + one.gold }), isWar && one.burned > 0 && t('logBurned', { n: one.burned })].filter(Boolean).join(' · ');
      const isGood = one.what === 'help' || isWar && (one.what === 'raid') === one.won;
      const el = row(isWar ? this.pic('war') : this.pic(one.kind || 'castle'), title, details, one.what === 'attack' && one.open && small(t('revenge'), () => { $('cityDialog').close(); this.see(one.kingdom); }));
      el.className = (isGood ? 'good' : 'bad') + (one.new ? ' is-new' : '');
      return el;
    }));
    $('cityNoNews').hidden = Boolean(news.length);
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
    $('kingdomStats').textContent = data.news ? t('kingdomNews', { n: data.news }) : [t('kingdomLevel', { n: data.level }), data.harmed ? t('kingdomHarmed', { n: data.harmed }) : data.ready && t('kingdomReady', { n: data.ready })].filter(Boolean).join(' · ');
    $('kingdomOpen').classList.toggle('is-news', data.news > 0);
  },

  /* ---- Tutorial ---- */
  async tour() {
    const isOld = lessons.seen('kingdom') > 0; // ya conocía el reino de las aldeas
    lessons.learn('city');
    if ($('cityDialog').open) $('cityDialog').close();
    this.cancelAll();
    if (this.other) this.toMine(); else render();
    const gone = coach.begin(() => state.screen !== 'kingdom');
    if (this.map && this.map.stage.width) {
      this.map.home(true);
      const [[left], [right], [, top], [x, bottom]] = [this.map.page(15, 21), this.map.page(21, 15), this.map.page(11.8, 11.8), this.map.page(20, 20)];
      Object.assign($('citySpot').style, { left: left + 'px', width: right - left + 'px', top: Math.max(60, top) + 'px', height: Math.max(60, bottom - Math.max(60, top)) + 'px' });
    }
    const steps = [['tutCity1', null], ...(isOld ? [['tutCityMoved', '#citySpot']] : []), ['tutCity2', '#citySpot'], ['tutCity3', '#cityStats [data-stat="energy"]'], ['tutCity4', '#cityStats [data-stat="supplies"]'],
      ['tutCity5', '#cityBuild'], ['tutCityCollect', '#cityCollect'], ['tutCity6', '#cityFolk'], ['tutCityLands', '#cityLand'], ['tutCityMoat', '#cityBuild'], ['tutCityGold', '#cityBuild'], ['tutCityRoads', '#cityBuild'], ['tutCity7', null, { next: 'tutCityGo', last: true }]];
    for (const [key, target, options] of steps) {
      await coach.say(key, target, options);
      if (gone()) return;
    }
  },

  init() {
    const on = (id, handler) => $(id).addEventListener('click', () => { sound.unlock(); handler(); });
    on('kingdomOpen', () => this.open());
    on('cityTrial', () => this.openTrial());
    on('kingdomRetry', () => { this.failed = false; render(); if (this.trial) this.show(false); else this.load(); });
    on('kingdomHome', () => { if (this.back()) showScreen('home'); });
    on('cityId', () => this.openCity());
    on('cityBuild', () => { sound.click(); this.openBuild(); });
    on('cityCollect', () => this.collect());
    $('cityCollectArt').style.backgroundPosition = this.pic('coin').style.backgroundPosition;
    on('cityDrawerClose', () => { sound.click(); this.close(); });
    on('kingdomTour', () => this.tour());
    on('cityLand', () => { sound.click(); this.openLands(); });
    $('landDialog').addEventListener('close', () => { if (this.choosing && state.screen === 'kingdom') { this.choosing = false; showScreen('home'); } }); // sin tierra no hay castillo
    on('kingdomRename', () => this.openName());
    $('realmNameForm').addEventListener('submit', (event) => { event.preventDefault(); if (!$('realmNameFree').hidden) this.saveName(); });
    $('realmNameInput').addEventListener('input', ({ target }) => { // «Reino» ya lo pone el juego
      const short = target.value.replace(/^\s*((el|the)\s+)?(reino|kingdom)(\s+of)?\s+/i, '').slice(0, CONFIG.MAX_NAME);
      if (short !== target.value) target.value = short;
    });
    on('realmNameCancel', () => $('realmNameDialog').close());
    $('realmNameDialog').addEventListener('close', () => { if (state.screen === 'kingdom' && !this.mine.realm) showScreen('home'); }); // sin nombre no hay reino
    on('guardAlbum', () => { $('guardDialog').close(); if ($('cityDialog').open) $('cityDialog').close(); album.open(); });
    $('siegeDialog').addEventListener('close', () => { if (state.screen === 'kingdom') $('kingdomTitle').focus({ preventScroll: true }); });
  }
};
