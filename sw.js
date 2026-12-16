/* Annelies Reise – Offline-Helfer (Service Worker)
   - App-Dateien und Inhalte liegen nach dem ersten Öffnen im Handy.
   - Inhalte (tresor/inhalt.bin, verschlüsselt) und Startseite: zuerst frisch aus dem Netz, nach 3 Sekunden oder ohne Netz aus dem Speicher.
   - Verschlüsselte Fotos/Sprachnachrichten (tresor/m/…): Name ändert sich mit dem Inhalt, darum aus dem Speicher.
   - Fotos und Kartenstücke: beim ersten Anschauen gemerkt, danach auch ohne Netz da.
   Neue Version: VERSION erhöhen. */
const VERSION = 'v6.10.0';
const APP = 'app-' + VERSION;
const BILDER = 'bilder-1';
const KARTE = 'karte-1';
const TRESOR_M = 'tresor-m-1';
const MAX_BILDER = 600, MAX_KARTE = 2500;

const KERN = [
  './', 'index.html', 'style.css?v=6.10.0', 'tresor.js?v=6.10.0', 'manifest.webmanifest',
  'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'tresor/inhalt.bin', 'daten/laender.geojson',
  'vendor/outfit/outfit-latin.woff2', 'vendor/outfit/outfit-latin-ext.woff2',
  'bilder/icon/icon-192.png', 'bilder/icon/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(KERN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith('app-') && k !== APP) || k === 'schrift-1').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function kuerzen(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

// Zuerst Netz (frisch). Antwortet es nicht in WARTEN ms oder gar nicht, kommt die gespeicherte Fassung;
// die frische wird dann im Hintergrund gemerkt und gilt ab dem nächsten Öffnen.
const WARTEN = 3000;
let langsamBis = 0; // war das Netz gerade zu langsam, kommt alles Weitere sofort aus dem Speicher
async function netzZuerst(e, schluessel, name = APP) {
  const c = await caches.open(name), ort = schluessel || e.request;
  const netz = fetch(e.request).then(async r => { if (r.ok) await c.put(ort, r.clone()).catch(() => {}); return r; });
  const alt = await c.match(ort, { ignoreSearch: !schluessel });
  if (!alt) return netz;
  e.waitUntil(netz.catch(() => {}));
  let da = false;
  netz.then(() => { da = true; }, () => { da = true; });
  setTimeout(() => { if (!da) langsamBis = Date.now() + 15000; }, WARTEN);
  return Promise.race([
    netz.then(r => r.ok ? r : alt, () => alt),
    new Promise(ok => setTimeout(() => ok(alt), Date.now() < langsamBis ? 0 : WARTEN))
  ]);
}

// Zuerst Speicher (schnell), sonst Netz und merken
async function speicherZuerst(req, name, max) {
  const c = await caches.open(name);
  const alt = await c.match(req);
  if (alt) return alt;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') {
    c.put(req, r.clone());
    if (max) kuerzen(name, max);
  }
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    if (req.mode === 'navigate') return e.respondWith(netzZuerst(e, 'index.html'));
    if (url.pathname.endsWith('/tresor/inhalt.bin')) return e.respondWith(netzZuerst(e, 'tresor/inhalt.bin'));
    if (url.pathname.includes('/tresor/m/')) return e.respondWith(speicherZuerst(req, TRESOR_M, 200));
    return e.respondWith(speicherZuerst(req, APP));
  }
  if (url.hostname === 'commons.wikimedia.org' || url.hostname === 'upload.wikimedia.org')
    return e.respondWith(speicherZuerst(req, BILDER, MAX_BILDER));
  if (url.hostname === 'tiles.openfreemap.org') // Stil und Kachel-Verzeichnis frisch, Kartenstücke aus dem Speicher
    return e.respondWith(/\.(pbf|png|webp)$/.test(url.pathname) ? speicherZuerst(req, KARTE, MAX_KARTE) : netzZuerst(e, req.url, KARTE));
});
