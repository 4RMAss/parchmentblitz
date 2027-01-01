#!/bin/sh
# Ejecutar antes de publicar. Añade a cada archivo un código que cambia con su
# contenido (styles.css?v=1a2b3c4d) y pone la versión en sw.js, para que los
# dispositivos descarguen la actualización completa.
cd "$(dirname "$0")" || exit 1
for file in idiomas/*.json; do
  sed -i -E "s#'$file(\?v=[0-9a-f]+)?'#'$file?v=$(sha256sum "$file" | cut -c1-8)'#" script.js
done
for file in styles.css pantalla.js arte.js online.js vivo.js cuenta.js motor.js efectos.js victoria.js mundo.js conquista.js campana.js biblioteca.js reinos.js calles.js tierras.js ciudad.js historia.js juegos.js mina.js arena.js habilidades.js gladiadores.js sinconexion.js mensajes.js avisos.js guardianes.js chat.js script.js vendor/supabase.js; do
  hash=$(sha256sum "$file" | cut -c1-8)
  sed -i -E "s#(['\"])$file(\?v=[0-9a-f]+)?(['\"])#\1$file?v=$hash\3#" index.html sw.js
done
sed -i -E "s#^const VERSION = .*#const VERSION = '$(sha256sum index.html | cut -c1-8)';#" sw.js
