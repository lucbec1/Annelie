# Annelies Reise

Eine kleine Web-App als Weihnachtsgeschenk: eine Zugreise durch Europa, spielerisch planbar.

Die Inhalte sind verschlüsselt (Tresor) und öffnen sich nur mit Passwort.

- `index.html`, `style.css`, `tresor.js` – Hülle der App mit Passwort-Bildschirm (ohne Frameworks, ohne Build-Schritt)
- `tresor/` – verschlüsselte Inhalte: App, Texte, Fotos (AES-GCM, Schlüssel aus dem Passwort per PBKDF2)
- `werkzeug/tresor.py` – Inhalte zum Bearbeiten auspacken (`auf`, nach `quelle/`, wird nie hochgeladen) und wieder verschlüsseln (`zu`)
- `werkzeug/klicktest.py` – automatischer Klicktest in Handygröße
- `sw.js` – Offline-Helfer
- `vendor/` – MapLibre (Kartenanzeige, Open Source, BSD-Lizenz)
- `vendor/outfit/` – Schrift Outfit (Open Font License)
- `daten/laender.geojson` – Ländergrenzen (aus Natural Earth)
- Karte: © OpenFreeMap, © OpenStreetMap-Mitwirkende (kostenlos, ohne Anmeldung)
