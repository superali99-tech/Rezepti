# Rezepti

Deutschsprachige Rezept-App mit 10.897 Einträgen für Gerichte und Getränke. Suche in Titeln, Zutaten und Küchen, kombiniere Filter oder lass dir ein zufälliges Rezept vorschlagen. Öffne Rezepte im Kochmodus, ändere die Portionszahl, plane die Woche und übernimm die Zutaten in die Einkaufsliste.

## Lokal starten

Node.js 22.16 oder neuer und npm werden benötigt. Getestet mit Node.js 24.

```sh
npm ci
npm run dev
```

`npm test` prüft den vollständigen Index, die zugehörigen Detaildaten, die Suche, die Mengenberechnung und die Wochenlogik. Mit `npm run build` entsteht die statische App in `dist/`. `npm run preview` startet eine lokale Vorschau dieses Builds.

## Betrieb und Speicherung

- React, Vite und lokale WebP-Bilder und Schriften. Kein API-Schlüssel und keine Datenbank erforderlich. Für einen Webserver den Inhalt von `dist/` einschließlich aller Unterordner bereitstellen. Relative Pfade unterstützen auch Hosting in einem Unterverzeichnis.
- Die Produktionsversion ist auf HTTPS oder localhost in kompatiblen Browsern als Web-App installierbar. Der Service Worker speichert die Oberfläche, die 17 bebilderten Rezepte und den Suchindex. Das Archiv wird bei Bedarf in Paketen mit je 80 Rezepten geladen und zwischengespeichert. Ungelesene Rezepte benötigen gegebenenfalls Netz. Browser können Cache-Daten löschen. Bei einer neuen App-Version wird der bisherige Cache ersetzt.
- Eigene Rezepte, Favoriten, Wochenplan und Einkaufsliste liegen ausschließlich im lokalen Browserspeicher des jeweiligen Geräts und der jeweiligen Website. Beim Löschen der Websitedaten gehen sie verloren. Es gibt keinen Kontozwang oder Geräteabgleich.
- Teilen kopiert bei Katalogrezepten einen Link und bei eigenen Rezepten den Rezepttext. Die Zielperson benötigt Zugriff auf dieselbe Website.

## Rezepte und Quellen

17 eigene Beispielrezepte und KI-generierte Illustrationen in `src/featured.js` und `public/images/`. Die übrigen **10.880 Einträge** einschließlich 1.941 Getränken stammen aus dem deutschsprachigen [Koch-Wiki](https://www.kochwiki.org/). Die Daten in `public/data/` sind Bearbeitungen der jeweiligen Koch-Wiki-Autorinnen und -Autoren und stehen unter [Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Die App verlinkt auf die verwendete Fassung und Versionsgeschichte des jeweiligen Rezepts. Die erste Zahl jeder Indexzeile ist die Versions-ID für `https://www.kochwiki.org/w/index.php?oldid=ID`.

Quelle ist das [WikiTeam-Archiv vom 18. Februar 2020](https://archive.org/details/wiki-kochwikiorg). Aus der Datei `kochwikiorg-20200218-history.xml.7z` die gleichnamige XML-Datei entpacken und bei Bedarf den Import mit Python 3.11 oder neuer wiederholen.

```sh
python3 scripts/import_wiki.py /pfad/kochwikiorg-20200218-history.xml
npm test
```

Der Import wählt Seiten mit Zutaten und Anleitung aus, entfernt Wiki-Markup, kürzt die Texte auf die relevanten Abschnitte und ergänzt Suchbegriffe, Zeitangaben sowie Kategorien. Zeitangaben, Ernährungsfilter und Kategorien sind automatisch abgeleitet und können Fehler enthalten. Bitte insbesondere bei Allergien die Zutaten selbst prüfen. Es gibt keine individuelle fachliche Prüfung der Rezepte. Bei eindeutiger Portionszahl wird die führende Mengenangabe pro Zutat skaliert. Mengen im Fließtext bleiben unverändert.

## Weitere Ressourcen

[DM Sans](https://github.com/googlefonts/dm-fonts) und [Fraunces](https://github.com/undercasetype/Fraunces) werden über Fontsource unter der SIL Open Font License eingebunden. Die Symbole stammen aus [Lucide](https://lucide.dev/license).
