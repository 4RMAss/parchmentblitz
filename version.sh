#!/bin/sh
# Añade a cada archivo de index.html un código que cambia con su contenido
# (styles.css?v=1a2b3c4d), para que el navegador no use copias antiguas.
cd "$(dirname "$0")" || exit 1
for file in styles.css online.js script.js vendor/supabase.js; do
  hash=$(sha256sum "$file" | cut -c1-8)
  sed -i -E "s#\"$file(\?v=[0-9a-f]+)?\"#\"$file?v=$hash\"#" index.html
done
