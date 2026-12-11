/* Annelies Reise – v6.4 (Sprint 12: Zurück-Geste, feste Knöpfe, Einstieg, Steckbrief, Pass-Preis, Lok, Abschluss)
   Ablauf: Ticket → So funktioniert's → Wann? → Wie lange? → Pass-Tipp → Karte:
   Land → Ziele (Pins) → Reiseführer → Schlafen → Zug fährt → Halt → weiter.
   Inhalte: daten/reise.json. Gespeichert wird nur im Browser (kein Konto). */
(() => {
'use strict';

const SPEICHER = 'annelies-reise-v2';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = n => Math.round(n).toLocaleString('de-DE') + ' €';
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const warte = ms => new Promise(r => setTimeout(r, ms));
const mapsLink = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const zielBild = (z, klasse = 'ziel-farbe') => z.foto
  ? `<img class="${klasse} ziel-foto" src="${foto(z.foto, 200)}" alt="" loading="lazy">`
  : `<span class="${klasse}" style="background:color-mix(in srgb,var(${z.farbe}) 25%,#fff)">${z.icon}</span>`;
const foto = (f, w) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=' + w;

/* ---------- Flaggen ---------- */
const h = (...f) => f.map((c, i) => `<rect y="${i * 20 / f.length}" width="30" height="${20 / f.length + .05}" fill="${c}"/>`).join('');
const v = (...f) => f.map((c, i) => `<rect x="${i * 30 / f.length}" width="${30 / f.length + .05}" height="20" fill="${c}"/>`).join('');
const kreuz = (bg, k, innen) => `<rect width="30" height="20" fill="${bg}"/><rect x="8" width="5" height="20" fill="${k}"/><rect y="7.5" width="30" height="5" fill="${k}"/>` +
  (innen ? `<rect x="9.4" width="2.2" height="20" fill="${innen}"/><rect y="8.9" width="30" height="2.2" fill="${innen}"/>` : '');
const FLAGGEN = {
  DE: h('#1d1d1b', '#dd0000', '#ffce00'), PL: h('#ffffff', '#dc143c'), AT: h('#ed2939', '#ffffff', '#ed2939'),
  CZ: h('#ffffff', '#d7141a') + '<path d="M0 0L15 10L0 20Z" fill="#11457e"/>',
  DK: kreuz('#c8102e', '#ffffff'), SE: kreuz('#006aa7', '#fecc02'), FI: kreuz('#ffffff', '#002f6c'), NO: kreuz('#ba0c2f', '#ffffff', '#00205b'),
  CH: '<rect width="30" height="20" fill="#da291c"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>',
  FR: v('#0055a4', '#ffffff', '#ef4135'), BE: v('#1d1d1b', '#fdda24', '#ef3340'), IT: v('#009246', '#ffffff', '#ce2b37'),
  IE: v('#169b62', '#ffffff', '#ff883e'), RO: v('#002b7f', '#fcd116', '#ce1126'),
  LU: h('#ed2939', '#ffffff', '#00a1de'), NL: h('#ae1c28', '#ffffff', '#21468b'), SK: h('#ffffff', '#0b4ea2', '#ee1c25'),
  HU: h('#ce2939', '#ffffff', '#477050'), SI: h('#ffffff', '#005da4', '#ed1c24'), HR: h('#ff0000', '#ffffff', '#171796'),
  LT: h('#fdb913', '#006a44', '#c1272d'), EE: h('#0072ce', '#1d1d1b', '#ffffff'), BG: h('#ffffff', '#00966e', '#d62612'),
  LV: h('#9e3039', '#9e3039', '#ffffff', '#9e3039', '#9e3039'), UA: h('#0057b7', '#ffd700'),
  ES: h('#aa151b', '#f1bf00', '#f1bf00', '#aa151b'), PT: '<rect width="12" height="20" fill="#006600"/><rect x="12" width="18" height="20" fill="#ff0000"/>',
  GB: '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.5"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.5"/>',
  GR: h('#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf') + '<rect width="11" height="11.1" fill="#0d5eaf"/><rect x="4.4" width="2.2" height="11.1" fill="#fff"/><rect y="4.45" width="11" height="2.2" fill="#fff"/>'
};
const flaggeSvg = id => FLAGGEN[id] ? `<svg viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">${FLAGGEN[id]}</svg>` : '';

/* ---------- Zustand ---------- */
let D, GEO; // Inhalte, Ländergrenzen
const LEER = () => ({ v: 2, ticket: false, wie: false, plan: false, wann: null, wochen: null, halte: [], beendet: false, hinweis: null, pack: [], post: [], anim: {}, eigene: [], zweit: null, gemerkt: [] });
let st = LEER();
function laden() {
  try {
    const s = JSON.parse(localStorage.getItem(SPEICHER));
    if (s && s.v === 2 && Array.isArray(s.halte)) st = Object.assign(LEER(), s);
  } catch (e) {}
  if (!Array.isArray(st.eigene)) st.eigene = [];
  if (!Array.isArray(st.gemerkt)) st.gemerkt = [];
  st.gemerkt = st.gemerkt.filter(k => { const [l, z] = String(k).split(':'); return land(l) && land(l).ziele.some(x => x.id === z); }); // B59
  eigeneEinbauen(st.eigene);
  // nur Halte behalten, die es in den Inhalten noch gibt
  st.halte = st.halte.filter(x => land(x.land) && zielVon(x.land, x.ziel));
  st.eigene = st.eigene.filter(e => st.halte.some(x => x.ziel === e.id)); // Wunschziele ohne Halt aufräumen
  st.halte.forEach((x, i) => { if (!x.nr) x.nr = i + 1; }); // ältere Speicherstände: Reihenfolge des Hinzufügens
  delete st.routeOk;
  // ältere Speicherstände: schon geplante Halte lösen keine Animation mehr aus
  if (st.halte.length && !st.anim.erster) st.anim = { erster: true, laender: [...new Set(st.halte.map(x => x.land))] };
  if (st.ticket) postMerken('ticket', true);
}
const speichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(st)); } catch (e) {} };

const land = id => D.laender[id];
const IN_LAND = { CH: 'der Schweiz', SK: 'der Slowakei', NL: 'den Niederlanden' }; // „in der Schweiz“ statt „in Schweiz“
const inLand = id => IN_LAND[id] || (land(id) || {}).name || '';
const zielVon = (lid, zid) => (land(lid) && land(lid).ziele.find(z => z.id === zid)) || (EIGEN[zid] && EIGEN[zid].land === lid ? EIGEN[zid] : undefined);
const ziel = x => zielVon(x.land, x.ziel);
// „Dein Halt“ ist immer das zuletzt gewählte Ziel; die Route selbst ist nach Fahrzeit sortiert
const letzter = () => st.halte.reduce((a, x) => !a || x.nr > a.nr ? x : a, null);
const besucht = (lid, zid) => st.halte.some(x => x.land === lid && x.ziel === zid);
const hier = () => st.halte.length ? ziel(letzter()) : D.start;
const hierLngLat = () => [hier().lon, hier().lat];
const schlafOption = x => ziel(x).schlafen.find(s => s.art === x.schlaf);

/* ---------- Entfernungen (Schätzung) ---------- */
function luftKm(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(s));
}
const bahnKm = (a, b) => luftKm(a, b) * 1.3; // Gleise fahren Umwege
// Fahrzeit: ab/bis Leipzig die echte Zeit aus den Daten (Feld „std“),
// sonst Schätzung aus der Luftlinie, abgeglichen mit echten Fahrplänen (2026)
const schaetzStd = luft => .018 * Math.pow(Math.max(luft, 5), .961);
// Ziele, die nur per Regionalzug angebunden sind (Feld „anschluss“ in Std), brauchen länger als die Luftlinie sagt
const zuschlag = z => z.anschluss || 0;
function bahnStd(a, b) {
  if (a === D.start && b.std) return b.std;
  if (b === D.start && a.std) return a.std;
  return schaetzStd(luftKm(a, b)) + zuschlag(a) + zuschlag(b);
}
function zeitText(std) {
  const halbe = Math.max(1, Math.round(std * 2));
  const ganz = Math.floor(halbe / 2);
  return 'ca. ' + (ganz ? ganz : '') + (halbe % 2 ? '½' : '') + ' Std';
}
const kmText = km => 'ca. ' + (Math.round(km / 10) * 10) + ' km';
const weg = (a, b) => { const km = bahnKm(a, b), std = bahnStd(a, b); return { km, std, zeit: zeitText(std), kmText: kmText(km) }; };

/* ---------- Nachtzüge (B44) ----------
   Inhalte: daten/reise.json → nachtzuege [{ von, nach, zug, zeit, preis, platz, frauen, extra? }] (von/nach = Ziel-ID oder 'start').
   Ein Halt mit nz:true kommt im Nachtzug an – aber nur, wenn es vom Vorgänger in der (sortierten) Route
   wirklich einen gibt. Sonst zählt er wie eine normale Fahrt. Die Nacht im Zug kostet die Reservierung. */
const ortId = p => p === D.start ? 'start' : p.id;
const nachtzugZwischen = (a, b) => a && b && !a.eigen && !b.eigen ? (D.nachtzuege || []).find(n => n.von === ortId(a) && n.nach === ortId(b)) || null : null;
const vorgaenger = (x, halte = st.halte) => { const i = halte.indexOf(x); return i > 0 ? ziel(halte[i - 1]) : D.start; };
const nachtzugVon = (x, halte = st.halte) => x.nz ? nachtzugZwischen(vorgaenger(x, halte), ziel(x)) : null;

/* ---------- Zu zweit (Entscheidung 29.11.: Begleitung neutral) ----------
   Zu zweit teilt man Zimmer und Zeltplatz. Die Kasse zählt nur Annelies Anteil;
   Hostelbett und Nachtzug-Platz zahlt jede selbst. */
const ANTEIL = { pension: .5, camping: .6 };
const anteil = art => st.zweit ? (ANTEIL[art] || 1) : 1;
const nachtPreis = s => Math.round(s.preis * anteil(s.art));
// Schlafplatz zur gewählten Reisezeit meist zu? (Feld „saison“ in reise.json)
const zuInSaison = s => s.saison === 'sommer' ? (st.wann === 'fm' || st.wann === 'on') : s.saison === 'apr-okt' ? st.wann === 'fm' : false;

/* ---------- Interrail-Pass und Reisekasse ---------- */
function passFuer(reiseTage, dauerTage) {
  const ok = D.pass.stufen.filter(p => p.art === 'flex'
    ? reiseTage <= p.tage && dauerTage <= p.monate * 30
    : dauerTage <= p.dauer);
  return ok.sort((a, b) => a.preis - b.preis)[0] || null;
}
function reiseDaten(halte = st.halte) {
  const imZug = halte.filter(x => nachtzugVon(x, halte)).length; // Nächte im Nachtzug
  const naechte = halte.reduce((a, x) => a + x.naechte, 0) + imZug;
  // Hinfahrt + jede Weiterfahrt nach einer Nacht (auch nach einer Nacht im Zug).
  // Interrail: eine Nachtzugfahrt braucht nur den Abfahrtstag als Reisetag.
  const reiseTage = 1 + halte.filter(x => x.naechte > 0 || nachtzugVon(x, halte)).length;
  return { naechte, reiseTage, dauer: Math.max(naechte + 1, reiseTage) };
}
// B61: verständliche Pass-Namen statt Fachwort „Reisetage“
const monate = n => n === 1 ? '1 Monat' : n + ' Monate';
const passName = p => p.art === 'flex' ? `Pass für ${p.tage} Zugtage (${monate(p.monate)} gültig)` : `Pass für ${p.dauer === 31 ? '1 Monat' : p.dauer + ' Tage'} am Stück`;
const passBedarf = r => r.pass.art === 'flex'
  ? `du brauchst ${r.reiseTage} davon (${r.reiseTage <= 2 ? 'Hin- und Heimfahrt' : `Hinfahrt, ${r.reiseTage - 2}× weiter, Heimfahrt`}) · ${r.dauer} Tage unterwegs`
  : `du bist ${r.dauer} Tage unterwegs und fährst so oft du willst`;
function planPass() { // Empfehlung aus „Wie lange?“, bevor geplant ist
  if (!st.wochen) return null;
  const dauer = st.wochen * 7;
  return passFuer(Math.max(3, Math.ceil(dauer / 3)), dauer);
}
function rechnen(halte = st.halte) {
  const r = { budget: D.budget, pass: null, posten: [], rest: D.budget, zuLang: false };
  if (!halte.length) return r;
  const rd = reiseDaten(halte);
  Object.assign(r, rd);
  r.pass = passFuer(rd.reiseTage, rd.dauer);
  if (!r.pass) { r.zuLang = true; r.pass = D.pass.stufen.reduce((a, b) => a.preis > b.preis ? a : b); }
  r.posten = [];
  halte.forEach(x => {
    const n = nachtzugVon(x, halte);
    if (n) r.posten.push({ name: `🌙 Nachtzug nach ${ziel(x).name}`, text: `${n.platz} ab ${vorgaenger(x, halte).name} · ca. ${n.preis} €`, summe: n.preis });
    if (x.naechte > 0) {
      const s = schlafOption(x);
      const np = nachtPreis(s);
      r.posten.push({ name: ziel(x).name, text: `${x.naechte} ${x.naechte === 1 ? 'Nacht' : 'Nächte'} ${D.schlafArten[x.schlaf].name} × ca. ${np} €${np !== s.preis ? ' (dein Anteil zu zweit)' : ''}`, summe: x.naechte * np });
    }
  });
  r.rest = D.budget - r.pass.preis - r.posten.reduce((a, b) => a + b.summe, 0);
  return r;
}

let kassenStand = null, passStand = null;
// B74: Wechselt der Pass (z. B. vom Tipp zum Pass, den die Route wirklich braucht), sagt die Kasse kurz, um wie viel
function passWechselZeigen(r) {
  const preis = r.pass ? r.pass.preis : (planPass() || {}).preis || null;
  const vorher = passStand; passStand = preis;
  if (!r.pass || !preis || vorher === null || vorher === preis) return;
  const d = preis - vorher, el = $('kasse-pass');
  el.textContent = `🎫 Pass ${d < 0 ? 'günstiger' : 'teurer'}: ${d < 0 ? '−' : '+'}${Math.abs(Math.round(d))} €`;
  el.classList.toggle('plus', d < 0);
  el.classList.remove('zeigen'); void el.offsetWidth; el.classList.add('zeigen');
}
function kasseZeigen() {
  const r = rechnen(), el = $('kasse-zahl');
  $('kasse').classList.toggle('knapp', r.rest < 40);
  passWechselZeigen(r);
  if (kassenStand === null || ruhig) { el.textContent = Math.round(r.rest); kassenStand = r.rest; return; }
  const von = kassenStand, diff = r.rest - von;
  kassenStand = r.rest;
  if (!diff) return;
  const d = $('kasse-delta');
  d.textContent = (diff > 0 ? '+' : '−') + Math.abs(Math.round(diff)) + ' €';
  d.classList.toggle('plus', diff > 0);
  d.classList.remove('zeigen'); void d.offsetWidth; d.classList.add('zeigen');
  tween(900, t => { el.textContent = Math.round(von + diff * t); });
}
function kasseDetails() {
  const r = rechnen();
  let zeilen = '';
  if (r.pass) {
    zeilen += `<tr><td>Interrail-Pass<small>${esc(passName(r.pass))}: ${esc(passBedarf(r))}</small></td><td>− ${euro(r.pass.preis)}</td></tr>`;
    r.posten.forEach(p => { zeilen += `<tr><td>${esc(p.name)}<small>${esc(p.text)}</small></td><td>− ${euro(p.summe)}</td></tr>`; });
  } else {
    const p = planPass();
    zeilen = `<tr><td colspan="2">Noch alles drin. Such dir deinen ersten Halt aus!${p ? `<small>Dein Pass-Tipp: ${esc(passName(p))} für ca. ${euro(p.preis)}. Der Preis passt sich deiner Route an.</small>` : ''}</td></tr>`;
  }
  dialog(`<h2 id="dialog-titel">Deine Reisekasse</h2>
    <table class="rechnung"><tr><td>Startguthaben</td><td>${euro(r.budget)}</td></tr>${zeilen}
    <tr class="endsumme"><td>Übrig</td><td>${euro(r.rest)}</td></tr></table>
    <p class="klein-text">Alles Schätzwerte (${esc(D.pass.zusatz)}, ${esc(D.pass.stand)}). Essen und Reservierungen für Tageszüge sind nicht drin. Gebucht ist nichts – du entscheidest unterwegs.</p>
    <button class="knopf knopf-blau" data-tun="zu">Schließen</button>`);
}

/* ---------- Kleine Helfer ---------- */
function tween(dauer, fn) {
  return new Promise(ok => {
    if (ruhig) { fn(1); return ok(); }
    const t0 = performance.now();
    const schritt = jetzt => {
      const t = Math.min(1, (jetzt - t0) / dauer);
      fn(t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      t < 1 ? requestAnimationFrame(schritt) : ok();
    };
    requestAnimationFrame(schritt);
  });
}
function dialog(html) { $('dialog-inhalt').innerHTML = html; $('dialog').hidden = false; const k = $('dialog-inhalt').querySelector('button:not([data-spiel])'); if (k) k.focus(); }
const dialogZu = () => { spielerAlleZu($('dialog-inhalt')); $('dialog').hidden = true; setTimeout(postWeiter, 400); };

/* =========================================================
   Vollbild-Seiten
   ========================================================= */
const seite = $('seite');
let seiteArt = ''; // B69: welche Vollbild-Seite gerade offen ist (für die Zurück-Geste)
function seiteZeigen(html, blau = true) {
  seite.className = 'seite' + (blau ? ' blau' : '');
  seite.innerHTML = html;
  seite.hidden = false;
  seite.scrollTop = 0;
  $('sheet').innerHTML = '';
}
const seiteZu = () => { seite.hidden = true; seite.innerHTML = ''; seiteArt = ''; };
const punkte = (an, n = 3) => `<div class="schritt-punkte" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i === an ? 'an' : ''}"></i>`).join('')}</div>`;

function ticketZeigen(ausMenue) {
  seiteZeigen('', false); seiteArt = 'ticket';
  seite.appendChild($('ticket-vorlage').content.cloneNode(true));
  if (ausMenue) seite.querySelector('[data-tun="ticket-weiter"]').textContent = 'Zurück zur Karte';
  seite.dataset.ausMenue = ausMenue ? '1' : '';
  // Deko-Code auf dem Ticket (kein echter Code)
  let r = 7, z = '';
  const zufall = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const rand = x < 7 && y < 7 || x > 13 && y < 7 || x < 7 && y > 13;
    const an = rand ? (Math.max(Math.abs(x % 14 - 3), Math.abs(y % 14 - 3)) !== 2) : zufall() > .5;
    if (an) z += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  seite.querySelector('.ticket-code').innerHTML = z;
}

function wieZeigen(ausMenue) {
  const p = planPass();
  seiteZeigen(`<div class="seite-innen">
    ${ausMenue ? '' : punkte(0, 4)}
    <h1>So funktioniert’s</h1>
    <p class="unter">Mit den 500 € kaufst du dir einen Interrail-Pass und bezahlst deine Schlafplätze.</p>
    <ol class="schritte">
      <li><span class="nr" style="background:var(--sonne)">🗺️</span><span><b>Route planen</b>Hier in der App: Land für Land, Halt für Halt. Die Reisekasse rechnet mit.</span></li>
      <li><span class="nr" style="background:#ffd6ea">🎫</span><span><b>Interrail-Pass kaufen</b>Kurz vor der Reise auf der <a href="${esc(D.pass.kaufen)}" target="_blank" rel="noopener">offiziellen Interrail-Seite</a>${p ? `. Dein Tipp: ${esc(passName(p))}, ca. ${euro(p.preis)}` : '. Welcher Pass passt, zeigt dir die App'}. <button class="text-link" data-tun="pass-hilfe">So geht’s</button></span></li>
      <li><span class="nr" style="background:#dfe6ff">🚆</span><span><b>Losfahren</b>Mit dem Pass steigst du einfach in die Züge. Schlafplätze kannst du unterwegs spontan buchen.</span></li>
    </ol>
    <div class="knoepfe"><button class="knopf" data-tun="${ausMenue ? 'zur-karte' : 'wie-weiter'}">${ausMenue ? 'Zurück zur Karte' : 'Verstanden'}</button></div>
  </div>`);
  seiteArt = 'wie'; seite.dataset.ausMenue = ausMenue ? '1' : '';
}

const WANN = [
  { id: 'fm', name: 'Februar – März', text: 'Vorlesungen enden am 6. Februar, ruhig und günstig', tag: 'Tipp' },
  { id: 'aj', name: 'April – Juni', text: 'Frühling, angenehm warm' },
  { id: 'js', name: 'Ende Juli – September', text: 'meist vorlesungsfrei, mehr los' },
  { id: 'on', name: 'Oktober – November', text: 'bunter Herbst, wenig Touristen' }
];
const frageZurueck = text => `<button class="zurueck" data-tun="frage-zurueck">← ${text}</button>`;
function wannZeigen(ausMenue) {
  seiteZeigen(`<div class="seite-innen">
    ${frageZurueck(st.plan ? 'zurück zur Karte' : 'zurück')}
    ${punkte(1, 4)}
    <h1>Wann ungefähr?</h1>
    <p class="unter">Nur grob, damit die App den günstigsten Pass findet. Du kannst es jederzeit ändern.</p>
    <div class="wahl-gitter">${WANN.map(w => `<button class="wahl ${st.wann === w.id ? 'an' : ''}" data-wann="${w.id}"><b>${w.name}</b><span>${w.text}</span>${w.tag ? `<span class="tag">${w.tag}</span>` : ''}</button>`).join('')}</div>
    <div class="knoepfe"><button class="knopf knopf-hell" data-wann="offen">Weiß ich noch nicht</button></div>
  </div>`);
  seiteArt = 'wann'; seite.dataset.ausMenue = ausMenue ? '1' : '';
}

function dauerZeigen() {
  const optionen = [1, 2, 3, 4].map(w => {
    const p = passFuer(Math.max(3, Math.ceil(w * 7 / 3)), w * 7);
    return `<button class="wahl ${st.wochen === w ? 'an' : ''}" data-wochen="${w}"><b>${w} ${w === 1 ? 'Woche' : 'Wochen'}</b><span>Pass ab ca. ${euro(p.preis)}</span></button>`;
  }).join('');
  seiteZeigen(`<div class="seite-innen">
    ${frageZurueck('zurück')}
    ${punkte(2, 4)}
    <h1>Wie lange?</h1>
    <p class="unter">Ungefähr reicht. Unterwegs darfst du jederzeit länger bleiben.</p>
    <div class="wahl-gitter">${optionen}</div>
    <div class="knoepfe"><button class="knopf knopf-hell" data-wochen="0">Weiß ich noch nicht</button></div>
  </div>`);
  seiteArt = 'dauer';
}

function mitWemZeigen() {
  const w = (wert, titel, text) => `<button class="wahl ${st.zweit === wert ? 'an' : ''}" data-zweit="${wert ? 1 : 0}"><b>${titel}</b><span>${text}</span></button>`;
  seiteZeigen(`<div class="seite-innen">
    ${frageZurueck('zurück')}
    ${punkte(3, 4)}
    <h1>Allein oder zu zweit?</h1>
    <p class="unter">Zu zweit teilt ihr euch Zimmer und Zelt, dann rechnet die Kasse nur mit deinem Anteil. Du kannst es jederzeit ändern.</p>
    <div class="wahl-gitter">${w(false, 'Allein', 'Hostelbett oder eigenes Zimmer')}${w(true, 'Zu zweit', 'Zimmer und Zelt teilen')}</div>
    <div class="knoepfe"><button class="knopf knopf-hell" data-zweit="offen">Weiß ich noch nicht</button></div>
  </div>`);
  seiteArt = 'mitwem';
}

function passTippZeigen() {
  const p = planPass();
  const wann = WANN.find(w => w.id === st.wann);
  seiteZeigen(`<div class="seite-innen">
    <h1>${p ? 'Dein Pass-Tipp' : 'Alles klar!'}</h1>
    ${p ? `<div class="pass-karte">
        <span class="pass-preis">ca. ${euro(p.preis)}</span>
        <span class="pass-name">${esc(D.pass.name)}: ${esc(passName(p))}</span>
        <p>${p.art === 'flex' ? `Du fährst an ${p.tage} Tagen deiner Wahl, dazwischen bleibst du so lange, wie du magst.` : 'Du fährst jeden Tag so viel Zug, wie du willst.'} ${esc(D.pass.zusatz)}, ${esc(D.pass.stand)}.</p>
        <p><b>Der Preis passt sich deiner Route an.</b> Sobald du Halte planst, rechnet die App mit dem Pass, der wirklich passt. Oft wird er dann günstiger. Kaufen musst du ihn erst kurz vor der Reise.</p>
      </div>
      <p class="unter">Übrig für Schlafplätze: ca. ${euro(D.budget - p.preis)}${wann ? ` · Reisezeit: ${esc(wann.name)}` : ''}${st.zweit ? ' · zu zweit' : ''}</p>`
    : `<p class="unter">Sobald du deine ersten Halte planst, sucht die App automatisch den günstigsten Pass aus.</p>`}
    <div class="knoepfe">
      <button class="knopf" data-tun="zur-karte">Zur Karte</button>
      <button class="knopf knopf-leise" data-tun="plan-aendern">Reiseplan ändern</button>
    </div>
  </div>`);
  seiteArt = 'passtipp';
}

seite.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.wann) { st.wann = b.dataset.wann; speichern(); return dauerZeigen(); }
  if (b.dataset.wochen) { st.wochen = +b.dataset.wochen || 0; speichern(); return mitWemZeigen(); }
  if (b.dataset.zweit) { st.zweit = b.dataset.zweit === 'offen' ? null : b.dataset.zweit === '1'; speichern(); kasseZeigen(); return passTippZeigen(); }
  switch (b.dataset.tun) {
    case 'ticket-weiter':
      st.ticket = true; postMerken('ticket', true); speichern();
      return seite.dataset.ausMenue ? zurKarte() : (st.wie ? (st.plan ? zurKarte() : wannZeigen()) : wieZeigen());
    case 'wie-weiter': st.wie = true; speichern(); return st.plan ? zurKarte() : wannZeigen();
    case 'plan-aendern': return wannZeigen();
    case 'zur-karte': st.plan = true; speichern(); return zurKarte();
    case 'pass-hilfe': return passHilfeZeigen(seite.dataset.zurueck || 'wie');
    case 'pass-zurueck': return passHilfeZurueck();
    case 'frage-zurueck': return zurueckSchritt();
  }
});

function start() {
  if (!st.ticket) return ticketZeigen();
  if (!st.wie) return wieZeigen();
  if (!st.plan) return wannZeigen();
  zurKarte();
}
function zurKarte() {
  seiteZu();
  kasseZeigen();
  menueZeigenEinmal();
  setTimeout(() => { datumsPost(); postWeiter(); }, 1500);
  if (st.beendet) return zeigeEnde(false);
  if (st.halte.length) return zeigeHalt();
  return zeigeLaender();
}

// B66: Beim ersten Kartenbesuch leuchtet „☰ Fahrplan“ einmal kurz auf
function menueZeigenEinmal() {
  if (st.anim.menue) return;
  st.anim = Object.assign({}, st.anim, { menue: true }); speichern();
  const k = $('menue-knopf');
  setTimeout(() => { k.classList.add('puls'); setTimeout(() => k.classList.remove('puls'), 3600); }, 700);
}

/* =========================================================
   Karte
   ========================================================= */
let map, kartenBereit, lokMarker, lokEl;
let marker = [];
const markerWeg = () => { marker.forEach(m => m.remove()); marker = []; namenOrdnen(); };
const LAND_BOX = {};

/* B56: Namen auf der Karte überlappen nicht. Jeder Name sucht sich einen freien Platz am Punkt
   (unten, rechts, links, oben). Wichtigere Ziele (weiter vorn in der Liste) dürfen zuerst wählen.
   Findet ein Name keinen Platz, bleibt nur der Punkt (antippbar); beim Hineinzoomen kommt er zurück.
   Die Lok wird kleiner, solange Ziele zu sehen sind, und kein Name liegt unter ihr oder unter den Knöpfen. */
let ordnenGeplant = false;
function namenOrdnen() {
  if (ordnenGeplant) return;
  ordnenGeplant = true;
  requestAnimationFrame(() => { ordnenGeplant = false; namenJetzt(); });
}
const NAME_PLATZ = ['', 'pos-r', 'pos-l', 'pos-o'];
function namenJetzt() {
  const pins = marker.map(m => m.getElement()).filter(el => el.classList.contains('pin') && el.querySelector('.pin-name'));
  if (lokEl) lokEl.classList.toggle('klein', pins.length > 0 || map.getZoom() < 6); // B75: in der Europa-Ansicht kleiner
  if (!pins.length) return;
  const rect = e => e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null;
  const sperre = [rect(lokEl), rect($('kasse')), rect($('menue-knopf')), rect($('reise-knopf'))].filter(r => r && r.width);
  const unten = Math.min(innerHeight, rect(sheet) ? rect(sheet).top : innerHeight);
  const punkte = pins.map(el => el.querySelector('.pin-punkt').getBoundingClientRect());
  const ueber = (a, b, r) => a.left < b.right + r && a.right > b.left - r && a.top < b.bottom + r && a.bottom > b.top - r;
  const frei = [];
  pins.forEach((el, i) => {
    const d = punkte[i], nb = el.querySelector('.pin-name').getBoundingClientRect();
    const w = nb.width, h = nb.height, cx = (d.left + d.right) / 2, cy = (d.top + d.bottom) / 2;
    const box = (l, t) => ({ left: l, top: t, right: l + w, bottom: t + h });
    const kandidaten = [box(cx - w / 2, d.bottom + 4), box(d.right + 6, cy - h / 2), box(d.left - 6 - w, cy - h / 2), box(cx - w / 2, d.top - 4 - h)];
    const passt = n => n.left >= 2 && n.right <= innerWidth - 2 && n.top >= 0 && n.bottom <= unten - 4
      && !frei.some(f => ueber(n, f, 3))
      && !punkte.some((p, j) => j !== i && ueber(n, p, 1))
      && !sperre.some(s => ueber(n, s, 0));
    const k = d.bottom > 0 && d.top < unten ? kandidaten.findIndex(passt) : -1;
    NAME_PLATZ.forEach((c, n) => c && el.classList.toggle(c, n === k));
    el.classList.toggle('ohne-name', k < 0);
    if (k >= 0) frei.push(kandidaten[k]);
  });
}

function karteStarten() {
  map = new maplibregl.Map({
    container: 'karte',
    style: 'https://tiles.openfreemap.org/styles/positron',
    center: [D.start.lon + 1.5, D.start.lat - .6], zoom: 5.4,
    attributionControl: { compact: true },
    dragRotate: false, pitchWithRotate: false, touchPitch: false
  });
  map.touchZoomRotate.disableRotation();
  kartenBereit = new Promise(ok => map.on('load', async () => {
    einfaerben();
    document.querySelectorAll('.maplibregl-compact-show').forEach(e => e.classList.remove('maplibregl-compact-show')); // Kartennachweis klein
    ebenenAnlegen();
    lokSetzen();
    flaggen().catch(() => {});
    ok();
  }));
}

function einfaerben() {
  const f = { wasser: css('--wasser'), land: css('--land'), gruen: css('--gruen'), strasse: css('--strasse'), grenze: css('--grenze') };
  for (const l of map.getStyle().layers) {
    const id = l.id;
    try {
      if (l.type === 'background') map.setPaintProperty(id, 'background-color', f.land);
      else if (l.type === 'fill' && /water/.test(id)) map.setPaintProperty(id, 'fill-color', f.wasser);
      else if (l.type === 'line' && /waterway/.test(id)) map.setPaintProperty(id, 'line-color', f.wasser);
      else if (l.type === 'fill' && /(park|wood|grass|landcover)/.test(id)) map.setPaintProperty(id, 'fill-color', f.gruen);
      else if (l.type === 'line' && /(highway|road|motorway|trunk|primary|secondary)/.test(id)) map.setPaintProperty(id, 'line-color', f.strasse);
      else if (l.type === 'line' && /boundary/.test(id)) map.setPaintProperty(id, 'line-color', f.grenze);
      else if (l.type === 'symbol' && map.getLayoutProperty(id, 'text-field') && /(place|country|state|water_name|label)/.test(id)) {
        map.setLayoutProperty(id, 'text-field', ['coalesce', ['get', 'name:de'], ['get', 'name']]);
      }
    } catch (e) {}
  }
}

function ebenenAnlegen() {
  const ersteSchrift = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
  // Länder zum Antippen (nur die angebotenen werden eingefärbt)
  map.addSource('laender', { type: 'geojson', data: GEO });
  map.addLayer({ id: 'laender-wahl', type: 'fill', source: 'laender', filter: ['in', ['get', 'id'], ['literal', []]],
    paint: { 'fill-color': css('--sonne'), 'fill-opacity': .28 } }, ersteSchrift);
  map.addLayer({ id: 'laender-rand', type: 'line', source: 'laender', filter: ['in', ['get', 'id'], ['literal', []]],
    paint: { 'line-color': css('--akzent'), 'line-width': 2 } }, ersteSchrift);
  map.on('click', 'laender-wahl', e => {
    const id = e.features[0] && e.features[0].properties.id;
    if (ansicht === 'laender' && id && land(id) && land(id).ziele.length) zeigeZiele(id);
  });
  map.on('mouseenter', 'laender-wahl', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'laender-wahl', () => { map.getCanvas().style.cursor = ''; });
  map.on('move', namenOrdnen); map.on('resize', namenOrdnen);
  sheet.addEventListener('transitionend', namenOrdnen);
  if (window.ResizeObserver) new ResizeObserver(namenOrdnen).observe(sheet);
  // Strecke
  const leer = { type: 'FeatureCollection', features: [] };
  map.addSource('route', { type: 'geojson', data: leer });
  map.addSource('heim', { type: 'geojson', data: leer });
  map.addLayer({ id: 'route-rand', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 9 } });
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': css('--zweit'), 'line-width': 5 } });
  map.addLayer({ id: 'heim', type: 'line', source: 'heim', layout: { 'line-cap': 'round' }, paint: { 'line-color': css('--akzent'), 'line-width': 4, 'line-dasharray': [1.5, 2] } });
  // Kästen der Länder (nur größte Fläche, damit Überseegebiete nicht stören)
  for (const f of GEO.features) {
    let best = null, flaeche = -1;
    for (const poly of f.geometry.coordinates) {
      const xs = poly[0].map(p => p[0]), ys = poly[0].map(p => p[1]);
      const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const a = (b[2] - b[0]) * (b[3] - b[1]);
      if (a > flaeche) { flaeche = a; best = b; }
    }
    LAND_BOX[f.properties.id] = best;
  }
}

/* Blasse Flaggen: ein Bild über Europa, jede Flagge einmal pro Land in die Grenzen geschnitten */
const EU = { w: -25, e: 45, n: 71.5, s: 34 };
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const svgBild = id => new Promise(res => {
  const img = new Image();
  img.onload = () => res(img); img.onerror = () => res(null);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="300" height="200" preserveAspectRatio="none">${FLAGGEN[id]}</svg>`);
});
async function flaggen() {
  const W = 2048, H = Math.round(W * (merc(EU.n) - merc(EU.s)) / ((EU.e - EU.w) * Math.PI / 180));
  const xy = ([lon, lat]) => [(lon - EU.w) / (EU.e - EU.w) * W, (merc(EU.n) - merc(lat)) / (merc(EU.n) - merc(EU.s)) * H];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (const f of GEO.features) {
    const id = f.properties.id; if (!FLAGGEN[id]) continue;
    const img = await svgBild(id); if (!img) continue;
    let gross = null, flaeche = -1;
    g.save(); g.beginPath();
    for (const poly of f.geometry.coordinates) {
      const pts = poly[0].map(xy);
      pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
      g.closePath();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const a = (b[2] - b[0]) * (b[3] - b[1]);
      if (a > flaeche) { flaeche = a; gross = b; }
    }
    g.clip();
    g.drawImage(img, gross[0], gross[1], gross[2] - gross[0], gross[3] - gross[1]);
    g.restore();
  }
  map.addSource('flaggen', { type: 'image', url: c.toDataURL('image/png'), coordinates: [[EU.w, EU.n], [EU.e, EU.n], [EU.e, EU.s], [EU.w, EU.s]] });
  map.addLayer({ id: 'flaggen', type: 'raster', source: 'flaggen',
    paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, .22, 6.5, .14, 8, 0], 'raster-fade-duration': 0 } }, 'laender-wahl');
}

function lokSetzen() {
  const halter = document.createElement('div');
  halter.innerHTML = `<div class="lok"><svg viewBox="0 0 132 62" aria-hidden="true">
    <g stroke="#14142b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M54 10 L62 2 L70 10 M56 2 H68" fill="none" stroke-width="2.5"/>
      <rect x="1.5" y="53" width="129" height="6" rx="3" fill="#7f8c8d"/>
      <circle cx="28" cy="47" r="6" fill="#607d8b"/><circle cx="42" cy="47" r="6" fill="#607d8b"/>
      <circle cx="88" cy="47" r="6" fill="#607d8b"/><circle cx="102" cy="47" r="6" fill="#607d8b"/>
      <path d="M8 10 H98 Q105 10 109 15 L126 35 Q129 40 124 44 H8 Q4 44 4 40 V14 Q4 10 8 10 Z" fill="#f4f5f7"/>
      <path d="M5.5 32 H118 L125 37 Q127 42 123 42.5 H8 Q5.5 42.5 5.5 40 Z" fill="#f44336" stroke="none"/>
      <path d="M4 32 H70 M78 32 H119" fill="none"/>
      <path d="M8 10 H98 Q105 10 109 15 L126 35 Q129 40 124 44 H8 Q4 44 4 40 V14 Q4 10 8 10 Z" fill="none"/>
      <rect x="11" y="15" width="16" height="24" rx="4" fill="#03a9f4"/>
      <path d="M16 21 H22 M16 27 H22" stroke-width="2.5"/>
      <rect x="45" y="14" width="25" height="23" rx="5" fill="#03a9f4"/>
      <rect x="76" y="14" width="20" height="16" rx="4" fill="#03a9f4"/>
      <path d="M101 15 H107 L119 30 H101 Z" fill="#03a9f4"/>
      <circle cx="121" cy="38" r="2.2" fill="#ffe14d" stroke-width="1.5"/>
    </g></svg><img src="bilder/annelie.jpg" alt=""></div>`;
  lokEl = halter.firstElementChild;
  // B75: Lok steht ein Stück über dem Punkt, damit der Name des Halts frei bleibt
  lokMarker = new maplibregl.Marker({ element: halter, anchor: 'bottom', offset: [0, -14] }).setLngLat(hierLngLat()).addTo(map);
}

function streckeZeichnen(zug) { // zug: { von, p, ohne } = Fahrstück während der Animation
  if (!map.getSource('route')) return;
  const halte = st.halte.filter(x => !zug || x !== zug.ohne);
  const coords = [[D.start.lon, D.start.lat], ...halte.map(x => { const z = ziel(x); return [z.lon, z.lat]; })];
  const linie = c => c.slice(1).map((p, i) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [c[i], p] } }));
  const fc = f => ({ type: 'FeatureCollection', features: f });
  const route = linie(coords);
  if (zug && !st.beendet) route.push(...linie([zug.von, zug.p]));
  map.getSource('route').setData(fc(route));
  const heim = st.beendet && halte.length ? (zug ? [zug.von, zug.p] : [coords[coords.length - 1], coords[0]]) : [];
  map.getSource('heim').setData(fc(linie(heim)));
}
let haltPunkte = [];
function haltPunkteZeichnen() {
  haltPunkte.forEach(m => m.remove()); haltPunkte = [];
  const setze = (lnglat, start) => {
    const el = document.createElement('div'); el.className = 'pin-halt' + (start ? ' start' : '');
    haltPunkte.push(new maplibregl.Marker({ element: el }).setLngLat(lnglat).addTo(map));
  };
  setze([D.start.lon, D.start.lat], true);
  st.halte.forEach(x => { const z = ziel(x); setze([z.lon, z.lat]); });
}
function karteAktualisieren() {
  if (!lokMarker) return;
  streckeZeichnen();
  haltPunkteZeichnen();
  lokMarker.setLngLat(st.beendet ? [D.start.lon, D.start.lat] : hierLngLat());
}
function laenderMarkieren(ids) {
  const f = ['in', ['get', 'id'], ['literal', ids]];
  map.setFilter('laender-wahl', f); map.setFilter('laender-rand', f);
}

/* Kamera: lässt oben Platz für die Kasse und unten für die Fläche */
function blickAuf(punkte, maxZoom = 9, dauer = 1400) {
  const sh = $('sheet').offsetHeight || 0;
  const unten = Math.min(sh, innerHeight * .62) + 20;
  const b = new maplibregl.LngLatBounds();
  punkte.forEach(p => b.extend(p));
  const pad = { top: 150, bottom: unten, left: 100, right: 100 };
  if (innerHeight - pad.top - pad.bottom < 140) pad.bottom = Math.max(20, innerHeight - pad.top - 140);
  map.stop();
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); // alten Rand vom Tipp-Zoom vergessen
  map.fitBounds(b, { padding: pad, maxZoom, duration: ruhig ? 0 : dauer });
  namenOrdnen();
}
const boxPunkte = id => { const b = LAND_BOX[id]; return b ? [[b[0], b[1]], [b[2], b[3]]] : []; };

/* Zug fährt von a nach b */
let faehrt = false;
async function fahren(von, nach, ohne) {
  faehrt = true;
  lokEl.classList.toggle('links', nach[0] < von[0]);
  blickAuf([von, nach], 9, 900);
  await warte(ruhig ? 0 : 950);
  await tween(2200, t => {
    const p = [von[0] + (nach[0] - von[0]) * t, von[1] + (nach[1] - von[1]) * t];
    lokMarker.setLngLat(p);
    streckeZeichnen({ von, p, ohne });
  });
  faehrt = false;
}

/* =========================================================
   Bildschirme unten (Sheet)
   ========================================================= */
const sheet = $('sheet');
let ansicht = null, aktLand = null, aktZiel = null, entwurf = null;
// aktHalt: der Halt, den Annelie gerade ansieht oder ändert (B52); vonReise: geöffnet über „Meine Reise“
let aktHalt = null, vonReise = false;
function sheetSetzen(html) { sheet.innerHTML = `<div class="griff"></div>${html}`; sheet.scrollTop = 0; reiseKnopfZeigen(); }
// Knopf „Meine Reise“ auf der Karte (B53): sobald es Halte gibt, außer in der Übersicht selbst und während der Fahrt
function reiseKnopfZeigen() {
  const k = $('reise-knopf'); if (!k) return;
  k.hidden = !(D && st.halte.length && ansicht !== 'ende' && ansicht !== 'fahrt');
  $('reise-zahl').textContent = st.halte.length;
}
$('reise-knopf').addEventListener('click', () => { if (!faehrt) zeigeEnde(false); });
const haltNr = x => st.halte.indexOf(x) + 1;
const schlafKurz = x => x.naechte ? `${x.naechte} ${x.naechte === 1 ? 'Nacht' : 'Nächte'} · ${D.schlafArten[x.schlaf].name}` : 'Nur Durchfahrt';
// Zugverbindung ansehen (B60): Öffi-Route in Google Maps, ohne Konto (bahn.de lässt sich nicht verlässlich vorausfüllen)
const ortSuche = p => p === D.start ? 'Leipzig Hauptbahnhof'
  : p.eigen ? [p.name, p.landName].filter(Boolean).join(', ')
  : p.name.split(/ & | \(/)[0] + ', ' + ((Object.values(D.laender).find(l => l.ziele.includes(p)) || {}).name || '');
const verbindungLink = (a, b) => 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(ortSuche(a)) + '&destination=' + encodeURIComponent(ortSuche(b)) + '&travelmode=transit';

const BALTIKUM = ['LT', 'LV', 'EE'];
function angebotLaender() {
  if (!st.halte.length) return D.startLaender;
  const lid = letzter().land, l = land(lid);
  const nah = id => { const z = naechstesZiel(id); return z ? z.km : Infinity; };
  // 1. das Land selbst und die direkten Nachbarn
  const ids = [lid, ...l.nachbarn.filter(id => id !== 'DE' && land(id))];
  // 2. „über Deutschland“ nur, was wirklich in der Nähe liegt (bis ca. 8 Std Zug)
  const weitere = Object.keys(D.laender).filter(id => !ids.includes(id) && id !== 'DE' && land(id).ziele.length)
    .sort((a, b) => nah(a) - nah(b));
  // dabei zuerst Länder, die per Zug über einen Nachbarn erreichbar sind (Litauen → Polen → Tschechien, nicht übers Meer nach Schweden)
  const ueberNachbarn = new Set(l.nachbarn.flatMap(n => (land(n) && land(n).nachbarn) || []));
  // im Baltikum nur, was ohne Fähre erreichbar ist (von Riga oder Tallinn nicht übers Meer nach Schweden)
  const perZug = id => !BALTIKUM.includes(lid) || ueberNachbarn.has(id);
  weitere.filter(id => nah(id) <= 600 && perZug(id)).forEach(id => ids.push(id));
  // 3. damit es nie in eine Sackgasse geht: mindestens zwei andere Länder mit Zielen
  const mitZielen = () => ids.filter(id => id !== lid && naechstesZiel(id)).length;
  weitere.sort((a, b) => (ueberNachbarn.has(b) - ueberNachbarn.has(a)) || (nah(a) - nah(b)));
  for (const id of weitere) { if (mitZielen() >= 2) break; if (!ids.includes(id)) ids.push(id); }
  return ids;
}
// kürzeste Fahrzeit von hier zu einem Ziel des Landes (für die Sortierung der Länder)
const naechstesZiel = lid => land(lid).ziele.filter(z => !besucht(lid, z.id))
  .map(z => weg(hier(), z)).sort((a, b) => a.km - b.km)[0] || null;

/* Überrasch mich: ein passendes Ziel auswürfeln (nah genug, noch nicht besucht, passt in die Kasse) */
function wuerfeln(laenderIds, ohne) {
  const kandidaten = laenderIds.flatMap(lid => land(lid).ziele
    .filter(z => !besucht(lid, z.id) && z.id !== ohne)
    .map(z => {
      const um = umwegKm(z) / 75; // Umweg in Stunden, wenn das Ziel gut einsortiert wird
      const probe = st.halte.concat([{ land: lid, ziel: z.id, schlaf: z.schlafen[0].art, naechte: 2 }]);
      const passt = rechnen(probe).rest >= 0;
      const gewicht = (um <= 3 ? 3 : um <= 6 ? 1 : .2) * (passt ? 3 : 1);
      return { lid, z, gewicht };
    }));
  if (!kandidaten.length) return null;
  let r = Math.random() * kandidaten.reduce((a, k) => a + k.gewicht, 0);
  return kandidaten.find(k => (r -= k.gewicht) <= 0) || kandidaten[kandidaten.length - 1];
}
let wuerfelQuelle = null; // Länder, aus denen gewürfelt wurde (für „Nochmal würfeln“)
function ueberrasch(laenderIds, ohne) {
  const k = wuerfeln(laenderIds, ohne);
  if (!k) return;
  wuerfelQuelle = laenderIds;
  zeigeFuehrer(k.lid, k.z.id, false, true);
}
const wuerfelKnopf = ids => `<button class="knopf knopf-wuerfel" data-tun="wuerfeln" data-ids="${ids.join(',')}">🎲 Überrasch mich</button>`;

async function zeigeLaender() {
  ansicht = 'laender'; aktLand = null; artQuelle = null; merkQuelle = false; ideeQuelle = null;
  const erstes = !st.halte.length;
  const liste = angebotLaender().filter(id => !(st.halte.length && id === letzter().land));
  const nah = Object.fromEntries(liste.map(id => [id, naechstesZiel(id)]));
  const sortiert = liste.slice().sort((a, b) => !!nah[b] - !!nah[a] || (nah[a] && nah[b] ? nah[a].km - nah[b].km : 0));
  // B72 (Option A): Routen-Ideen und Familienbesuch ganz oben, dann Länder, dann der Rest
  const oben = [erstes && (D.routenIdeen || []).length ? ideenKnopf() : '', familieKnopf()].filter(Boolean);
  sheetSetzen(`
    ${erstes ? '' : '<button class="zurueck" data-tun="halt">← zurück zum Halt</button>'}
    <h2>${erstes ? 'Wohin geht’s zuerst?' : 'Welches Land als Nächstes?'}</h2>
    <p class="unter">${erstes ? 'Dein Zug wartet in Leipzig. Nimm eine fertige Idee oder tipp ein Land an.' : 'Diese Länder erreichst du gut mit dem Zug.'}</p>
    ${oben.length ? `<div class="einstieg-oben">${oben.join('')}</div>${erstes ? '<p class="oder">Oder such dir ein Land aus:</p>' : ''}` : ''}
    <div class="laender">${sortiert.map(id => {
      const l = land(id), n = l.ziele.length;
      return `<button class="land-karte" data-land="${id}" ${nah[id] ? '' : 'disabled'}>${flaggeSvg(id)}<b>${esc(l.name)}</b><span>${nah[id] ? n + ' Ziele' + (erstes ? '' : ' · ab ' + nah[id].zeit.replace('ca. ', '')) : n ? 'alle besucht' : 'kommt bald'}</span></button>`;
    }).join('')}</div>
    ${sortiert.some(id => nah[id]) ? `<p class="oder">Oder sag, worauf du Lust hast:</p>
    <div class="reisearten">${D.reisearten.map(a => `<button class="reiseart" data-art="${a.id}"><span aria-hidden="true">${a.icon}</span>${esc(a.name)}</button>`).join('')}</div>
    ${wuerfelKnopf(sortiert.filter(id => nah[id]))}` : ''}
    ${wunschKnopf('laender')}`);
  await kartenBereit;
  markerWeg(); karteAktualisieren();
  const mitInhalt = sortiert.filter(id => land(id).ziele.length);
  laenderMarkieren(mitInhalt);
  blickAuf([...sortiert.flatMap(boxPunkte), hierLngLat()], 6.5);
}

async function zeigeZiele(lid) {
  ansicht = 'ziele'; aktLand = lid; artQuelle = null; merkQuelle = false; ideeQuelle = null;
  const l = land(lid), vonHier = hier();
  const ziele = l.ziele.map(z => ({ z, w: weg(vonHier, z), war: besucht(lid, z.id), um: umwegKm(z) }))
    .sort((a, b) => a.war - b.war || a.um - b.um);
  const naechstes = ziele.find(x => !x.war);
  const zurueck = st.halte.length && letzter().land === lid ? ['halt', 'zurück zum Halt'] : ['laender', 'anderes Land'];
  sheetSetzen(`
    <button class="zurueck" data-tun="${zurueck[0]}">← ${zurueck[1]}</button>
    <h2>Wohin in ${esc(inLand(lid))}?</h2>
    ${steckbrief(l)}
    <p class="unter">Tipp ein Ziel an für deinen Reiseführer. Fahrzeit ab ${esc(vonHier.name)}.</p>
    <div class="ziele">${ziele.map(({ z, w, war }) => `<button class="ziel" data-ziel="${z.id}" ${war ? 'disabled style="opacity:.6"' : ''}>
        ${zielBild(z)}
        <span class="ziel-text"><strong>${esc(z.name)}</strong><span>${war ? (z === vonHier ? 'Hier bist du gerade' : 'Hier warst du schon') : esc(z.art)}</span>${!war && z === naechstes.z && st.halte.length && naechstes.um < 200 ? '<span class="marke">liegt gut auf dem Weg</span>' : ''}${!war && nachtzugZwischen(vonHier, z) ? '<span class="marke marke-nacht">🌙 auch per Nachtzug</span>' : ''}${!war ? lucasMarke(z.id) : ''}</span>
        ${z === vonHier ? '' : `<span class="ziel-weg"><b>${w.zeit}</b>${w.kmText}</span>`}</button>`).join('')}</div>
    ${naechstes ? wuerfelKnopf([lid]) : ''}
    ${wunschKnopf('ziele')}`);
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren();
  ziele.forEach(({ z, w, war }) => {
    const el = document.createElement('button');
    el.className = 'pin' + (war ? ' besucht' : ''); el.type = 'button'; el.setAttribute('aria-label', z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"></span><span class="pin-name">${esc(z.name)}${z === vonHier ? '' : `<small>${w.zeit.replace('ca. ', '')}</small>`}</span>`;
    if (!war) el.onclick = () => zeigeFuehrer(lid, z.id);
    marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  blickAuf([...boxPunkte(lid), ...l.ziele.map(z => [z.lon, z.lat]), hierLngLat()], 7.5);
}

/* Reiseart: passende Ziele in der Nähe, über alle naheliegenden Länder */
let artQuelle = null;
async function zeigeArt(art) {
  ansicht = 'art'; artQuelle = art; aktLand = null; merkQuelle = false; ideeQuelle = null;
  const a = D.reisearten.find(x => x.id === art), vonHier = hier();
  const liste = angebotLaender().flatMap(lid => land(lid).ziele
      .filter(z => (z.arten || []).includes(art) && !besucht(lid, z.id))
      .map(z => ({ lid, z, w: weg(vonHier, z), um: umwegKm(z) })))
    .sort((x, y) => st.halte.length ? x.um - y.um : x.w.std - y.w.std)
    .slice(0, 8);
  sheetSetzen(`
    <button class="zurueck" data-tun="laender">← alle Länder</button>
    <h2>${a.icon} ${esc(a.lang)}</h2>
    <p class="unter">${liste.length ? `Ziele in deiner Nähe, ${st.halte.length ? 'die gut auf deinen Weg passen' : 'die schnellsten zuerst'}.` : 'Hier in der Nähe gibt es dafür gerade nichts Neues. Schau mal bei den Ländern.'}</p>
    <div class="ziele">${liste.map(({ lid, z, w }) => `<button class="ziel" data-zl="${lid}:${z.id}">
        ${zielBild(z)}
        <span class="ziel-text"><strong>${esc(z.name)}</strong><span>${esc(land(lid).name)} · ${esc(z.art)}</span>${nachtzugZwischen(vonHier, z) ? '<span class="marke marke-nacht">🌙 auch per Nachtzug</span>' : ''}${lucasMarke(z.id)}</span>
        <span class="ziel-weg"><b>${w.zeit}</b>${w.kmText}</span></button>`).join('')}</div>
    ${liste.length ? `<button class="knopf knopf-wuerfel" data-tun="art-wuerfeln">🎲 Überrasch mich</button>` : ''}`);
  sheet.dataset.liste = liste.map(x => x.lid + ':' + x.z.id).join(',');
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren();
  liste.forEach(({ lid, z, w }) => {
    const el = document.createElement('button');
    el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"></span><span class="pin-name">${esc(z.name)}<small>${w.zeit.replace('ca. ', '')}</small></span>`;
    el.onclick = () => zeigeFuehrer(lid, z.id);
    marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  if (liste.length) blickAuf([...liste.map(x => [x.z.lon, x.z.lat]), hierLngLat()], 7.5);
}
/* Länder-Steckbrief (B55, kompakter B73): 1 Satz + 3 antippbare Highlights,
   der Rest (zweiter Satz, Geld, Preise, Zug in einfacher Sprache) hinter „Mehr über …“ */
const UEBER_LAND = { CH: 'die Schweiz', SK: 'die Slowakei', NL: 'die Niederlande' };
function steckbrief(l) {
  const s = l.steckbrief; if (!s) return '';
  const lid = Object.keys(D.laender).find(id => D.laender[id] === l);
  const t = /^(.+?[.!?])\s+([\s\S]*)$/.exec(s.text) || [s.text, s.text, ''];
  const hl = s.highlights.map(h => typeof h === 'string' ? { text: h } : h);
  const zeile = (icon, titel, text) => text ? `<li><span aria-hidden="true">${icon}</span><span><b>${titel}</b> ${esc(text)}</span></li>` : '';
  return `<div class="steckbrief"><p>${esc(t[1])}</p>
    <div class="highlights">${hl.map(h => h.ziel && zielVon(lid, h.ziel)
      ? `<button class="highlight" data-hl="${lid}:${esc(h.ziel)}">${esc(h.text)} <span aria-hidden="true">›</span></button>`
      : `<span>${esc(h.text)}</span>`).join('')}</div>
    <details class="mehr-land"><summary>Mehr über ${esc(UEBER_LAND[lid] || l.name)}</summary>
      ${t[2] ? `<p>${esc(t[2])}</p>` : ''}
      <ul class="praktisch-liste">${zeile('💶', 'Geld:', s.geld)}${zeile('🛒', 'Preise:', s.preise)}${zeile('🚆', 'Zug:', s.zug)}${s.praktisch ? zeile('💶', '', s.praktisch) : ''}</ul>
    </details></div>`;
}

/* Merkliste (B59): Herz im Reiseführer, Gleis „Gemerkt“, bleibt gespeichert und im Plan-Link */
let merkQuelle = false; // Reiseführer über „Gemerkt“ geöffnet
const merkId = (lid, zid) => lid + ':' + zid;
const gemerkt = (lid, zid) => st.gemerkt.includes(merkId(lid, zid));
const merkKnopf = (lid, zid) => { const an = gemerkt(lid, zid);
  return `<button class="merk-knopf${an ? ' an' : ''}" data-tun="merken" aria-pressed="${an}"><span aria-hidden="true">${an ? '♥' : '♡'}</span> ${an ? 'Gemerkt' : 'Merken'}</button>`; };
function merkenUmschalten(b) {
  const id = merkId(aktLand, aktZiel), an = !st.gemerkt.includes(id);
  st.gemerkt = an ? st.gemerkt.concat([id]) : st.gemerkt.filter(x => x !== id);
  const ersterMal = an && !st.anim.merkTipp;
  if (ersterMal) st.anim.merkTipp = true;
  speichern();
  b.outerHTML = merkKnopf(aktLand, aktZiel);
  if (ersterMal) sheet.querySelector('.titel-zeile').insertAdjacentHTML('afterend', '<p class="merk-tipp">♥ Findest du jederzeit im Fahrplan unter „Gemerkt“.</p>');
}
function planungZeigen() {
  if (st.beendet) return zeigeEnde(false);
  return st.halte.length ? zeigeHalt() : zeigeLaender();
}
async function zeigeGemerkt() {
  ansicht = 'gemerkt'; merkQuelle = false; ideeQuelle = null; artQuelle = null; wuerfelQuelle = null;
  const vonHier = hier();
  const liste = st.gemerkt.map(k => { const [lid, zid] = k.split(':'); const z = zielVon(lid, zid); return z && { lid, z, w: weg(vonHier, z), war: besucht(lid, zid) }; })
    .filter(Boolean);
  sheetSetzen(`
    <button class="zurueck" data-tun="planung">← zurück zur Planung</button>
    <h2>♥ Gemerkt</h2>
    <p class="unter">${liste.length ? 'Tipp ein Ziel an, um es anzusehen oder hinzufahren.' : 'Noch nichts gemerkt. Tipp im Reiseführer auf ♡ Merken.'}</p>
    <div class="ziele">${liste.map(({ lid, z, w, war }) => `<button class="ziel" data-merk="${lid}:${z.id}">
        ${zielBild(z)}
        <span class="ziel-text"><strong>${esc(z.name)}</strong><span>${esc(land(lid).name)} · ${esc(z.art)}</span>${war ? '<span class="marke">✓ in deiner Reise</span>' : ''}</span>
        ${war ? '' : `<span class="ziel-weg"><b>${w.zeit}</b>${w.kmText}</span>`}</button>`).join('')}</div>`);
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren();
  liste.forEach(({ lid, z }) => {
    const el = document.createElement('button');
    el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"></span><span class="pin-name">♥ ${esc(z.name)}</span>`;
    el.onclick = () => merkOeffnen(lid, z.id);
    marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  if (liste.length) blickAuf([...liste.map(x => [x.z.lon, x.z.lat]), hierLngLat()], 7.5);
}
function merkOeffnen(lid, zid) {
  const x = st.halte.find(y => y.land === lid && y.ziel === zid);
  if (x) { aktHalt = x; vonReise = true; return zeigeFuehrer(lid, zid, true); } // schon in der Reise: wie in „Meine Reise“
  merkQuelle = true; zeigeFuehrer(lid, zid);
}

/* Routen-Ideen (B64): fertige Vorschläge zum Übernehmen, danach frei änderbar */
let ideeQuelle = null, ideeNeu = false;
const ideenKnopf = () => `<button class="familie-knopf ideen-knopf" data-tun="ideen"><span aria-hidden="true">💡</span><span><b>Routen-Ideen</b><small>${D.routenIdeen.length} fertige Vorschläge, danach frei änderbar</small></span></button>`;
const ideeVon = id => (D.routenIdeen || []).find(i => i.id === id);
const ideeHalte = i => i.halte.filter(x => zielVon(x.land, x.ziel)).map((x, n) => Object.assign({}, x, { nr: n + 1 }));
function ideeZahlen(i) {
  const halte = ideeHalte(i), r = rechnen(halte);
  return { halte, r, text: `ca. ${r.dauer} Tage · ca. ${euro(Math.max(r.rest, 0))} übrig` };
}
function ideeLinie(halte) { // Strecke der Idee auf der Karte (Start → Halte, gestrichelt zurück)
  if (!map.getSource('route')) return;
  const c = [[D.start.lon, D.start.lat], ...halte.map(x => { const z = ziel(x); return [z.lon, z.lat]; })];
  const linie = k => k.slice(1).map((p, n) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [k[n], p] } }));
  map.getSource('route').setData({ type: 'FeatureCollection', features: linie(c) });
  map.getSource('heim').setData({ type: 'FeatureCollection', features: linie([c[c.length - 1], c[0]]) });
}
async function zeigeIdeen() {
  ansicht = 'ideen'; ideeQuelle = null; merkQuelle = false; artQuelle = null;
  sheetSetzen(`
    <button class="zurueck" data-tun="laender">← alle Länder</button>
    <h2>💡 Routen-Ideen</h2>
    <p class="unter">Nur zum Ausprobieren: Übernimm eine Idee und ändere sie danach, wie du willst.</p>
    <div class="ideen">${D.routenIdeen.map(i => { const { halte, text } = ideeZahlen(i);
      return `<button class="idee" data-idee="${i.id}"><span class="idee-icon" aria-hidden="true">${i.icon}</span>
        <span class="idee-text"><strong>${esc(i.name)}</strong><span>${halte.map(x => esc(ziel(x).name)).join(' → ')}</span><small>${text}</small></span><span class="pfeil" aria-hidden="true">›</span></button>`; }).join('')}</div>`);
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren();
  const alle = D.routenIdeen.flatMap(i => ideeHalte(i).map(x => ({ i, z: ziel(x) })));
  alle.forEach(({ i, z }) => {
    const el = document.createElement('button');
    el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', i.name + ': ' + z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"></span><span class="pin-name">${i.icon} ${esc(z.name)}</span>`;
    el.onclick = () => zeigeIdee(i.id);
    marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  blickAuf([...alle.map(x => [x.z.lon, x.z.lat]), hierLngLat()], 6);
}
async function zeigeIdee(id) {
  const i = ideeVon(id); if (!i) return zeigeIdeen();
  ansicht = 'idee'; ideeQuelle = id; merkQuelle = false; artQuelle = null; wuerfelQuelle = null;
  const { halte, r } = ideeZahlen(i);
  let vorher = D.start;
  const zeilen = halte.map((x, n) => {
    const z = ziel(x), nacht = nachtzugVon(x, halte);
    const fahrt = `<li class="etappe"><span class="fahrt">${nacht ? '🌙 Nachtzug' : '🚆 ' + weg(vorher, z).zeit}</span></li>`;
    vorher = z;
    return fahrt + `<li><button class="halt-zeile" data-zl="${x.land}:${x.ziel}"><span class="nr">${n + 1}</span>
      <span><b>${esc(z.name)}</b><small>${esc(land(x.land).name)} · ${x.naechte} Nächte · ${D.schlafArten[x.schlaf].name}</small></span><span class="pfeil" aria-hidden="true">›</span></button></li>`;
  }).join('');
  const schlafen = r.posten.reduce((a, b) => a + b.summe, 0);
  sheetSetzen(`
    <button class="zurueck" data-tun="ideen">← alle Ideen</button>
    <h2>${i.icon} ${esc(i.name)}</h2>
    <p class="unter">${esc(i.text)}</p>
    <ul class="route-liste">
      <li class="heim"><span class="nr">🏠</span><span><b>${esc(D.start.name)}</b><small>Los geht’s</small></span></li>
      ${zeilen}
      <li class="etappe"><span class="fahrt">🚆 ${weg(vorher, D.start).zeit}</span></li>
      <li class="heim"><span class="nr">🏠</span><span><b>Zurück nach ${esc(D.start.name)}</b><small>mit deinem Pass</small></span></li>
    </ul>
    <div class="idee-kasse">
      <span>🎫 ${esc(passName(r.pass))}</span><b>ca. ${euro(r.pass.preis)}</b>
      <span>🛏️ Schlafen${halte.some(x => nachtzugVon(x, halte)) ? ' und Nachtzüge' : ''}</span><b>ca. ${euro(schlafen)}</b>
      <span>💰 Bleibt übrig</span><b>ca. ${euro(Math.max(r.rest, 0))}</b>
      <span>🗓️ Dauer mit Heimfahrt</span><b>ca. ${r.dauer} Tage</b>
    </div>
    ${i.hinweis && (!st.wann || i.hinweis.wann.includes(st.wann)) ? `<div class="warnung"><b>Baustelle</b>${esc(i.hinweis.text)}</div>` : ''}
    <div class="knoepfe"><button class="knopf" data-tun="idee-nehmen">Diese Route übernehmen</button></div>
    <p class="hinweis">Tipp auf einen Halt für seinen Reiseführer. Danach kannst du alles ändern: Nächte, Schlafplatz, Halte dazu oder weg.</p>`);
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren(); ideeLinie(halte);
  halte.forEach((x, n) => {
    const z = ziel(x), el = document.createElement('button');
    el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"></span><span class="pin-name">${n + 1}. ${esc(z.name)}</span>`;
    el.onclick = () => zeigeFuehrer(x.land, x.ziel);
    marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  blickAuf([[D.start.lon, D.start.lat], ...halte.map(x => [ziel(x).lon, ziel(x).lat])], 7);
}
function ideeUebernehmen() {
  const i = ideeVon(ideeQuelle); if (!i) return;
  st.halte = ideeHalte(i); // Reihenfolge der Idee (für die Nachtzüge); neue Halte sortieren danach wie immer
  st.beendet = false; st.hinweis = null; ideeQuelle = null; ideeNeu = true;
  st.anim = Object.assign({}, st.anim, { erster: true, laender: [...new Set(st.anim.laender || []), ...st.halte.map(x => x.land)] });
  speichern(); kasseZeigen(); fotosMerken();
  return zeigeEnde(false);
}

// Spotify: feste Song-Adresse, wenn hinterlegt („spotify“ = Track-ID), sonst Suche in der Spotify-App
const spotify = m => m.spotify ? 'https://open.spotify.com/track/' + m.spotify : 'https://open.spotify.com/search/' + encodeURIComponent(m.song + ' ' + m.von);

/* Spotify-Player (B68): spielt direkt in der App. Der Player lädt erst beim Antippen (spart Daten, nichts läuft von allein),
   immer nur einer gleichzeitig; darunter steht der Weg in die Spotify-App (ganze Länge, falls der Player nur kurz anspielt).
   Markup: <button data-spiel="track:ID" aria-expanded="false">…</button><div class="spieler" hidden></div> */
const playlistId = url => { const t = /playlist\/([A-Za-z0-9]+)/.exec(url || ''); return t ? t[1] : ''; };
function spielerZu(b) {
  const box = b.nextElementSibling;
  if (box && box.classList.contains('spieler')) { box.innerHTML = ''; box.hidden = true; }
  b.setAttribute('aria-expanded', 'false'); b.classList.remove('an');
}
const spielerAlleZu = wo => (wo || document).querySelectorAll('[data-spiel][aria-expanded="true"]').forEach(spielerZu);
function spielerUmschalten(b) {
  const offen = b.getAttribute('aria-expanded') === 'true', box = b.nextElementSibling;
  spielerAlleZu();
  if (offen || !box) return;
  const [art, id] = b.dataset.spiel.split(':');
  box.innerHTML = (navigator.onLine === false ? '<p class="spieler-offline">Für Musik brauchst du Internet. Sobald du wieder Netz hast, einfach nochmal antippen.</p>'
    : `<iframe src="https://open.spotify.com/embed/${art}/${id}?utm_source=generator&theme=0" height="${art === 'playlist' ? 352 : 152}" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="Spotify-Player"></iframe>`)
    + `<a class="spieler-app" href="https://open.spotify.com/${art}/${id}" target="_blank" rel="noopener">In der Spotify-App öffnen ↗</a>`;
  box.hidden = false; b.setAttribute('aria-expanded', 'true'); b.classList.add('an');
  box.scrollIntoView({ block: 'nearest', behavior: ruhig ? 'auto' : 'smooth' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-spiel]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); spielerUmschalten(b);
}, true);
// Soundtrack-Karte im Reiseführer: mit fester Song-Adresse als Player, sonst wie bisher als Link
function musikKarte(m) {
  const innen = `<span class="musik-icon" aria-hidden="true">🎧</span>
      <span class="musik-text"><b>Dein Soundtrack</b><span><strong>${esc(m.song)}</strong> · ${esc(m.von)}</span><small>${esc(m.text)}</small></span>`;
  return m.spotify
    ? `<div class="musik-box"><button class="musik" data-spiel="track:${esc(m.spotify)}" aria-expanded="false" aria-label="${esc(m.song)} anhören">${innen}<span class="musik-los" aria-hidden="true"></span></button><div class="spieler" hidden></div></div>`
    : `<a class="musik" href="${spotify(m)}" target="_blank" rel="noopener">${innen}<span class="musik-los" aria-label="In Spotify anhören"></span></a>`;
}

// Reiseführer eines geplanten Halts (B52/B53): Halt-Infos oben, Aktionen unten
const zurueckTun = () => vonReise ? 'reise' : 'halt';
const zurueckText = () => vonReise ? 'zurück zu deiner Reise' : 'zurück zum Halt';
const haltZeile = () => { const x = aktHalt; return `🛏️ ${st.halte.length > 1 ? `Halt ${haltNr(x)} von ${st.halte.length} · ` : 'Dein Halt · '}${schlafKurz(x)}`; };
function haltAktionen() {
  const x = aktHalt, von = vorgaenger(x);
  return `<div class="knoepfe"><a class="knopf knopf-hell" href="${verbindungLink(von, ziel(x))}" target="_blank" rel="noopener">🚆 Zugverbindung ab ${esc(von.name)} ↗</a></div>
    <div class="klein-reihe"><button class="klein" data-tun="schlafen-aendern">Schlafen ändern</button><button class="klein" data-tun="entfernen">Halt entfernen</button></div>`;
}
async function zeigeFuehrer(lid, zid, nurAnsehen, gewuerfelt) {
  ansicht = 'fuehrer'; aktLand = lid; aktZiel = zid;
  if (!gewuerfelt) wuerfelQuelle = null;
  const z = zielVon(lid, zid), w = weg(hier(), z);
  if (z.eigen) return zeigeWunschZiel(z, nurAnsehen);
  const unterwegs = nurAnsehen ? haltZeile()
    : `🚆 ${w.zeit} ab ${esc(hier().name)} · ${w.kmText}${nachtzugZwischen(hier(), z) ? ' · 🌙 auch per Nachtzug' : ''}`;
  sheetSetzen(`
    <button class="zurueck" data-tun="${nurAnsehen ? zurueckTun() : ideeQuelle ? 'idee' : merkQuelle ? 'gemerkt' : artQuelle ? 'art' : lid === 'DE' ? 'laender' : 'ziele'}">← ${nurAnsehen ? zurueckText() : ideeQuelle ? 'zurück zur Idee' : merkQuelle ? 'zurück zu „Gemerkt“' : artQuelle ? 'Alle Ziele: ' + esc(D.reisearten.find(a => a.id === artQuelle).lang) : lid === 'DE' ? 'alle Länder' : 'Alle Ziele in ' + esc(inLand(lid))}</button>
    ${z.foto ? `<figure class="ziel-titelbild"><img src="${foto(z.foto, 800)}" alt="${esc(z.name)}"><figcaption>Foto: ${esc(z.credit)}, Wikimedia Commons</figcaption></figure>` : ''}
    ${gewuerfelt ? `<p class="gewuerfelt">🎲 Wie wär’s mit ${esc(land(lid).name)}?</p>` : ''}
    <div class="titel-zeile"><h2>${esc(z.name)}</h2>${lid === 'DE' || besucht(lid, zid) ? '' : merkKnopf(lid, zid)}</div>
    <p class="unter">${unterwegs}</p>
    ${lucasBei(zid).map(t => lucasKarte(t)).join('')}
    <p class="einstieg">${esc(z.einstieg)}</p>
    ${z.anreise ? `<div class="anreise"><b>So kommst du hin</b>${esc(z.anreise)}</div>` : ''}
    ${z.musik ? musikKarte(z.musik) : ''}
    <div class="tipps">${z.tipps.map((t, i) => `<div class="tipp" role="button" tabindex="0" data-i="${i}">
        ${t.foto ? `<img class="tipp-bild hat-gross" src="${foto(t.foto, 160)}" alt="" loading="lazy">` : `<span class="tipp-ersatz" style="background:color-mix(in srgb,var(${t.farbe}) 25%,#fff)">${t.icon}</span>`}
        <span class="tipp-text">
          <span class="tipp-kopf"><span class="tipp-nr" style="background:var(${t.farbe})">${i + 1}</span><strong>${esc(t.titel)}</strong></span>
          <span>${esc(t.typ)} · ${esc(t.text)}</span>
          ${t.linie || t.halt ? `<span class="linie">${t.linie ? t.linie.map(([k, n]) => `<i class="${k}">${esc(n)}</i>`).join('') : '📍'} ${esc(t.halt || '')}</span>` : ''}
        </span>
        <span class="tipp-mehr">${t.foto ? `<img src="${foto(t.foto, 640)}" alt="${esc(t.titel)}" loading="lazy"><small>Foto: ${esc(t.credit)}, Wikimedia Commons</small>` : ''}
          <a href="${mapsLink(t.suche || t.titel + ' ' + z.name)}" target="_blank" rel="noopener">In Google Maps öffnen ↗</a></span>
      </div>`).join('')}</div>
    ${sprachHilfe(lid, z)}
    ${nurAnsehen ? haltAktionen() : `${wuerfelQuelle ? `<div class="knoepfe"><button class="knopf knopf-wuerfel" data-tun="nochmal">🎲 Nochmal würfeln</button></div>` : ''}
      <div class="knoepfe fest-unten"><button class="knopf" data-tun="schlafen">Hierhin fahren 🚆</button></div>`}`);
  await kartenBereit;
  markerWeg(); karteAktualisieren();
  const mitOrt = z.tipps.map((t, i) => ({ t, i })).filter(x => x.t.lat);
  mitOrt.forEach(({ t, i }) => {
    const el = document.createElement('button');
    el.className = 'pin-tipp'; el.type = 'button'; el.textContent = i + 1;
    el.style.background = `var(${t.farbe})`; el.setAttribute('aria-label', t.titel);
    el.onclick = () => tippWaehlen(i);
    marker.push(new maplibregl.Marker({ element: el }).setLngLat([t.lon, t.lat]).addTo(map));
  });
  if (mitOrt.length) blickAuf(mitOrt.map(x => [x.t.lon, x.t.lat]), 15, 2200);
  else blickAuf([[z.lon - .08, z.lat - .05], [z.lon + .08, z.lat + .05]], 12, 2000);
}

/* Sprachhilfen (B17): ein paar Sätze je Sprache, im Reiseführer zum Aufklappen. Sprache am Land, am Ziel überschreibbar */
function sprachHilfe(lid, z) {
  const sp = D.sprachen && D.sprachen[z.sprache || land(lid).sprache];
  if (!sp) return '';
  return `<details class="sprache"><summary><span aria-hidden="true">🗣️</span> Ein paar Worte ${esc(sp.name)}</summary>
    <ul>${sp.saetze.map(([de, fremd, sprich]) => `<li><small>${esc(de)}</small><b>${esc(fremd)}</b><i>${esc(sprich)}</i></li>`).join('')}</ul>
    ${sp.hinweis ? `<p>${esc(sp.hinweis)}</p>` : ''}</details>`;
}

function tippWaehlen(i) {
  const z = zielVon(aktLand, aktZiel), t = z.tipps[i];
  let aktivEl = null;
  sheet.querySelectorAll('.tipp').forEach(b => { const an = +b.dataset.i === i && !b.classList.contains('aktiv'); b.classList.toggle('aktiv', an); if (an) aktivEl = b; });
  document.querySelectorAll('.pin-tipp').forEach(p => p.classList.toggle('aktiv', p.getAttribute('aria-label') === t.titel && !!aktivEl));
  if (aktivEl) aktivEl.scrollIntoView({ block: 'nearest', behavior: ruhig ? 'auto' : 'smooth' });
  if (aktivEl && t.lat) {
    const unten = Math.min(sheet.offsetHeight, innerHeight * .62) + 20;
    const frei = innerHeight - Math.min(unten, innerHeight - 220);
    map.easeTo({ center: [t.lon, t.lat], zoom: 15, offset: [0, (140 + frei) / 2 - innerHeight / 2], duration: ruhig ? 0 : 1200 });
  }
}

/* Schlafen wählen (neu oder ändern) */
function zeigeSchlafen(aendern) {
  ansicht = 'schlafen';
  const x = aendern ? aktHalt : null;
  const z = aendern ? ziel(x) : zielVon(aktLand, aktZiel);
  if (aendern) { aktLand = x.land; aktZiel = x.ziel; }
  entwurf = aendern ? { schlaf: x.schlaf, naechte: x.naechte, nz: !!x.nz } : { schlaf: z.schlafen[0].art, naechte: z.standardNaechte || 2, nz: false };
  schlafenMalen(z, aendern);
}
// Der Halt so, wie er mit dem Entwurf in der Route stünde (Route sortiert wie beim Losfahren)
function entwurfRoute(aendern) {
  const neu = { land: aktLand, ziel: aktZiel, schlaf: entwurf.schlaf, naechte: entwurf.schlaf === 'durch' ? 0 : entwurf.naechte, nz: entwurf.nz };
  const alt = aendern ? aktHalt : null;
  const halte = aendern ? st.halte.map(y => y === alt ? neu : y) : besteRoute(st.halte.concat([neu]));
  return { neu, halte, nachtzug: nachtzugZwischen(vorgaenger(neu, halte), ziel(neu)) };
}
function schlafenMalen(z, aendern) {
  const durch = entwurf.schlaf === 'durch';
  const opt = z.schlafen.find(s => s.art === entwurf.schlaf);
  const kosten = durch ? 0 : entwurf.naechte * nachtPreis(opt);
  // Vorschau der Kasse mit diesem Halt
  const e = entwurfRoute(aendern), n = e.nachtzug, nzAn = !!(n && entwurf.nz);
  const rest = rechnen(e.halte).rest;
  const von = n ? vorgaenger(e.neu, e.halte) : null;
  sheetSetzen(`
    <button class="zurueck" data-tun="${aendern ? (vonReise ? 'fuehrer-halt' : 'halt') : 'fuehrer'}">← ${aendern ? (vonReise ? 'zurück zu ' + esc(z.name) : 'zurück zum Halt') : 'zurück zu ' + esc(z.name)}</button>
    <h2>Wo schläfst du in ${esc(z.name)}?</h2>
    <p class="unter">Nur eine Idee, gebucht wird nichts. Du kannst es später ändern.${st.zweit ? ' Zu zweit zählt bei Zimmer und Zelt nur dein Anteil.' : ''}</p>
    ${n ? `<button class="schlaf nachtzug ${nzAn ? 'an' : ''}" data-nz="1" aria-pressed="${nzAn}">
        <span class="schlaf-icon">🌙</span>
        <span class="schlaf-text"><b>Im Nachtzug hierher</b><span>${esc(n.zug)} ab ${esc(von.name)}: abends einsteigen, morgens in ${esc(z.name)} aufwachen.</span></span>
        <span class="schlaf-preis">${n.preis ? 'ca. ' + n.preis + ' €' : '0 €'}<small>1 Nacht</small></span></button>
      ${nzAn ? `<div class="nachtzug-info">
        <p>🕘 ${esc(n.zeit)}</p>
        <p>🛏️ ${esc(n.platz)}${n.frauen ? '. Ein Frauenabteil kannst du beim Reservieren wählen' : ''}.</p>
        ${n.extra ? `<p>ℹ️ ${esc(n.extra)}</p>` : ''}
        <p>📌 Den Nachtzug musst du vorher reservieren, am Bahnhof oder in der Rail-Planner-App. Alles andere bleibt spontan.</p></div>` : ''}
      <p class="schlaf-danach">${nzAn ? `Und nach der Ankunft in ${esc(z.name)}?` : `Oder ganz normal hinfahren und hier schlafen:`}</p>` : ''}
    <div class="schlaf-liste">${z.schlafen.map(s => `<button class="schlaf ${entwurf.schlaf === s.art ? 'an' : ''}" data-schlaf="${s.art}">
        <span class="schlaf-icon">${D.schlafArten[s.art].icon}</span>
        <span class="schlaf-text"><b>${esc(D.schlafArten[s.art].name)}</b><span>${esc(s.name)}: ${esc(s.text)}</span>${zuInSaison(s) ? `<span class="saison-tag">❄️ Zu deiner Reisezeit meist geschlossen</span>` : ''}${entwurf.schlaf === s.art && s.suche ? `<a href="${mapsLink(s.suche)}" target="_blank" rel="noopener">In Google Maps ansehen ↗</a>` : ''}</span>
        <span class="schlaf-preis">ca. ${nachtPreis(s)} €<small>${nachtPreis(s) !== s.preis ? 'dein Anteil' : 'pro Nacht'}</small></span></button>`).join('')}
      <button class="schlaf ${durch ? 'an' : ''}" data-schlaf="durch">
        <span class="schlaf-icon">${D.schlafArten.durch.icon}</span>
        <span class="schlaf-text"><b>Nur Durchfahrt</b><span>Kurz anschauen und am selben Tag weiter.</span></span>
        <span class="schlaf-preis">0 €</span></button>
    </div>
    ${durch ? '' : `<div class="naechte"><span><b>Wie viele Nächte?</b><small>ca. ${euro(kosten)} insgesamt</small></span>
      <span class="zaehler"><button data-naechte="-1" aria-label="Eine Nacht weniger" ${entwurf.naechte <= 1 ? 'disabled' : ''}>−</button><output>${entwurf.naechte}</output><button data-naechte="1" aria-label="Eine Nacht mehr" ${entwurf.naechte >= 14 ? 'disabled' : ''}>+</button></span></div>`}
    <div class="knoepfe"><button class="knopf" data-tun="${aendern ? 'schlafen-speichern' : 'losfahren'}">${aendern ? 'Speichern' : 'Losfahren 🚆'}</button></div>
    <p class="hinweis">Danach bleiben in der Kasse ca. ${euro(rest)} · Reise ca. ${reiseDaten(e.halte).dauer} Tage mit Heimfahrt</p>`);
  sheet.dataset.aendern = aendern ? '1' : '';
}

async function losfahren() {
  const z = zielVon(aktLand, aktZiel);
  const von = hierLngLat();
  const neu = { land: aktLand, ziel: aktZiel, schlaf: entwurf.schlaf, naechte: entwurf.schlaf === 'durch' ? 0 : entwurf.naechte, nr: Math.max(0, ...st.halte.map(x => x.nr)) + 1 };
  if (entwurf.nz) neu.nz = true;
  const angehaengt = st.halte.concat([neu]);
  st.halte = besteRoute(angehaengt);
  if (neu.nz && !nachtzugVon(neu)) delete neu.nz;
  const nacht = nachtzugVon(neu);
  const spart = gesamtKm(angehaengt) - gesamtKm(st.halte);
  st.hinweis = spart >= 40 ? { ziel: neu.ziel, std: zeitText(spart / 75).replace('ca. ', '') } : null;
  st.beendet = false; artQuelle = null; merkQuelle = false; ideeQuelle = null;
  speichern();
  ansicht = 'fahrt';
  sheetSetzen(nacht ? `<h2>Gute Nacht! 🌙</h2><p class="unter">Morgen früh bist du in ${esc(z.name)}.</p>`
    : `<h2>Nächster Halt: ${esc(z.name)}</h2><p class="unter">Tschu-tschu …</p>`);
  markerWeg(); haltPunkteZeichnen();
  haltPunkte[st.halte.indexOf(neu) + 1].remove();
  streckeZeichnen({ von, p: von, ohne: neu });
  await fahren(von, [z.lon, z.lat], neu);
  karteAktualisieren();
  kasseZeigen();
  await zeigeHalt();
  momenteNachHalt(neu);
  fotosMerken();
}

/* Routen-Logik: alle Halte werden zur kürzesten Rundreise ab Leipzig und zurück sortiert */
const gesamtKm = halte => {
  const pts = [D.start, ...halte.map(ziel), D.start];
  let s = 0; for (let i = 1; i < pts.length; i++) s += bahnKm(pts[i - 1], pts[i]); return s;
};
function besteRoute(halte) {
  let best = halte.slice(), bestKm = gesamtKm(best), besser = true;
  const probe = r => { const km = gesamtKm(r); if (km < bestKm - 1) { best = r; bestKm = km; besser = true; } };
  while (besser) {
    besser = false;
    for (let i = 0; i < best.length; i++) for (let j = 0; j < best.length; j++) {
      if (i === j) continue;
      const r = best.slice(); const [x] = r.splice(i, 1); r.splice(j, 0, x); probe(r);       // einen Halt verschieben
      if (i < j) probe([...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)]); // Stück umdrehen
    }
  }
  return best;
}
// Umweg, wenn ein Ziel an der besten Stelle in die Route kommt
function umwegKm(z) {
  const pts = [D.start, ...st.halte.map(ziel), D.start];
  let min = Infinity;
  for (let i = 1; i < pts.length; i++) min = Math.min(min, bahnKm(pts[i - 1], z) + bahnKm(z, pts[i]) - bahnKm(pts[i - 1], pts[i]));
  return min;
}

async function zeigeHalt() {
  ansicht = 'halt'; vonReise = false;
  const x = aktHalt = letzter(), z = ziel(x), l = land(x.land), r = rechnen();
  const nochHier = l.ziele.some(zz => !besucht(x.land, zz.id));
  const pos = st.halte.indexOf(x) + 1;
  const h = st.hinweis && st.hinweis.ziel === x.ziel ? st.hinweis : null;
  const nacht = nachtzugVon(x);
  const schlafText = (nacht ? `🌙 Nachtzug ab ${esc(vorgaenger(x).name)} · ` : '')
    + (x.naechte ? `${x.naechte} ${x.naechte === 1 ? 'Nacht' : 'Nächte'} · ${D.schlafArten[x.schlaf].name}` : 'Nur Durchfahrt');
  const zuLangePlan = st.wochen && r.dauer > st.wochen * 7;
  sheetSetzen(`
    <div class="halt-kopf">${zielBild(z)}
      <span><h2>${esc(z.name)}</h2>${z.eigen ? '<span class="marke-eigen">📍 Dein Wunschziel · nicht geprüft</span>' : ''}<p>${esc(l.name)} · ${schlafText}${st.halte.length > 1 ? ` · Halt ${pos} von ${st.halte.length}` : ''}</p><p class="halt-dauer">🗓️ Bisher ca. ${r.dauer} Tage mit Heimfahrt</p></span></div>
    ${h ? `<div class="warnung info"><b>Ich habe deine Route sortiert</b>${[D.start, ...st.halte.map(ziel), D.start].map(p => esc(p.name)).join(' → ')}<br>So sparst du ca. ${h.std} Zugfahrt, ohne Zickzack.</div>` : ''}
    ${zuLangePlan ? `<div class="warnung"><b>Länger als geplant</b>Deine Route dauert jetzt ca. ${r.dauer} Tage, geplant waren ${st.wochen * 7}. Ist aber kein Problem, wenn du mehr Zeit hast.</div>` : ''}
    ${r.rest < 0 ? `<div class="warnung"><b>Die Kasse ist leer geschaut</b>Das sind nur Schätzwerte. Vielleicht eine Nacht weniger oder ein günstigerer Schlafplatz?</div>` : ''}
    ${deHinweisHalt(x)}
    ${z.eigen && !imPass(x.land) ? `<div class="warnung"><b>Nicht im Interrail-Pass</b>${esc(l.name)} ist beim Pass nicht dabei. Für diese Strecke brauchst du ein eigenes Ticket.</div>` : ''}
    ${r.zuLang ? `<div class="warnung"><b>Sehr lange Reise</b>So lange gilt kein Pass am Stück. Für mehr als einen Monat bräuchtest du einen größeren Pass.</div>` : ''}
    <div class="knoepfe">
      ${nochHier ? `<button class="knopf" data-tun="noch-hier">Noch ein Ziel in ${esc(inLand(x.land))}</button>` : ''}
      <button class="knopf ${nochHier ? 'knopf-hell' : ''}" data-tun="naechstes-land">Weiter ins nächste Land</button>
      ${st.halte.length > 1 ? `<button class="knopf knopf-fertig" data-tun="beenden">Fertig geplant ✓</button>` : ''}
    </div>
    <div class="klein-reihe">
      <button class="klein" data-tun="reisefuehrer">Reiseführer</button>
      <button class="klein" data-tun="schlafen-aendern">Schlafen ändern</button>
      <button class="klein" data-tun="entfernen">Halt entfernen</button>
      ${st.halte.length > 1 ? '' : `<button class="klein" data-tun="beenden">Fertig geplant</button>`}
    </div>`);
  await kartenBereit;
  laenderMarkieren([]);
  markerWeg(); karteAktualisieren();
  const pts = [D.start, ...st.halte.map(ziel), D.start].map(p => [p.lon, p.lat]);
  blickAuf(pts.slice(pos - 1, pos + 2), 8); // Halt mit Vorgänger und Nachfolger
}

// Fahrplan der Reise (B52, B60): Start, je Etappe Fahrzeit + Verbindung, jeder Halt antippbar, Heimfahrt
function routenListe() {
  if (!st.halte.length) return '';
  const etappe = (a, b, x) => `<li class="etappe"><span class="fahrt">${x && nachtzugVon(x) ? '🌙 Nachtzug' : '🚆 ' + weg(a, b).zeit}</span>
    <a href="${verbindungLink(a, b)}" target="_blank" rel="noopener">Verbindung ansehen ↗</a></li>`;
  let vorher = D.start, html = `<li class="heim"><span class="nr">🏠</span><span><b>${esc(D.start.name)}</b><small>Los geht’s</small></span></li>`;
  st.halte.forEach((x, i) => {
    const z = ziel(x);
    html += etappe(vorher, z, x) + `<li><button class="halt-zeile" data-halt="${x.nr}"><span class="nr">${i + 1}</span>
      <span><b>${esc(z.name)}</b><small>${esc(land(x.land).name)} · ${schlafKurz(x)}${z.eigen ? ' · 📍 Wunschziel' : ''}</small></span><span class="pfeil" aria-hidden="true">›</span></button></li>`;
    vorher = z;
  });
  return html + etappe(vorher, D.start) + `<li class="heim"><span class="nr">🏠</span><span><b>Zurück nach ${esc(D.start.name)}</b><small>mit deinem Pass</small></span></li>`;
}

async function zeigeEnde(animieren) {
  ansicht = 'ende'; vonReise = true;
  if (!st.halte.length) return zeigeLaender();
  const r = rechnen();
  setTimeout(() => { ideeNeu = false; }, 0); // Hinweis nur direkt nach dem Übernehmen
  const zahlen = `${st.halte.length} ${st.halte.length === 1 ? 'Halt' : 'Halte'} · ${r.naechte} ${r.naechte === 1 ? 'Nacht' : 'Nächte'} · ca. ${r.dauer} Tage · ${euro(Math.max(r.rest, 0))} übrig`;
  sheetSetzen(`
    ${st.beendet ? feierKarte(zahlen) : `<button class="zurueck" data-tun="halt">← weiterplanen</button>
    <h2>Deine Reise</h2>
    <p class="unter">${zahlen}<br>Tipp auf einen Halt für Reiseführer und Schlafplatz.</p>`}
    ${ideeNeu ? '<div class="warnung info"><b>Idee übernommen 💡</b>Jetzt ist es deine Route. Tipp auf einen Halt, um Nächte oder Schlafplatz zu ändern, oder plane weiter.</div>' : ''}
    <ul class="route-liste">${routenListe()}</ul>
    <p class="hinweis route-hinweis">„Verbindung ansehen“ öffnet Google Maps. Fernbusse dort sind nicht im Pass.</p>
    <div class="pass-ende"><span>🎫</span><span><b>Dein ${esc(passName(r.pass))}</b>ca. ${euro(r.pass.preis)} · kaufen kurz vor der Reise</span></div>
    ${deExtra() ? `<div class="warnung"><b>Achtung, Deutschland</b>Deine Route fährt zwischendurch durch Deutschland. Dafür brauchst du vielleicht ein extra Ticket. <button class="text-link" data-tun="pass-hilfe">Mehr dazu</button></div>` : ''}
    ${st.beendet ? `<div class="knoepfe">
      <button class="knopf" data-tun="pass-hilfe">So kaufst du deinen Pass</button>
      <button class="knopf knopf-whatsapp" data-tun="teilen">Plan an Luca schicken</button>
    </div>
    <div class="ruhige-liste">
      <button data-tun="packliste"><span aria-hidden="true">🎒</span>Packliste<span class="pfeil" aria-hidden="true">›</span></button>
      <button data-tun="weiterplanen"><span aria-hidden="true">✏️</span>Weiterplanen<span class="pfeil" aria-hidden="true">›</span></button>
    </div>` : `<div class="knoepfe">
      <button class="knopf" data-tun="halt">Weiterplanen</button>
      ${st.halte.length > 1 ? `<button class="knopf knopf-fertig" data-tun="beenden">Fertig geplant ✓</button>` : ''}
    </div>`}
    <p class="hinweis">Alles bleibt gespeichert, auch ohne Internet. Ändern kannst du es jederzeit.</p>
    <div class="klein-reihe"><button class="klein" data-tun="neu">Ganz neu planen</button></div>`);
  await kartenBereit;
  markerWeg(); laenderMarkieren([]);
  const pts = [D.start, ...st.halte.map(ziel)].map(p => [p.lon, p.lat]);
  if (animieren && pts.length > 1) {
    streckeZeichnen(); haltPunkteZeichnen();
    await fahren(pts[pts.length - 1], pts[0]);
  }
  karteAktualisieren();
  blickAuf(pts, 8);
}

/* B76: Abschluss als Geschenk-Moment. Feier-Karte mit dem Zugbegleiter Luca;
   in Sprint 5 steht hier Lucas „Ende“-Nachricht (post.nachrichten, moment „ende“), sonst ein kurzer Gruß */
const endeNachricht = () => postAlle().find(n => n.moment === 'ende' && (!n.ab || n.ab <= heute()));
function feierKarte(zahlen) {
  const n = endeNachricht();
  const text = n ? (n.text || n.unterschrift || '') : 'Alles geplant! Jetzt nur noch Pass kaufen, Rucksack packen und los. Gute Reise, Annelie!';
  return `<div class="feier-karte">
    <h2>Deine Reise steht! 🎉</h2>
    <p class="feier-zahlen">${zahlen}</p>
    <div class="feier-gruss"><span class="feier-figur" aria-hidden="true">${figur().replace(/gesicht-post/g, 'gesicht-feier')}</span>
      <p><small>${n ? 'Post von Luca' : 'Zugbegleiter Luca'}</small>${n && n.foto ? `<img src="bilder/${esc(n.foto)}" alt="${esc(n.unterschrift || 'Foto von Luca')}">` : ''}${esc(text)}${n ? audioHtml(n) : ''}</p></div>
  </div>
  <p class="unter feier-tipp">Tipp auf einen Halt für Reiseführer und Schlafplatz.</p>`;
}

/* ---------- Aktionen im Sheet ---------- */
sheet.addEventListener('click', e => {
  const tipp = e.target.closest('.tipp');
  if (tipp && !e.target.closest('a')) return tippWaehlen(+tipp.dataset.i);
  const b = e.target.closest('button');
  if (!b || b.disabled || faehrt) return;
  if (b.dataset.land) return zeigeZiele(b.dataset.land);
  if (b.dataset.ziel) return zeigeFuehrer(aktLand, b.dataset.ziel);
  if (b.dataset.art) return zeigeArt(b.dataset.art);
  if (b.dataset.zl) { const [l, z] = b.dataset.zl.split(':'); return zeigeFuehrer(l, z); }
  if (b.dataset.treffer) return wunschWaehlen(+b.dataset.treffer);
  if (b.dataset.merk) { const [l, z] = b.dataset.merk.split(':'); return merkOeffnen(l, z); }
  if (b.dataset.hl) { // B73: Highlight im Steckbrief öffnet das Ziel
    const [l, z] = b.dataset.hl.split(':'), x = st.halte.find(y => y.land === l && y.ziel === z);
    if (x) { aktHalt = x; vonReise = true; return zeigeFuehrer(l, z, true); }
    return zeigeFuehrer(l, z);
  }
  if (b.dataset.idee) return zeigeIdee(b.dataset.idee);
  if (b.dataset.halt) { // Halt in „Meine Reise“ antippen → sein Reiseführer
    aktHalt = st.halte.find(x => x.nr === +b.dataset.halt); if (!aktHalt) return;
    vonReise = true; return zeigeFuehrer(aktHalt.land, aktHalt.ziel, true);
  }
  const aendern = !!sheet.dataset.aendern;
  if (b.dataset.nz) { entwurf.nz = !entwurf.nz; return schlafenMalen(zielVon(aktLand, aktZiel), aendern); }
  if (b.dataset.schlaf) { entwurf.schlaf = b.dataset.schlaf; return schlafenMalen(zielVon(aktLand, aktZiel), aendern); }
  if (b.dataset.naechte) { entwurf.naechte = Math.min(14, Math.max(1, entwurf.naechte + +b.dataset.naechte)); return schlafenMalen(zielVon(aktLand, aktZiel), aendern); }
  switch (b.dataset.tun) {
    case 'halt': return zeigeHalt();
    case 'reise': return zeigeEnde(false);
    case 'fuehrer-halt': return zeigeFuehrer(aktHalt.land, aktHalt.ziel, true);
    case 'entfernen': return entfernenFragen();
    case 'merken': return merkenUmschalten(b);
    case 'gemerkt': return zeigeGemerkt();
    case 'planung': return planungZeigen();
    case 'ideen': return zeigeIdeen();
    case 'idee': return zeigeIdee(ideeQuelle);
    case 'idee-nehmen': return ideeUebernehmen();
    case 'laender': return zeigeLaender();
    case 'ziele': return zeigeZiele(aktLand);
    case 'art': return zeigeArt(artQuelle);
    case 'art-wuerfeln': {
      const l = sheet.dataset.liste.split(','), k = l[Math.floor(Math.random() * l.length)].split(':');
      return zeigeFuehrer(k[0], k[1]);
    }
    case 'packliste': return packlisteZeigen();
    case 'fuehrer': return zeigeFuehrer(aktLand, aktZiel);
    case 'familie': return zeigeFuehrer('DE', 'familie');
    case 'wunsch': return zeigeWunschSuche(b.dataset.von);
    case 'wunsch-zurueck': return wunschVon === 'ziele' && wunschLand ? zeigeZiele(wunschLand) : zeigeLaender();
    case 'wunsch-suche': return zeigeWunschSuche(wunschVon, true);
    case 'schlafen': return zeigeSchlafen(false);
    case 'losfahren': return losfahren();
    case 'schlafen-aendern': return zeigeSchlafen(true);
    case 'schlafen-speichern': {
      const x = aktHalt; x.schlaf = entwurf.schlaf; x.naechte = entwurf.schlaf === 'durch' ? 0 : entwurf.naechte;
      if (entwurf.nz && nachtzugZwischen(vorgaenger(x), ziel(x))) x.nz = true; else delete x.nz;
      speichern(); kasseZeigen();
      if (vonReise) zeigeEnde(false); else zeigeHalt();
      if (rechnen().rest < 50) post('kasse-leer');
      return;
    }
    case 'reisefuehrer': return zeigeFuehrer(aktHalt.land, aktHalt.ziel, true);
    case 'noch-hier': return zeigeZiele(letzter().land);
    case 'naechstes-land': return zeigeLaender();
    case 'beenden':
      st.beendet = true; speichern();
      // B76: Lucas Ende-Nachricht steht direkt in der Feier-Karte (und im Postfach), keine zweite Sprechblase
      postAlle().filter(n => n.moment === 'ende' && (!n.ab || n.ab <= heute())).forEach(n => postMerken(n.id, true));
      return zeigeEnde(true).then(async () => {
        if (!st.anim.pfiff) { st.anim.pfiff = true; speichern(); pfeifen(); konfetti(); await warte(1800); }
      });
    case 'weiterplanen': st.beendet = false; speichern(); karteAktualisieren(); return zeigeHalt();
    case 'neu': return neuFragen();
    case 'pass-hilfe': return passHilfeZeigen('ende');
    case 'teilen': return planTeilen();
    case 'wuerfeln': return ueberrasch(b.dataset.ids.split(','));
    case 'nochmal': return ueberrasch(wuerfelQuelle, aktZiel);
  }
});
sheet.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('tipp') && !e.target.classList.contains('wiki-tipp')) { e.preventDefault(); tippWaehlen(+e.target.dataset.i); }
});

/* Halt entfernen (B52): mit Rückfrage, Route und Kasse rechnen neu */
function entfernenFragen() {
  const z = ziel(aktHalt);
  dialog(`<h2 id="dialog-titel">${esc(z.name)} entfernen?</h2>
    <p>Der Halt fliegt aus deiner Route. Kasse und Reisedauer rechnen sich neu.</p>
    <div class="knoepfe"><button class="knopf knopf-rot" data-tun="entfernen-ja">Ja, entfernen</button><button class="knopf knopf-leise" data-tun="zu">Nein, behalten</button></div>`);
}
function haltEntfernen() {
  const x = aktHalt;
  if (!x || !st.halte.includes(x)) return;
  st.halte = besteRoute(st.halte.filter(y => y !== x)); st.hinweis = null;
  if (!st.halte.length) st.beendet = false;
  speichern(); kasseZeigen(); karteAktualisieren();
  if (!st.halte.length) return zeigeLaender();
  return vonReise ? zeigeEnde(false) : zeigeHalt();
}

/* ---------- Menü, Rückfragen ---------- */
function menueZeigen() {
  let nr = 0;
  const gleis = (_, tun, titel, unter) => (++nr,  `<button data-tun="${tun}"><span class="gleis">${nr}</span><span class="gleis-text"><b>${titel}</b><small>${unter}</small></span></button>`);
  dialog(`<div class="tafel-kopf"><h2 id="dialog-titel">Fahrplan</h2><span>LB Lucas Bummelzug</span></div>
    <div class="menue-liste">
      ${gleis(1, 'm-ticket', 'Dein Geschenk', 'Das Ticket von Luca')}
      ${gleis(2, 'm-wie', 'So funktioniert’s', 'Pass, Schlafplätze, losfahren')}
      ${gleis(3, 'm-plan', 'Dein Reiseplan', 'Wann, wie lange, allein oder zu zweit')}
      ${st.halte.length ? gleis(4, 'm-reise', 'Meine Reise', 'Alle Halte, Reiseführer, Verbindungen') : ''}
      ${st.gemerkt.length ? gleis(0, 'm-gemerkt', 'Gemerkt', st.gemerkt.length + (st.gemerkt.length === 1 ? ' Ziel' : ' Ziele') + ' mit ♥') : ''}
      ${gleis(5, 'packliste', 'Packliste', packStand())}
      ${gleis(6, 'postfach', 'Post von Luca', postStand())}
      ${gleis(7, 'soundtrack', 'Dein Soundtrack', st.halte.length ? 'Songs zu deinen Halten' : 'Musik für unterwegs')}
      ${lucas().length ? gleis(8, 'lucas-tipps', 'Lucas Tipps', lucas().length + ' Empfehlungen von Luca') : ''}
      ${alsApp ? '' : gleis(9, 'handy', 'Aufs Handy legen', 'Wie eine echte App öffnen')}
    </div>
    ${st.halte.length ? '<button class="neu-link" data-tun="neu">Ganz neu planen</button>' : ''}
    <button class="knopf knopf-leise" data-tun="zu">Schließen</button>`);
}
// B63: Packliste passt sich an Reisezeit (Winter/Sonne) und Camping an
function packAnlaesse() {
  const a = [];
  if (st.wann === 'fm' || st.wann === 'on') a.push('winter');
  if (st.wann === 'aj' || st.wann === 'js') a.push('sommer');
  if (st.halte.some(x => x.schlaf === 'camping' && x.naechte > 0)) a.push('camping');
  return a;
}
function packGruppen() {
  const an = packAnlaesse();
  const extra = (D.packExtra || []).filter(g => an.includes(g.wenn))
    .map(g => ({ gruppe: g.gruppe, dinge: g.dinge.map(([id, text, zuZweit]) => [id, st.zweit && zuZweit ? zuZweit : text]) }));
  return D.packliste.concat(extra);
}
function packHinweis() {
  const an = packAnlaesse(), w = WANN.find(x => x.id === st.wann), teile = [];
  if (w && (an.includes('winter') || an.includes('sommer'))) teile.push('deine Reisezeit ' + w.name);
  if (an.includes('camping')) teile.push('Camping');
  return teile.length ? `<p class="pack-hinweis">Passend für ${esc(teile.join(' und '))}.</p>` : '';
}
const packAlle = () => packGruppen().flatMap(g => g.dinge.map(x => x[0]));
const packStand = () => { const n = packAlle().length, k = packAlle().filter(id => st.pack.includes(id)).length; return k ? `${k} von ${n} eingepackt` : 'Zum Abhaken'; };
function packlisteZeigen() {
  const alle = packAlle(), fertig = alle.every(id => st.pack.includes(id));
  dialog(`<h2 id="dialog-titel">Packliste</h2>
    <p class="pack-stand">${fertig ? 'Alles eingepackt. Gute Reise! 🚆' : packStand()}</p>
    ${packHinweis()}
    ${packGruppen().map(g => `<h3 class="pack-gruppe">${esc(g.gruppe)}</h3><div class="pack-liste">${g.dinge.map(([id, text]) =>
      `<button class="pack ${st.pack.includes(id) ? 'an' : ''}" data-pack="${id}" aria-pressed="${st.pack.includes(id)}"><span class="pack-haken" aria-hidden="true"></span>${esc(text)}</button>`).join('')}</div>`).join('')}
    <button class="knopf knopf-blau" data-tun="zu">Fertig</button>`);
}
function neuFragen() {
  dialog(`<h2 id="dialog-titel">Ganz neu planen?</h2>
    <p>Deine Route wird gelöscht und dein Zug fährt zurück nach Leipzig. Ticket und Reisezeit bleiben.</p>
    <div class="knoepfe"><button class="knopf knopf-rot" data-tun="neu-ja">Ja, neu planen</button><button class="knopf knopf-leise" data-tun="zu">Nein, behalten</button></div>`);
}
$('dialog').addEventListener('click', e => {
  if (e.target.id === 'dialog') return dialogZu();
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.pack) {
    const id = b.dataset.pack, an = !st.pack.includes(id);
    st.pack = an ? st.pack.concat([id]) : st.pack.filter(x => x !== id);
    speichern();
    b.classList.toggle('an', an); b.setAttribute('aria-pressed', an);
    const alle = packAlle();
    dialogInhaltStand(alle.every(x => st.pack.includes(x)) ? 'Alles eingepackt. Gute Reise! 🚆' : packStand());
    return;
  }
  switch (b.dataset.tun) {
    case 'zu': return dialogZu();
    case 'packliste': return packlisteZeigen();
    case 'postfach': return postfachZeigen();
    case 'soundtrack': return soundtrackZeigen();
    case 'lucas-tipps': return lucasTippsZeigen();
    case 'handy': return handyZeigen();
    case 'installieren': return installieren();
    case 'm-ticket': dialogZu(); return ticketZeigen(true);
    case 'm-wie': dialogZu(); return wieZeigen(true);
    case 'm-plan': dialogZu(); return wannZeigen(true);
    case 'm-reise': dialogZu(); return zeigeEnde(false);
    case 'm-gemerkt': dialogZu(); return zeigeGemerkt();
    case 'entfernen-ja': dialogZu(); return haltEntfernen();
    case 'teilen': return planTeilen();
    case 'pass-hilfe': dialogZu(); return passHilfeZeigen('karte');
    case 'plan-ja': return planUebernehmen();
    case 'neu': return neuFragen();
    case 'neu-ja':
      dialogZu();
      st.halte = []; st.beendet = false; st.hinweis = null; speichern();
      if (lokEl) lokEl.classList.remove('links');
      kasseZeigen(); karteAktualisieren(); return zeigeLaender();
  }
});
const dialogInhaltStand = t => { const el = $('dialog-inhalt').querySelector('.pack-stand'); if (el) el.textContent = t; };
$('menue-knopf').addEventListener('click', menueZeigen);
$('kasse').addEventListener('click', kasseDetails);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog').hidden) dialogZu(); });

/* =========================================================
   B69: Android-Zurück-Geste geht einen Schritt zurück, statt die App zu verlassen.
   Jeder Bildschirmwechsel nach einem Antippen legt einen Eintrag in die Browser-Historie
   (nur nach Antippen, sonst überspringt Chrome die Einträge). Die Zurück-Geste macht dann,
   was der Zurück-Knopf des Bildschirms macht: Nachricht oder Fenster schließen, Seite zurück,
   sonst „← zurück“ in der unteren Fläche. Auf dem Startbildschirm kommt erst ein Hinweis,
   erst ein zweites Zurück verlässt die App.
   ========================================================= */
let tiefe = (history.state && history.state.ar) || 0, zurueckLaeuft = false, uebersprung = 0;
const bildschirm = () => [
  $('post-blase').hidden ? '' : 'post',
  $('dialog').hidden ? '' : (($('dialog-titel') || {}).textContent || 'dialog'),
  seite.hidden ? '' : seiteArt,
  ansicht, aktLand, aktZiel, vonReise ? 1 : 0
].join('|');
function zurueckSchritt() {
  const blase = $('post-blase');
  if (!blase.hidden) { const k = blase.querySelector('.post-karte'); if (k) k.click(); return true; }
  if (!$('dialog').hidden) { dialogZu(); return true; }
  if (!seite.hidden) {
    switch (seiteArt) {
      case 'ticket': if (seite.dataset.ausMenue) { zurKarte(); return true; } return false;
      case 'wie': if (seite.dataset.ausMenue) { zurKarte(); return true; } ticketZeigen(); return true;
      case 'wann': if (st.plan) { zurKarte(); return true; } wieZeigen(); return true;
      case 'dauer': wannZeigen(st.plan); return true;
      case 'mitwem': dauerZeigen(); return true;
      case 'passtipp': mitWemZeigen(); return true;
      case 'passhilfe': passHilfeZurueck(); return true;
    }
    return false;
  }
  if (faehrt) return true; // während der Zugfahrt passiert nichts
  const z = sheet.querySelector('button.zurueck');
  if (z) { z.click(); return true; }
  return false;
}
let hinweisZeit = null;
function schliessHinweis() {
  let el = document.querySelector('.zurueck-hinweis');
  if (!el) { el = document.createElement('div'); el.className = 'zurueck-hinweis'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = 'Nochmal zurück, um die App zu schließen';
  el.hidden = false;
  clearTimeout(hinweisZeit); hinweisZeit = setTimeout(() => { el.hidden = true; }, 2600);
}
document.addEventListener('click', () => {
  if (zurueckLaeuft || !D) return;
  const vorher = bildschirm();
  setTimeout(() => {
    if (zurueckLaeuft || bildschirm() === vorher) return;
    tiefe++; history.pushState({ ar: tiefe }, '');
  }, 60);
}, true);
addEventListener('popstate', e => {
  const neu = (e.state && e.state.ar) || 0;
  if (uebersprung) { uebersprung--; tiefe = neu; return; }
  if (neu >= tiefe) { tiefe = neu; return; } // vorwärts: nichts tun
  tiefe = neu;
  zurueckLaeuft = true;
  let geschafft = false;
  try { geschafft = zurueckSchritt(); } catch (fehler) { console.error(fehler); }
  setTimeout(() => { zurueckLaeuft = false; }, 120);
  if (geschafft) return;
  // Startbildschirm: übrige Einträge aufbrauchen, damit das nächste Zurück wirklich schließt
  if (tiefe > 0) { uebersprung++; history.go(-tiefe); }
  schliessHinweis();
});


/* =========================================================
   Post von Luca (B32; Grundlage für Nachrichten B13, Fotos B29, Überraschungen B33)
   Inhalte: daten/reise.json → post.nachrichten [{ id, moment?, ab?, text, foto?, unterschrift? }]
   audio: Datei in bilder/ (z. B. sprachnachricht.m4a, unter 1 Min.) – Sprachnachricht mit Abspielknopf (B34)
   moment: ticket · erster-halt · erstes-land · zweites-land · dritter-halt · kasse-leer · ende · ziel:<ziel-id> (bei Ankunft dort, z. B. ziel:prag)
   ab: "JJJJ-MM-TT" – erscheint erst ab diesem Tag (ohne moment: beim nächsten Öffnen)
   ========================================================= */
const heute = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const postAlle = () => ((D.post && D.post.nachrichten) || []).filter(n => n.text || n.foto || n.audio);
const audioHtml = n => n.audio ? `<span class="post-audio"><b>🎙️ Sprachnachricht von Luca</b><audio controls preload="none" src="bilder/${esc(n.audio)}"></audio></span>` : '';
const postNachricht = id => postAlle().find(n => n.id === id);
const erhalten = id => st.post.some(p => p.id === id);
const ungelesen = () => st.post.filter(p => !p.gelesen && postNachricht(p.id)).length;
function postMerken(id, gelesen) {
  if (erhalten(id) || !postNachricht(id)) return false;
  st.post.push({ id, am: heute(), gelesen: !!gelesen }); speichern(); postZaehler();
  return true;
}
function postStand() {
  const n = ungelesen(), alle = st.post.filter(p => postNachricht(p.id)).length;
  return n ? `${n} ${n === 1 ? 'neue Nachricht' : 'neue Nachrichten'}` : `${alle} ${alle === 1 ? 'Nachricht' : 'Nachrichten'}`;
}
function postZaehler() {
  const el = $('post-zahl'); if (!el || !D) return;
  const n = ungelesen(); el.textContent = n; el.hidden = !n;
}
const postSchlange = [];
let postOffen = false;
function post(moment) {
  postAlle().filter(n => n.moment === moment && (!n.ab || n.ab <= heute()))
    .forEach(n => { if (postMerken(n.id)) postSchlange.push(n.id); });
  postWeiter();
}
function datumsPost() {
  postAlle().filter(n => n.ab && !n.moment && n.ab <= heute())
    .forEach(n => { if (postMerken(n.id)) postSchlange.push(n.id); });
}
let figurHtml = '';
const figur = () => figurHtml || (figurHtml = $('ticket-vorlage').content.querySelector('.schaffner').outerHTML
  .replace('id="gesicht"', 'id="gesicht-post"').replace('url(#gesicht)', 'url(#gesicht-post)'));
// Zugbegleiter Luca bringt die Nachricht – immer nur eine auf einmal
function postWeiter() {
  if (postOffen || !postSchlange.length || !seite.hidden || !$('dialog').hidden || faehrt) return;
  const n = postNachricht(postSchlange.shift());
  if (!n) return postWeiter();
  postOffen = true;
  const el = $('post-blase');
  el.innerHTML = `<div role="button" tabindex="0" class="post-karte" aria-label="Nachricht von Luca schließen">
    <span class="post-figur" aria-hidden="true">${figur()}</span>
    <span class="post-sprech"><small>Post von Luca</small>${n.foto ? `<img src="bilder/${esc(n.foto)}" alt="${esc(n.unterschrift || 'Foto von Luca')}">` : ''}${esc(n.text || n.unterschrift || '')}${audioHtml(n)}<em>Antippen zum Schließen</em></span>
  </div>`;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('da'));
  const karte = el.querySelector('.post-karte');
  karte.querySelectorAll('audio').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
  karte.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); karte.click(); } });
  karte.addEventListener('click', () => {
    karte.querySelectorAll('audio').forEach(a => a.pause());
    const p = st.post.find(x => x.id === n.id); if (p) { p.gelesen = true; speichern(); postZaehler(); }
    el.classList.remove('da');
    setTimeout(() => { el.hidden = true; el.innerHTML = ''; postOffen = false; postWeiter(); }, ruhig ? 0 : 300);
  }, { once: true });
}
const datumText = iso => new Date(iso + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
function postfachZeigen() {
  const liste = st.post.filter(p => postNachricht(p.id)).slice().reverse();
  const nochMehr = postAlle().some(n => !erhalten(n.id));
  dialog(`<div class="tafel-kopf"><h2 id="dialog-titel">Post von Luca</h2><span>Gleis 6</span></div>
    <div class="briefe">${liste.map(p => {
      const n = postNachricht(p.id);
      return `<article class="brief${p.gelesen ? '' : ' neu'}">
        <header><img src="bilder/luca-kopf.jpg" alt=""><b>Luca</b><time>${datumText(p.am)}</time>${p.gelesen ? '' : '<span class="neu-marke">Neu</span>'}</header>
        ${n.foto ? `<figure><img src="bilder/${esc(n.foto)}" alt="" loading="lazy">${n.unterschrift ? `<figcaption>${esc(n.unterschrift)}</figcaption>` : ''}</figure>` : ''}
        ${n.text ? `<p>${esc(n.text)}</p>` : ''}
        ${audioHtml(n)}
      </article>`;
    }).join('')}</div>
    ${nochMehr ? '<p class="post-noch">Unterwegs kommt noch mehr Post. 📮</p>' : ''}
    <button class="knopf knopf-blau" data-tun="zu">Schließen</button>`);
  st.post.forEach(p => { p.gelesen = true; }); speichern(); postZaehler();
}
function soundtrackZeigen() {
  const songs = st.halte.map(x => ({ z: ziel(x), m: ziel(x).musik })).filter(s => s.m);
  const pl = D.post && D.post.playlist, plId = playlistId(pl);
  const plInnen = `<span class="musik-icon" aria-hidden="true">🎧</span>
      <span class="musik-text"><b>Playlist von Luca</b><strong>Annelies Reise</strong><small>Alle Songs der Reise</small></span><span class="musik-los" aria-hidden="true"></span>`;
  const songInnen = s => `<span><b>${esc(s.m.song)}</b><small>${esc(s.m.von)} · ${esc(s.z.name)}</small></span><span class="song-los" aria-hidden="true"></span>`;
  dialog(`<div class="tafel-kopf"><h2 id="dialog-titel">Dein Soundtrack</h2><span>Gleis 7</span></div>
    ${plId ? `<div class="musik-box"><button class="musik playlist" data-spiel="playlist:${esc(plId)}" aria-expanded="false">${plInnen}</button><div class="spieler" hidden></div></div>`
      : pl ? `<a class="musik playlist" href="${esc(pl)}" target="_blank" rel="noopener">${plInnen}</a>` : ''}
    ${songs.length ? `<p class="unter-dunkel">Zu deinen Halten:</p><div class="song-liste">${songs.map(s => s.m.spotify
      ? `<div class="song-zeile"><button data-spiel="track:${esc(s.m.spotify)}" aria-expanded="false" aria-label="${esc(s.m.song)} anhören">${songInnen(s)}</button><div class="spieler" hidden></div></div>`
      : `<a href="${spotify(s.m)}" target="_blank" rel="noopener">${songInnen(s)}</a>`).join('')}</div>`
    : '<p class="unter-dunkel">Zu jedem Halt gibt es einen Song. Plane deinen ersten Halt, dann sammelt sich hier dein Soundtrack.</p>'}
    <button class="knopf knopf-blau" data-tun="zu">Schließen</button>`);
}

/* =========================================================
   Familienbesuch (B16): optionaler Halt in Deutschland, kein Muss
   Inhalte: daten/reise.json → familie { name, stadt, lat, lon, einladung, naechte, kostenlos, preis?, zeitraum?, anreise?, std? }
   Ohne „stadt“ bleibt alles unsichtbar.
   ========================================================= */
function familieEinbauen() {
  const f = D.familie;
  if (!f || !f.stadt || !f.lat || !D.laender.DE) return;
  D.schlafArten.familie = { name: 'Bei ' + f.name, icon: '🏡' };
  D.laender.DE.ziele = [{
    id: 'familie', name: f.stadt, art: 'Besuch bei ' + f.name, icon: '🏡', farbe: '--zweit', lat: f.lat, lon: f.lon,
    einstieg: f.einladung || '', anreise: [f.zeitraum ? 'Wann: ' + f.zeitraum + '.' : '', f.anreise || ''].filter(Boolean).join(' '),
    schlafen: [{ art: 'familie', name: 'Bei ' + f.name, text: f.kostenlos ? 'Kostet dich nichts.' : 'Gemütlich bei uns.', preis: f.kostenlos ? 0 : (f.preis || 0) }],
    standardNaechte: f.naechte || 2, tipps: [], std: f.std, arten: [], familie: true
  }];
}
const familieZiel = () => D.laender.DE && D.laender.DE.ziele.find(z => z.familie);
function familieKnopf() {
  const z = familieZiel();
  if (!z || besucht('DE', z.id)) return '';
  return `<button class="familie-knopf" data-tun="familie"><span aria-hidden="true">🏡</span><span><b>${esc(z.art)}</b><small>in ${esc(z.name)} · ${weg(hier(), z).zeit}</small></span></button>`;
}

/* Aufs Handy legen (B18): Chrome bietet „Installieren“ an, sonst kurze Anleitung */
const alsApp = matchMedia('(display-mode: standalone)').matches;
let installHinweis = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installHinweis = e; });
addEventListener('appinstalled', () => { installHinweis = null; });
function handyZeigen() {
  dialog(`<div class="tafel-kopf"><h2 id="dialog-titel">Aufs Handy legen</h2><span>Gleis 9</span></div>
    <p class="unter-dunkel">Dann öffnest du deine Reise mit einem Tipp, wie eine echte App. Deine Planung bleibt dabei erhalten.</p>
    ${installHinweis ? `<button class="knopf knopf-blau" data-tun="installieren">📲 Jetzt aufs Handy legen</button><p class="unter-dunkel">Falls das nicht klappt:</p>` : ''}
    <ol class="handy-schritte">
      <li>Oben rechts in Chrome auf <b>⋮</b> tippen</li>
      <li><b>„Zum Startbildschirm hinzufügen“</b> oder <b>„App installieren“</b> wählen</li>
      <li><b>„Hinzufügen“</b> tippen. Fertig, die Lok ist jetzt auf deinem Handy.</li>
    </ol>
    <button class="knopf ${installHinweis ? 'knopf-leise' : 'knopf-blau'}" data-tun="zu">Schließen</button>`);
}
async function installieren() {
  if (!installHinweis) return handyZeigen();
  installHinweis.prompt();
  try { await installHinweis.userChoice; } catch (e) {}
  installHinweis = null; dialogZu();
}

/* =========================================================
   Lucas Tipps (B30): eigene Empfehlungen, ganz oben im Reiseführer + Gleis 8
   Inhalte: daten/reise.json → lucasTipps [{ id, ziel?, ort?, titel, typ, text, suche?, foto?, song?: { song, von, spotify? } }]
   ziel: Ziel-ID (erscheint im Reiseführer) · ohne ziel: nur Gleis 8, dann „ort“ angeben
   ========================================================= */
const lucas = () => (D.lucasTipps || []).filter(t => t.titel && t.text);
const lucasBei = zid => lucas().filter(t => t.ziel === zid);
const lucasMarke = zid => lucasBei(zid).length ? '<span class="marke marke-luca">♥ Lucas Tipp</span>' : '';
const zielName = zid => { for (const l of Object.values(D.laender)) { const z = (l.ziele || []).find(x => x.id === zid); if (z) return z.name; } return ''; };
function lucasKarte(t, mitOrt) {
  const wo = t.ziel ? zielName(t.ziel) : (t.ort || '');
  const link = t.song ? spotify(t.song) : mapsLink(t.suche || t.titel + ' ' + wo);
  return `<a class="luca-tipp" href="${link}" target="_blank" rel="noopener">
    <span class="luca-kopf"><img src="bilder/luca-kopf.jpg" alt=""><b>Lucas Tipp</b><span class="luca-herz" aria-hidden="true">♥</span></span>
    ${t.foto ? `<img class="luca-foto" src="bilder/${esc(t.foto)}" alt="" loading="lazy">` : ''}
    <strong>${esc(t.titel)}</strong>
    <small>${esc(t.typ || '')}${mitOrt && wo ? (t.typ ? ' · ' : '') + esc(wo) : ''}</small>
    <span class="luca-text">„${esc(t.text)}“</span>
    <span class="luca-los">${t.song ? '▶ In Spotify anhören' : 'In Google Maps öffnen ↗'}</span>
  </a>`;
}
function lucasTippsZeigen() {
  dialog(`<div class="tafel-kopf"><h2 id="dialog-titel">Lucas Tipps</h2><span>Gleis 8</span></div>
    <p class="unter-dunkel">Orte und Songs, die Luca dir ans Herz legt.</p>
    <div class="luca-liste">${lucas().map(t => lucasKarte(t, true)).join('')}</div>
    <button class="knopf knopf-blau" data-tun="zu">Schließen</button>`);
}

/* =========================================================
   Kleine Animationen (B31): nie länger als 2 Sekunden, jede nur einmal
   ========================================================= */
const GRUSS = { CZ: 'Ahoj', PL: 'Cześć', AT: 'Servus', DK: 'Hej', NL: 'Hoi', BE: 'Bonjour', LU: 'Moien', FR: 'Bonjour', CH: 'Grüezi', SK: 'Ahoj', HU: 'Szia', SI: 'Živjo', IT: 'Ciao', SE: 'Hej', GB: 'Hello', HR: 'Bok', NO: 'Hei', FI: 'Moi', ES: 'Hola', PT: 'Olá', IE: 'Hello', GR: 'Geia sou', RO: 'Salut', BG: 'Zdravei', RS: 'Zdravo', BA: 'Zdravo', ME: 'Zdravo', MK: 'Zdravo', EE: 'Tere', LV: 'Sveiki', LT: 'Labas', TR: 'Merhaba', LI: 'Hoi', MC: 'Bonjour' };
const flaggenFarben = id => [...new Set((FLAGGEN[id] || '').match(/#[0-9a-f]{3,6}/gi) || [])];
function konfetti(farben) {
  if (ruhig) return;
  const fx = farben && farben.length ? farben.concat([css('--sonne'), css('--zweit')]) : [css('--sonne'), css('--zweit'), css('--akzent'), css('--lila')];
  const c = document.createElement('canvas'); c.className = 'konfetti';
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const teile = Array.from({ length: 110 }, () => ({
    x: W / 2 + (Math.random() - .5) * 60, y: H * .42, vx: (Math.random() - .5) * 13, vy: -6 - Math.random() * 11,
    w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
    f: fx[Math.floor(Math.random() * fx.length)]
  }));
  const t0 = performance.now();
  const malen = jetzt => {
    const t = (jetzt - t0) / 1800;
    g.clearRect(0, 0, W, H); g.globalAlpha = t < .7 ? 1 : Math.max(0, 1 - (t - .7) / .3);
    teile.forEach(p => {
      p.vy += .38; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.f;
      g.strokeStyle = 'rgba(20,20,43,.18)'; g.lineWidth = .8;
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    });
    t < 1 ? requestAnimationFrame(malen) : c.remove();
  };
  requestAnimationFrame(malen);
}
function flaggenGruss(lid) {
  const el = document.createElement('div'); el.className = 'gruss'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="gruss-flagge">${flaggeSvg(lid)}</span><b>${esc(GRUSS[lid] || 'Hallo')}, ${esc(land(lid).name)}!</b>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ruhig ? 1600 : 2000);
}
let klang;
function pfeifen() {
  if (lokEl && !ruhig) {
    const d = document.createElement('div'); d.className = 'dampf';
    d.innerHTML = '<i></i><i></i><i></i><b>Tuuut!</b>';
    lokEl.appendChild(d); setTimeout(() => d.remove(), 2000);
  }
  try { // kurzer Lok-Pfiff, im Browser erzeugt (keine Audiodatei)
    klang = klang || new (window.AudioContext || window.webkitAudioContext)();
    const t = klang.currentTime, laut = klang.createGain();
    laut.gain.setValueAtTime(0, t); laut.gain.linearRampToValueAtTime(.07, t + .06);
    laut.gain.setValueAtTime(.07, t + .32); laut.gain.linearRampToValueAtTime(0, t + .38);
    laut.gain.linearRampToValueAtTime(.07, t + .46); laut.gain.setValueAtTime(.07, t + 1.05); laut.gain.linearRampToValueAtTime(0, t + 1.3);
    laut.connect(klang.destination);
    [587, 740, 880].forEach(f => { const o = klang.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(laut); o.start(t); o.stop(t + 1.35); });
  } catch (e) {}
}
async function momenteNachHalt(neu) {
  const erster = !st.anim.erster, laender = st.anim.laender || [];
  const neuesLand = !laender.includes(neu.land) && neu.land !== 'DE';
  if (erster || neuesLand) {
    st.anim = Object.assign({}, st.anim, { erster: true, laender: laender.concat(neuesLand ? [neu.land] : []) });
    speichern();
    if (erster) konfetti(flaggenFarben(neu.land));
    if (neuesLand) flaggenGruss(neu.land);
    await warte(2100);
  }
  post('ziel:' + neu.ziel);
  post('erster-halt');
  post('erstes-land');
  if (new Set(st.halte.map(x => x.land).filter(l => l !== 'DE')).size >= 2) post('zweites-land');
  if (st.halte.length >= 3) post('dritter-halt');
  if (rechnen().rest < 50) post('kasse-leer');
}


/* =========================================================
   Sprint 6: Pass kaufen, Deutschland-Regel, Plan teilen, Offline
   ========================================================= */
// Deutschland: Der Global Pass gilt im Wohnsitzland nur für 1 Fahrt raus und 1 Fahrt zurück.
let DE_RINGE = null;
function deRinge() {
  if (DE_RINGE) return DE_RINGE;
  const f = GEO.features.find(x => (x.properties || {}).id === 'DE' || x.id === 'DE');
  const g = f ? f.geometry : null;
  DE_RINGE = !g ? [] : g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map(p => p[0]);
  return DE_RINGE;
}
function inDE(lon, lat) {
  return deRinge().some(r => {
    let drin = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) drin = !drin;
    }
    return drin;
  });
}
// führt die Strecke A → B (beide im Ausland) vermutlich durch Deutschland?
function durchDE(a, b) {
  let n = 0; const N = 24;
  for (let i = 1; i < N; i++) if (inDE(a.lon + (b.lon - a.lon) * i / N, a.lat + (b.lat - a.lat) * i / N)) n++;
  return n >= 5;
}
// Strecken mitten in der Reise, die durch oder nach Deutschland gehen (Hin- und Rückfahrt ab Leipzig sind im Pass)
function deStrecken(halte = st.halte) {
  const z = halte.map(x => Object.assign({ land: x.land }, ziel(x))), out = [];
  for (let i = 1; i < z.length; i++) {
    const a = z[i - 1], b = z[i];
    if (a.land === 'DE' || b.land === 'DE' || (a.land !== b.land && durchDE(a, b))) out.push([a, b]);
  }
  return out;
}
const deExtra = () => deStrecken().length;
function deHinweisHalt(x) {
  const z = ziel(x), s = deStrecken().find(([a, b]) => a.id === z.id || b.id === z.id);
  if (!s) return '';
  return `<div class="warnung"><b>Fahrt durch Deutschland</b>Von ${esc(s[0].name)} nach ${esc(s[1].name)} geht es wohl durch Deutschland. In Deutschland gilt dein Pass nur für die Hin- und Rückfahrt ab Leipzig. <button class="text-link" data-tun="pass-hilfe">Was heißt das?</button></div>`;
}

// Pass kaufen: welcher Pass, wo, wie (3 Schritte)
let passHilfeVon = 'karte';
function passHilfeZeigen(von) {
  passHilfeVon = von || 'karte';
  const r = st.halte.length ? rechnen() : null, p = r ? r.pass : planPass();
  const extra = deExtra();
  seiteZeigen(`<div class="seite-innen">
    <h1>So kaufst du deinen Pass</h1>
    ${p ? `<div class="pass-karte">
        <span class="pass-preis">ca. ${euro(p.preis)}</span>
        <span class="pass-name">${esc(D.pass.name)}: ${esc(passName(p))}</span>
        <p>${esc(D.pass.zusatz)}${r && p.art === 'flex' ? ` · deine Route braucht ${r.reiseTage} Zugtage` : ''}. ${esc(D.pass.stand)}.</p>
      </div>`
    : `<p class="unter">Plan erst ein paar Halte, dann sagt dir die App, welcher Pass passt.</p>`}
    <ol class="schritte">
      <li><span class="nr" style="background:var(--sonne)">🎫</span><span><b>Pass kaufen</b>Auf der offiziellen Interrail-Seite: <i>Global Pass</i>${p ? `, <i>${esc(p.text)}</i>${p.art === 'flex' ? ' (Reisetage heißen dort die Tage, an denen du Zug fährst)' : ''}` : ''}, <i>Jugend</i>, <i>2. Klasse</i>, <i>Mobile Pass</i>. Geht bis 11 Monate vor der Reise. In den ersten 7 Tagen kannst du ihn kostenlos zurückgeben.</span></li>
      <li><span class="nr" style="background:#ffd6ea">📱</span><span><b>App „Rail Planner“ laden</b>Dort die Passnummer aus der E-Mail eintragen. Dein Name muss so geschrieben sein wie im Ausweis.</span></li>
      <li><span class="nr" style="background:#dfe6ff">🚆</span><span><b>Losfahren</b>Am ersten Zugtag den Pass in der App starten und jede Fahrt vor dem Einsteigen eintragen. Das Handy braucht etwa alle 3 Tage kurz Internet.</span></li>
    </ol>
    <div class="pass-tipps">
      <p><b>💸 Rabatt-Tipp</b>Interrail hat ab und zu Rabatt-Wochen. Dann lohnt es sich, früher zu kaufen.</p>
      <p><b>🪑 Platzreservierung</b>Manche Züge brauchen zusätzlich eine Reservierung (steht im Reiseführer bei „So kommst du hin“). Die kannst du oft direkt in der App buchen.</p>
      <p><b>🇩🇪 Deutschland</b>Hier gilt dein Pass nur für die Hinfahrt ab Leipzig und die Rückfahrt.${extra ? ` <span class="achtung">Deine Route fährt zwischendurch ${['', 'einmal', 'zweimal', 'dreimal'][extra] || extra + '-mal'} durch Deutschland. Dafür brauchst du ein extra Ticket. In Regionalzügen reicht ein Deutschlandticket, zum Beispiel dein Semesterticket.</span>` : ' Deine Route passt dazu.'}</p>
    </div>
    <div class="knoepfe">
      <a class="knopf" href="${esc(D.pass.kaufen)}" target="_blank" rel="noopener">Zur Interrail-Seite</a>
      <button class="knopf knopf-hell" data-tun="pass-zurueck">Zurück</button>
    </div>
  </div>`);
  seite.dataset.zurueck = 'pass'; seiteArt = 'passhilfe';
}
function passHilfeZurueck() {
  seite.dataset.zurueck = '';
  if (passHilfeVon === 'wie') return wieZeigen(!!st.wie);
  zurKarte();
}

// Plan an Luca schicken (WhatsApp) – mit Link, der die Planung wiederherstellt
const B64 = { an: s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  ab: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))) };
function planLink() {
  const code = [st.wann || '', (st.wochen || '') + (st.zweit ? 'z' : ''), ...st.halte.map(x => [x.land, x.ziel, x.schlaf, x.naechte].concat(x.nz ? [1] : []).join('.'))].join('_');
  const eigene = st.eigene.filter(e => st.halte.some(x => x.ziel === e.id)).map(e => [e.id, e.name, e.ort, e.land, e.landName, e.lat, e.lon]);
  return location.origin + location.pathname + '#plan=' + B64.an(code) + (eigene.length ? '&eigen=' + B64.an(JSON.stringify(eigene)) : '')
    + (st.gemerkt.length ? '&merk=' + B64.an(st.gemerkt.join(',')) : ''); // B59
}
function planText() {
  const r = rechnen(), z = st.halte.map((x, i) => {
    const n = (nachtzugVon(x) ? '🌙 Nachtzug, ' : '') + (x.naechte ? `${x.naechte} ${x.naechte === 1 ? 'Nacht' : 'Nächte'}, ${D.schlafArten[x.schlaf].name}` : 'Durchfahrt');
    return `${i + 1}. ${ziel(x).name}${ziel(x).eigen ? ' 📍' : ''} (${n})`;
  });
  return ['🚆 Meine Reise' + (st.zweit ? ' (zu zweit)' : ''), '', `Start: ${D.start.name}`, ...z, `🏠 zurück nach ${D.start.name}`, '',
    `🎫 ${passName(r.pass)}, ca. ${euro(r.pass.preis)}`, `💰 übrig: ca. ${euro(Math.max(r.rest, 0))}`, '',
    'Plan öffnen:', planLink()].join('\n');
}
function planTeilen() {
  if (!st.halte.length) return;
  window.open('https://wa.me/?text=' + encodeURIComponent(planText()), '_blank', 'noopener');
}
let linkPlan = null;
function linkPlanPruefen() {
  const m = location.hash.match(/plan=([\w-]+)/);
  if (!m) return;
  const me = location.hash.match(/eigen=([\w-]+)/);
  const mm = location.hash.match(/merk=([\w-]+)/);
  let merk = [];
  try { if (mm) merk = B64.ab(mm[1]).split(',').filter(k => { const [l, z] = k.split(':'); return land(l) && land(l).ziele.some(x => x.id === z); }); } catch (e) { merk = []; }
  const merkDazu = () => { const neu = merk.filter(k => !st.gemerkt.includes(k)); if (neu.length) { st.gemerkt = st.gemerkt.concat(neu); speichern(); } };
  history.replaceState(null, '', location.pathname + location.search);
  let eigene = [];
  try {
    if (me) eigene = JSON.parse(B64.ab(me[1])).map(([id, name, ort, l, landName, lat, lon]) => ({ id, name, ort, land: l, landName, lat: +lat, lon: +lon }))
      .filter(e => /^w[\w]+$/.test(e.id) && e.name && isFinite(e.lat) && isFinite(e.lon) && /^[A-Z]{2}$/.test(e.land));
    eigeneEinbauen(eigene);
  } catch (e) { eigene = []; }
  try {
    const [wann, wochen, ...teile] = B64.ab(m[1]).split('_');
    const halte = teile.map((t, i) => { const [l, z, s, n, nz] = t.split('.'); return Object.assign({ land: l, ziel: z, schlaf: s, naechte: +n || 0, nr: i + 1 }, nz === '1' ? { nz: true } : {}); })
      .filter(x => land(x.land) && zielVon(x.land, x.ziel) && zielVon(x.land, x.ziel).schlafen.some(s => s.art === x.schlaf || x.schlaf === 'durch'));
    if (!halte.length) return;
    linkPlan = { wann: wann || null, wochen: parseInt(wochen, 10) || null, zweit: /z/.test(wochen) || null, halte, eigene: eigene.filter(e => halte.some(x => x.ziel === e.id)) };
  } catch (e) { return; }
  const gleich = JSON.stringify(st.halte.map(x => [x.land, x.ziel])) === JSON.stringify(linkPlan.halte.map(x => [x.land, x.ziel]));
  if (gleich) { linkPlan = null; merkDazu(); return; }
  linkPlan.merk = merk;
  dialog(`<h2 id="dialog-titel">Reise übernehmen?</h2>
    <p>Dieser Link enthält eine geplante Reise mit ${linkPlan.halte.length} ${linkPlan.halte.length === 1 ? 'Halt' : 'Halten'}: ${linkPlan.halte.map(x => esc(zielVon(x.land, x.ziel).name)).join(' → ')}.</p>
    ${st.halte.length ? '<p>Deine jetzige Planung wird dabei ersetzt.</p>' : ''}
    <div class="knoepfe"><button class="knopf knopf-blau" data-tun="plan-ja">Ja, übernehmen</button><button class="knopf knopf-leise" data-tun="zu">Nein</button></div>`);
}
function planUebernehmen() {
  if (!linkPlan) return dialogZu();
  st.gemerkt = st.gemerkt.concat((linkPlan.merk || []).filter(k => !st.gemerkt.includes(k)));
  Object.assign(st, { ticket: true, wie: true, plan: true, wann: linkPlan.wann, wochen: linkPlan.wochen, zweit: linkPlan.zweit, halte: linkPlan.halte, eigene: linkPlan.eigene || [], beendet: true, hinweis: null });
  st.anim = Object.assign({}, st.anim, { erster: true, laender: [...new Set(linkPlan.halte.map(x => x.land))] });
  postMerken('ticket', true);
  linkPlan = null; speichern(); dialogZu();
  kasseZeigen(); zurKarte(); fotosMerken();
}

// Offline: Helfer anmelden, Fotos der geplanten Ziele vormerken, Hinweis ohne Netz
function fotosMerken() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller || !navigator.onLine) return;
  const urls = new Set();
  st.halte.forEach(x => {
    const z = ziel(x);
    if (z.foto) { urls.add(foto(z.foto, 800)); urls.add(foto(z.foto, 200)); }
    (z.tipps || []).forEach(t => { if (t.foto) { urls.add(foto(t.foto, 160)); urls.add(foto(t.foto, 640)); } });
  });
  urls.forEach(u => fetch(u, { mode: 'no-cors' }).catch(() => {}));
}
function offlineStarten() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => setTimeout(fotosMerken, 4000)).catch(() => {});
  }
  const el = document.createElement('div');
  el.className = 'offline-hinweis'; el.setAttribute('role', 'status'); el.hidden = navigator.onLine;
  el.innerHTML = '<b>Kein Internet</b> Deine Reise ist trotzdem da. Die Karte lädt wieder, sobald du online bist.';
  document.body.appendChild(el);
  addEventListener('offline', () => { el.hidden = false; });
  addEventListener('online', () => { el.hidden = true; });
}

/* =========================================================
   Wunschziel (B43): Annelie sucht einen eigenen Ort (OpenStreetMap, nur auf Knopfdruck).
   Vorschläge: kuratierte Ziele in der Nähe, „Sehenswert in der Umgebung“ aus Wikipedia,
   Such-Knöpfe für vegan essen und Hostels. Immer als „Wunschziel, nicht geprüft“ markiert.
   Gespeichert in st.eigene: { id, name, ort, land, landName, lat, lon }
   ========================================================= */
const EIGEN = {}; // id → Ziel-Objekt (fest, damit Vergleiche wie z === hier() klappen)
// Länder im Interrail Global Pass (33, Stand Herbst 2026) + Kleinstaaten mit Bahn über die Nachbarn
const PASS_LAENDER = 'AT BE BA BG HR CZ DK EE FI FR DE GB GR HU IE IT LV LT LU ME NL MK NO PL PT RO RS SK SI ES SE CH TR LI MC VA'.split(' ');
const imPass = cc => PASS_LAENDER.includes(cc);
// grobe Preis-Faktoren für Länder ohne eigene Daten (Hostel-Niveau im Vergleich zum Durchschnitt)
const PREIS_FAKTOR = { NO: 1.5, IS: 1.6, IE: 1.3, FI: 1.2, LI: 1.4, MC: 1.6, CH: 1.4, GB: 1.3,
  ES: .9, PT: .85, GR: .85, HR: .9, EE: .8, LV: .75, LT: .75, RO: .6, BG: .6, RS: .6, BA: .6, ME: .7, MK: .55, AL: .55, TR: .6, XK: .5, MD: .5, UA: .5 };
function schaetzSchlafen(cc, name) {
  const alle = {}, imLand = {};
  Object.entries(D.laender).forEach(([id, l]) => (l.ziele || []).forEach(z => (z.schlafen || []).forEach(o => {
    if (!D.schlafArten[o.art] || o.art === 'familie') return;
    (alle[o.art] = alle[o.art] || []).push(o.preis);
    if (id === cc) (imLand[o.art] = imLand[o.art] || []).push(o.preis);
  })));
  const mittel = a => a.reduce((x, y) => x + y, 0) / a.length;
  const preis = art => {
    const p = imLand[art] ? mittel(imLand[art]) : (alle[art] ? mittel(alle[art]) : 30) * (PREIS_FAKTOR[cc] || 1);
    return Math.max(5, Math.round(p / 5) * 5);
  };
  return [
    { art: 'hostel', name: 'Hostel vor Ort', text: 'Schätzpreis. Such dir eins in Google Maps aus.', preis: preis('hostel'), suche: 'Hostel ' + name },
    { art: 'pension', name: 'Pension oder Airbnb', text: 'Schätzpreis. Vor Ort oft günstiger als gedacht.', preis: preis('pension'), suche: 'Pension ' + name },
    { art: 'camping', name: 'Camping in der Nähe', text: 'Schätzpreis. Nur im Sommerhalbjahr sinnvoll.', saison: 'sommer', preis: preis('camping'), suche: 'Camping ' + name }
  ];
}
function eigeneEinbauen(liste) {
  liste.forEach(e => {
    if (!land(e.land)) D.laender[e.land] = { name: e.landName || e.land, nachbarn: [], ziele: [], eigen: true };
    if (EIGEN[e.id]) return;
    EIGEN[e.id] = { id: e.id, name: e.name, ort: e.ort, land: e.land, lat: e.lat, lon: e.lon, eigen: true,
      art: 'Dein Wunschziel', icon: '📍', farbe: '--zweit', einstieg: '', tipps: [], arten: [],
      schlafen: schaetzSchlafen(e.land, e.name), standardNaechte: 2 };
  });
}

let wunschVon = 'laender', wunschLand = null, wunschText = '', wunschTreffer = [], wunschZuletzt = 0, wunschLaeuft = false;
const wunschKnopf = von => `<button class="familie-knopf wunsch-knopf" data-tun="wunsch" data-von="${von}"><span aria-hidden="true">📍</span><span><b>Dein Wunschziel</b><small>Ein Ort fehlt? Such ihn dir selbst.</small></span></button>`;

async function zeigeWunschSuche(von, behalten) {
  ansicht = 'wunsch';
  if (!behalten) { wunschVon = von || 'laender'; wunschLand = aktLand; wunschText = ''; wunschTreffer = []; }
  sheetSetzen(`
    <button class="zurueck" data-tun="wunsch-zurueck">← ${wunschVon === 'ziele' && wunschLand ? 'Alle Ziele in ' + esc(land(wunschLand).name) : 'alle Länder'}</button>
    <h2>📍 Dein Wunschziel</h2>
    <p class="unter">Fehlt dir ein Ort? Tipp ihn ein, zum Beispiel „Zagreb“ oder „Plitvicer Seen“.</p>
    <form class="wunsch-suche" id="wunsch-form" autocomplete="off">
      <input id="wunsch-eingabe" type="search" enterkeyhint="search" placeholder="Ort eintippen" aria-label="Ort eintippen" maxlength="80" value="${esc(wunschText)}">
      <button class="knopf" type="submit">Suchen</button>
    </form>
    <div id="wunsch-treffer" aria-live="polite"></div>
    <p class="quelle">Suche: Photon (komoot) · © OpenStreetMap-Mitwirkende</p>`);
  $('wunsch-form').addEventListener('submit', e => { e.preventDefault(); wunschSuchen(); });
  if (wunschTreffer.length) trefferMalen(); else if (!behalten) setTimeout(() => { const i = $('wunsch-eingabe'); if (i) i.focus(); }, 300);
  await kartenBereit;
  laenderMarkieren([]); markerWeg(); karteAktualisieren();
}

// nur echte Orte und Ausflugsziele, keine Straßen, Läden oder Bahnhöfe
const ORT_OK = { place: /^(city|town|village|hamlet|municipality|locality|island|islet|archipelago|region|county|suburb|quarter)$/, boundary: /^(national_park|protected_area|administrative)$/,
  leisure: /^(nature_reserve|park|garden)$/, natural: /^(peak|volcano|water|lake|bay|cape|glacier|valley|gorge|cliff|cave_entrance|ridge|wood|heath|spring|beach)$/,
  waterway: /^waterfall$/, tourism: /^(attraction|viewpoint|museum|theme_park|zoo)$/, historic: /^(castle|monument|ruins|fort|archaeological_site|city_gate)$/, mountain_pass: /./ };
const ortTyp = (k, v) => !!(ORT_OK[k] && ORT_OK[k].test(v || ''));
async function wunschSuchen() {
  const eingabe = $('wunsch-eingabe'), feld = $('wunsch-treffer');
  const q = (eingabe.value || '').trim();
  if (q.length < 2 || wunschLaeuft) return;
  eingabe.blur();
  if (!navigator.onLine) { feld.innerHTML = '<p class="wunsch-info">Für die Suche brauchst du Internet. Probier es gleich nochmal.</p>'; return; }
  wunschText = q; wunschLaeuft = true;
  feld.innerHTML = '<p class="wunsch-info">Ich suche …</p>';
  const warten = 1100 - (Date.now() - wunschZuletzt); // fair bleiben: höchstens 1 Suche pro Sekunde
  if (warten > 0) await warte(warten);
  wunschZuletzt = Date.now();
  try {
    const u = 'https://photon.komoot.io/api/?' + new URLSearchParams({ q, lang: 'de', limit: '15', bbox: '-25,34,45,72' });
    const r = await fetch(u);
    if (!r.ok) throw new Error(r.status);
    const daten = ((await r.json()).features || []), gute = [];
    daten.forEach(f => {
      const x = f.properties || {}, [lon, lat] = (f.geometry || {}).coordinates || [];
      if (!ortTyp(x.osm_key, x.osm_value) || !x.name || !x.countrycode || !isFinite(lat)) return;
      const t = { name: x.name, region: x.state || x.county || '', cc: x.countrycode.toUpperCase(), landName: x.country || x.countrycode, lat: +lat, lon: +lon };
      if (gute.some(g => g.name === t.name && g.cc === t.cc && luftKm(g, t) < 40)) return; // doppelte (Stadt + Stadtgrenze)
      gute.push(t);
    });
    wunschTreffer = gute.slice(0, 6);
  } catch (e) {
    wunschTreffer = [];
    if ($('wunsch-treffer')) $('wunsch-treffer').innerHTML = '<p class="wunsch-info">Das hat gerade nicht geklappt. Versuch es gleich nochmal.</p>';
    wunschLaeuft = false; return;
  }
  wunschLaeuft = false;
  if (ansicht === 'wunsch') trefferMalen();
}

function trefferMalen() {
  const feld = $('wunsch-treffer');
  if (!feld) return;
  if (!wunschTreffer.length) { feld.innerHTML = `<p class="wunsch-info">Zu „${esc(wunschText)}“ habe ich in Europa nichts gefunden. Vielleicht anders geschrieben?</p>`; return; }
  const vonHier = hier();
  feld.innerHTML = `<p class="wunsch-info">Welchen Ort meinst du?</p><div class="ziele">${wunschTreffer.map((t, i) => `<button class="ziel" data-treffer="${i}">
      <span class="ziel-farbe" style="background:color-mix(in srgb,var(--zweit) 25%,#fff)">📍</span>
      <span class="ziel-text"><strong>${esc(t.name)}</strong><span>${esc([t.region, t.landName].filter(Boolean).join(' · '))}</span>${imPass(t.cc) ? '' : '<span class="marke marke-warn">nicht im Interrail-Pass</span>'}</span>
      <span class="ziel-weg"><b>${weg(vonHier, t).zeit}</b>${weg(vonHier, t).kmText}</span></button>`).join('')}</div>`;
  if (!kartenBereit) return;
  kartenBereit.then(() => {
    if (ansicht !== 'wunsch') return;
    markerWeg();
    wunschTreffer.forEach((t, i) => {
      const el = document.createElement('button');
      el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', t.name);
      el.innerHTML = `<span class="pin-punkt" style="background:var(--zweit)"></span><span class="pin-name">${esc(t.name)}</span>`;
      el.onclick = () => wunschWaehlen(i);
      marker.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([t.lon, t.lat]).addTo(map));
    });
    blickAuf([...wunschTreffer.map(t => [t.lon, t.lat]), hierLngLat()], 8);
  });
}

function wunschWaehlen(i) {
  const t = wunschTreffer[i];
  if (!t) return;
  let e = st.eigene.find(x => x.name === t.name && luftKm(x, t) < 2);
  if (!e) {
    e = { id: 'w' + Date.now().toString(36), name: t.name.slice(0, 60), ort: [t.region, t.landName].filter(Boolean).join(' · ').slice(0, 80),
      land: t.cc, landName: t.landName, lat: Math.round(t.lat * 1e5) / 1e5, lon: Math.round(t.lon * 1e5) / 1e5 };
    st.eigene.push(e); speichern();
  }
  eigeneEinbauen([e]);
  zeigeFuehrer(e.land, e.id);
}

// kuratierte Ziele mit Reiseführer in der Nähe
const zieleInDerNaehe = (z, maxKm = 130) => Object.entries(D.laender).flatMap(([lid, l]) => (l.ziele || [])
    .filter(x => !x.familie && !besucht(lid, x.id)).map(x => ({ lid, x, km: luftKm(z, x) })))
  .filter(a => a.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, 3);

const WIKI = {};
async function umgebungLaden(z) {
  if (WIKI[z.id]) return WIKI[z.id];
  const u = 'https://de.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'geosearch', ggscoord: z.lat + '|' + z.lon, ggsradius: '10000', ggslimit: '40',
    prop: 'pageimages|description|coordinates', piprop: 'thumbnail', pithumbsize: '240', redirects: '1' });
  const r = await fetch(u);
  if (!r.ok) throw new Error(r.status);
  const seiten = Object.values(((await r.json()).query || {}).pages || {});
  const raus = /bahnhof|kolodvor|haltepunkt|haltestelle|straße|strasse|schule|gymnasium|universität|akademie|unternehmen|gemeinde|ortsteil|stadtteil|stadtbezirk|ortschaft|dorf in|wahlkreis|verein|fußball|basketball|eishockey|stadion|sportler|politiker|politisch|botschaft|vertretung|ministerium|regierung|parlament|behörde|organisation|bistum|pfarrei|krankenhaus|gefängnis|kaserne|flughafen|autobahn|bundesstraße|straßenbahn|buslinie|bahnstrecke|tunnel|rallye|unfall|anschlag|asteroid|person|liste/i;
  const gut = /museum|kirche|dom\b|kathedrale|basilika|kloster|kapelle|synagoge|moschee|park|garten|schloss|burg|festung|ruine|palast|see\b|wasserfall|berg|gipfel|altstadt|theater|oper|konzert|philharmonie|kunst|galerie|denkmal|turm|markt|seilbahn|nationalpark|natur|aussicht|insel|höhle|schlucht|zoo|brücke|musik|club/i;
  const liste = seiten.filter(p => p.coordinates && p.title !== z.name && !raus.test(p.description || '') && !raus.test(p.title))
    .map(p => ({ titel: p.title, text: p.description || '', bild: p.thumbnail && p.thumbnail.source, lat: p.coordinates[0].lat, lon: p.coordinates[0].lon }))
    .map(p => Object.assign(p, { km: luftKm(z, p), punkte: (gut.test(p.titel + ' ' + p.text) ? 2 : 0) + (p.bild ? 1 : 0) }))
    .filter(p => p.punkte > 0)
    .sort((a, b) => b.punkte - a.punkte || a.km - b.km)
    .slice(0, 6);
  return (WIKI[z.id] = liste);
}
const kmKurz = km => km < 1 ? Math.max(100, Math.round(km * 10) * 100) + ' m' : (km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)) + ' km';

async function zeigeWunschZiel(z, nurAnsehen) {
  const l = land(z.land), w = weg(hier(), z);
  const nah = zieleInDerNaehe(z);
  const unterwegs = nurAnsehen ? haltZeile() : `🚆 ${w.zeit} ab ${esc(hier().name)} · ${w.kmText}`;
  sheetSetzen(`
    <button class="zurueck" data-tun="${nurAnsehen ? zurueckTun() : wunschTreffer.length ? 'wunsch-suche' : 'wunsch-zurueck'}">← ${nurAnsehen ? zurueckText() : wunschTreffer.length ? 'zurück zur Suche' : 'zurück'}</button>
    <span class="marke-eigen">📍 Dein Wunschziel</span>
    <h2>${esc(z.name)}</h2>
    <p class="unter">${esc(z.ort || l.name)}<br>${unterwegs}</p>
    <div class="eigen-hinweis">Diesen Ort hast du selbst gefunden. Luca hat ihn nicht geprüft: Fahrzeit und Preise sind grobe Schätzungen.</div>
    ${imPass(z.land) ? '' : `<div class="warnung"><b>Nicht im Interrail-Pass</b>${esc(l.name)} ist beim Pass nicht dabei. Für die Fahrt dorthin brauchst du ein eigenes Ticket.</div>`}
    ${z.land === 'DE' ? `<div class="warnung"><b>In Deutschland</b>Hier gilt dein Pass nur für die Hin- und Rückfahrt ab Leipzig. Mitten in der Reise brauchst du ein extra Ticket, im Regionalzug reicht dein Semesterticket.</div>` : ''}
    ${nah.length ? `<h3 class="wunsch-titel">Mit Reiseführer, ganz in der Nähe</h3>
      <div class="ziele">${nah.map(({ lid, x, km }) => `<button class="ziel" data-zl="${lid}:${x.id}">
        ${zielBild(x)}
        <span class="ziel-text"><strong>${esc(x.name)}</strong><span>${esc(land(lid).name)} · ${esc(x.art)}</span></span>
        <span class="ziel-weg"><b>${kmKurz(km)}</b>entfernt</span></button>`).join('')}</div>` : ''}
    <h3 class="wunsch-titel">Sehenswert in der Umgebung</h3>
    <div id="wunsch-umgebung" class="tipps"><p class="wunsch-info">${navigator.onLine ? 'Ich schaue nach …' : 'Ohne Internet kann ich gerade nicht nachschauen.'}</p></div>
    <div class="wunsch-suchen">
      <a class="knopf knopf-hell" href="${mapsLink('vegan restaurant ' + z.name)}" target="_blank" rel="noopener">🌱 Vegan essen hier</a>
      <a class="knopf knopf-hell" href="${mapsLink('Hostel ' + z.name)}" target="_blank" rel="noopener">🛏️ Hostels hier</a>
    </div>
    ${nurAnsehen ? haltAktionen() : `<div class="knoepfe fest-unten"><button class="knopf" data-tun="schlafen">Hierhin fahren 🚆</button></div>`}`);
  await kartenBereit;
  laenderMarkieren([]); markerWeg(); karteAktualisieren();
  const ort = document.createElement('div');
  ort.className = 'pin'; ort.innerHTML = `<span class="pin-punkt" style="background:var(--zweit)"></span><span class="pin-name">📍 ${esc(z.name)}</span>`;
  marker.push(new maplibregl.Marker({ element: ort, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  blickAuf([[z.lon - .1, z.lat - .06], [z.lon + .1, z.lat + .06]], 11, 2000);
  if (!navigator.onLine) return;
  let liste = [];
  try { liste = await umgebungLaden(z); } catch (e) { liste = null; }
  const feld = $('wunsch-umgebung');
  if (!feld || ansicht !== 'fuehrer' || aktZiel !== z.id) return;
  if (!liste) { feld.innerHTML = '<p class="wunsch-info">Das hat gerade nicht geklappt. Schau später nochmal rein.</p>'; return; }
  if (!liste.length) { feld.innerHTML = '<p class="wunsch-info">Dazu habe ich nichts gefunden. Frag vor Ort oder schau in Google Maps.</p>'; return; }
  feld.innerHTML = liste.map((p, i) => `<a class="tipp wiki-tipp" href="https://de.m.wikipedia.org/wiki/${encodeURIComponent(p.titel.replace(/ /g, '_'))}" target="_blank" rel="noopener">
      ${p.bild ? `<img class="tipp-bild" src="${esc(p.bild)}" alt="" loading="lazy">` : '<span class="tipp-ersatz" style="background:color-mix(in srgb,var(--zweit) 20%,#fff)">📍</span>'}
      <span class="tipp-text"><span class="tipp-kopf"><span class="tipp-nr" style="background:var(--zweit)">${i + 1}</span><strong>${esc(p.titel)}</strong></span>
      <span>${p.text ? esc(p.text) + ' · ' : ''}${kmKurz(p.km)} entfernt</span></span></a>`).join('') +
    '<p class="quelle">Aus Wikipedia, nicht geprüft · Fotos: Wikimedia Commons</p>';
  liste.forEach((p, i) => {
    const el = document.createElement('button');
    el.className = 'pin-tipp'; el.type = 'button'; el.textContent = i + 1;
    el.style.background = 'var(--zweit)'; el.setAttribute('aria-label', p.titel);
    el.onclick = () => { const a = feld.querySelectorAll('.wiki-tipp')[i]; if (a) a.scrollIntoView({ block: 'nearest', behavior: ruhig ? 'auto' : 'smooth' }); };
    marker.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map));
  });
  blickAuf([[z.lon, z.lat], ...liste.map(p => [p.lon, p.lat])], 13, 1800);
}

/* ---------- Start ---------- */
Promise.all([fetch('daten/reise.json?v=' + Date.now()).then(r => r.json()), fetch('daten/laender.geojson').then(r => r.json())])
  .then(([daten, geo]) => {
    D = daten; GEO = geo;
    familieEinbauen();
    laden();
    postZaehler();
    karteStarten();
    start();
    linkPlanPruefen();
    addEventListener('hashchange', linkPlanPruefen);
    offlineStarten();
  }, fehler => {
    console.error(fehler);
    document.body.innerHTML = '<p style="padding:24px;font:18px system-ui">Hoppla, die Reise konnte nicht geladen werden. Bitte prüf kurz das Internet und lade die Seite neu.</p>';
  });
})();
