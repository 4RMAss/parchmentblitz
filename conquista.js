/* =========================================================
   ParchmentBlitz · Conquista
   Un reino de 12 territorios para tres señores. Las reglas están en el
   servidor (supabase/schema.sql); aquí, el mapa y la partida. Las islas de
   la Campaña (campana.js) se juegan con este mismo mapa.
   ========================================================= */
const REALM_TEXT = {
  es: {
    conquest: 'Conquista',
    mix: 'De todo un poco',
    realmCard: 'Navega por 12 islas en la Campaña o pelea por el reino con otros',
    realmHow: [
      'Tres señores se reparten 12 territorios. Cada uno empieza con su castillo.',
      'En tu turno, toca un territorio vecino para atacarlo. Todos responden la misma pregunta.',
      'Si aciertas y el defensor falla, lo conquistas. Si aciertan los dos, gana el más rápido.',
      'A los castillos se los ataca con preguntas de número: gana quien más se acerque. Aguantan 3 derrotas.',
      'Gana quien tenga más territorios después de 15 turnos o el último castillo en pie.'
    ],
    realmPrize: 'Da puntos para el ranking, 1 de plata por acierto y 1 de oro cada 3. Quien gana suma 5 de oro y 3 de plata más.',
    realmFind: 'Buscar rivales',
    realmFindHelp: 'Si no llega nadie, juegan los guardias del reino.',
    realmRoom: 'Crear sala con amigos',
    realmTheme: 'Tema de las preguntas',
    realmSearching: 'Buscando rivales… {n}',
    realmRoomHelp: 'Caben 3 jugadores. Los guardias del reino ocupan los puestos libres.',
    realmReady: 'Toca «Empezar» cuando estén todos',
    realmGuards: ['Guardia Roja', 'Guardia Azul', 'Guardia Verde'],
    realmFree: 'Puesto libre',
    realmFriends: 'Amigos conectados',
    realmInviteOne: 'Invitar',
    realmInvited: 'Invitado',
    realmInvite: '¡{name} te invita a la conquista del reino! Tema: {category}.',
    realmInviteText: '🏰 {name} te reta a conquistar el reino en ParchmentBlitz. Tema: {category}. Código: {code}',
    realmTurnOf: 'Turno {n} de {total}',
    realmYou: 'Tú',
    realmStart: 'Defiendes {castle}. ¡Empieza la conquista!',
    realmMine: '¡Tu turno! Toca un territorio iluminado',
    realmMineWings: 'Con las alas puedes atacar cualquier territorio',
    realmMineFort: 'Toca el territorio tuyo que quieras reforzar',
    realmOther: '{name} elige a quién atacar…',
    realmAttack: '{name} ataca {land}',
    realmAttackYou: '¡{name} ataca {land}, que es tuyo!',
    realmMyAttack: 'Atacas {land}',
    realmSiegeTag: 'Asalto al castillo',
    realmClosest: 'Gana quien más se acerque',
    realmSend: 'Responder',
    realmWaiting: 'Respuesta enviada. Esperando a los demás…',
    realmHeld: 'El reloj está detenido un momento',
    realmLate: 'Se acabó el tiempo',
    realmOut: 'Tu castillo cayó. Puedes mirar el final o salir.',
    realmAnswer: 'Respuesta: {n}',
    realmNoAnswer: 'sin respuesta',
    realmEnd: {
      conquer: '{name} conquista {land}', conquerYou: '¡Conquistaste {land}!', lostYou: 'Perdiste {land}: lo conquista {name}',
      hold: '{rival} defiende {land}', holdYou: '¡Defendiste {land}!',
      fail: '{name} no pudo con {land}', failYou: 'No conquistaste {land}',
      breach: 'Cae la fortaleza de {land}, pero el territorio resiste',
      siege: '¡El castillo de {rival} pierde una torre!', siegeYou: '¡Tu castillo perdió una torre!',
      fall: '¡Cayó el castillo de {rival}! Todo lo suyo pasa a {name}', fallYou: 'Tu castillo cayó. Todo lo tuyo pasa a {name}'
    },
    realmWon: '¡El reino es tuyo!',
    realmLost: '{name} conquista el reino',
    realmLands: '{n} territorios',
    realmLand: '1 territorio',
    realmTowers: 'Castillo: {n} de 3 torres',
    realmAgain: 'Otra conquista',
    realmRematch: 'Revancha',
    realmLeave: 'Si sales ahora, un guardia ocupa tu puesto y no ganas nada. ¿Salir?',
    realmStay: 'Seguir jugando',
    realmQuit: 'Salir',
    realmPowers: { wings: 'Alas', topic: 'Estandarte', fort: 'Fortaleza', half: '50:50', spy: 'Catalejo' },
    realmChooseTheme: 'Elige el tema de tu ataque',
    realmThemeSet: 'Tema: {category}. Ahora toca un territorio.',
    realmThemeCastle: 'A los castillos se los ataca con números. El comodín no se gastó.',
    realmNoPower: 'No te queda «{power}». Lo venden en la tienda.',
    realmUsedPower: '«{power}» se usa una vez por partida',
    realmNotNow: '«{power}» se usa en tu turno',
    realmLevel: '«{power}» se abre en el nivel {n}',
    realmFortDone: '{land} tiene una fortaleza: aguanta un ataque más',
    levelShort: 'Nv. {n}',
    levelBuy: 'Desde el nivel {n}',
    levelOpens: 'Se abre «{power}»',
    level_low: 'Todavía no tienes el nivel que pide',
    lands: ['Cumbrealta', 'Bosque Umbrío', 'Costa Bruma', 'Rocaferro', 'Viñas Viejas', 'Puerto Ámbar', 'Torremar', 'Cabo Cuervo', 'Páramo Gris', 'Llano Dorado', 'Lago Sereno', 'Colina Real']
  },
  en: {
    conquest: 'Conquest',
    mix: 'A bit of everything',
    realmCard: 'Sail through 12 islands in the Campaign or fight others for the realm',
    realmHow: [
      'Three lords share 12 territories. Each one starts with a castle.',
      'On your turn, tap a neighbouring territory to attack it. Everyone answers the same question.',
      'If you are right and the defender is wrong, you conquer it. If you are both right, the fastest wins.',
      'Castles are attacked with number questions: the closest answer wins. They withstand 3 defeats.',
      'The lord with the most territories after 15 turns wins, or the last castle standing.'
    ],
    realmPrize: 'Earns ranking points, 1 silver per correct answer and 1 gold for every 3. The winner gets 5 more gold and 3 more silver.',
    realmFind: 'Find rivals',
    realmFindHelp: 'If nobody shows up, the guards of the realm play.',
    realmRoom: 'Create a room for friends',
    realmTheme: 'Question theme',
    realmSearching: 'Looking for rivals… {n}',
    realmRoomHelp: 'Room for 3 players. The guards of the realm take the empty seats.',
    realmReady: 'Tap “Start” when everyone is here',
    realmGuards: ['Red Guard', 'Blue Guard', 'Green Guard'],
    realmFree: 'Empty seat',
    realmFriends: 'Friends online',
    realmInviteOne: 'Invite',
    realmInvited: 'Invited',
    realmInvite: '{name} invites you to conquer the realm! Theme: {category}.',
    realmInviteText: '🏰 {name} challenges you to conquer the realm in ParchmentBlitz. Theme: {category}. Code: {code}',
    realmTurnOf: 'Turn {n} of {total}',
    realmYou: 'You',
    realmStart: 'You defend {castle}. The conquest begins!',
    realmMine: 'Your turn! Tap a glowing territory',
    realmMineWings: 'With the wings you can attack any territory',
    realmMineFort: 'Tap the territory of yours you want to fortify',
    realmOther: '{name} is choosing a target…',
    realmAttack: '{name} attacks {land}',
    realmAttackYou: '{name} attacks {land}, which is yours!',
    realmMyAttack: 'You attack {land}',
    realmSiegeTag: 'Castle siege',
    realmClosest: 'The closest answer wins',
    realmSend: 'Answer',
    realmWaiting: 'Answer sent. Waiting for the others…',
    realmHeld: 'The clock is stopped for a moment',
    realmLate: 'Time is up',
    realmOut: 'Your castle has fallen. You can watch the end or leave.',
    realmAnswer: 'Answer: {n}',
    realmNoAnswer: 'no answer',
    realmEnd: {
      conquer: '{name} conquers {land}', conquerYou: 'You conquered {land}!', lostYou: 'You lost {land}: {name} conquers it',
      hold: '{rival} defends {land}', holdYou: 'You defended {land}!',
      fail: '{name} could not take {land}', failYou: 'You did not conquer {land}',
      breach: 'The fortress of {land} falls, but the territory holds',
      siege: '{rival}’s castle loses a tower!', siegeYou: 'Your castle lost a tower!',
      fall: '{rival}’s castle has fallen! Everything goes to {name}', fallYou: 'Your castle has fallen. Everything goes to {name}'
    },
    realmWon: 'The realm is yours!',
    realmLost: '{name} conquers the realm',
    realmLands: '{n} territories',
    realmLand: '1 territory',
    realmTowers: 'Castle: {n} of 3 towers',
    realmAgain: 'Another conquest',
    realmRematch: 'Rematch',
    realmLeave: 'If you leave now, a guard takes your seat and you earn nothing. Leave?',
    realmStay: 'Keep playing',
    realmQuit: 'Leave',
    realmPowers: { wings: 'Wings', topic: 'Banner', fort: 'Fortress', half: '50:50', spy: 'Spyglass' },
    realmChooseTheme: 'Choose the theme of your attack',
    realmThemeSet: 'Theme: {category}. Now tap a territory.',
    realmThemeCastle: 'Castles are attacked with numbers. You did not spend the power-up.',
    realmNoPower: 'You have no “{power}” left. The shop sells it.',
    realmUsedPower: '“{power}” can be used once per game',
    realmNotNow: '“{power}” is used on your turn',
    realmLevel: '“{power}” opens at level {n}',
    realmFortDone: '{land} has a fortress: it withstands one more attack',
    levelShort: 'Lv. {n}',
    levelBuy: 'From level {n}',
    levelOpens: 'Opens “{power}”',
    level_low: 'You have not reached the level it needs yet',
    lands: ['Highcrown', 'Shadewood', 'Mistcoast', 'Ironrock', 'Oldvine', 'Amber Port', 'Seatower', 'Raven Cape', 'Greymoor', 'Goldplain', 'Stillmere', 'King’s Hill']
  }
};

/* ---------- El mapa ---------- */
const REALM_MAP = {
  castles: [3, 6, 0], // el de cada puesto
  coast: 'M729 515L717 519L705 519L698 530L685 535L675 541L666 549L654 553L646 563L633 567L623 576L610 573L596 573L589 561L577 554L563 554L550 553L545 554L540 553L536 551L532 548L527 549L522 550L518 547L513 545L508 550L501 551L494 548L487 546L481 545L475 550L469 553L464 557L451 550L437 546L436 530L425 519L411 514L399 507L385 511L371 511L359 517L346 521L332 519L319 516L306 511L293 515L280 514L267 512L267 505L263 499L262 492L259 486L252 484L245 483L242 476L235 472L229 471L222 470L216 467L210 463L203 462L196 461L190 463L183 463L175 460L167 459L158 457L154 450L147 444L142 438L137 432L135 424L128 421L122 415L115 411L112 403L109 396L104 390L99 383L92 380L95 375L97 369L97 363L94 358L96 353L101 349L104 345L103 339L101 335L100 331L97 329L94 326L91 323L86 323L86 318L82 315L78 314L76 311L73 308L71 305L69 301L65 299L63 296L60 293L58 287L60 280L64 274L64 268L66 261L68 255L66 249L67 242L69 235L72 229L69 221L73 214L77 208L85 207L91 203L97 199L102 194L108 190L111 183L116 178L123 182L131 183L139 183L145 177L144 173L145 170L145 166L146 163L146 159L149 156L149 153L150 149L155 138L167 134L177 129L186 124L198 121L204 110L213 102L225 103L235 99L245 93L254 87L262 79L273 78L282 70L292 66L303 63L309 63L313 59L315 54L319 51L324 49L329 45L334 48L339 47L344 46L350 47L355 47L359 50L363 54L369 55L372 59L376 62L380 62L385 62L389 60L393 61L395 57L399 55L400 50L405 48L418 46L431 42L435 27L447 20L461 17L472 26L484 33L498 30L508 36L518 44L532 44L542 53L553 46L566 50L579 51L591 48L595 54L601 59L608 58L615 59L620 63L627 64L634 66L637 72L640 76L644 78L649 80L653 81L658 79L662 77L666 77L671 77L673 72L677 70L682 69L687 69L691 69L695 70L700 71L704 70L714 73L722 79L728 89L739 91L750 93L758 100L767 104L775 111L786 112L797 110L808 110L819 111L824 121L833 127L840 136L850 142L853 146L853 151L854 155L858 158L858 163L859 167L858 172L857 177L862 176L867 175L872 175L876 177L881 179L885 180L891 180L894 185L897 188L901 191L904 195L906 199L911 199L916 202L919 205L922 209L923 215L923 221L925 227L925 233L922 238L917 243L917 249L917 255L920 260L924 265L929 269L929 275L930 281L932 287L938 290L943 294L935 294L928 299L921 301L915 306L912 315L913 323L907 329L900 334L902 340L906 346L903 353L906 361L911 366L913 373L918 377L922 383L920 391L915 397L913 404L912 412L907 418L906 425L905 433L901 440L894 443L891 451L883 453L877 458L869 460L862 462L854 463L847 465L841 466L836 467L831 470L825 470L820 470L814 471L809 473L803 472L800 477L794 479L788 479L783 481L777 484L771 486L765 484L760 481L756 486L751 489L751 495L746 499L740 501L737 506L733 510Z',
  // Centro, vecinos (los mismos que private.realm_near) y contorno
  lands: [
    { x: 506, y: 100, near: [1, 8, 9], d: 'M405 48L418 46L431 42L435 27L447 20L461 17L472 26L484 33L498 30L508 36L518 44L532 44L542 53L553 46L566 50L579 51L591 48L595 54L601 59L608 58L615 59L620 63L627 64L634 66L637 72L634 78L630 84L629 91L628 98L627 104L625 111L621 117L619 123L619 130L615 137L612 143L606 147L603 153L601 160L596 165L591 170L580 169L569 167L558 169L547 172L537 168L527 165L518 159L507 157L496 157L485 155L476 161L465 165L454 166L443 163L433 166L422 167L419 160L416 154L415 147L411 140L407 134L404 127L398 123L394 117L393 109L393 102L393 95L392 87L389 81L385 74L381 68L376 62L380 62L385 62L389 60L393 61L395 57L399 55L400 50Z' },
    { x: 297, y: 144, near: [0, 2, 9], d: 'M303 63L309 63L313 59L315 54L319 51L324 49L329 45L334 48L339 47L344 46L350 47L355 47L359 50L363 54L369 55L372 59L376 62L381 68L385 74L389 81L392 87L393 95L393 102L393 109L394 117L398 123L404 127L407 134L411 140L415 147L416 154L419 160L422 167L417 172L411 174L408 180L404 186L399 191L394 196L388 198L381 199L377 204L373 209L367 213L363 218L357 222L352 225L349 231L344 236L331 233L319 227L306 221L298 209L285 212L271 211L257 211L244 207L232 201L220 195L206 197L193 198L182 189L171 181L158 182L145 177L144 173L145 170L145 166L146 163L146 159L149 156L149 153L150 149L155 138L167 134L177 129L186 124L198 121L204 110L213 102L225 103L235 99L245 93L254 87L262 79L273 78L282 70L292 66Z' },
    { x: 189, y: 263, near: [1, 3, 10], d: 'M103 339L115 342L126 346L138 350L150 348L163 347L173 339L183 334L195 332L207 333L218 329L230 327L240 321L252 318L263 321L275 318L286 318L290 313L294 309L299 304L301 298L306 295L312 292L318 290L324 289L326 283L330 278L334 274L337 269L342 265L346 260L348 254L351 249L350 246L348 243L346 239L344 236L331 233L319 227L306 221L298 209L285 212L271 211L257 211L244 207L232 201L220 195L206 197L193 198L182 189L171 181L158 182L145 177L139 183L131 183L123 182L116 178L111 183L108 190L102 194L97 199L91 203L85 207L77 208L73 214L69 221L72 229L69 235L67 242L66 249L68 255L66 261L64 268L64 274L60 280L58 287L60 293L63 296L65 299L69 301L71 305L73 308L76 311L78 314L82 315L86 318L86 323L91 323L94 326L97 329L100 331L101 335Z' },
    { x: 213, y: 391, near: [2, 4, 10], d: 'M92 380L99 383L104 390L109 396L112 403L115 411L122 415L128 421L135 424L137 432L142 438L147 444L154 450L158 457L167 459L175 460L183 463L190 463L196 461L203 462L210 463L216 467L222 470L229 471L235 472L240 465L245 457L250 450L258 445L266 441L272 434L278 427L286 424L294 420L303 420L311 417L320 415L329 413L337 409L346 408L354 408L348 403L342 400L336 395L329 393L323 389L317 385L313 378L308 372L304 366L299 360L300 353L296 345L294 338L294 331L289 325L286 318L275 318L263 321L252 318L240 321L230 327L218 329L207 333L195 332L183 334L173 339L163 347L150 348L138 350L126 346L115 342L103 339L104 345L101 349L96 353L94 358L97 363L97 369L95 375Z' },
    { x: 389, y: 472, near: [3, 5, 10], d: 'M354 408L346 408L337 409L329 413L320 415L311 417L303 420L294 420L286 424L278 427L272 434L266 441L258 445L250 450L245 457L240 465L235 472L242 476L245 483L252 484L259 486L262 492L263 499L267 505L267 512L280 514L293 515L306 511L319 516L332 519L346 521L359 517L371 511L385 511L399 507L411 514L425 519L436 530L437 546L451 550L464 557L469 553L475 550L481 545L487 546L494 548L501 551L508 550L513 545L509 538L506 529L505 520L503 512L501 503L501 494L502 485L506 477L506 468L504 460L503 451L500 443L497 435L497 426L495 417L493 409L485 411L476 415L468 416L459 416L450 417L441 419L432 418L424 421L415 420L406 423L397 422L388 419L380 416L372 412L363 410Z' },
    { x: 610, y: 483, near: [4, 6, 11], d: 'M729 515L717 519L705 519L698 530L685 535L675 541L666 549L654 553L646 563L633 567L623 576L610 573L596 573L589 561L577 554L563 554L550 553L545 554L540 553L536 551L532 548L527 549L522 550L518 547L513 545L509 538L506 529L505 520L503 512L501 503L501 494L502 485L506 477L506 468L504 460L503 451L500 443L497 435L497 426L495 417L493 409L497 405L501 402L505 400L510 400L519 404L529 403L538 406L547 409L555 415L564 418L574 416L584 418L593 417L603 418L611 413L621 413L630 409L639 406L648 402L658 402L665 407L673 408L680 414L687 418L691 425L697 432L699 440L705 446L713 448L719 454L726 459L733 462L739 469L745 475L753 476L760 481L756 486L751 489L751 495L746 499L740 501L737 506L733 510Z' },
    { x: 802, y: 396, near: [5, 7, 11], d: 'M922 383L918 377L913 373L911 366L906 361L903 353L906 346L902 340L900 334L890 332L880 329L870 327L860 322L850 319L840 317L832 312L822 307L813 313L803 313L793 315L783 319L773 321L763 324L752 326L742 324L736 329L730 333L727 340L723 346L721 354L717 359L713 366L707 370L700 373L693 376L688 382L683 387L677 392L672 398L665 400L658 402L665 407L673 408L680 414L687 418L691 425L697 432L699 440L705 446L713 448L719 454L726 459L733 462L739 469L745 475L753 476L760 481L765 484L771 486L777 484L783 481L788 479L794 479L800 477L803 472L809 473L814 471L820 470L825 470L831 470L836 467L841 466L847 465L854 463L862 462L869 460L877 458L883 453L891 451L894 443L901 440L905 433L906 425L907 418L912 412L913 404L915 397L920 391Z' },
    { x: 808, y: 256, near: [6, 8, 11], d: 'M943 294L938 290L932 287L930 281L929 275L929 269L924 265L920 260L917 255L917 249L917 243L922 238L925 233L925 227L923 221L923 215L922 209L919 205L916 202L911 199L906 199L904 195L901 191L897 188L894 185L891 180L885 180L881 179L876 177L872 175L867 175L862 176L857 177L843 177L830 182L816 179L802 181L796 194L783 202L770 208L756 210L742 211L729 207L715 209L703 215L691 222L679 227L666 233L653 236L653 238L652 240L651 242L650 244L657 248L662 254L665 262L669 269L675 274L682 279L683 287L688 294L694 298L700 303L706 309L712 314L720 316L727 319L735 320L742 324L752 326L763 324L773 321L783 319L793 315L803 313L813 313L822 307L832 312L840 317L850 319L860 322L870 327L880 329L890 332L900 334L907 329L913 323L912 315L915 306L921 301L928 299L935 294Z' },
    { x: 712, y: 152, near: [0, 7, 9], d: 'M850 142L840 136L833 127L824 121L819 111L808 110L797 110L786 112L775 111L767 104L758 100L750 93L739 91L728 89L722 79L714 73L704 70L700 71L695 70L691 69L687 69L682 69L677 70L673 72L671 77L666 77L662 77L658 79L653 81L649 80L644 78L640 76L637 72L634 78L630 84L629 91L628 98L627 104L625 111L621 117L619 123L619 130L615 137L612 143L606 147L603 153L601 160L596 165L591 170L594 174L597 180L598 186L601 191L606 193L610 198L614 202L620 204L624 209L629 213L632 218L632 225L637 228L642 232L647 235L653 236L666 233L679 227L691 222L703 215L715 209L729 207L742 211L756 210L770 208L783 202L796 194L802 181L816 179L830 182L843 177L857 177L858 172L859 167L858 163L858 158L854 155L853 151L853 146Z' },
    { x: 498, y: 223, near: [0, 1, 8, 10, 11], d: 'M653 236L647 235L642 232L637 228L632 225L632 218L629 213L624 209L620 204L614 202L610 198L606 193L601 191L598 186L597 180L594 174L591 170L580 169L569 167L558 169L547 172L537 168L527 165L518 159L507 157L496 157L485 155L476 161L465 165L454 166L443 163L433 166L422 167L417 172L411 174L408 180L404 186L399 191L394 196L388 198L381 199L377 204L373 209L367 213L363 218L357 222L352 225L349 231L344 236L346 239L348 243L350 246L351 249L359 257L370 258L381 256L391 257L401 259L411 261L421 262L431 264L440 268L449 274L458 279L466 286L475 290L486 290L496 294L506 295L515 291L523 286L531 280L540 277L550 275L559 272L568 269L578 270L585 263L594 258L604 256L614 256L623 255L632 251L642 250L650 244L651 242L652 240L653 238Z' },
    { x: 407, y: 341, near: [2, 3, 4, 9, 11], d: 'M354 408L348 403L342 400L336 395L329 393L323 389L317 385L313 378L308 372L304 366L299 360L300 353L296 345L294 338L294 331L289 325L286 318L290 313L294 309L299 304L301 298L306 295L312 292L318 290L324 289L326 283L330 278L334 274L337 269L342 265L346 260L348 254L351 249L359 257L370 258L381 256L391 257L401 259L411 261L421 262L431 264L440 268L449 274L458 279L466 286L475 290L486 290L496 294L506 295L508 301L511 307L513 314L514 321L517 327L519 333L518 340L520 347L519 353L517 360L516 367L515 373L512 379L511 386L512 393L510 400L505 400L501 402L497 405L493 409L485 411L476 415L468 416L459 416L450 417L441 419L432 418L424 421L415 420L406 423L397 422L388 419L380 416L372 412L363 410Z' },
    { x: 611, y: 336, near: [5, 6, 7, 9, 10], d: 'M742 324L736 329L730 333L727 340L723 346L721 354L717 359L713 366L707 370L700 373L693 376L688 382L683 387L677 392L672 398L665 400L658 402L648 402L639 406L630 409L621 413L611 413L603 418L593 417L584 418L574 416L564 418L555 415L547 409L538 406L529 403L519 404L510 400L512 393L511 386L512 379L515 373L516 367L517 360L519 353L520 347L518 340L519 333L517 327L514 321L513 314L511 307L508 301L506 295L515 291L523 286L531 280L540 277L550 275L559 272L568 269L578 270L585 263L594 258L604 256L614 256L623 255L632 251L642 250L650 244L657 248L662 254L665 262L669 269L675 274L682 279L683 287L688 294L694 298L700 303L706 309L712 314L720 316L727 319L735 320Z' }
  ],

  /** Paisaje de cada territorio, con el mapa apaisado y de pie: dibujo, dónde se apoya (desde el centro) y ancho.
      Caben dentro de su tierra sin tapar el nombre, la bandera, la torre ni el castillo. */
  scenery: {
    wide: [
      [['monte', 84, 9, 37], ['monte', -84, 0, 35]],
      [['pinos', -48, 12, 42], ['pinos', 57, -30, 35], ['pinos', 75, 12, 26]],
      [['faro', -54, 12, 50], ['rocas', 93, 12, 44]],
      [['rocas', -81, -9, 28]],
      [['parras', -57, 12, 56], ['parras', 81, 12, 35]],
      [['muelle', -57, 12, 56], ['pinos', 78, 12, 35]],
      [['monte', 81, 9, 28], ['rocas', -81, 12, 30]],
      [['cuervos', -48, 12, 40], ['rocas', 57, -30, 42]],
      [['arbol', -48, 12, 42], ['rocas', 84, 12, 44]],
      [['molino', -48, 12, 40], ['trigo', 75, 12, 29]],
      [['lago', -60, 12, 63], ['pinos', 78, 12, 29]],
      [['colina', -54, 12, 49], ['trigo', 72, 12, 22]]
    ],
    tall: [
      [['monte', 3, 102, 43]],
      [['pinos', -15, -51, 48], ['pinos', -9, 96, 30], ['pinos', -42, 6, 26]],
      [['faro', 0, -51, 45], ['rocas', 0, 96, 44]],
      [['rocas', 0, 81, 24]],
      [['parras', 0, -51, 56], ['parras', 0, 96, 40]],
      [['muelle', 0, -51, 56], ['pinos', -3, 99, 35]],
      [['monte', 0, 93, 32], ['rocas', 36, 84, 27]],
      [['cuervos', 0, -51, 45], ['rocas', 0, 96, 42]],
      [['arbol', -15, -51, 31], ['rocas', 6, 96, 44]],
      [['molino', -3, -51, 35], ['trigo', -6, 105, 29], ['trigo', -39, 12, 22]],
      [['lago', 0, -51, 49], ['pinos', -45, 12, 34]],
      [['colina', 0, -51, 42], ['trigo', -45, 3, 36]]
    ]
  },
  boats: [[944, 96, 62], [52, 452, 46]],

  /** Emblema de cada señor: se distinguen también sin ver los colores. */
  emblems: ['M-3-9h6v6h6v6H3v6h-6V3h-6v-6h6z', 'M-9 2L0-7 9 2v6L0-1-9 8z', 'M0-10l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7z'],

  /** Castillo de cada señor según las torres que le quedan. */
  castle: (seat, hp) => mapUrl(hp > 0 && seat >= 0 ? `castillo_${seat}_${hp}` : 'ruinas'),
  /** Un dibujo apoyado en (x, y). */
  sprite: ([name, x, y, width, kind]) => `${kind ? `<ellipse class="spot" cx="${x}" cy="${y - width * 0.13}" rx="${width * 0.62}" ry="${width * 0.27}"/>` : ''}<image${kind ? ` data-spot="${kind}"` : ''} href="${kind && name.includes('/') ? name : mapUrl(name)}" x="${x - width / 2}" y="${y - width * 1.2}" width="${width}" height="${width * 1.2}" preserveAspectRatio="xMidYMax"/>`,
  /** El mapa de una partida: el de siempre o, en la Campaña, una isla hecha con parte de sus tierras (isleBoard, en campana.js). */
  boards: new Map(),
  board(isle) {
    if (!isle) return this;
    if (!this.boards.has(isle.id)) this.boards.set(isle.id, isleBoard(isle));
    return this.boards.get(isle.id);
  },
  box: [0, 0, 1000, 580],
  names: () => TEXT[state.lang].lands,
  /** viewBox de un tablero, apaisado o de pie. */
  view: ([x, y, width, height], tall) => (tall ? [580 - y - height, x, height, width] : [x, y, width, height]).join(' '),

  /** Se piden al entrar en el modo, para que nada parpadee cuando empieza la partida. */
  preload() {
    if (this.loaded) return;
    this.loaded = [0, 1, 2].flatMap((seat) => [3, 2, 1].map((hp) => this.castle(seat, hp)).concat(mapUrl('bandera_' + seat)))
      .concat([...new Set(this.scenery.wide.flat().map(([name]) => name)), 'ruinas', 'torre', 'espadas', 'barco', 'mar'].map(mapUrl))
      .map((src) => Object.assign(new Image(), { src }));
  },

  /* En vertical el mapa se dibuja de pie, con los nombres y castillos derechos */
  upright: 'translate(580 0) rotate(90)',
  place: ({ x, y }, tall) => (tall ? { x: 580 - y, y: x } : { x, y }),

  /** Mapa completo o, para las tarjetas, solo el reparto inicial. En una isla (board), las tierras que no tiene no se dibujan. */
  svg(owner, small, tall, board = this) {
    const names = small ? [] : board.names();
    const here = board.lands.map((_, i) => i).filter((i) => owner[i] !== -2);
    const clips = here.map((i) => `<clipPath id="land${small ? 's' : ''}${i}"><path d="${board.lands[i].d}"/></clipPath>`).join('');
    const id = small ? 's' : '';
    const cells = here.map((i) => { const { d } = board.lands[i]; return `<g class="land" data-land="${i}" data-seat="${owner[i]}">
      <path class="soil" d="${d}"/><path class="band" d="${d}" clip-path="url(#land${id}${i})"/><path class="shade" d="${d}"/></g>`; }).join('');
    const marks = here.map((i) => {
      const land = board.lands[i];
      const seat = owner[i];
      const { x, y } = this.place(land, tall);
      const lines = small ? [] : tall ? names[i].split(' ') : [names[i]];
      const isCastle = board.castles.includes(i);
      return `<g class="mark" data-mark="${i}" data-seat="${seat}" transform="translate(${x} ${y})">
        ${small ? '' : board.scenery[tall ? 'tall' : 'wide'][i].map(this.sprite).join('')}
        ${isCastle ? `<g${small ? ' transform="translate(0 8) scale(1.45)"' : ''}><image class="castle" href="${this.castle(seat, 3)}" x="-62" y="-82" width="124" height="116"/></g>`
          : `<g${small ? ' transform="scale(1.6)"' : ''}><image class="flag" href="${mapUrl('bandera_' + Math.max(seat, 0))}" x="-24" y="-46" width="52" height="62"/></g>`}
        <image class="fort" href="${mapUrl('torre')}" x="24" y="-24" width="29" height="40"/>
        ${lines.map((line, k) => `<text y="${(isCastle ? 56 : 36) + k * 22}">${line}</text>`).join('')}</g>`;
    }).join('');
    const boats = small ? '' : board.boats.map(([x, y, width]) => { const at = this.place({ x, y }, tall); return this.sprite(['barco', at.x, at.y, width]); }).join('');
    // El contorno de una isla es el de todas sus tierras juntas: va debajo, para que solo se vea por fuera
    const { coast, climate } = board;
    const outline = `<path class="outline${climate === undefined ? '' : ' under'}" d="${coast}"/>`;
    return `<defs>${clips}<clipPath id="coast${id}"><path d="${coast}"/></clipPath></defs>
      <g${tall ? ` transform="${this.upright}"` : ''}><path class="shore" d="${coast}"/><path class="shore near" d="${coast}"/><path class="shore sand" d="${coast}"/>${climate === undefined ? '' : outline}
      <image href="${mapUrl('tierra')}" width="1000" height="580" clip-path="url(#coast${id})"/>${climate ? `<path class="climate" data-climate="${climate}" d="${coast}"/>` : ''}${cells}${climate === undefined ? outline : ''}</g>
      <g class="boats">${boats}</g>${marks}`;
  }
};
const REALM_GUARDS = ['guard_knight', 'guard_viking', 'guard_archer']; // retrato de cada guardia, según su color: rojo, azul y verde
const REALM_START = [2, 2, 0, 0, 0, 1, 1, 1, 2, -1, -1, -1];

/* ---------- La partida ---------- */
const realm = {
  id: '',            // secreto de este jugador; '' si no está en ninguna
  s: null,           // última respuesta del servidor
  view: null,        // lo que se ve en el mapa: tras un ataque cambia un poco después
  timerId: 0,
  clockId: 0,
  busy: false,
  calls: 0,          // sube al enviar cada jugada y al recibir su respuesta
  lastOk: 0,
  startsAt: 0,
  endsAt: 0,
  settleAt: 0,       // cuándo pasar de la pregunta resuelta al mapa
  shownAt: 0,        // cuándo apareció la pregunta
  held: 0,           // con el reloj detenido por un comodín: lo que llevaba la pregunta…
  heldUntil: 0,      // … y hasta cuándo
  round: '',         // turno y fase ya anunciados
  armed: '',         // 'wings' o 'fort'
  theme: '',         // tema elegido para el próximo ataque
  picked: null,      // respuesta recién enviada
  value: 0,          // número elegido
  asked: {},         // amigos recién invitados: hasta cuándo se espera su respuesta
  moved: false,
  sending: false,
  nextTick: 0,

  get active() { return Boolean(this.id && this.s && this.s.phase !== 'lobby'); },
  get playing() { return this.active && this.s.phase !== 'finished'; },
  get mine() { return this.s.seats.find((p) => p.seat === this.s.me.seat); },
  /** En una sala con amigos, antes de empezar. */
  get waiting() { return Boolean(this.id && this.s && this.s.phase === 'lobby' && !this.s.open); },
  /** El bando de un puesto, que es el dueño de los territorios: en una isla, los aliados (3 y 4) van con el 0. Como private.side. */
  side: (seat) => (seat > 2 ? 0 : seat),
  get mySide() { return this.side(this.s.me.seat); },
  /** Los otros aliados, en una isla con amigos. */
  get crew() { return this.s.isle ? this.s.seats.filter((p) => !p.guard && p.seat !== this.s.me.seat) : []; },
  get myTurn() { return this.s.phase === 'choose' && this.s.attacker === this.s.me.seat && performance.now() >= this.startsAt; },

  /** El mapa en el que se juega. */
  get board() { return REALM_MAP.board(this.s && this.s.isle); },
  /** En la Campaña, el guardián que manda en un puesto. */
  lord(seat) { return this.s.isle && this.s.isle.lords[seat - 1]; },

  name(seat) {
    const player = this.s.seats.find((p) => p.seat === seat);
    return !player ? '' : player.name || (this.s.isle ? TEXT[state.lang].guardNames[this.lord(seat)] : TEXT[state.lang].realmGuards[seat]);
  },

  land(i) { return this.board.names()[i]; },

  /* ---- Entrar y salir ---- */
  async open() {
    if (!await readyName()) return;
    showScreen('realm');
    $('realmTitle').focus({ preventScroll: true });
    campaign.load();
    lessons.teach('realm', () => tutorial.startRealm(), () => state.screen !== 'realm');
  },

  async enter(call) {
    if (state.phase === 'loading') return;
    state.phase = 'loading';
    render();
    try {
      const { id } = await call();
      clearChallenge();
      this.begin(id);
    } catch (error) {
      if (error.message === 'room_unavailable') clearChallenge();
      toast(t(['rate_limit', 'room_unavailable'].includes(error.message) ? error.message : 'startError'));
    }
    state.phase = 'idle';
    render();
  },

  find() { return this.enter(() => online.call('start_realm', { p_category: 'mix', p_open: true })); },
  create() { return this.enter(() => online.call('start_realm', { p_category: $('realmCategory').value, p_open: false })); },
  join(code) { return this.enter(() => online.call('join_realm', { p_code: code })); },

  begin(id, data = null) {
    this.stop();
    this.id = id;
    this.lastOk = performance.now();
    store.set('room', 'realm:' + id);
    if (state.screen !== 'realm') showScreen('realm');
    if (data) this.apply(data);
    this.poll();
    social.poll(); // qué amigos están conectados, por si se les invita
  },

  /** Tras recargar la página: true si la partida seguía. */
  async resume(id) {
    const data = await online.call('realm_state', { p_id: id }, 2).catch(() => null);
    if (!data || data.phase === 'finished') return false;
    this.begin(id, data);
    return true;
  },

  stop() {
    clearTimeout(this.timerId);
    cancelAnimationFrame(this.frameId);
    if (this.id) {
      store.set('room', '');
      chat.receive('', null, false);
    }
    Object.assign(this, { id: '', s: null, view: null, round: '', armed: '', theme: '', picked: null, moved: false, sending: false, settleAt: 0, frameId: 0 });
    this.stage(false);
  },

  /** De vuelta a donde se empezó: el inicio o, desde una isla, el mapa de la Campaña. */
  exit() {
    const isle = this.s && this.s.isle;
    this.leave();
    if (isle) campaign.back(isle.id); else showScreen('home');
  },

  leave() {
    if (this.id) online.call('leave_realm', { p_id: this.id }).catch(() => {});
    this.stop();
    render();
    music.update();
  },

  /** Botón atrás. */
  back() {
    if (this.playing) this.askLeave();
    else this.exit();
  },

  askLeave() {
    if (!this.playing || this.mine.hp === 0) { this.exit(); return; }
    $('realmAskText').textContent = t(this.s.isle ? 'campLeave' : 'realmLeave');
    $('realmAsk').hidden = false;
    $('realmStay').focus({ preventScroll: true });
  },

  /* ---- Consultas ---- */
  async call(name, args) {
    const { id } = this;
    this.calls++;
    const data = await online.call(name, { p_id: id, ...args }, 1);
    this.calls++;
    if (this.id === id) { this.lastOk = performance.now(); this.apply(data); this.plan(); }
  },

  plan() {
    clearTimeout(this.timerId);
    if (!this.id) return;
    const now = performance.now();
    let wait = CONFIG.POLL_MS;
    for (const at of [this.startsAt, this.endsAt]) if (at > now) wait = Math.min(wait, at - now + 40);
    if (this.s && this.s.phase === 'finished') wait = this.s.open ? 0 : CONFIG.POLL_MS * 3;
    if (wait) this.timerId = setTimeout(() => this.poll(), Math.max(120, wait));
  },

  async poll() {
    if (!this.id) return;
    if (this.busy) return;
    clearTimeout(this.timerId);
    this.busy = true;
    const { id, calls } = this;
    try {
      const data = await online.call('realm_state', { p_id: id });
      if (this.id === id) {
        this.lastOk = performance.now();
        if (this.calls === calls) this.apply(data); // si no, es anterior a lo último que hizo el jugador
      }
    } catch (error) {
      if (this.id === id && (error.message === 'room_not_found' || performance.now() - this.lastOk > CONFIG.LOST_MS)) {
        this.stop();
        showScreen('home');
        toast(t(error.message === 'room_not_found' ? 'room_unavailable' : 'connectionLost'));
      }
    }
    this.busy = false;
    this.plan();
  },

  apply(s) {
    const old = this.s;
    const order = ({ turn, phase }) => turn * 10 + ['choose', 'question', 'reveal', 'finished'].indexOf(phase);
    if (old && s.phase !== 'lobby' && old.phase !== 'finished' && order(s) < order(old)) return; // respuesta atrasada
    const now = performance.now();
    this.s = s;
    this.startsAt = now + s.starts_in;
    this.endsAt = now + s.ends_in;
    chat.receive(this.id, s.chat, s.isle ? this.crew.length > 0 : s.seats.length > 1);
    if (s.phase === 'lobby') {
      if (s.isle && !campaign.data) campaign.load();
      this.view = null;
      this.round = '';
      this.stage(false);
      this.draw();
      return;
    }
    const round = s.turn + s.phase;
    const fresh = round !== this.round;
    this.round = round;
    if (fresh) {
      $('realmThemes').hidden = true;
      this.armed = '';
      if (s.phase !== 'reveal') this.settleAt = this.landAt = 0;
      if (s.phase === 'question') Object.assign(this, { picked: null, moved: false, shownAt: 0, held: 0, heldUntil: 0, theme: '' });
      if (s.phase === 'reveal') this.reveal(old);
      if (s.phase === 'finished') this.finish();
    }
    if (s.phase === 'question' && s.question && !this.shownAt) {
      this.shownAt = now - Math.max(0, -s.starts_in - 1500 - (s.me.frozen || 0)); // al volver a la partida, el tiempo que ya pasó
      this.nextTick = 3;
      this.fuse();
      this.value = Math.round((s.question.low + s.question.high) / 2) || 0;
      sound.click();
    }
    if (this.view === null || !this.settleAt && !this.landAt) this.settle();
    this.stage(true);
    if (fresh && s.turn === 1 && s.phase === 'choose' && s.starts_in > 1500) {
      const { id } = this;
      const note = t('realmStart', { castle: this.land(this.board.castles[this.mySide]) });
      starter.run(s.starts_in, s.isle ? campaign.ready(s.isle, note) : { icon: 'conquest', title: categoryName('conquest'), note }, () => this.id === id);
    }
    if (fresh && s.phase === 'choose' && old && s.me.mined > old.me.mined) { // le toca y tiene la mina
      this.say(t('campMined', { n: s.me.mined - old.me.mined }));
      sound.success();
    }
    // Si la respuesta no trae nada nuevo, la pantalla no se toca
    const news = JSON.stringify([{ ...s, starts_in: 0, ends_in: 0 }, now < this.startsAt, now < this.settleAt, this.shownAt > 0]);
    if (news !== this.news) { this.news = news; this.draw(); }
    if (fresh && s.phase === 'question' && s.starts_in > 500) this.horn();
  },

  horn() { [[196, 0, 0.22], [293.66, 0.2, 0.5]].forEach((note) => sound.note(note)); },

  /** La pregunta resuelta se queda un momento; después el mapa muestra el resultado. */
  reveal(old) {
    const { s } = this;
    const right = this.isHit(s.me.seat);
    if (s.ends_in < 1500 || !old || this.view === null) return;
    this.settleAt = performance.now() + s.ends_in - 1900;
    if (this.mine.hp > 0) sound[right ? 'success' : 'error']();
  },

  isHit(seat) {
    const { outcome, question, number } = this.s;
    const pick = outcome.picks.find((p) => p.seat === seat);
    if (!pick || pick.choice === null) return false;
    return number ? Math.abs(pick.choice - outcome.correct) <= (question.high - question.low) * 0.05 : pick.choice === outcome.correct;
  },

  /** De dónde sale el ataque (su territorio más cercano) y a dónde va. */
  route() {
    const { s, view, board } = this;
    const lands = board.lands.map((land) => REALM_MAP.place(land, this.tall));
    const to = lands[s.target];
    const from = this.side(s.attacker);
    const { port } = board;
    if (port >= 0 && view.owner[port] === from && !s.winged && !board.lands[s.target].near.some((i) => view.owner[i] === from)) return [lands[port], to]; // por mar
    return [lands.filter((_, i) => view.owner[i] === from).reduce((best, land) => (Math.hypot(land.x - to.x, land.y - to.y) < Math.hypot(best.x - to.x, best.y - to.y) ? land : best)), to];
  },

  /** El ataque, visto en el mapa: flechas o, contra torres y castillos, rocas. Da los milisegundos que tarda en llegar. */
  strike() {
    const { s, view } = this;
    const { kind } = s.outcome;
    if (!this.scene || kind === 'fail' || !view.owner.includes(this.side(s.attacker))) return 0;
    const isHeld = kind === 'hold';
    const isFort = view.forts.includes(s.target);
    const isSiege = isFort || (this.board.castles.includes(s.target) && kind !== 'conquer');
    const wait = this.scene.strike(...this.route(), { isSiege, isHeld, isFort });
    if (wait) sound.tone(isSiege ? 240 : 980, { type: 'sine', length: wait / 1000, volume: 0.07, slideTo: isSiege ? 90 : 420 });
    return wait;
  },

  settle() {
    const { s } = this;
    const { view } = this;
    const towers = (side) => { const lord = s.seats.find((p) => this.side(p.seat) === side); return lord ? lord.hp : 3; };
    this.view = { owner: s.owner, forts: s.forts, towers: [0, 1, 2].map(towers), scores: Object.fromEntries(s.seats.map(({ seat, score }) => [seat, score])) };
    if (!view || s.phase !== 'reveal' || this.settled === this.round) return;
    this.settled = this.round;
    const { kind } = s.outcome;
    if (kind === 'conquer') sound.tone(523.25, { length: 0.4, volume: 0.2 });
    if (kind === 'hold') sound.knock(1300, 0.7, 0.12);
    if (['siege', 'fall', 'breach'].includes(kind)) { sound.knock(160, 1, 0.35); sound.knock(90, 1, 0.5); }
    const spot = document.querySelector(`#realmMap [data-mark="${s.target}"]`);
    if (spot) {
      spot.classList.remove('is-hit');
      void spot.getBoundingClientRect(); // vuelve a empezar la animación
      spot.classList.add('is-hit');
    }
  },

  finish() {
    const won = this.s.places[0].seat === this.mySide;
    music.ending(won ? 'victoria' : 'derrota');
    if (won) celebrate(online.wallet && online.wallet.effect);
    if (this.s.loot) campaign.take(this.s.isle.id, this.s.loot);
    missions.dirty = true;
    online.loadShop().then(() => { if (state.screen === 'home') render(); }).catch(() => {});
  },

  /* ---- Jugar ---- */
  targets() {
    const { board } = this;
    const { owner } = this.view;
    const seat = this.mySide;
    if (!this.myTurn) return [];
    const near = (i) => board.lands[i].near;
    // Quien tiene el puerto de una isla llega a cualquier costa, menos a los castillos: como private.realm_targets
    const sails = (i) => board.port >= 0 && owner[board.port] === seat && (i < 9 || near(i).some((n) => owner[n] === -2)) && !this.siege(i);
    return board.lands.map((_, i) => i).filter((i) => owner[i] !== -2 && (this.armed === 'fort'
      ? owner[i] === seat && i !== board.castles[seat] && !this.view.forts.includes(i)
      : owner[i] !== seat && (this.armed === 'wings' || near(i).some((n) => owner[n] === seat) || sails(i))));
  },

  siege(target) { return this.board.castles.some((at, seat) => at === target && this.s.owner[at] === seat); },

  async tap(target) {
    if (this.sending || !this.targets().includes(target)) return;
    const { turn } = this.s;
    sound.unlock();
    sound.click();
    this.sending = true;
    try {
      if (this.armed === 'fort') {
        await this.call('realm_power', { p_turn: turn, p_kind: 'fort', p_at: target });
        this.spent('fort');
        this.say(t('realmFortDone', { land: this.land(target) }));
        this.armed = '';
      } else {
        const theme = this.theme || null;
        const isSiege = this.siege(target);
        await this.call('realm_attack', { p_turn: turn, p_target: target, p_winged: this.armed === 'wings', p_theme: theme });
        if (this.s.me.used.includes('wings') && this.s.winged) this.spent('wings');
        if (theme) { if (isSiege) this.say(t('realmThemeCastle')); else this.spent('topic'); }
      }
    } catch (error) { this.fail(error); }
    this.sending = false;
    this.draw();
  },

  spent(kind) {
    const { wallet } = online;
    if (wallet && !wallet.unlimited && wallet.powers[kind] > 0) wallet.powers[kind]--;
  },

  fail(error) {
    const kind = { no_powerups: 'realmNoPower', powerup_used: 'realmUsedPower' }[error.message];
    this.say(kind ? t(kind, { power: '' }).replace('«»', '').replace('“”', '') : t(error.message === 'level_low' ? 'level_low' : 'friendError'));
    this.poll();
  },

  /** Comodines: alas, tema y fortaleza, en tu turno; 50:50 y catalejo, en la pregunta. */
  async power(kind) {
    sound.unlock();
    const { s } = this;
    const { wallet, items } = online;
    const power = TEXT[state.lang].realmPowers[kind];
    const item = (items || []).find(({ id }) => id === kind);
    if (this.sending || !this.playing) return;
    if (this.armed === kind) { this.armed = ''; this.draw(); return; }
    if (s.me.used.includes(kind)) { this.say(t('realmUsedPower', { power })); return; }
    if (item && wallet && levelReached(wallet) < item.level) { this.say(t('realmLevel', { power, n: item.level })); return; }
    if (!wallet || !wallet.powers[kind]) { this.say(t('realmNoPower', { power })); return; }
    if (['wings', 'topic', 'fort'].includes(kind)) {
      if (!this.myTurn) { this.say(t('realmNotNow', { power })); return; }
      sound.click();
      if (kind === 'topic') { this.showThemes(); return; }
      this.armed = kind;
      this.draw();
      return;
    }
    if (!this.canAnswer()) return;
    sound.click();
    this.sending = true;
    this.hold(true);
    this.draw();
    try {
      await this.call('realm_power', { p_turn: s.turn, p_kind: kind });
      if (this.s.me.used.includes(kind)) this.spent(kind);
      if (this.s.me.spied) this.setValue(this.value);
    } catch (error) {
      if (this.s.turn === s.turn) this.hold(false);
      this.fail(error);
    }
    this.sending = false;
    this.draw();
  },

  showThemes() {
    const list = THEMES.concat('america', 'europe', 'asia', 'africa', myCountry || []);
    $('realmThemeList').replaceChildren(...list.map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      const icon = symbol(COUNTRIES[id] ? 'country' : id);
      icon.setAttribute('class', 'icon');
      button.append(icon, categoryName(id));
      button.addEventListener('click', () => {
        sound.click();
        this.theme = id;
        $('realmThemes').hidden = true;
        this.say(t('realmThemeSet', { category: categoryName(id) }));
        this.draw();
      });
      return button;
    }));
    $('realmThemes').hidden = false;
  },

  elapsed() { return Math.max(this.held, performance.now() - this.shownAt); },
  left() { return Math.max(0, this.s.limit - this.elapsed()); },

  /** El reloj se detiene al usar un comodín, como en los duelos: así lo que tarda en llegar no cuenta. isOn = false: no se pudo usar. */
  hold(isOn) {
    this.held = isOn ? this.elapsed() : 0;
    this.shownAt += CONFIG.FREEZE_SECONDS * (isOn ? 1000 : -1000);
    this.heldUntil = isOn ? performance.now() + CONFIG.FREEZE_SECONDS * 1000 : 0;
  },

  canAnswer() {
    const { s } = this;
    return s.phase === 'question' && Boolean(s.question) && this.shownAt > 0 && !s.me.answered && this.picked === null && this.mine.hp > 0 && this.left() > 0;
  },

  async answer(choice) {
    if (!this.canAnswer() || (!this.s.number && (this.s.me.removed || []).includes(choice))) return;
    const { turn } = this.s;
    const elapsed = Math.round(this.elapsed());
    this.picked = choice;
    sound.unlock();
    sound.click();
    this.draw();
    try {
      await this.call('realm_answer', { p_turn: turn, p_choice: choice, p_elapsed_ms: elapsed });
    } catch { this.poll(); }
  },

  setValue(value) {
    const { low, high } = this.s.question;
    const [from, to] = this.s.me.spied || [low, high];
    this.value = Math.max(from, Math.min(to, Math.round(value)));
    this.drawSlider();
  },

  slide(event) {
    if (!this.canAnswer()) return;
    const box = $('realmTrack').getBoundingClientRect();
    const part = (event.clientX - box.left) / box.width;
    const { low, high } = this.s.question;
    this.moved = true;
    this.setValue(low + Math.max(0, Math.min(1, part)) * (high - low));
  },

  /* ---- Pantalla ---- */
  stage(isOn) {
    const el = $('realmStage');
    if (el.hidden === !isOn) return;
    el.hidden = !isOn;
    document.body.classList.toggle('in-realm', isOn);
    $('realmAsk').hidden = $('realmThemes').hidden = $('realmSay').hidden = true;
    clearInterval(this.clockId);
    if (!isOn) return;
    this.drawn = this.news = '';
    this.settled = '';
    this.fit();
    this.clockId = setInterval(() => this.tick(), 50);
    music.update();
  },

  /** Todo se mide en em. En vertical, el mapa se pone de pie; en una ventana casi cuadrada queda centrado. */
  fit() {
    const el = $('realmStage');
    const wide = stage.width;
    const tall = stage.height > wide * 1.15;
    const { board } = this;
    const view = REALM_MAP.view((!tall && board.wide) || board.box, tall);
    if (tall !== this.tall || view !== this.framed) {
      this.tall = tall;
      this.framed = view;
      el.classList.toggle('tall', tall);
      ['realmMap', 'realmGlow', 'realmMarch'].forEach((id) => $(id).setAttribute('viewBox', view));
      this.drawn = '';
      if (this.s && this.view) this.drawMap();
    }
    const high = tall ? stage.height : Math.min(stage.height, Math.round(wide * 0.72));
    el.style.width = wide + 'px';
    el.style.height = high + 'px';
    el.style.top = Math.round((stage.height - high) / 2) + 'px';
    el.style.fontSize = Math.max(10.5, Math.min(24, high / (tall ? 46 : 25), wide / (tall ? 26 : 43))).toFixed(2) + 'px';
  },

  say(text) {
    clearTimeout(this.sayId);
    $('realmSay').textContent = text;
    $('realmSay').hidden = false;
    this.sayId = setTimeout(() => { $('realmSay').hidden = true; }, 2600);
  },

  /** Los cambios que dependen solo del reloj. No toca la página si no hay nada nuevo que mostrar: así va fluido en cualquier teléfono. */
  tick() {
    const { s } = this;
    if (!s || s.phase === 'lobby') return;
    const now = performance.now();
    if (this.settleAt && now >= this.settleAt) { // se quita la pregunta y vuela el ataque; al caer, cambia el mapa
      this.settleAt = 0;
      const wait = this.strike();
      this.landAt = wait && now + wait;
      if (!wait) this.settle();
      this.draw();
    }
    if (this.landAt && now >= this.landAt) { this.landAt = 0; this.settle(); this.draw(); }
    if (s.phase === 'choose') {
      const turn = this.myTurn;
      if (turn !== this.wasTurn) {
        this.wasTurn = turn;
        if (turn) { sound.tone(659.25, { length: 0.3, volume: 0.2 }); sound.tone(880, { delay: 0.12, length: 0.4, volume: 0.2 }); }
        this.draw();
      }
      this.count(turn ? Math.max(0, Math.ceil((this.endsAt - now) / 1000)) : '');
      return;
    }
    this.wasTurn = false;
    this.count('');
    if (s.phase !== 'question' || !this.shownAt) return;
    const isHeld = now < this.heldUntil;
    if (isHeld !== this.wasHeld) { this.wasHeld = isHeld; this.draw(); }
    const left = this.left();
    if (left > 0 && left / 1000 <= this.nextTick && this.canAnswer()) { this.nextTick = Math.ceil(left / 500 - 1) / 2; sound.tick(this.nextTick % 1 === 0); }
    if (left > 0 && left < 250 && s.number && this.moved && this.canAnswer()) this.answer(this.value); // lo que estaba marcado cuenta
    if (left === 0 && this.lateTurn !== s.turn) { this.lateTurn = s.turn; this.draw(); }
  },

  count(text) {
    if (this.counted !== text) $('realmCount').textContent = this.counted = text;
  },

  /** La barra de tiempo se anima sola, sin que el programa la dibuje. */
  fuse() {
    const { limit } = this.s;
    const past = -Math.round(this.elapsed()) + 'ms';
    $('realmTime').innerHTML = `<i style="animation-duration: ${limit}ms, 1ms; animation-delay: ${past}, ${limit - 3000 - Math.round(this.elapsed())}ms"></i>`;
  },

  draw() {
    if (state.screen !== 'realm') return;
    $('realmMenu').hidden = Boolean(this.id);
    $('realmWait').hidden = !this.id;
    if (!this.id) { this.drawMenu(); return; }
    if (!this.active) { this.drawWait(); return; }
    this.drawMap();
    this.drawSeats();
    this.drawSide();
    this.drawPanel();
    this.drawEnd();
  },

  /** Mapa de la presentación para el tutorial: quién tiene cada territorio y, si hay que tocar uno, cuál. null: el de siempre. */
  show(owner, target = -1) {
    const map = $('realmPreview');
    map.innerHTML = REALM_MAP.svg(owner || REALM_START, true) + (target < 0 ? '' : `<g class="glow"><path d="${REALM_MAP.lands[target].d}"/></g>`);
    map.dataset.target = target;
  },

  drawMenu() {
    const isLoading = state.phase === 'loading';
    if (!$('realmPreview').firstChild) this.show(null);
    campaign.drawCard();
    REALM_MAP.preload();
    $('realmHow').replaceChildren(...TEXT[state.lang].realmHow.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    $('realmFind').disabled = $('realmRoom').disabled = isLoading;
    if (!$('realmCategory').options.length) {
      $('realmCategory').append(...['mix', ...THEMES, 'america', 'europe', 'asia', 'africa', ...Object.keys(COUNTRIES)].map(categoryOption));
    }
    [...$('realmCategory').options].forEach((option) => { option.textContent = categoryName(option.value); });
  },

  drawWait() {
    const { s } = this;
    const seats = s ? s.seats : [];
    const isle = s && s.isle;
    $('realmWaitCat').textContent = !s ? '' : isle ? t('campIsle', { n: isle.id }) + ' · ' + campaign.name(isle.id) : categoryName(s.category);
    refill($('realmWaitSeats'), (isle ? [0, 3, 4] : [0, 1, 2]).map((seat) => {
      const player = seats.find((p) => p.seat === seat);
      const row = document.createElement('li');
      row.dataset.seat = this.side(seat);
      row.classList.toggle('free', !player);
      if (!player) { row.textContent = t('realmFree'); return row; }
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.textContent = player.name;
      const note = [player.host && !s.open && t('host'), player.away && t('away')].filter(Boolean).join(' · ');
      if (note) name.append(Object.assign(document.createElement('small'), { textContent: note }));
      row.append(setAvatar(avatar, player.name, player.avatar, player.frame), name, friendButton(player.contact, player.name));
      return row;
    }));
    const isHost = Boolean(s && this.mineIn(seats).host);
    const isRoom = Boolean(s && !s.open);
    const host = seats.find((p) => p.host);
    const invited = s && seats.length === 1 && s.invited;
    $('realmStatus').textContent = !s ? t('preparing') : invited ? t(invited.declined ? 'raceDeclined' : 'waitFriend', { name: invited.name }) : s.open ? t('realmSearching', { n: Math.max(0, Math.ceil(s.ends_in / 1000)) })
      : isHost ? t('realmReady') : t('teamWaitHost', { name: host ? host.name : '' });
    $('realmWaitHelp').textContent = t(isle ? 'campRoomHelp' : isRoom ? 'realmRoomHelp' : 'realmFindHelp');
    $('realmGo').hidden = !isRoom || !isHost;
    $('realmShare').hidden = !isRoom;
    this.drawFriends(isRoom ? seats : null);
    if (!isRoom) return;
    $('realmCode').textContent = s.code;
    const link = roomLink(s.code);
    $('realmField').value = link;
    $('realmField').hidden = !state.copyFallback;
    $('realmWhats').href = 'https://wa.me/?text='
      + encodeURIComponent(t(isle ? 'campInviteText' : 'realmInviteText', { name: this.mineIn(seats).name, isle: isle && campaign.name(isle.id), category: categoryName(s.category), code: s.code }) + '\n' + link);
  },

  /** Los amigos conectados que no están en la sala, para invitarlos con un toque. */
  drawFriends(seats) {
    const free = seats && seats.length < 3 && online.friends ? online.friends.friends.filter((f) => f.status === 'online' && !seats.some((p) => p.contact === f.code)) : [];
    $('realmFriends').hidden = !free.length;
    refill($('realmFriendList'), free.slice(0, 6).map((friend) => {
      const asked = performance.now() < (this.asked[friend.code] || 0);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-small';
      button.disabled = asked;
      const avatar = Object.assign(document.createElement('span'), { className: 'avatar' });
      avatar.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.append(friend.name, Object.assign(document.createElement('small'), { textContent: t(asked ? 'realmInvited' : 'realmInviteOne') }));
      button.append(setAvatar(avatar, friend.name, friend.avatar, friend.frame), name);
      button.addEventListener('click', () => this.invite(friend));
      return button;
    }));
  },

  async invite({ code, name }) {
    const { id } = this;
    sound.unlock();
    sound.click();
    this.asked[code] = performance.now() + 15000; // después se le puede volver a invitar
    setTimeout(() => { if (this.waiting) this.draw(); }, 15100);
    this.draw();
    try { await online.call('invite_realm', { p_id: id, p_code: code }, 1); } catch (error) {
      delete this.asked[code];
      toast(t(error.message === 'friend_offline' ? 'friend_offline' : 'friendError', { name }));
      social.poll();
    }
    if (this.id === id) this.poll();
  },

  mineIn(seats) { return seats.find((p) => p.seat === this.s.me.seat) || {}; },

  drawMap() {
    const { s, view, board } = this;
    const map = $('realmMap');
    if (this.drawn !== state.lang) {
      this.drawn = state.lang;
      map.innerHTML = REALM_MAP.svg(view.owner, false, this.tall, board);
      $('realmGlow').dataset.for = '';
    }
    const targets = this.targets();
    map.classList.toggle('choosing', targets.length > 0);
    board.lands.forEach((land, i) => {
      const cell = map.querySelector(`[data-land="${i}"]`);
      const mark = map.querySelector(`[data-mark="${i}"]`);
      if (!cell) return; // no está en la isla
      cell.dataset.seat = mark.dataset.seat = view.owner[i];
      mark.classList.toggle('has-fort', view.forts.includes(i));
      const can = targets.includes(i);
      cell.classList.toggle('can', can);
      if (can) {
        cell.setAttribute('role', 'button');
        cell.setAttribute('tabindex', '0');
        cell.setAttribute('aria-label', this.land(i));
      } else ['role', 'tabindex', 'aria-label'].forEach((name) => cell.removeAttribute(name));
      const seat = board.castles.indexOf(i);
      const image = mark.querySelector('.castle, .flag');
      const href = seat >= 0 ? REALM_MAP.castle(view.owner[i], view.towers[seat]) : view.owner[i] >= 0 ? mapUrl('bandera_' + view.owner[i]) : '';
      if (href && image.getAttribute('href') !== href) image.setAttribute('href', href);
    });
    const shown = targets.join();
    const glow = $('realmGlow');
    if (glow.dataset.for !== shown) {
      glow.dataset.for = shown;
      glow.innerHTML = `<g${this.tall ? ` transform="${REALM_MAP.upright}"` : ''}>${targets.map((i) => `<path d="${board.lands[i].d}"/>`).join('')}</g>`;
    }

    this.setScene();

    // La marcha del atacante, desde su territorio más cercano
    const march = s.phase === 'question' && !this.shownAt;
    const path = $('realmMarch').querySelector('.march');
    $('realmMarch').toggleAttribute('hidden', !march);
    if (march) {
      const [from, to] = this.route();
      const [mx, my] = [(from.x + to.x) / 2 - (to.y - from.y) * 0.18, (from.y + to.y) / 2 + (to.x - from.x) * 0.18];
      path.setAttribute('d', `M${from.x} ${from.y}Q${mx.toFixed()} ${my.toFixed()} ${to.x} ${to.y}`);
      path.dataset.seat = this.side(s.attacker);
      $('realmMarch').querySelector('.swords').setAttribute('transform', `translate(${to.x} ${to.y - 6})`);
    }

    // Cartel de arriba
    const isMe = s.attacker === s.me.seat;
    const { settleAt } = this;
    let text = ''; // con la pregunta a la vista, lo dice ella
    if (s.phase === 'choose') {
      text = s.turn === 1 && performance.now() < this.startsAt ? t('realmStart', { castle: this.land(board.castles[this.mySide]) })
        : isMe ? t(this.armed === 'wings' ? 'realmMineWings' : this.armed === 'fort' ? 'realmMineFort' : 'realmMine') : t('realmOther', { name: this.name(s.attacker) });
    } else if (s.phase === 'question' && !this.shownAt || this.landAt) text = this.attackText();
    else if (s.phase === 'reveal' && !settleAt) text = this.outcomeText();
    $('realmBanner').textContent = text;
    $('realmBanner').hidden = !text;
    $('realmBanner').classList.toggle('mine', this.myTurn);
  },

  attackText() {
    const { s } = this;
    const land = this.land(s.target);
    return s.attacker === s.me.seat ? t('realmMyAttack', { land }) : t(s.owner[s.target] === this.mySide ? 'realmAttackYou' : 'realmAttack', { name: this.name(s.attacker), land });
  },

  outcomeText() {
    const { s } = this;
    const { kind, defender } = s.outcome;
    const texts = TEXT[state.lang].realmEnd;
    const isMe = s.attacker === s.me.seat;
    const hurt = defender === this.mySide;
    const key = { conquer: isMe ? 'conquerYou' : hurt ? 'lostYou' : 'conquer', hold: hurt ? 'holdYou' : isMe ? 'failYou' : 'hold', fail: isMe ? 'failYou' : 'fail',
      siege: hurt ? 'siegeYou' : 'siege', fall: hurt ? 'fallYou' : 'fall', breach: 'breach' }[kind];
    return texts[key].replace('{land}', this.land(s.target)).replace('{name}', this.name(s.attacker)).replace('{rival}', defender === null ? '' : this.name(defender));
  },

  /** Lo que se mueve sobre el mapa: ver efectos.js. */
  setScene() {
    const { view, tall, board } = this;
    const place = (i) => REALM_MAP.place(board.lands[i], tall);
    const chimneys = [];
    const fires = [];
    board.castles.forEach((i, seat) => { // los castillos heridos arden
      const { x, y } = place(i);
      const hp = view.towers[seat];
      if (hp < 3) chimneys.push({ x: x - 36, y: y - 26, size: 17, soot: true });
      if (hp < 2) chimneys.push({ x: x + 34, y: y - 26, size: 17, soot: true });
      if (hp === 2 || hp === 1) fires.push({ x: x - 36, y: y - 14, size: 26 });
      if (hp === 1) fires.push({ x: x + 34, y: y - 12, size: 30, turn: 1 });
    });
    if (!this.scene) this.scene = new EffectScene($('realmMap'), () => !$('realmStage').hidden, () => $('realmPanel').hidden && !document.querySelector('dialog[open]'));
    this.scene.set({
      coasts: [{ d: board.coast, move: tall ? [0, 1, -1, 0, 580, 0] : null }],
      boats: board.boats.map(([x, y, width]) => { const at = REALM_MAP.place({ x, y }, tall); return [at.x, at.y, width]; }),
      flags: view.owner.flatMap((seat, id) => (seat < 0 || board.castles.includes(id) ? [] : [{ id, seat, ...place(id) }])),
      chimneys, fires
    });
  },

  drawSeats() {
    const { s, view } = this;
    document.querySelector('.realm-seat[data-seat="2"]').hidden = !s.seats.some((p) => p.seat === 2);
    if (s.isle) $('realmStage').dataset.sea = campaign.sea(s.isle.id); else delete $('realmStage').dataset.sea;
    document.querySelector('.realm-seat[data-seat="0"]').classList.toggle('at-top', this.board.corner === 'tl');
    const { crew } = this;
    s.seats.filter((player) => !crew.includes(player)).forEach((player) => {
      const side = this.side(player.seat);
      const plate = document.querySelector(`.realm-seat[data-seat="${side}"]`);
      const hp = view.towers[side];
      const lands = view.owner.filter((seat) => seat === side).length;
      plate.classList.toggle('is-turn', s.phase === 'choose' && s.attacker === player.seat);
      plate.classList.toggle('is-out', hp === 0);
      plate.classList.toggle('is-me', player.seat === s.me.seat);
      plate.classList.toggle('is-away', player.away);
      plate.classList.toggle('is-done', s.phase === 'question' && player.answered);
      setAvatar(plate.querySelector('.avatar'), this.name(player.seat), player.guard ? (s.isle ? artUrl('guard_' + this.lord(player.seat)) : REALM_GUARDS[player.seat]) : player.avatar, player.frame);
      plate.querySelector('strong').textContent = player.seat === s.me.seat ? t('realmYou') : this.name(player.seat);
      plate.querySelector('.towers').setAttribute('aria-label', t('realmTowers', { n: hp }));
      [...plate.querySelectorAll('.towers i')].forEach((el, i) => el.classList.toggle('gone', i >= hp));
      plate.querySelector('.lands').textContent = lands;
      plate.querySelector('.lands').setAttribute('aria-label', t(lands === 1 ? 'realmLand' : 'realmLands', { n: lands }));
      plate.querySelector('.score').textContent = view.scores[player.seat] || 0;
    });
    // Los aliados van en tu mismo cuadro
    $('realmCrew').hidden = !crew.length;
    refill($('realmCrew'), crew.map((player) => {
      const mate = document.createElement('li');
      const avatar = Object.assign(document.createElement('span'), { className: 'avatar' });
      mate.classList.toggle('is-turn', s.phase === 'choose' && s.attacker === player.seat);
      mate.classList.toggle('is-done', s.phase === 'question' && player.answered);
      mate.classList.toggle('is-away', player.away);
      mate.append(setAvatar(avatar, this.name(player.seat), player.avatar, player.frame), Object.assign(document.createElement('b'), { textContent: this.name(player.seat) }));
      return mate;
    }));
  },

  drawSide() {
    const { s } = this;
    const { wallet, items } = online;
    $('realmTurn').textContent = t('realmTurnOf', { n: s.turn, total: s.turns });
    document.querySelectorAll('[data-realm-power]').forEach((button) => {
      const kind = button.dataset.realmPower;
      const item = (items || []).find(({ id }) => id === kind);
      const locked = item && wallet && levelReached(wallet) < item.level;
      const used = s.me.used.includes(kind);
      const inTurn = ['wings', 'topic', 'fort'].includes(kind);
      const count = button.querySelector('small');
      count.textContent = used ? '✓' : locked ? t('levelShort', { n: item.level }) : wallet ? '×' + (wallet.unlimited ? '∞' : wallet.powers[kind]) : '';
      button.setAttribute('aria-label', [...TEXT[state.lang].items[kind], count.textContent].filter(Boolean).join('. '));
      button.classList.toggle('is-locked', Boolean(locked));
      button.classList.toggle('is-off', used || locked || !wallet || !wallet.powers[kind] || (inTurn ? !this.myTurn : !this.canAnswer()));
      button.classList.toggle('is-on', this.armed === kind || (kind === 'topic' && Boolean(this.theme) && this.myTurn));
      if (!inTurn) button.hidden = (kind === 'spy') !== s.number;
    });
  },

  drawPanel() {
    const { s } = this;
    const revealing = s.phase === 'reveal' && this.settleAt > 0;
    const isOpen = Boolean(s.question) && ((s.phase === 'question' && this.shownAt > 0) || revealing);
    $('realmPanel').hidden = !isOpen;
    if (!isOpen) return;
    const text = said(s.question);
    $('realmPanelHead').textContent = this.attackText();
    $('realmPanelHead').dataset.seat = this.side(s.attacker);
    $('realmPanelTheme').textContent = s.number ? t('realmSiegeTag') : categoryName(s.theme);
    $('realmQuestion').textContent = text.q;
    const isHeld = !revealing && performance.now() < this.heldUntil;
    $('realmTime').classList.toggle('stopped', revealing);
    $('realmTime').classList.toggle('held', isHeld);
    $('realmOptions').hidden = s.number;
    $('realmNumber').hidden = !s.number;
    if (s.number) this.drawNumber(revealing); else this.drawOptions(text.options, revealing);
    document.querySelectorAll('#realmPanel [data-realm-power]').forEach((button) => { if (revealing || this.mine.hp === 0) button.hidden = true; });
    const answered = s.me.answered || this.picked !== null;
    $('realmNote').textContent = revealing ? this.outcomeText() : this.mine.hp === 0 ? t('realmOut') : answered ? t('realmWaiting') : isHeld ? t('realmHeld') : this.left() === 0 ? t('realmLate') : s.number ? t('realmClosest') : '';
    $('realmNote').classList.toggle('strong', revealing);
  },

  /** Quiénes eligieron una respuesta, con su emblema y su tiempo. */
  pickers(picks, short) {
    return picks.map(({ seat, ms, choice }) => {
      const chip = document.createElement('span');
      chip.className = 'picker';
      chip.dataset.seat = this.side(seat);
      const name = document.createElement('b');
      name.textContent = seat === this.s.me.seat ? t('realmYou') : this.name(seat);
      if (short && seat !== this.s.me.seat) { // de los aliados, su retrato; de los rivales, su emblema
        const mate = this.crew.find((p) => p.seat === seat);
        name.className = 'sr-only';
        if (mate) chip.append(setAvatar(Object.assign(document.createElement('span'), { className: 'avatar' }), mate.name || '', mate.avatar));
        else chip.insertAdjacentHTML('beforeend', `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${REALM_MAP.emblems[seat]}"/></svg>`);
      }
      chip.append(name, choice === null ? t('realmNoAnswer') : (this.s.number ? choice + ' · ' : '') + (ms / 1000).toLocaleString(state.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s');
      return chip;
    });
  },

  drawOptions(options, revealing) {
    const { s } = this;
    const chosen = this.picked !== null ? this.picked : s.me.choice;
    const list = $('realmOptions');
    while (list.children.length < 4) {
      const at = list.children.length;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.innerHTML = '<span class="option-key" aria-hidden="true"></span><span class="option-text"></span><span class="pickers"></span>';
      button.firstChild.textContent = LETTERS[at];
      button.addEventListener('click', () => this.answer(at));
      list.append(button);
    }
    [...list.children].forEach((button, i) => {
      button.querySelector('.option-text').textContent = options[i];
      const removed = (s.me.removed || []).includes(i);
      button.className = 'option';
      button.classList.toggle('is-removed', removed && !revealing);
      button.classList.toggle('is-chosen', chosen === i && !revealing);
      button.classList.toggle('is-correct', revealing && s.outcome.correct === i);
      button.classList.toggle('is-wrong', revealing && s.outcome.correct !== i && chosen === i);
      button.setAttribute('aria-disabled', String(revealing || removed || !this.canAnswer()));
      const picks = revealing ? s.outcome.picks.filter((p) => p.choice === i) : [];
      button.classList.toggle('is-picked', picks.length > 0);
      button.querySelector('.pickers').replaceChildren(...this.pickers(picks, true));
    });
  },

  drawNumber(revealing) {
    const { s } = this;
    const { low, high } = s.question;
    const at = (n) => ((n - low) / (high - low) * 100).toFixed(2) + '%';
    const locked = revealing || !this.canAnswer();
    $('realmLow').textContent = low;
    $('realmHigh').textContent = high;
    $('realmSend').hidden = revealing || this.mine.hp === 0;
    $('realmSend').disabled = locked;
    $('realmLess').disabled = $('realmMore').disabled = locked;
    $('realmTrack').classList.toggle('is-locked', locked);
    const spied = $('realmSpied');
    spied.hidden = !s.me.spied;
    if (s.me.spied) { spied.style.left = at(s.me.spied[0]); spied.style.width = ((s.me.spied[1] - s.me.spied[0]) / (high - low) * 100).toFixed(2) + '%'; }
    const marks = revealing ? s.outcome.picks.filter((p) => p.choice !== null).map((p) => {
      const mark = document.createElement('i');
      mark.className = 'guess';
      mark.dataset.seat = this.side(p.seat);
      mark.style.left = at(p.choice);
      return mark;
    }) : [];
    if (revealing) {
      const mark = document.createElement('i');
      mark.className = 'truth';
      mark.style.left = at(s.outcome.correct);
      marks.push(mark);
    }
    $('realmGuesses').replaceChildren(...marks);
    $('realmPicks').replaceChildren(...(revealing ? this.pickers(s.outcome.picks) : []));
    $('realmThumb').hidden = revealing || this.mine.hp === 0;
    if (!revealing && s.me.answered) this.value = s.me.choice;
    this.drawSlider(revealing);
  },

  drawSlider(revealing) {
    const { low, high } = this.s.question;
    $('realmValue').textContent = revealing ? t('realmAnswer', { n: this.s.outcome.correct }) : this.mine.hp === 0 ? '' : this.value;
    $('realmThumb').style.left = ((this.value - low) / (high - low) * 100).toFixed(2) + '%';
    const track = $('realmTrack');
    track.setAttribute('aria-valuemin', low);
    track.setAttribute('aria-valuemax', high);
    track.setAttribute('aria-valuenow', this.value);
  },

  drawEnd() {
    const { s } = this;
    $('realmEnd').hidden = s.phase !== 'finished';
    if (s.phase !== 'finished') return;
    $('realmAsk').hidden = true;
    $('realmStars').hidden = $('realmGoals').hidden = $('realmLines').hidden = $('isleNext').hidden = !s.isle;
    $('realmAgain').classList.add('btn-primary');
    $('realmPlaces').hidden = Boolean(s.isle);
    $('realmFinish').textContent = t(s.isle ? 'campMap' : 'home');
    if (s.isle) { campaign.drawEnd(s); return; }
    const [first] = s.places;
    const mine = s.places.find((p) => p.seat === s.me.seat);
    $('realmEndTitle').textContent = first.seat === s.me.seat ? t('realmWon') : t('realmLost', { name: this.name(first.seat) });
    refill($('realmPlaces'), s.places.map((place) => {
      const row = document.createElement('li');
      row.dataset.seat = place.seat;
      const name = document.createElement('strong');
      name.textContent = this.name(place.seat);
      const lands = document.createElement('span');
      lands.textContent = t(place.lands === 1 ? 'realmLand' : 'realmLands', { n: place.lands });
      const score = document.createElement('b');
      score.textContent = place.score + ' ' + t('points');
      const player = s.seats.find((p) => p.seat === place.seat);
      row.append(name, lands, score, friendButton(player.contact, player.name));
      return row;
    }));
    $('realmPrizes').replaceChildren(...[['coins', mine.coins], ['silver', mine.silver]].filter(([, n]) => n).map(([currency, n]) => {
      const el = money(currency, n);
      el.prepend('+');
      return el;
    }));
    $('realmAgain').textContent = t(s.open ? 'realmAgain' : 'realmRematch');
  },

  /** Lo enlaza script.js al arrancar. */
  init() {
    const on = (id, handler) => $(id).addEventListener('click', () => { sound.unlock(); handler(); });
    on('realmOpen', () => this.open());
    on('campaignOpen', () => campaign.open());
    on('realmFind', () => this.find());
    on('realmRoom', () => this.create());
    on('realmTour', () => tutorial.startRealm());
    $('realmPreview').addEventListener('click', (event) => {
      const cell = event.target.closest('[data-land]');
      if (cell && cell.dataset.land === $('realmPreview').dataset.target && coach.step && coach.step.action) coach.next();
    });
    on('realmHome', () => showScreen('home'));
    on('realmCancel', () => this.exit());
    on('realmGo', () => { this.call('begin_realm', {}).catch((error) => this.fail(error)); });
    $('realmCopy').addEventListener('click', () => copyLink($('realmField'), 'inviteCopied'));
    on('realmExit', () => this.askLeave());
    on('realmQuit', () => this.exit());
    on('realmStay', () => { $('realmAsk').hidden = true; });
    on('realmThemesClose', () => { $('realmThemes').hidden = true; });
    on('realmSend', () => this.answer(this.value));
    on('realmLess', () => { if (this.canAnswer()) { this.moved = true; this.setValue(this.value - 1); } });
    on('realmMore', () => { if (this.canAnswer()) { this.moved = true; this.setValue(this.value + 1); } });
    on('realmFinish', () => this.exit());
    on('realmAgain', () => {
      if (this.s.isle && this.s.open) campaign.play(this.s.isle.id);
      else if (this.s.open) { this.stop(); render(); this.find(); } else this.call('begin_realm', {}).catch((error) => this.fail(error));
    });
    document.querySelectorAll('[data-realm-power]').forEach((button) => button.addEventListener('click', () => this.power(button.dataset.realmPower)));
    const landAt = (event) => { const cell = event.target.closest('[data-land]'); return cell ? Number(cell.dataset.land) : -1; };
    $('realmMap').addEventListener('click', (event) => this.tap(landAt(event)));
    $('realmMap').addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.tap(landAt(event)); } });
    const track = $('realmTrack');
    track.addEventListener('pointerdown', (event) => { track.setPointerCapture(event.pointerId); this.slide(event); });
    track.addEventListener('pointermove', (event) => { if (track.hasPointerCapture(event.pointerId)) this.slide(event); });
    track.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[event.key];
      if (!step || !this.canAnswer()) return;
      event.preventDefault();
      this.moved = true;
      this.setValue(this.value + step);
    });
    window.addEventListener('stage', () => { if (!$('realmStage').hidden) this.fit(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.poll(); });
  }
};
