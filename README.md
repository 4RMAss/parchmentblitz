# ParchmentBlitz

Duelo de trivia contra el reloj, en español e inglés: 7 preguntas, 10 segundos cada una, comodines, una apuesta de puntos antes de la última, misiones diarias, duelos en vivo, retos por enlace y una práctica guiada para quien empieza.

En «Pergamino Roto», en lugar de elegir una opción, hay que escribir la respuesta con fichas de letras (25 segundos). Es la categoría `words`, así que se juega en los mismos modos y cuenta para el ranking. Da 1 de plata por letra y 1 de oro cada 3 palabras; si el jugador completa la palabra entera antes de que aparezca una letra (a los 10 segundos), la plata es doble y gana 1 de oro más.

Los pergaminos de la tienda (`scroll_*`) dan una habilidad en cada duelo: se guarda en la partida al crearla (`games.scroll`) y un disparador la aplica a sus preguntas (`private.apply_scroll`). El comodín «Prisa» (`private.rush`) quita tiempo a la pregunta siguiente del rival. Las carpas (`theme_*`) solo cambian el aspecto. En los torneos no valen ni los pergaminos ni «Prisa».

En los torneos, cada inscrito paga una entrada en plata, oro o diamantes del juego y juega 3 partidas antes de que acabe el plazo. El servidor reparte el pozo entre los mejores cuando alguien entra al juego o mira los torneos después de terminar (`private.settle_tournaments`).

HTML, CSS y JavaScript puros, sin instalación, pero hay que servirlo como página web (no como archivo) para entrar con Google.

- `index.html`: estructura y espacios para anuncios
- `styles.css`: diseño de madera y pergamino
- `script.js`: textos y lógica del juego
- `online.js`: conexión con Supabase (cuentas, ranking y salas)
- `supabase/schema.sql`: tablas, funciones y permisos de la base de datos
- `privacidad.html`: política de privacidad
- `manifest.webmanifest`, `sw.js`, `iconos/`: instalación como app
- `android/`: app de Android, que muestra esta web a pantalla completa (la clave de firma no está aquí)
- `.well-known/assetlinks.json`: vincula la app con el dominio
- `arte.js`: dibujos de los marcos y retratos de la tienda
- `musica/`: música y voces de las reacciones, con los programas que las generan (`componer.py` y `reacciones.py`)
- `vendor/`: biblioteca oficial de Supabase (MIT)

Antes de publicar cualquier cambio en `index.html`, `.css` o `.js`, ejecuta `sh version.sh`: sin eso, los dispositivos que ya tienen el juego guardado no reciben la actualización.

Las preguntas no están aquí porque incluyen las respuestas.
**No subas nunca** el archivo de preguntas ni claves `sb_secret_` o `service_role`.
