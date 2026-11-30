/* Annelies Reise – Sprint 1
   Ablauf: Geschenk → Land wählen → Ziel wählen → Halt → weiter.
   Inhalte: daten/reise.json, Karte: daten/karte.json. Gespeichert wird nur im Browser. */
(() => {
'use strict';

const SPEICHER = 'annelies-reise-v1';
const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const euro = n => n.toLocaleString('de-DE') + ' €';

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
const flaggeSvg = (id, klasse = 'wahl-flagge') => FLAGGEN[id]
  ? `<svg class="${klasse}" viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">${FLAGGEN[id]}</svg>` : '';

/* ---------- Zustand ---------- */
let D, K; // Daten, Karte
let st = { geschenkGesehen: false, halte: [], beendet: false, auswahlLand: null, landWahl: false };
const laden = () => { try { const s = JSON.parse(localStorage.getItem(SPEICHER)); if (s && Array.isArray(s.halte)) st = Object.assign(st, s); } catch (e) {} };
const speichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(st)); } catch (e) {} };

const land = id => D.laender[id];
const ziel = halt => land(halt.land).ziele.find(z => z.id === halt.ziel);
const letzter = () => st.halte[st.halte.length - 1];
const besucht = (lid, zid) => st.halte.some(x => x.land === lid && x.ziel === zid);
const offeneZiele = lid => land(lid).ziele.filter(z => !besucht(lid, z.id));

/* ---------- Reisekasse ---------- */
function rechnen(halte = st.halte) {
  const r = { budget: D.budget, pass: null, tage: 0, naechte: [], rest: D.budget, zuViel: false };
  if (!halte.length) return r;
  r.tage = halte.length + 1; // je Halt eine Fahrt + Heimfahrt
  const stufen = D.pass.stufen;
  r.pass = stufen.find(s => s.tage >= r.tage) || stufen[stufen.length - 1];
  r.zuViel = r.tage > stufen[stufen.length - 1].tage;
  r.naechte = halte.map(x => { const z = ziel(x); const n = x.naechte || D.naechteProHalt; return { name: z.name, n, preis: z.preisNacht, summe: n * z.preisNacht }; });
  r.rest = D.budget - r.pass.preis - r.naechte.reduce((a, b) => a + b.summe, 0);
  return r;
}
let kassenStand = null;
function kasseZeigen() {
  const r = rechnen();
  const el = $('kasse-zahl');
  $('kasse').classList.toggle('knapp', r.rest < 50);
  if (kassenStand === null || ruhig) { el.textContent = r.rest; kassenStand = r.rest; return; }
  const von = kassenStand, bis = r.rest, diff = bis - von;
  kassenStand = bis;
  if (!diff) return;
  const d = $('kasse-delta');
  d.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff) + ' €';
  d.classList.toggle('plus', diff > 0);
  d.classList.remove('zeigen'); void d.offsetWidth; d.classList.add('zeigen');
  tween(900, t => { el.textContent = Math.round(von + diff * t); });
}
function kasseDetails() {
  const r = rechnen();
  let zeilen = '';
  if (r.pass) {
    zeilen += `<tr><td>Interrail-Pass<small>${esc(r.pass.text)} · ${r.tage} Fahrten inkl. Heimweg</small></td><td>− ${euro(r.pass.preis)}</td></tr>`;
    r.naechte.forEach(n => { zeilen += `<tr><td>${esc(n.name)}<small>${n.n} Nächte × ca. ${n.preis} €</small></td><td>− ${euro(n.summe)}</td></tr>`; });
  } else zeilen = '<tr><td colspan="2">Noch alles drin. Such dir deinen ersten Halt aus!</td></tr>';
  $('overlay-inhalt').innerHTML = `<h2 id="overlay-titel">Deine Reisekasse</h2>
    <table class="rechnung"><tr><td>Startguthaben</td><td>${euro(r.budget)}</td></tr>${zeilen}
    <tr class="endsumme"><td>Übrig</td><td>${euro(r.rest)}</td></tr></table>
    <p class="unter">Alles Schätzwerte für Zug und Schlafplatz. Gebucht ist nichts – du entscheidest unterwegs.</p>`;
  $('overlay').hidden = false;
  $('overlay-zu').focus();
}

/* ---------- Karte ---------- */
let vb = null, ziehtGerade = false;
const svg = $('karte');
const proj = (lon, lat) => [K.proj.s * lon * Math.PI / 180 + K.proj.tx, K.proj.ty - K.proj.s * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
const el = (tag, attr = {}, eltern) => { const e = document.createElementNS(NS, tag); for (const a in attr) e.setAttribute(a, attr[a]); if (eltern) eltern.appendChild(e); return e; };
let G = {};

function karteBauen() {
  const defs = el('defs', {}, svg);
  for (const id in FLAGGEN) {
    const p = el('pattern', { id: 'fl-' + id, width: 1, height: 1, patternUnits: 'objectBoundingBox', patternContentUnits: 'objectBoundingBox', preserveAspectRatio: 'none' }, defs);
    const g = el('g', { transform: 'scale(0.03333,0.05)' }, p);
    g.innerHTML = FLAGGEN[id];
  }
  const clip = el('clipPath', { id: 'fenster' }, defs);
  el('circle', { cx: 0, cy: 0, r: 15 }, clip);
  el('rect', { x: -2000, y: -2000, width: K.w + 4000, height: K.h + 4000, fill: 'var(--meer)' }, svg);
  G.rest = el('path', { d: K.rest, class: 'rest' }, svg);
  G.laender = {};
  const lg = el('g', {}, svg);
  K.laender.forEach(l => {
    const g = el('g', {}, lg);
    const basis = el('path', { d: l.d, class: 'land' }, g);
    const fl = FLAGGEN[l.id] ? el('path', { d: l.d, class: 'flagge', fill: `url(#fl-${l.id})`, 'fill-opacity': .13 }, g) : null;
    G.laender[l.id] = { basis, fl, b: l.b };
  });
  G.linie = el('polyline', { fill: 'none', stroke: 'var(--tomate)', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  G.heim = el('polyline', { fill: 'none', stroke: 'var(--petrol)', 'stroke-linecap': 'round', opacity: .8 }, svg);
  G.punkte = el('g', {}, svg);
  G.zug = el('g', {}, svg);
  zugBauen(G.zug);
  zeichnen();
}

function zugBauen(g) {
  // Retro-Lok mit rundem Fenster, gezeichnet in Bildschirm-Pixeln (wird mit der Karte skaliert)
  g.innerHTML = `
    <ellipse cx="0" cy="0" rx="30" ry="6" fill="rgba(29,42,44,.25)"/>
    <g class="lok">
      <rect x="-34" y="-46" width="58" height="36" rx="9" fill="var(--tomate)" stroke="var(--tinte)" stroke-width="2.5"/>
      <rect x="20" y="-34" width="16" height="24" rx="5" fill="var(--senf)" stroke="var(--tinte)" stroke-width="2.5"/>
      <rect x="-26" y="-58" width="9" height="13" rx="2" fill="var(--tinte)"/>
      <rect x="-34" y="-20" width="70" height="5" fill="var(--senf)" stroke="var(--tinte)" stroke-width="2"/>
      <circle cx="-20" cy="-6" r="6" fill="var(--tinte)"/><circle cx="2" cy="-6" r="6" fill="var(--tinte)"/><circle cx="26" cy="-6" r="5" fill="var(--tinte)"/>
    </g>
    <g transform="translate(-5,-32)">
      <circle r="17" fill="var(--karte)" stroke="var(--tinte)" stroke-width="2.5"/>
      <image href="bilder/annelie.jpg" x="-15" y="-15" width="30" height="30" clip-path="url(#fenster)" preserveAspectRatio="xMidYMid slice"/>
    </g>`;
}

let zugPos = null, zugRichtung = 1, teilEnde = null;
function punkteListe() {
  const pts = [proj(D.start.lon, D.start.lat)];
  st.halte.forEach(x => { const z = ziel(x); pts.push(proj(z.lon, z.lat)); });
  return pts;
}
function zeichnen() {
  if (!vb) return;
  const k = vb[2] / (svg.clientWidth || 1);
  const pts = punkteListe();
  const sichtbar = teilEnde ? pts.slice(0, -1).concat([teilEnde]) : pts;
  G.linie.setAttribute('points', sichtbar.map(p => p.join(',')).join(' '));
  G.linie.setAttribute('stroke-width', 5 * k);
  G.linie.setAttribute('stroke-dasharray', `${1 * k} ${11 * k}`);
  G.heim.setAttribute('stroke-width', 3 * k);
  G.heim.setAttribute('stroke-dasharray', `${6 * k} ${7 * k}`);
  G.heim.setAttribute('points', st.beendet && pts.length > 1 ? [pts[pts.length - 1], pts[0]].map(p => p.join(',')).join(' ') : '');
  // Punkte und Namen
  let html = '';
  pts.forEach((p, i) => {
    const istStart = i === 0, name = istStart ? D.start.name : ziel(st.halte[i - 1]).name;
    if (teilEnde && i === pts.length - 1) return;
    html += `<circle cx="${p[0]}" cy="${p[1]}" r="${(istStart ? 7 : 6) * k}" fill="${istStart ? 'var(--petrol)' : 'var(--senf)'}" stroke="var(--tinte)" stroke-width="${2 * k}"/>`;
    html += `<text x="${p[0] + 10 * k}" y="${p[1] + 18 * k}" font-size="${13 * k}" font-family="Karla, sans-serif" font-weight="700" fill="var(--tinte)" stroke="var(--karte)" stroke-width="${3.5 * k}" paint-order="stroke">${esc(name)}</text>`;
  });
  G.punkte.innerHTML = html;
  const zp = zugPos || pts[pts.length - 1];
  G.zug.setAttribute('transform', `translate(${zp[0]},${zp[1]}) scale(${k})`);
  G.zug.querySelector('.lok').setAttribute('transform', `scale(${zugRichtung},1)`);
}

function laenderFaerben(angebot = []) {
  const besuchteLaender = new Set(st.halte.map(x => x.land));
  for (const id in G.laender) {
    const l = G.laender[id];
    const an = angebot.includes(id), war = besuchteLaender.has(id);
    if (l.fl) l.fl.setAttribute('fill-opacity', an ? .38 : war ? .32 : .13);
    l.basis.classList.toggle('angebot', an);
  }
  zeichnen();
}

/* Sichtfenster passend zur Kartenfläche */
function box(pts, minimum = 120) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let w = Math.max(x1 - x0, minimum) * 1.25, hh = Math.max(y1 - y0, minimum) * 1.25;
  // oben Platz lassen für Reisekasse und Zug (der Zug steht über seinem Punkt)
  const W = svg.clientWidth || 1, H = svg.clientHeight || 1, OBEN = Math.min(90, H * .25);
  const Hf = H - OBEN;
  if (w / hh > W / Hf) hh = w * Hf / W; else w = hh * W / Hf;
  const u = w / W;
  return [cx - w / 2, cy - hh / 2 - OBEN * u, w, hh + OBEN * u];
}
const landEcken = id => { const b = G.laender[id] && G.laender[id].b; return b ? [b[0], b[1]] : []; };
let ziel_vb = null;
function blick(pts, minimum, dauer = 900) {
  const neu = box(pts, minimum);
  ziel_vb = { pts, minimum };
  if (!vb || ruhig || !dauer) { vb = neu; svg.setAttribute('viewBox', vb.join(' ')); zeichnen(); return Promise.resolve(); }
  const alt = vb.slice();
  return tween(dauer, t => {
    vb = alt.map((a, i) => a + (neu[i] - a) * t);
    svg.setAttribute('viewBox', vb.join(' '));
    zeichnen();
  });
}
new ResizeObserver(() => { if (ziel_vb && !ziehtGerade) { vb = box(ziel_vb.pts, ziel_vb.minimum); svg.setAttribute('viewBox', vb.join(' ')); zeichnen(); } }).observe(svg);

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

/* Zug fährt von a nach b */
async function fahren(von, nach) {
  ziehtGerade = true;
  zugRichtung = nach[0] < von[0] ? -1 : 1;
  const ansicht = blick([von, nach], 190, 700);
  await ansicht;
  await tween(1500, t => {
    zugPos = [von[0] + (nach[0] - von[0]) * t, von[1] + (nach[1] - von[1]) * t - Math.sin(t * Math.PI) * 4];
    teilEnde = zugPos;
    zeichnen();
  });
  zugPos = null; teilEnde = null; ziehtGerade = false;
  zeichnen();
}

/* ---------- Bildschirme ---------- */
const sheet = $('sheet');
const ICON = { kultur: '🎨', natur: '🌲', vegan: '🌱', schlafen: '🛏️', musik: '🎵' };
const zielIcon = z => /natur/i.test(z.art) ? '🌲' : /musik/i.test(z.art) ? '🎸' : /kunst/i.test(z.art) ? '🎨' : '🏙️';
const mapsLink = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

function zeigen() {
  if (st.beendet) return endeZeigen();
  if (st.auswahlLand) return zielWahlZeigen(st.auswahlLand);
  if (!st.halte.length || st.landWahl) return landWahlZeigen();
  return haltZeigen();
}

function angebotLaender() {
  if (!st.halte.length) return D.startLaender;
  const hier = letzter().land;
  return land(hier).nachbarn.filter(id => id !== 'DE' && id !== hier && land(id));
}

function landWahlZeigen() {
  const liste = angebotLaender();
  const erstes = !st.halte.length;
  const seiten = [];
  for (let i = 0; i < liste.length; i += 4) seiten.push(liste.slice(i, i + 4));
  sheet.innerHTML = `
    ${erstes ? '' : '<button class="zurueck" data-tun="halt-zurueck">← zurück zum Halt</button>'}
    <h2>${erstes ? 'Wohin geht’s zuerst?' : 'Welches Land als Nächstes?'}</h2>
    <p class="unter">${erstes ? 'Dein Zug wartet in Leipzig. Tipp ein Land an.' : 'Diese Länder erreichst du gut mit dem Zug.'}</p>
    <div class="karussell" id="karussell">${seiten.map(s => `<div class="seite">${s.map(id => {
      const l = land(id), n = l.ziele.length;
      return `<button class="wahl land-karte" data-land="${id}" ${n ? '' : 'disabled'}>${flaggeSvg(id)}
        <span class="wahl-name">${esc(l.name)}</span><span class="wahl-info">${n ? n + ' Ziele' : 'kommt bald'}</span></button>`;
    }).join('')}</div>`).join('')}</div>
    ${seiten.length > 1 ? `<div class="punkte" id="punkte">${seiten.map((_, i) => `<i class="${i ? '' : 'an'}"></i>`).join('')}</div>` : ''}`;
  const kar = $('karussell'), pk = $('punkte');
  if (pk) kar.addEventListener('scroll', () => { const i = Math.round(kar.scrollLeft / kar.clientWidth); [...pk.children].forEach((p, j) => p.classList.toggle('an', i === j)); }, { passive: true });
  laenderFaerben(liste);
  const pts = liste.flatMap(landEcken);
  pts.push(punkteListe().slice(-1)[0]);
  blick(pts, 200);
}

function zielWahlZeigen(lid) {
  const l = land(lid);
  const ziele = offeneZiele(lid);
  sheet.innerHTML = `
    <button class="zurueck" data-tun="${st.halte.length && letzter().land === lid ? 'halt-zurueck' : 'land-zurueck'}">← ${st.halte.length && letzter().land === lid ? 'zurück zum Halt' : 'anderes Land'}</button>
    <h2>Wo in ${esc(l.name)}?</h2>
    <p class="unter">Tipp an, dann fährt dein Zug hin.</p>
    <div class="ziele">${ziele.map(z => `
      <button class="wahl ziel-karte" data-ziel="${z.id}">
        <span class="ziel-icon" aria-hidden="true">${zielIcon(z)}</span>
        <span class="ziel-text"><b>${esc(z.name)}</b><span>${esc(z.teaser)}</span></span>
        <span class="ziel-preis">${esc(z.art)}<br>≈ ${z.preisNacht} €/Nacht</span>
      </button>`).join('')}</div>`;
  laenderFaerben([lid]);
  blick([...landEcken(lid), ...ziele.map(z => proj(z.lon, z.lat)), punkteListe().slice(-1)[0]], 150);
}

function haltZeigen() {
  const x = letzter(), z = ziel(x), l = land(x.land);
  const r = rechnen();
  const nochHier = offeneZiele(x.land).length > 0;
  sheet.innerHTML = `
    <div class="halt-kopf">${flaggeSvg(x.land)}
      <h2>${esc(z.name)}</h2>
      <p class="unter">${esc(l.name)} · ${x.naechte || D.naechteProHalt} Nächte · ${esc(z.art)}</p>
    </div>
    <ul class="infos">${z.infos.map(i => `<li><a href="${mapsLink(i.suche)}" target="_blank" rel="noopener">
      <span class="i" aria-hidden="true">${ICON[i.typ] || '•'}</span><span>${esc(i.text)}</span></a></li>`).join('')}</ul>
    <p class="hinweis">Antippen öffnet die Karte. Buchen musst du nichts.</p>
    ${r.rest < 0 ? `<div class="warnung">Huch, die Kasse ist leer geschaut. Das sind nur Schätzwerte – vielleicht ein Halt weniger oder ein günstigerer Schlafplatz?</div>` : ''}
    ${r.zuViel ? `<div class="warnung">So viele Fahrten passen in keinen Pass mehr. Vielleicht ein Halt weniger?</div>` : ''}
    <div class="knoepfe">
      ${nochHier ? `<button class="btn btn-haupt" data-tun="noch-hier">Noch ein Stopp in ${esc(l.name)}</button>` : ''}
      <button class="btn ${nochHier ? 'btn-zweit' : 'btn-haupt'}" data-tun="naechstes-land">Weiter ins nächste Land</button>
    </div>
    <div class="klein-reihe">
      <button class="klein" data-tun="rueckgaengig">Letzten Halt rückgängig</button>
      <button class="klein" data-tun="beenden">Reise beenden</button>
    </div>`;
  laenderFaerben([]);
  const pts = punkteListe();
  blick(pts.slice(-2), 190);
}

function endeZeigen(frage = false) {
  const r = rechnen();
  const naechte = st.halte.reduce((a, x) => a + (x.naechte || D.naechteProHalt), 0);
  sheet.innerHTML = `
    <h2>Deine Reise</h2>
    <p class="unter">${st.halte.length} Halte · ${naechte} Nächte · ${euro(Math.max(r.rest, 0))} übrig</p>
    <ul class="route-liste">
      ${st.halte.map(x => `<li><span><b>${esc(ziel(x).name)}</b><small>${esc(land(x.land).name)} · ${x.naechte || D.naechteProHalt} Nächte</small></span></li>`).join('')}
      <li class="heim"><span><b>Zurück nach ${esc(D.start.name)}</b><small>Mit dem Interrail-Pass</small></span></li>
    </ul>
    <p class="hinweis">Alles bleibt gespeichert. Ändern kannst du es jederzeit.</p>
    <div class="knoepfe"><button class="btn btn-haupt" data-tun="weiterplanen">Weiterplanen</button></div>
    ${frage ? `<div class="frage">Wirklich alles löschen und neu anfangen?
        <div class="knoepfe"><button class="btn btn-zweit" data-tun="neu-nein">Nein</button><button class="btn btn-haupt" data-tun="neu-ja">Ja</button></div></div>`
      : `<div class="klein-reihe"><button class="klein" data-tun="neu">Ganz neu anfangen</button></div>`}`;
  laenderFaerben([]);
  blick(punkteListe(), 200);
}

/* ---------- Aktionen ---------- */
async function zielWaehlen(lid, zid) {
  const von = punkteListe().slice(-1)[0];
  st.halte.push({ land: lid, ziel: zid, naechte: D.naechteProHalt });
  st.auswahlLand = null; st.landWahl = false;
  speichern();
  sheet.innerHTML = `<h2>Nächster Halt: ${esc(ziel(letzter()).name)}</h2><p class="unter">Tschu-tschu …</p>`;
  laenderFaerben([]);
  const z = ziel(letzter());
  await fahren(von, proj(z.lon, z.lat));
  kasseZeigen();
  haltZeigen();
}

sheet.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || b.disabled || ziehtGerade) return;
  if (b.dataset.land) { st.auswahlLand = b.dataset.land; speichern(); return zielWahlZeigen(b.dataset.land); }
  if (b.dataset.ziel) return zielWaehlen(st.auswahlLand, b.dataset.ziel);
  switch (b.dataset.tun) {
    case 'noch-hier': st.auswahlLand = letzter().land; speichern(); return zielWahlZeigen(st.auswahlLand);
    case 'naechstes-land': st.landWahl = true; speichern(); return landWahlZeigen();
    case 'halt-zurueck': st.landWahl = false; st.auswahlLand = null; speichern(); return haltZeigen();
    case 'land-zurueck': st.auswahlLand = null; if (st.halte.length) st.landWahl = true; speichern(); return landWahlZeigen();
    case 'rueckgaengig': {
      st.halte.pop(); st.auswahlLand = null; st.landWahl = false; speichern(); kasseZeigen();
      return zeigen();
    }
    case 'beenden': {
      st.beendet = true; speichern();
      const pts = punkteListe();
      endeZeigen();
      if (pts.length > 1) { await fahren(pts[pts.length - 1], pts[0]); zugPos = pts[0]; zeichnen(); }
      return;
    }
    case 'weiterplanen': st.beendet = false; zugPos = null; speichern(); zeichnen(); return zeigen();
    case 'neu': return endeZeigen(true);
    case 'neu-nein': return endeZeigen(false);
    case 'neu-ja': st = { geschenkGesehen: true, halte: [], beendet: false, auswahlLand: null, landWahl: false }; zugPos = null; speichern(); kasseZeigen(); return zeigen();
  }
});

$('kasse').addEventListener('click', kasseDetails);
$('overlay-zu').addEventListener('click', () => { $('overlay').hidden = true; });
$('overlay').addEventListener('click', e => { if (e.target.id === 'overlay') $('overlay').hidden = true; });

/* ---------- Geschenk-Moment ---------- */
function stickerStreuen() {
  const ids = ['CZ', 'PL', 'DK', 'FR', 'NL', 'CH', 'BE', 'AT', 'LU', 'IT', 'SE', 'HU'];
  const plaetze = [[4, 6], [70, 4], [8, 40], [78, 34], [2, 76], [72, 72], [38, 88], [40, -2], [86, 54], [-4, 58], [24, 20], [60, 22]];
  $('sticker').innerHTML = ids.map((id, i) => `<svg viewBox="0 0 30 20" preserveAspectRatio="none" style="left:${plaetze[i][0]}%;top:${plaetze[i][1]}%;transform:rotate(${(i * 37 % 30) - 15}deg)">${FLAGGEN[id]}</svg>`).join('');
}
function geschenkZeigen(nochmal) {
  stickerStreuen();
  $('los').textContent = nochmal ? 'Zurück zur Karte' : 'Los geht’s';
  $('geschenk').hidden = false;
  $('los').focus();
}
$('los').addEventListener('click', () => {
  $('geschenk').hidden = true;
  if (!st.geschenkGesehen) { st.geschenkGesehen = true; speichern(); }
  zeigen();
});
$('brief-btn').addEventListener('click', () => geschenkZeigen(true));

/* ---------- Start ---------- */
Promise.all([fetch('daten/reise.json').then(r => r.json()), fetch('daten/karte.json').then(r => r.json())])
  .then(([d, k]) => {
    D = d; K = k;
    laden();
    // Gespeicherte Halte prüfen (falls sich Inhalte geändert haben)
    st.halte = st.halte.filter(x => land(x.land) && ziel(x));
    if (st.auswahlLand && !land(st.auswahlLand)) st.auswahlLand = null;
    karteBauen();
    kasseZeigen();
    zeigen();
    if (!st.geschenkGesehen) geschenkZeigen(false);
  })
  .catch(() => { sheet.innerHTML = '<h2>Kurz hakt’s</h2><p class="unter">Die Reise konnte nicht geladen werden. Bitte die Seite neu öffnen.</p>'; });
})();
