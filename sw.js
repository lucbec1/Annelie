/* Annelies Reise – Offline-Helfer (Service Worker)
   - App-Dateien und Inhalte liegen nach dem ersten Öffnen im Handy.
   - Inhalte (tresor/inhalt.bin, verschlüsselt) und Startseite: immer zuerst frisch aus dem Netz, sonst aus dem Speicher.
   - Verschlüsselte Fotos/Sprachnachrichten (tresor/m/…): Name ändert sich mit dem Inhalt, darum aus dem Speicher.
   - Fotos, Schrift und Kartenstücke: beim ersten Anschauen gemerkt, danach auch ohne Netz da.
   Neue Version: VERSION erhöhen. */
const VERSION = 'v6.5.0';
const APP = 'app-' + VERSION;
const BILDER = 'bilder-1';
const KARTE = 'karte-1';
const SCHRIFT = 'schrift-1';
const TRESOR_M = 'tresor-m-1';
const MAX_BILDER = 600, MAX_KARTE = 2500;

const KERN = [
  './', 'index.html', 'style.css?v=6.5.0', 'tresor.js?v=6.5.0', 'manifest.webmanifest',
  'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'tresor/inhalt.bin', 'daten/laender.geojson',
  'bilder/icon/icon-192.png', 'bilder/icon/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(KERN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('app-') && k !== APP).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function kuerzen(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

// Zuerst Netz (frisch), sonst gespeicherte Fassung
async function netzZuerst(req, schluessel, name = APP) {
  const c = await caches.open(name);
  try {
    const r = await fetch(req);
    if (r.ok) c.put(schluessel || req, r.clone());
    return r;
  } catch (err) {
    const alt = await c.match(schluessel || req, { ignoreSearch: !schluessel });
    if (alt) return alt;
    throw err;
  }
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
    if (req.mode === 'navigate') return e.respondWith(netzZuerst(req, 'index.html'));
    if (url.pathname.endsWith('/tresor/inhalt.bin')) return e.respondWith(netzZuerst(req, 'tresor/inhalt.bin'));
    if (url.pathname.includes('/tresor/m/')) return e.respondWith(speicherZuerst(req, TRESOR_M, 200));
    return e.respondWith(speicherZuerst(req, APP));
  }
  if (url.hostname === 'commons.wikimedia.org' || url.hostname === 'upload.wikimedia.org')
    return e.respondWith(speicherZuerst(req, BILDER, MAX_BILDER));
  if (url.hostname === 'tiles.openfreemap.org') // Stil und Kachel-Verzeichnis frisch, Kartenstücke aus dem Speicher
    return e.respondWith(/\.(pbf|png|webp)$/.test(url.pathname) ? speicherZuerst(req, KARTE, MAX_KARTE) : netzZuerst(req, req.url, KARTE));
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com')
    return e.respondWith(speicherZuerst(req, SCHRIFT));
});
