#!/usr/bin/env python3
"""Tresor für Annelies Reise (B78)

Die Inhalte der App liegen nur verschlüsselt im öffentlichen Repository (Ordner tresor/).
Zum Bearbeiten werden sie in den Ordner quelle/ ausgepackt (der nie hochgeladen wird),
danach wieder verschlüsselt.

  TRESOR_PASSWORT='…' python3 werkzeug/tresor.py auf   # tresor/ → quelle/
  TRESOR_PASSWORT='…' python3 werkzeug/tresor.py zu    # quelle/ → tresor/

Das Passwort steht nicht im Repository (es ist öffentlich), sondern nur in Lucas privaten Notizen.
Groß-/Kleinschreibung und Leerzeichen zählen nicht (wie in tresor.js).

quelle/
  koerper.html        Inhalt von <body> (Ticket-Vorlage usw.)
  app.js              die App
  daten/reise.json    alle Inhalte
  bilder/…            Fotos und Sprachnachrichten (werden einzeln verschlüsselt)
  archiv/…            alte Entwürfe, nur als Archiv (die App nutzt sie nicht)

Format jeder .bin-Datei: 12 Byte IV + AES-256-GCM(gzip(Inhalt)).
Schlüssel: PBKDF2-SHA256(normalisiertes Passwort, SALZ, RUNDEN), Werte wie in tresor.js.
"""
import base64, gzip, hashlib, hmac, io, json, os, re, sys, tarfile, unicodedata
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SALZ = base64.b64decode('0bE3fKq7m2c9Vw1xYpR4tA==')
RUNDEN = 600000
WURZEL = Path(__file__).resolve().parent.parent
QUELLE, TRESOR = WURZEL / 'quelle', WURZEL / 'tresor'
MEDIEN_TYPEN = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
                '.gif': 'image/gif', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
                '.opus': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4'}


def schluessel():
    pw = os.environ.get('TRESOR_PASSWORT')
    if not pw:
        sys.exit('Bitte TRESOR_PASSWORT setzen.')
    pw = re.sub(r'\s+', '', unicodedata.normalize('NFC', pw)).lower()
    return hashlib.pbkdf2_hmac('sha256', pw.encode('utf-8'), SALZ, RUNDEN, 32)


def zu_bin(k, roh):
    iv = os.urandom(12)
    return iv + AESGCM(k).encrypt(iv, gzip.compress(roh, 9, mtime=0), None)


def von_bin(k, b):
    try:
        return gzip.decompress(AESGCM(k).decrypt(b[:12], b[12:], None))
    except Exception:
        sys.exit('Passwort passt nicht.')


def auf():
    k = schluessel()
    inhalt = json.loads(von_bin(k, (TRESOR / 'inhalt.bin').read_bytes()))
    QUELLE.mkdir(exist_ok=True)
    (QUELLE / 'koerper.html').write_text(inhalt['html'], encoding='utf-8')
    (QUELLE / 'app.js').write_text(inhalt['js'], encoding='utf-8')
    (QUELLE / 'daten').mkdir(exist_ok=True)
    (QUELLE / 'daten' / 'reise.json').write_text(inhalt['daten'], encoding='utf-8')
    (QUELLE / 'bilder').mkdir(exist_ok=True)
    for name, m in inhalt['medien'].items():
        (QUELLE / 'bilder' / name).write_bytes(von_bin(k, (TRESOR / 'm' / (m['id'] + '.bin')).read_bytes()))
    archiv = TRESOR / 'archiv.bin'
    if archiv.exists():
        with tarfile.open(fileobj=io.BytesIO(von_bin(k, archiv.read_bytes()))) as t:
            t.extractall(QUELLE, filter='data')
    print('Ausgepackt nach', QUELLE)


def zu():
    k = schluessel()
    (TRESOR / 'm').mkdir(parents=True, exist_ok=True)
    medien, behalten = {}, set()
    for f in sorted((QUELLE / 'bilder').iterdir()):
        typ = MEDIEN_TYPEN.get(f.suffix.lower())
        if not f.is_file() or not typ:
            continue
        roh = f.read_bytes()
        mid = hmac.new(k, roh, 'sha256').hexdigest()[:20]  # gleicher Inhalt → gleicher Name (Handy-Speicher bleibt gültig)
        ziel = TRESOR / 'm' / (mid + '.bin')
        if not ziel.exists():
            ziel.write_bytes(zu_bin(k, roh))
        medien[f.name] = {'id': mid, 'typ': typ}
        behalten.add(ziel.name)
    for alt in (TRESOR / 'm').glob('*.bin'):
        if alt.name not in behalten:
            alt.unlink()
    daten = (QUELLE / 'daten' / 'reise.json').read_text(encoding='utf-8')
    json.loads(daten)  # Prüfung: gültiges JSON
    inhalt = {'html': (QUELLE / 'koerper.html').read_text(encoding='utf-8'),
              'js': (QUELLE / 'app.js').read_text(encoding='utf-8'),
              'daten': daten, 'medien': medien}
    (TRESOR / 'inhalt.bin').write_bytes(zu_bin(k, json.dumps(inhalt, ensure_ascii=False).encode('utf-8')))
    if (QUELLE / 'archiv').is_dir():
        puffer = io.BytesIO()
        with tarfile.open(fileobj=puffer, mode='w') as t:
            t.add(QUELLE / 'archiv', arcname='archiv')
        neu = puffer.getvalue()
        alt = TRESOR / 'archiv.bin'
        if not alt.exists() or von_bin(k, alt.read_bytes()) != neu:
            alt.write_bytes(zu_bin(k, neu))
    print('Verschlüsselt:', len(medien), 'Medien +', 'inhalt.bin')


if __name__ == '__main__':
    {'auf': auf, 'zu': zu}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: sys.exit(__doc__))()
