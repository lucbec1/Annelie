/* Annelies Reise – Tresor (B78)
   Alle Inhalte (App, Texte, Fotos) liegen nur verschlüsselt in tresor/.
   Beim ersten Öffnen wird das Passwort eingegeben; das Handy merkt sich danach den Schlüssel.
   Groß-/Kleinschreibung und Leerzeichen zählen nicht. Werte wie in werkzeug/tresor.py. */
(() => {
'use strict';

const SALZ = '0bE3fKq7m2c9Vw1xYpR4tA==';
const RUNDEN = 600000;
const MERKEN = 'annelies-reise-tresor';
const $ = id => document.getElementById(id);
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const zuB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));

class FalschesPasswort extends Error {}

// Inhalt sofort anfordern (läuft, während das Passwort eingetippt wird)
const holen = pfad => fetch(pfad).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
let inhaltBin = holen('tresor/inhalt.bin');
inhaltBin.catch(() => {});

async function schluesselAus(passwort) {
  const norm = passwort.normalize('NFC').replace(/\s+/g, '').toLowerCase();
  const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(SALZ), iterations: RUNDEN }, basis, 256);
  return crypto.subtle.importKey('raw', bits, 'AES-GCM', true, ['decrypt']);
}

async function entpacken(key, buf) {
  let roh;
  try {
    roh = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, key, new Uint8Array(buf, 12));
  } catch (e) { throw new FalschesPasswort(); }
  const strom = new Blob([roh]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(strom).arrayBuffer();
}

async function oeffnen(key, neu) {
  const inhalt = JSON.parse(new TextDecoder().decode(await entpacken(key, await inhaltBin)));
  // Fotos und Sprachnachrichten entschlüsseln (einzeln; ein fehlendes Foto hält die App nicht auf)
  const bilder = {};
  await Promise.all(Object.entries(inhalt.medien).map(async ([name, m]) => {
    try {
      const roh = await entpacken(key, await holen('tresor/m/' + m.id + '.bin'));
      bilder[name] = URL.createObjectURL(new Blob([roh], { type: m.typ }));
    } catch (e) { console.warn('Tresor: ' + name + ' fehlt', e); }
  }));
  // Fotos gleich beim ersten Öffnen fürs Offline-Lesen merken (gleicher Speicher wie in sw.js)
  if (window.caches) caches.open('tresor-m-1').then(c => Object.values(inhalt.medien).forEach(async m => {
    const pfad = 'tresor/m/' + m.id + '.bin';
    try { if (!await c.match(pfad)) await c.add(pfad); } catch (e) {}
  })).catch(() => {});
  window.TRESOR = { daten: JSON.parse(inhalt.daten), bilder, neu: !!neu }; // neu: Passwort gerade eingetippt
  const html = inhalt.html.replace(/bilder\/([\w.-]+)/g, (alles, n) => bilder[n] || alles);
  $('tresor').remove();
  $('tresor-laden').remove();
  document.body.insertAdjacentHTML('afterbegin', html);
  const s = document.createElement('script');
  s.src = URL.createObjectURL(new Blob([inhalt.js], { type: 'text/javascript' }));
  document.body.appendChild(s);
}

function fehlerSeite() {
  document.body.innerHTML = '<p style="padding:24px;font:18px system-ui">Hoppla, die Reise konnte nicht geladen werden. Bitte prüf kurz das Internet und lade die Seite neu.</p>';
}

function tresorZeigen() {
  $('tresor-laden').hidden = true;
  $('tresor').hidden = false;
  const form = $('tresor-form'), feld = $('tresor-feld'), knopf = $('tresor-knopf'), hinweis = $('tresor-hinweis');
  const text = knopf.textContent;
  feld.addEventListener('input', () => { hinweis.textContent = ''; form.classList.remove('wackeln'); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!feld.value.trim()) { feld.focus(); return; }
    knopf.disabled = true; knopf.textContent = 'Einen Moment …'; hinweis.textContent = '';
    try {
      const key = await schluesselAus(feld.value);
      try { await inhaltBin; } catch (err) { inhaltBin = holen('tresor/inhalt.bin'); }
      await oeffnen(key, true);
      try { localStorage.setItem(MERKEN, zuB64(await crypto.subtle.exportKey('raw', key))); } catch (err) {}
    } catch (err) {
      knopf.disabled = false; knopf.textContent = text;
      if (err instanceof FalschesPasswort) {
        hinweis.textContent = 'Passt leider nicht. Nochmal? 🙂';
        form.classList.remove('wackeln'); void form.offsetWidth; form.classList.add('wackeln');
        feld.select();
      } else {
        console.error(err);
        hinweis.textContent = 'Kein Internet? Bitte gleich nochmal versuchen.';
      }
    }
  });
  if (matchMedia('(min-width: 700px)').matches) feld.focus();
}

async function start() {
  if (!window.crypto || !crypto.subtle || !window.DecompressionStream) return fehlerSeite();
  let gemerkt = null;
  try { gemerkt = localStorage.getItem(MERKEN); } catch (e) {}
  if (!gemerkt) return tresorZeigen();
  try {
    const key = await crypto.subtle.importKey('raw', b64(gemerkt), 'AES-GCM', true, ['decrypt']);
    await oeffnen(key);
  } catch (err) {
    if (err instanceof FalschesPasswort) {   // Passwort wurde geändert: einmal neu eingeben
      try { localStorage.removeItem(MERKEN); } catch (e) {}
      return tresorZeigen();
    }
    console.error(err);
    fehlerSeite();
  }
}
start();
})();
