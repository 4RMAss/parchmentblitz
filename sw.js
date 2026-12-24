// Solo muestra un aviso cuando no hay conexión. El juego siempre se pide a la
// red, para que las actualizaciones lleguen a todos al instante y nunca se
// mezclen archivos nuevos con otros guardados por el navegador.
const OFFLINE = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ParchmentBlitz</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#2c1e16;color:#f4e4bc;font:1.15rem Georgia,serif">
<main style="padding:24px"><h1 style="color:#d4af37">ParchmentBlitz</h1><p>Necesitas conexión a internet para jugar.</p><p lang="en">You need an internet connection to play.</p>
<button onclick="location.reload()" style="margin-top:12px;padding:14px 28px;border:2px solid #d4af37;border-radius:8px;background:#5d4037;color:#fbeecb;font:inherit">Reintentar / Retry</button></main></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const fresh = () => fetch(request, { cache: 'no-cache' }); // pregunta siempre si hay una versión nueva
  if (request.mode === 'navigate') {
    event.respondWith(fresh().catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
  } else if (['script', 'style'].includes(request.destination)) event.respondWith(fresh());
});
