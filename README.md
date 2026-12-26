# ParchmentBlitz

Duelo de trivia contra el reloj, en español e inglés: 7 preguntas, 10 segundos cada una, comodines, una apuesta de puntos antes de la última, misiones diarias y semanales, duelos en vivo, retos por enlace y una práctica guiada para quien empieza.

Para jugar hay que registrarse con Google; sin cuenta solo se puede hacer la práctica guiada. Lo controlan `CONFIG.GUESTS`, en `script.js`, y los permisos del final de `supabase/schema.sql`.

En «Pergamino Roto», en lugar de elegir una opción, hay que escribir la respuesta con fichas de letras (25 segundos). Es la categoría `words`, así que se juega en los mismos modos y cuenta para el ranking. Da 1 de plata por letra y 1 de oro cada 3 palabras; si el jugador completa la palabra entera antes de que aparezca una letra (a los 10 segundos), la plata es doble y gana 1 de oro más. Cada palabra tiene un tema (`questions.theme`): `words` mezcla todos y `words_pokemon` reparte solo las de Pokémon. Los temas están en `THEMES`, en `script.js`.

Se pueden unir dos temas en una partida: la categoría es entonces `games+pokemon` (o `words_games+pokemon`), siempre por orden alfabético, y hay 10 preguntas, 5 de cada uno (`private.game_length` y `gameLength`). En el ranking de cada tema cuenta la mitad de los puntos; en el general, todos.

Las salas privadas tienen chat antes de empezar y al terminar, nunca durante la partida ni con rivales al azar (`private.chat_room`; la pantalla está en `chat.js`). El servidor tapa insultos, enlaces y teléfonos (`private.clean_text`), borra los mensajes al día siguiente y silencia hasta el otro día a quien denuncien tres personas (`private.reports`).

El enlace de amistad lleva el código del jugador y su llave (`private.profiles.friend_key`): quien lo abre con su cuenta queda como amigo sin esperar respuesta. Con el código a solas se envía una solicitud.

También se puede pedir amistad sin compartir nada: con el buscador de la pantalla de amigos (`find_players`, por nombre o código) y con el botón que sale junto a los demás en el ranking, las salas y los resultados. El servidor manda ahí el código de cada jugador en `contact` (`private.contact`), salvo que haya bloqueado a quien mira; en la app, `social.bond` dice qué son y `friendButton` hace el botón. Las solicitudes de otros no llenan la lista de 100.

Supervivencia y 60 segundos se juegan en solitario o con amigos. Con amigos es una sala de todos contra todos que lleva como categoría `survival`, `sprint`, `survival_words` o `sprint_words` (`private.is_race`): a todos les tocan las mismas preguntas en el mismo orden (`team_rooms.asked`), cada uno avanza a su ritmo y gana quien acierte más. Para el ranking, cada acierto vale 50 puntos y cada palabra, 100; no cuentan para emparejar rivales.

«Conquista» es un mapa de 12 territorios para tres señores (`private.realms` y `private.realm_players`). Las reglas están en el servidor y la partida avanza cuando alguien la consulta (`private.sync_realm`): 15 turnos de elegir, responder y ver el resultado. Los puestos libres, y los de quien se va o deja de responder 15 segundos, los juegan guardias; lo que responde un guardia por un ausente no le suma puntos. A los castillos se los ataca con preguntas de número (`private.numbers`; tampoco están en el repositorio). El mapa está en `conquista.js`: `REALM_MAP.lands[].near` tiene que coincidir con `private.realm_near`. Se dibuja siempre apaisado y, con el teléfono en vertical, girado con CSS. Sus comodines (`spy`, `wings`, `topic`, `fort`) se abren al llegar a un nivel (`private.items.level`). Cada partida suma al ranking con la categoría `conquest`.

«Mi reino» es el reino permanente de cada jugador (`private.kingdoms`, `private.lands`): un castillo y tres territorios (empiezan con 15 aldeas), cada uno con su guardián. Lo que hace cada guardián está en `private.guardian_rules`; el dragón anciano usa las preguntas `elder`, que no salen en ningún otro sitio. Caben 50 aldeas en cada uno y 30 en las islas, que crecen al llegar a 20 (`private.land_room`, `private.grow_land`). En el mapa hay siempre 20 casas por tierra: de la aldea 21 en adelante se convierten en caseríos y pueblos (`KINGDOM_MAP.home`), para que no se amontonen. Un asalto o una obra es una partida de preguntas (`private.sieges`) que usa la pantalla del duelo; las preguntas y los aciertos que hacen falta dependen del guardián (`private.guardian_rules`). Cada acierto de un asalto ganado quita una aldea, primero las que protege la muralla, y solo puede caer un territorio cada 24 horas. Se puede asaltar cada territorio una vez al día. Las aldeas ganadas se guardan en `private.loot` hasta que quien atacó las reparte entre sus tierras (`start_place`): una pregunta por aldea, y solo se quedan las acertadas. Las falladas vuelven destruidas a su dueño (`lands.ruined`), que las repara gratis esperando media hora por aldea (`repair_land`) o al momento con un «Pueblo». Las que van a una isla forman una tierra conquistada (`private.lands`, puestos del 4 al 7, con su origen). Los reinos de la máquina (tres de bandidos y Camelot) los crea y los recupera `private.raise_bandits`. Camelot debe tener siempre lo último: al añadir un guardián, se le da allí una tierra más (`raise_bandits`, `KINGDOM_MAP.minis` y una migración para el que ya está en pie). En el navegador vive en `reinos.js`; el mapa está en `KINGDOM_MAP`.

El «Modo historia» es para un jugador: un camino de niveles por eras, que hoy llega hasta el final de la Prehistoria. El orden de los niveles está en `private.story_path` y sus preguntas son las de Ciencia e Historia que llevan `lesson`, así que también salen en las demás modalidades. Se juegan con las mismas rondas que los asaltos (`private.sieges`, tipo `story`) y las mejores marcas quedan en `private.story`. Los premios están en `private.end_story`: plata por estrella, oro por cada reto y, con todas las estrellas de una era, su cofre; tres guardianes (`raptor`, `mammoth` y `chief`) no se venden y solo salen de ahí. Preguntan de sus eras: su `theme`, en `private.guardian_rules`, es `story:` y las letras con que empiezan los temas. Para añadir una era: preguntas con su `lesson`, el final de `story_path`, y sus textos, dibujos y cofre en `historia.js`.

Cada día hay 5 misiones y cada semana otras 5, iguales para todos: rotan con la fecha en `private.missions` y `private.week_missions`, una por modalidad. Al añadir un modo de juego hay que darle sus misiones y su práctica guiada (`TUTORIAL`, `TUTORIAL_WORDS`, `TUTORIAL_REALM` en `script.js` y `kingdom.tour` en `reinos.js`). Qué tutoriales vio o saltó cada jugador se guarda en su cuenta (`private.wallets.lessons`, `learn`) y no se repiten. Al añadir algo a un tutorial, ponlo también en `lessons.NEWS` (`script.js`): quien ya lo vio solo verá ese paso. En los bocadillos habla un guardián, uno por modalidad (`coach.guide`).

Además de los temas hay categorías por región (`america`, `europe`, `asia`, `africa`) y por país (`COUNTRIES` en `script.js`). La portada enseña primero el país del jugador, deducido de la zona horaria de su aparato: no se pide la ubicación ni se envía a ningún sitio. Para añadir un país: preguntas nuevas, su id en la restricción `questions_category_check` y en `CATEGORIES`, su nombre en los dos idiomas y su zona horaria en `COUNTRIES`.

Al repartir (`private.question_pool`) salen primero las preguntas que ningún jugador de la partida ha visto y, cuando se acaban, las que hace más tiempo que vieron.

Los pergaminos de la tienda (`scroll_*`) dan una habilidad en cada duelo: se guarda en la partida al crearla (`games.scroll`) y un disparador la aplica a sus preguntas (`private.apply_scroll`). El comodín «Prisa» (`private.rush`) quita tiempo a la pregunta siguiente del rival. Las carpas (`theme_*`) solo cambian el aspecto. En los torneos no valen ni los pergaminos ni «Prisa».

El ranking tiene una tabla por modalidad (`private.mode_of`): general, trivia (con un filtro por tema), Pergamino Roto, Conquista y «Mi reino», cada una con la semana y el histórico. Todas salen de `private.games`: los ataques a otros reinos se guardan como partidas de la categoría `kingdom`, y en su tabla se ven además las tierras y aldeas que tiene hoy cada jugador.

El rango (de Aprendiz a Leyenda) sale de todos los puntos que el jugador ha sumado en el ranking: el servidor los envía (`private.points`) y cada rango empieza en un nivel (`RANK_LEVELS`, en `script.js`). El nivel sale de los mismos puntos: pasar del nivel n al siguiente cuesta 2000 · n, y el máximo es 100 (`private.level_of` y `levelOf`). Los comodines que se abren con el nivel miran el más alto que tuvo el jugador (`private.level_reached`). Los premios de cada nivel los da `private.level_up` al cargar la tienda y dejan un aviso en `private.notices`; `levelPrize`, en `script.js`, tiene que coincidir. Los escudos (`shield_*`) son adornos que se ven en la sala, en la apuesta y en el resultado de los duelos.

En Supervivencia hay premios en oro por llegar a 5, 10, 15, 20 y 30 aciertos (`private.goal_prize`; las mismas metas están en `GOALS`, en `script.js`) y 500 diamantes por llegar a 100, una sola vez por jugador (`private.grand_prize`). La ventana «Cómo ganar más» de la portada sale de `earnWays`: hay que actualizarla si cambia algún premio.

Los diamantes se compran en la app de Android (`StoreActivity`), con Google Play. Los paquetes están en `private.packs`: con `stage` en `off` no se ofrecen, en `test` solo los ve el creador del juego y en `on`, todos. La app envía la compra firmada a la función `comprar`, que la comprueba con la clave pública de la app (`PLAY_KEY`), y solo después de entregarla la da por consumida.

En los torneos, cada inscrito paga una entrada en plata, oro o diamantes del juego y juega 3 partidas antes de que acabe el plazo. El servidor reparte el pozo entre los mejores cuando alguien entra al juego o mira los torneos después de terminar (`private.settle_tournaments`).

El juego se amolda a la pantalla. En vertical va en una columna; con el teléfono acostado (o una ventana baja), `pantalla.js` pone en `<html>` la clase `low`, que lo pasa a dos columnas con la barra a un lado. También pone `min-N` (ancho del juego, en lugar de `@media`) y las medidas `--w` y `--h` (en lugar de `vw` y `vh`). La app y el juego instalado se abren en horizontal; en el navegador manda la postura del teléfono. El tablero de «Conquista» tiene su propia versión en vertical (`.realm.tall`), con el mapa de pie. El tutorial, las ventanas y cada pantalla nueva deben probarse a 740×340, 568×320, 390×844 y 360×640.

HTML, CSS y JavaScript puros, sin instalación, pero hay que servirlo como página web (no como archivo) para entrar con Google.

- `index.html`: estructura y espacios para anuncios
- `styles.css`: diseño de madera y pergamino
- `pantalla.js`: elige la disposición según la postura y pide pantalla completa al primer toque si el teléfono está acostado
- `script.js`: textos y lógica del juego
- `conquista.js` y `reinos.js`: el mapa de «Conquista» y «Mi reino»
- `vivo.js`: da movimiento a los dibujos de la cuenta atrás sin más archivos que el propio dibujo: lo reparte en una malla (WebGL) y dobla cada parte por su articulación. Lo que se mueve en cada dibujo está en `LIFE` (patas, alas, colas, ruedas, el suelo que corre y el objeto que lo acompaña: el martillo, el remo…). Un dibujo sin entrada en `LIFE` solo respira; sin WebGL, o si el teléfono pide menos movimiento, sale quieto
- `cuenta.js`: la cuenta atrás antes de la primera pregunta, con un escenario por era en el modo historia y otro de madera y oro en las demás modalidades (las salas en vivo cuentan en su sala de espera). Dura lo que dice el servidor en `starts_in` (`private.ready_ms`), y el tiempo de la pregunta empieza a contar cuando termina. Una era nueva necesita aquí su horizonte (`READY_GROUND`) y sus sonidos (`starter.SOUNDS`), y en `styles.css` sus colores (`.ready[data-scene=…]`)
- `historia.js` y `historia/`: el camino del «Modo historia» y sus dibujos
- `chat.js`: chat de las salas
- `online.js`: conexión con Supabase (cuentas, ranking y salas)
- `supabase/schema.sql`: tablas, funciones y permisos de la base de datos
- `privacidad.html`: política de privacidad
- `manifest.webmanifest`, `sw.js`, `iconos/`: instalación como app
- `android/`: app de Android. `GameActivity` muestra esta web en su propia ventana, sin navegador; solo el inicio de sesión con Google pasa por una pestaña, que vuelve con `parchmentblitz://entrar` (la clave de firma no está aquí)
- `supabase/functions/comprar/`: comprueba la firma de Google de cada compra de diamantes y los entrega una sola vez
- `.well-known/assetlinks.json`: vincula la app con el dominio
- `arte.js`: dirección de cada ilustración (`artUrl`, `figureUrl`)
- `tienda/`: ilustraciones de la tienda (retratos, reacciones, marcos, escudos, carpas y pergaminos) y medallas de los rangos (`rank_1` a `rank_10`)
- `musica/`: música y voces de las reacciones, con los programas que las generan (`componer.py` y `reacciones.py`; las voces del rey, el bufón, el caracol y el dragón son grabaciones aparte). Cada zona tiene su pieza (`music.wanted`, en `script.js`): `salon` en el menú de Trivia y los torneos, `letras` en el de Pergamino Roto, `campamento` en el de Conquista, `corte` en Mi reino, `camino` en el modo historia, `batalla` en las partidas de Conquista y los ataques de Mi reino, `pergamino` en Pergamino Roto y `duelo` en los demás duelos
- `reino/`: ilustraciones de «Mi reino»: guardianes (enteros y de cara), castillo, aldeas y muralla (`figureUrl`, en `arte.js`)
- `menu/`: ilustraciones de los cuadros del inicio; el nombre del pergamino lo escribe `drawWordsArt` (`script.js`) y en el medallón de «Mi reino» va el guardián más fuerte del jugador (`kingdom.drawCard`)
- `vendor/`: biblioteca oficial de Supabase (MIT)

Antes de publicar cualquier cambio en `index.html`, `.css` o `.js`, ejecuta `sh version.sh`: sin eso, los dispositivos que ya tienen el juego guardado no reciben la actualización.

Las preguntas no están aquí porque incluyen las respuestas.
**No subas nunca** el archivo de preguntas ni claves `sb_secret_` o `service_role`.
