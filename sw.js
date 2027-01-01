// Guarda el juego en el dispositivo para que abra al instante, como una app.
// Cuando hay una versión nueva, se descarga entera durante la pantalla de carga
// (ver «updates» en script.js): nunca se mezclan archivos de dos versiones.
// version.sh actualiza estas líneas:
const FILES = [
  'styles.css?v=2cdeaaaf',
  'pantalla.js?v=e8e32121',
  'arte.js?v=e303c80f',
  'online.js?v=2e73ac0d',
  'vivo.js?v=2aa961cc',
  'cuenta.js?v=040e961f',
  'motor.js?v=9f37df99',
  'efectos.js?v=640f821c',
  'victoria.js?v=748f38a1',
  'mundo.js?v=6427659e',
  'conquista.js?v=6bc55f07',
  'campana.js?v=2c05ea6c',
  'biblioteca.js?v=5d6dc8e6',
  'reinos.js?v=5a06f4cd',
  'calles.js?v=7afe7b4f',
  'tierras.js?v=e86e2d3a',
  'ciudad.js?v=197d7b27',
  'historia.js?v=02f9ebdf',
  'juegos.js?v=ad1fded8',
  'mina.js?v=eb471951',
  'arena.js?v=26469eca',
  'habilidades.js?v=c9fc165b',
  'gladiadores.js?v=be46446a',
  'sinconexion.js?v=0d6cdd2a',
  'mensajes.js?v=5865a36e',
  'avisos.js?v=f7865dce',
  'guardianes.js?v=dd74f833',
  'chat.js?v=f94ddcae',
  'script.js?v=cbbe7bc3',
  'vendor/supabase.js?v=af329581'
];
const VERSION = 'ada67bbc';
const MUSIC = 'musica-1'; // música e ilustraciones: cambiar si se sustituye alguna (y su ?v=)

const OFFLINE = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ParchmentBlitz</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#2c1e16;color:#f4e4bc;font:1.15rem Georgia,serif">
<main style="padding:24px"><h1 style="color:#d4af37">ParchmentBlitz</h1><p>Conéctate a internet para abrir el juego por primera vez.</p><p lang="en">Connect to the internet to open the game for the first time.</p>
<button onclick="location.reload()" style="margin-top:12px;padding:14px 28px;border:2px solid #d4af37;border-radius:8px;background:#5d4037;color:#fbeecb;font:inherit">Reintentar / Retry</button></main></body></html>`;

async function install() {
  const response = await fetch('./', { cache: 'reload' });
  const page = await response.clone().text();
  // Si la página publicada aún no es la de esta versión, se intenta en la próxima visita
  if (!response.ok || !FILES.every((file) => page.includes(file))) throw new Error('version');
  const cache = await caches.open(VERSION);
  await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
  await cache.put('./', response);
  await cache.put('./auto', new Response('')); // esta versión sabe pasar sola a la siguiente
  await self.skipWaiting();
}

async function activate() {
  // Se conserva la versión anterior por si queda abierta en otra ventana
  const old = (await caches.keys()).filter((key) => key !== VERSION && key !== MUSIC);
  await Promise.all(old.slice(0, -1).map((key) => caches.delete(key)));
  await self.clients.claim();
  // Las versiones de antes no sabían actualizarse al abrir: se vuelve a cargar la página
  const previous = old.length && await caches.open(old[old.length - 1]);
  if (previous && !await previous.match('./auto')) {
    const pages = await self.clients.matchAll({ type: 'window' });
    pages.forEach((page) => { page.navigate(page.url).catch(() => {}); }); // sin esperar: la página espera a este paso
  }
}

async function playSaved(request) {
  const cache = await caches.open(MUSIC);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.status === 200) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/idiomas/')) await cache.delete(request, { ignoreSearch: true }); // la versión anterior
    if (!response.headers.has('X-Pack')) await cache.put(request, response.clone()); // lo que ya viene dentro de la app no se copia
  }
  return response;
}

/** La lista de letras cambia de vez en cuando: se usa la guardada y se cambia para la próxima vez. */
async function letters(request) {
  const cache = await caches.open(MUSIC);
  const saved = await cache.match(request);
  const next = fetch(request).then(async (response) => {
    if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
    return response;
  });
  if (!saved) return next;
  next.catch(() => {});
  return saved;
}

const fresh = (request) => fetch(request, { cache: 'no-cache' });

async function openPage(request) {
  const { pathname } = new URL(request.url);
  if (pathname === '/' || pathname === '/index.html') {
    const saved = await (await caches.open(VERSION)).match('./');
    if (saved) return saved;
  }
  return fresh(request).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const { origin } = new URL(request.url);
  if (origin === 'https://fonts.gstatic.com') { event.respondWith(playSaved(request)); return; }
  if (origin === 'https://fonts.googleapis.com') { event.respondWith(letters(request)); return; }
  if (origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else if (/^\/(musica|reino|historia|tienda|mapa|ciudad|juegos|mina|idiomas|arena|menu|biblioteca|campana)\//.test(new URL(request.url).pathname)) event.respondWith(playSaved(request));
  else if (['script', 'style'].includes(request.destination)) {
    event.respondWith(caches.match(request).then((saved) => saved || fresh(request)));
  }
});
