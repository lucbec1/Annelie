#!/usr/bin/env python3
"""Klicktest in Handygröße (360 × 760): vor jedem Hochladen laufen lassen.

  TRESOR_PASSWORT='…' python3 werkzeug/klicktest.py [Ordner für Bilder]

Braucht: pip install playwright. Karte und Fotos sind durch Platzhalter ersetzt,
die echte Karte prüft man danach am Handy. Läuft über „localhost“, weil nur dort
der Offline-Helfer startet.
"""
import functools, http.server, json, os, re, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

WURZEL = Path(__file__).resolve().parent.parent
PW = os.environ.get('TRESOR_PASSWORT') or sys.exit('Bitte TRESOR_PASSWORT setzen.')
BILDER = Path(sys.argv[1]) if len(sys.argv) > 1 else None
bremse = 0
fehler, anzahl = [], 0


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if bremse: time.sleep(bremse)
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass


def ok(name, wert, info=''):
    global anzahl
    anzahl += 1
    if not wert: fehler.append(name)
    print('✓' if wert else '✗', name, '' if wert else info)


def netz(route):
    u = route.request.url
    if 'styles/positron' in u:
        return route.fulfill(json={'version': 8, 'sources': {}, 'layers': [{'id': 'background', 'type': 'background'}]})
    if 'wikimedia' in u:
        return route.fulfill(content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#9ab"/></svg>')
    return route.abort()


def seite(b, js, sw='block', stand=None, karte=True):
    c = b.new_context(viewport={'width': 360, 'height': 760}, has_touch=True, is_mobile=True, locale='de-DE', service_workers=sw)
    c.route(re.compile('^https://'), netz)
    g = c.new_page()
    g.on('pageerror', lambda e: js.append(str(e)[:200]))
    if not karte: g.route('**/maplibre-gl.js', lambda r: r.abort())
    if stand: g.add_init_script("if(!localStorage.getItem('annelies-reise-v2'))localStorage.setItem('annelies-reise-v2',%s)" % json.dumps(json.dumps(stand)))
    g.goto(URL)
    g.wait_for_selector('#tresor-feld', state='visible')
    g.fill('#tresor-feld', PW); g.tap('#tresor-knopf')
    g.wait_for_selector('.ticket', timeout=8000)
    return c, g


def tipp(g, s, w=450):
    g.locator(s).first.tap(); g.wait_for_timeout(w)


def post(g):
    texte = []
    while g.locator('#post-blase .post-karte').count():
        texte.append(g.locator('.post-sprech').inner_text()); g.locator('.post-karte').click(); g.wait_for_timeout(800)
    return texte


def bild(g, n):
    if BILDER: BILDER.mkdir(exist_ok=True, parents=True); g.wait_for_timeout(300); g.screenshot(path=str(BILDER / (n + '.png')))


def halt(g, land, ziel, w=8000):
    tipp(g, f'[data-land={land}]'); tipp(g, f'[data-ziel={ziel}]'); bild(g, 'fuehrer-' + ziel); tipp(g, '[data-tun=schlafen]')
    n = g.locator('.zaehler output').inner_text(); bild(g, 'schlafen-' + ziel)
    tipp(g, '[data-tun=losfahren]', w); return n


def menue(g, tun, name):
    tipp(g, '#menue-knopf'); nr = g.locator(f'#dialog [data-tun={tun}] .gleis').inner_text()
    tipp(g, f'#dialog [data-tun={tun}]'); bild(g, name)
    kopf, text = g.locator('#dialog .tafel-kopf span'), g.locator('#dialog').inner_text()
    k = kopf.inner_text() if kopf.count() else ''
    tipp(g, '#dialog [data-tun=zu]', 700); return nr, k, text


def planen(b, js, karte=True):
    c, g = seite(b, js, karte=karte); bild(g, 'ticket')
    ok('Ticket zeigt 300 €', '300,00 €' in g.locator('.ticket').inner_text())
    tipp(g, '[data-tun=ticket-weiter]'); tipp(g, '[data-tun=wie-weiter]'); tipp(g, '[data-wann=fm]'); tipp(g, '[data-wochen="2"]'); tipp(g, '[data-zweit="0"]'); bild(g, 'passtipp')
    tipp(g, '[data-tun=zur-karte]', 3200); bild(g, 'post-karte')
    ok('Luca winkt bei der ersten Post', g.locator('.post-figur .winkt').count() == 1)
    ok('Post beim ersten Kartenbesuch', len(post(g)) == 1); bild(g, 'laender')
    nr, k, t = menue(g, 'postfach', 'post'); ok('Gleisnummer Post stimmt', k.upper() == 'GLEIS ' + nr, (nr, k))
    nr, k, t = menue(g, 'soundtrack', 'soundtrack'); ok('Gleisnummer Soundtrack stimmt', k.upper() == 'GLEIS ' + nr, (nr, k)); ok('Frittenbude zur Abfahrt', 'Frittenbude' in t)
    nr, k, t = menue(g, 'packliste', 'packliste'); ok('Packliste ohne Reisepass', 'Reisepass' not in t)
    n = halt(g, 'NL', 'utrecht'); bild(g, 'post-halt'); ok('Luca jubelt am ersten Halt', g.locator('.post-figur .jubelt').count() == 1); ok('Startwert 1 Nacht', n == '1', n)
    p = post(g); ok('erster Halt: 2 Nachrichten', len(p) == 2 and 'super Wahl' in p[0] and 'Deutschland' in p[0], p); bild(g, 'halt1')
    ok('nur ein Luca auf der Karte', g.locator('.begleiter:not(.weg)').count() == (1 if karte else 0))
    tipp(g, '[data-tun=naechstes-land]'); halt(g, 'GB', 'london'); post(g); bild(g, 'halt2')
    k = g.locator('#kasse-zahl').inner_text(); ok('zwei Halte im Budget', not k.startswith('−'), k)
    nr, _, t = menue(g, 'packliste', 'packliste-gb'); ok('Packliste mit Reisepass und ETA', 'Reisepass' in t and 'ETA' in t)
    tipp(g, '[data-tun=schlafen-aendern]')
    for _ in range(3): tipp(g, '[data-naechte="1"]', 150)
    tipp(g, '[data-tun=schlafen-speichern]', 1500); post(g); bild(g, 'halt-minus')
    k, t = g.locator('#kasse-zahl').inner_text(), g.locator('#sheet').inner_text()
    ok('Minus richtig geschrieben', k.startswith('−'), k); ok('Hinweis freundlich', 'über dem Budget' in t and 'leer geschaut' not in t)
    tipp(g, '#kasse'); ok('Rechnung: Über dem Budget', 'Über dem Budget' in g.locator('#dialog').inner_text()); bild(g, 'kasse'); tipp(g, '#dialog [data-tun=zu]')
    tipp(g, '#sheet [data-tun=beenden]', 4500); ok('Deine Reise steht', 'Deine Reise steht' in g.locator('#sheet').inner_text()); bild(g, 'ende')
    tipp(g, '[data-halt="1"]', 900); tipp(g, '.tipp[data-i="0"]', 2200); ok('Luca zeigt auf den Tipp', g.locator('.begleiter .zeigt').count() == (1 if karte else 0)); ok('Tipp öffnet sich', g.locator('.tipp.aktiv').count() == 1); bild(g, 'tipp')
    g.go_back(); g.wait_for_timeout(600); ok('Zurück-Geste bleibt in der App', g.locator('#sheet').inner_text() != '')
    tipp(g, '#menue-knopf'); tipp(g, '#dialog [data-tun=neu]'); tipp(g, '#dialog [data-tun=neu-ja]', 900); ok('Ganz neu planen', 'Wohin geht’s zuerst' in g.locator('#sheet').inner_text())
    tipp(g, '[data-tun=ideen]'); tipp(g, '[data-idee=luca]'); tipp(g, '[data-tun=idee-nehmen]', 1500); ok('Routen-Idee übernommen', 'Idee übernommen' in g.locator('#sheet').inner_text())
    c.close()


srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Server, directory=str(WURZEL)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    print('— Planen mit Karte'); js = []; planen(b, js); ok('keine Fehlermeldung', not js, js)
    print('— Planen ohne Karte'); js = []; alt, BILDER = BILDER, None; planen(b, js, karte=False); BILDER = alt
    ok('nur die fehlende Karte gemeldet', not js, js)
    print('— Routen-Idee als Erstes'); js = []
    c, g = seite(b, js); tipp(g, '[data-tun=ticket-weiter]'); tipp(g, '[data-tun=wie-weiter]'); tipp(g, '[data-wann=offen]'); tipp(g, '[data-wochen="0"]'); tipp(g, '[data-zweit=offen]'); tipp(g, '[data-tun=zur-karte]', 2800); post(g)
    tipp(g, '[data-tun=ideen]'); tipp(g, '[data-idee=luca]'); tipp(g, '[data-tun=idee-nehmen]', 2200); x = post(g); ok('Idee: 1 Nachricht', len(x) == 1, x); c.close()
    print('— Erster Besuch, dann ohne und mit schwachem Netz')
    c, g = seite(b, js, sw='allow'); g.wait_for_timeout(3000); c.set_offline(True); g.goto(URL); g.wait_for_timeout(2000)
    ok('offline: Ticket da', g.locator('.ticket').count() == 1)
    ok('offline: Foto da', g.evaluate("(()=>{const i=document.querySelector('.ticket-foto');return !!i&&i.src.startsWith('blob:')&&i.naturalWidth>0})()"))
    ok('offline: Schrift da', g.evaluate("document.fonts.check('700 16px Outfit')&&[...document.fonts].some(f=>f.status==='loaded')"))
    c.set_offline(False); bremse = 20; t = time.time(); g.goto(URL, wait_until='commit', timeout=60000); g.wait_for_selector('.ticket', timeout=60000); d = time.time() - t
    ok(f'schwaches Netz: Start nach {d:.1f} s', d < 9); bremse = 0; c.close()
    b.close()
    b = p.chromium.launch(args=['--disable-gpu', '--disable-3d-apis']); print('— Handy ohne Kartenanzeige'); js = []
    c, g = seite(b, js); ok('Ticket trotzdem da', True); tipp(g, '[data-tun=ticket-weiter]'); tipp(g, '[data-tun=wie-weiter]'); tipp(g, '[data-wann=offen]'); tipp(g, '[data-wochen="0"]'); tipp(g, '[data-zweit=offen]'); tipp(g, '[data-tun=zur-karte]', 2800); post(g); bild(g, 'ohne-karte')
    ok('keine Fehlermeldung', not js, js); b.close()
print(f'\n{anzahl} Prüfungen, {len(fehler)} Fehler', fehler)
sys.exit(1 if fehler else 0)
