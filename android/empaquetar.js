// Prepara lo que va dentro de la app: dibujos, música, idiomas y código del juego, cada uno con la
// versión (?v=) con la que la página lo pide. La app los entrega solo si coincide (ver Pack.java);
// lo que cambie después en la página baja de internet. Lo ejecuta Gradle: node empaquetar.js <carpeta>
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = path.join(__dirname, '..');
const out = path.resolve(process.argv[2]);
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');

const worker = read('sw.js');
const folders = worker.match(/\/\^\\\/\(([a-z|]+)\)\\\//)[1].split('|'); // las que el juego guarda en el dispositivo
const code = [...worker.matchAll(/^ {2}'([^']+\?v=[0-9a-f]+)'/gm)].map((match) => match[1]);
const sources = [...code.map((file) => file.split('?')[0]).filter((file) => !file.startsWith('vendor/')), 'index.html'];
const text = sources.map(read).join('\n');

const tools = vm.runInNewContext(read('arte.js') + '\n;({ figureUrl, mapUrl, artUrl })', {});
const constant = (name) => {
  const [, value] = text.match(new RegExp(`^const ${name} = (.+?|\\{[\\s\\S]*?\\n\\});(?: *//.*)?$`, 'm'));
  return vm.runInNewContext(`(${value})`, {});
};
const drawn = constant('ARENA_DRAWN');
const literal = new Map([...text.matchAll(/([a-z]+\/[\w/-]+\.\w+)\?(v=[0-9a-f]+)/g)].map(([, file, version]) => [file, version]));

/** Con qué versión pide la página un archivo, según su carpeta. */
const VERSIONS = {
  arena: (name) => (name.startsWith('habilidad') ? constant('TALENT_ART') : 'v=' + (drawn[name] || 1)),
  biblioteca: () => constant('BOOK_ART'),
  juegos: () => constant('FAIR_ART'),
  mina: () => constant('MINE_ART'),
  menu: () => 'v=1',
  historia: () => text.match(/historia\/\$\{folder\}\$\{id\}\.webp\?(v=\d+)/)[1],
  musica: (name) => text.match(name.startsWith('reacciones/') ? /musica\/reacciones\/\$\{[^}]+\}\.mp3\?(v=\d+)/ : /musica\/\$\{name\}\.mp3\?(v=\d+)/)[1],
  reino: (name) => tools.figureUrl(name).split('?')[1],
  mapa: (name) => tools.mapUrl(name).split('?')[1],
  tienda: (name) => tools.artUrl(name).split('?')[1]
};

/* Lo que aún no ha salido no se adelanta: bajará cuando le toque. */
const today = new Date().toISOString().slice(0, 10);
const fighters = constant('FIGHTERS');
const later = [...read('arena.js').matchAll(/(\w+): '(20\d\d-\d\d-\d\d)'/g)].filter(([, id, day]) => fighters[id] && day > today)
  .flatMap(([, id]) => [id, fighters[id].guise].filter(Boolean));
const guards = [...read('supabase/schema.sql').matchAll(/^ {4}\('(\w+)', +date '([\d-]+)'/gm)].filter(([, , day]) => day > today).map(([, id]) => id).concat('miner'); // el minero aún no se usa
const isLater = (file) => {
  const name = file.replace(/\.\w+$/, '').split('/');
  return name[0] === 'arena' ? later.some((id) => [id, id + '2', 'figura-' + id, 'habilidad-' + id].includes(name[1]))
    : name[0] === 'reino' && guards.some((id) => [id, id + '-cara'].includes(name[name.length - 1]));
};

const walk = (folder) => fs.readdirSync(path.join(SITE, folder), { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? walk(`${folder}/${entry.name}`) : `${folder}/${entry.name}`));
const list = [...code];
const left = [];
for (const file of folders.filter((folder) => fs.existsSync(path.join(SITE, folder))).flatMap(walk).filter((name) => /\.(webp|mp3|json)$/.test(name)).sort()) {
  const [folder, ...rest] = file.replace(/\.\w+$/, '').split('/');
  const version = literal.get(file) || (VERSIONS[folder] && VERSIONS[folder](rest.join('/')));
  if (!/^v=[0-9a-f]+$/.test(version || '')) throw new Error('No se sabe con qué versión se pide ' + file);
  if (isLater(file)) left.push(file);
  else list.push(`${file}?${version}`);
}

fs.rmSync(out, { recursive: true, force: true });
for (const file of [...list.map((url) => url.split('?')[0]), 'vendor/supabase-LICENSE.txt']) {
  const target = path.join(out, 'juego', file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(SITE, file), target);
}
fs.writeFileSync(path.join(out, 'juego', 'lista.txt'), list.join('\n') + '\n');
const size = list.reduce((sum, url) => sum + fs.statSync(path.join(SITE, url.split('?')[0])).size, 0);
console.log(`Fuera hasta su fecha: ${left.join(' ')}`);
console.log(`Dentro de la app: ${list.length} archivos, ${(size / 1e6).toFixed(1)} MB`);
