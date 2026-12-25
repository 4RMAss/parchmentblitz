# ParchmentBlitz

Duelo de trivia contra el reloj, en español e inglés: 7 preguntas, 10 segundos cada una, comodines, una apuesta de puntos antes de la última, misiones diarias, duelos en vivo, retos por enlace y una práctica guiada para quien empieza.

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
