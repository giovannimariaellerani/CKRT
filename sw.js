// Funziona senza rete: prima la rete, poi la copia salvata.
const C = 'ripasso-ckrt-1', F = ['./', 'index.html', 'app.css', 'db.js', 'app.js', 'decks.json', 'piano.json', 'plex-400.woff2', 'plex-500.woff2', 'plex-600.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const ATTESA = 5000; // con poco segnale, dopo 5 secondi apre la copia salvata; la versione nuova resta pronta per l'avvio dopo
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
// Lo stesso indirizzo github.io ospita anche altre app: qui si cancellano solo le copie vecchie di questa.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ripasso-ckrt-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const copia = () => caches.open(C).then(c => c.match(e.request, {ignoreSearch: true}));
  // no-cache: chiede sempre al server se il file è cambiato, così decks.json e piano.json nuovi arrivano subito
  const rete = fetch(e.request, {cache: 'no-cache'}).then(async r => {
    if (r.ok) { const k = r.clone(); await caches.open(C).then(c => c.put(e.request, k)).catch(() => {}); return r; }
    return (await copia()) || r;
  });
  const attesa = new Promise(ok => setTimeout(ok, ATTESA)).then(copia).then(r => r || rete);
  e.respondWith(Promise.race([rete, attesa]).catch(() => copia().then(r => r || Response.error())));
  e.waitUntil(rete.catch(() => {}));
});
