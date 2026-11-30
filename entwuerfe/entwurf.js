/* Design-Entwürfe Sprint 2 (B19) – Beispielinhalte, noch nicht die echte App */
(() => {
'use strict';
/* ---------- Flaggen (blass im Hintergrund) ---------- */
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
  GR: h('#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf') + '<rect width="11" height="11.1" fill="#0d5eaf"/><rect x="4.4" width="2.2" height="11.1" fill="#fff"/><rect y="4.45" width="11" height="2.2" fill="#fff"/>'
};

/* ---------- Entwurf wählen ---------- */
const stil = new URLSearchParams(location.search).get('stil') === 'b' ? 'b' : 'a';
document.body.classList.add('stil-' + stil);
document.querySelectorAll('.entwurf-schild a').forEach(a => a.classList.toggle('an', a.dataset.stil === stil));
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();

/* ---------- Beispiel-Inhalte (nur für den Entwurf) ---------- */
const LEIPZIG = [12.3828, 51.3455];
const ZIELE = [
  { id: 'prag', name: 'Prag', art: 'Stadt & Musik', icon: '🎸', farbe: '--akzent', lon: 14.4214, lat: 50.0875, zeit: 'ca. 3½ Std', km: 'ca. 250 km' },
  { id: 'bs', name: 'Böhmische Schweiz', art: 'Natur & Felsen', icon: '🌲', farbe: '--zweit', lon: 14.2440, lat: 50.8747, zeit: 'ca. 2½ Std', km: 'ca. 170 km' },
  { id: 'brno', name: 'Brno', art: 'Studentenstadt & Bars', icon: '🍹', farbe: '--lila', lon: 16.6068, lat: 49.1951, zeit: 'ca. 6 Std', km: 'ca. 450 km' },
  { id: 'ck', name: 'Český Krumlov', art: 'Altstadt & Kunst', icon: '🎨', farbe: '--sonne', lon: 14.3175, lat: 48.8127, zeit: 'ca. 6½ Std', km: 'ca. 400 km' }
];
const PRAG = {
  einstieg: 'Prag ist mehr als die Karlsbrücke: Abseits der Touristenpfade gibt es moderne Kunst, kleine Konzertkeller und erstaunlich viel vegane Küche. Am schönsten ist es in Holešovice und Vinohrady.',
  tipps: [
    { titel: 'DOX', text: 'Moderne Kunst in einer alten Fabrik, mit riesigem Luftschiff aus Holz.', typ: 'Museum', farbe: '--akzent', lon: 14.4486, lat: 50.1066 },
    { titel: 'Lucerna Music Bar', text: 'Kleiner Konzertsaal mitten in der Stadt, freitags 80er-Party.', typ: 'Musik', farbe: '--lila', lon: 14.4254, lat: 50.0814 },
    { titel: 'Letná-Park', text: 'Grüner Hügel mit dem schönsten Blick über alle Brücken.', typ: 'Natur', farbe: '--zweit', lon: 14.4170, lat: 50.0960 },
    { titel: "Vegan's Prague", text: 'Tschechische Klassiker, komplett vegan, unterhalb der Burg.', typ: 'Vegan essen', farbe: '--zweit', lon: 14.4031, lat: 50.0874 },
    { titel: 'Café Neustadt', text: 'Café im Neustädter Rathaus mit Hof zum Draußensitzen.', typ: 'Café', farbe: '--sonne', lon: 14.4196, lat: 50.0784 },
    { titel: "Sir Toby's Hostel", text: 'Gemütliches Hostel in Holešovice, mit Frauen-Schlafsaal.', typ: 'Schlafen', farbe: '--akzent', lon: 14.4437, lat: 50.1023 }
  ]
};
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q + ' Prag');

/* ---------- Karte ---------- */
let map, marker = [];
function karteStarten() {
  map = new maplibregl.Map({
    container: 'karte',
    style: 'https://tiles.openfreemap.org/styles/positron',
    center: [13.5, 50.3], zoom: 5.2, attributionControl: { compact: true },
    dragRotate: false, pitchWithRotate: false, touchPitch: false
  });
  map.touchZoomRotate.disableRotation();
  map.on('load', () => { einfaerben(); flaggen(); lokSetzen(); });
}

function einfaerben() {
  const f = { wasser: css('--wasser'), land: css('--land'), gruen: css('--gruen'), strasse: css('--strasse'), grenze: css('--grenze'), text: css('--text') };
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

/* Blasse Flaggen: ein Bild über ganz Europa, jede Flagge einmal pro Land in die Grenzen geschnitten */
const EU = { w: -25, e: 45, n: 71.5, s: 34 };
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
function svgBild(id) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="300" height="200" preserveAspectRatio="none">${FLAGGEN[id]}</svg>`);
  });
}
async function flaggen() {
  const geo = await fetch('../daten/laender.geojson').then(r => r.json());
  const W = 2048, H = Math.round(W * (merc(EU.n) - merc(EU.s)) / ((EU.e - EU.w) * Math.PI / 180));
  const xy = ([lon, lat]) => [(lon - EU.w) / (EU.e - EU.w) * W, (merc(EU.n) - merc(lat)) / (merc(EU.n) - merc(EU.s)) * H];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (const f of geo.features) {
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
  map.addSource('flaggen', { type: 'image', url: c.toDataURL('image/png'),
    coordinates: [[EU.w, EU.n], [EU.e, EU.n], [EU.e, EU.s], [EU.w, EU.s]] });
  const ersteSchrift = map.getStyle().layers.find(l => l.type === 'symbol');
  map.addLayer({ id: 'flaggen', type: 'raster', source: 'flaggen',
    paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, .22, 6.5, .14, 8, 0], 'raster-fade-duration': 0 } },
    ersteSchrift && ersteSchrift.id);
}

function lokSetzen() {
  const el = document.createElement('div');
  el.className = 'lok-wrap';
  el.innerHTML = `<svg class="lok" viewBox="0 0 96 70" aria-hidden="true">
      <rect x="6" y="14" width="62" height="38" rx="12" fill="${css('--akzent')}"/>
      <rect x="62" y="26" width="26" height="26" rx="8" fill="${css('--sonne')}"/>
      <rect x="14" y="2" width="12" height="16" rx="4" fill="${css('--text')}"/>
      <rect x="0" y="48" width="96" height="6" rx="3" fill="${css('--text')}"/>
      <circle cx="20" cy="58" r="9" fill="${css('--text')}"/><circle cx="20" cy="58" r="3.5" fill="#fff"/>
      <circle cx="46" cy="58" r="9" fill="${css('--text')}"/><circle cx="46" cy="58" r="3.5" fill="#fff"/>
      <circle cx="76" cy="58" r="7" fill="${css('--text')}"/>
      <circle cx="35" cy="25" r="14" fill="#fff"/>
    </svg><img class="lok-gesicht" src="../bilder/annelie.jpg" alt="">`;
  marker.lok = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(LEIPZIG).addTo(map);
}

function markerWeg() { (marker.liste || []).forEach(m => m.remove()); marker.liste = []; }

/* ---------- Ansichten ---------- */
function zeigeLand() {
  markerWeg();
  ZIELE.forEach(z => {
    const el = document.createElement('button');
    el.className = 'pin'; el.type = 'button'; el.setAttribute('aria-label', z.name);
    el.innerHTML = `<span class="pin-punkt" style="background:var(${z.farbe})"><span>${z.icon}</span></span><span class="pin-name">${z.name}<small>${z.zeit.replace('ca. ', '')}</small></span>`;
    el.onclick = () => { if (z.id === 'prag') zeigePrag(); };
    marker.liste.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([z.lon, z.lat]).addTo(map));
  });
  $('sheet').innerHTML = `<div class="griff"></div>
    <h2>Wohin in Tschechien?</h2>
    <p class="unter">Alle Ziele siehst du auch auf der Karte. Tipp auf eins für deinen Mini-Reiseführer.</p>
    <div class="ziele">${ZIELE.map(z => `<button class="ziel" type="button" data-id="${z.id}">
        <span class="ziel-farbe" style="background:color-mix(in srgb,var(${z.farbe}) 25%,#fff)">${z.icon}</span>
        <span class="ziel-text"><strong>${z.name}</strong><span>${z.art}</span></span>
        <span class="ziel-weg"><b>${z.zeit}</b>${z.km}</span></button>`).join('')}</div>
    <button class="knopf knopf-leise" type="button">✨ Überrasch mich</button>`;
  $('sheet').querySelectorAll('.ziel').forEach(b => b.onclick = () => { if (b.dataset.id === 'prag') zeigePrag(); });
  const h = $('sheet').offsetHeight;
  map.fitBounds([[12.0, 48.5], [16.9, 51.5]], { padding: { top: 190, bottom: h + 20, left: 40, right: 40 }, duration: 1600 });
}

function zeigePrag() {
  markerWeg();
  PRAG.tipps.forEach((t, i) => {
    const el = document.createElement('button');
    el.className = 'pin-tipp'; el.type = 'button'; el.textContent = i + 1;
    el.style.background = `var(${t.farbe})`; el.setAttribute('aria-label', t.titel);
    el.onclick = () => tippWaehlen(i);
    marker.liste.push(new maplibregl.Marker({ element: el }).setLngLat([t.lon, t.lat]).addTo(map));
  });
  $('sheet').innerHTML = `<div class="griff"></div>
    <button class="zurueck" type="button">← Alle Ziele in Tschechien</button>
    <h2>Prag</h2>
    <p class="unter">🚆 ca. 3½ Std ab Leipzig · ca. 250 km</p>
    <p class="einstieg">${PRAG.einstieg}</p>
    <div class="tipps">${PRAG.tipps.map((t, i) => `<button class="tipp" type="button" data-i="${i}">
        <span class="tipp-nr" style="background:var(${t.farbe})">${i + 1}</span>
        <span class="tipp-text"><strong>${t.titel}</strong><span>${t.typ} · ${t.text}</span></span></button>`).join('')}</div>
    <button class="knopf knopf-haupt" type="button">Hierhin fahren 🚆</button>`;
  $('sheet').querySelector('.zurueck').onclick = zeigeLand;
  $('sheet').querySelectorAll('.tipp').forEach(b => b.onclick = () => tippWaehlen(+b.dataset.i));
  const h = $('sheet').offsetHeight;
  map.fitBounds([[14.395, 50.074], [14.455, 50.11]], { padding: { top: 120, bottom: Math.min(h, innerHeight * .56) + 20, left: 30, right: 30 }, duration: 2200 });
}

function tippWaehlen(i) {
  const t = PRAG.tipps[i];
  document.querySelectorAll('.tipp').forEach(b => b.classList.toggle('aktiv', +b.dataset.i === i));
  document.querySelectorAll('.pin-tipp').forEach((p, j) => p.classList.toggle('aktiv', j === i));
  const b = document.querySelector(`.tipp[data-i="${i}"] .tipp-text`);
  if (b && !b.querySelector('a')) b.insertAdjacentHTML('beforeend', `<a href="${maps(t.titel)}" target="_blank" rel="noopener">In Maps öffnen ↗</a>`);
  map.easeTo({ center: [t.lon, t.lat], zoom: 15, padding: { top: 120, bottom: innerHeight * .56, left: 0, right: 0 }, duration: 1200 });
}

/* ---------- Start ---------- */
$('los').onclick = () => { $('start').hidden = true; zeigeLand(); };
karteStarten();
})();
