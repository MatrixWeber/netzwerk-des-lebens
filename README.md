# Netzwerk des Lebens

Interaktive 3D-Wiese, die zeigt, wie zehn Arten voneinander abhängen. **Vereinfachtes Lernmodell, keine Vorhersage:** Prozentwerte und Verbindungsstärken sind für das Lernen gewählt, nicht gemessen.

## Zwei Ansichten

- **Kinderansicht** (Start): Altersstufe wählen, Tiere antippen, Wetter ändern und Forscher-Aufträge lösen, bei „Wer braucht wen?“ Verbindungen finden und Sticker im Forscherheft sammeln. „Als Tier erleben“ lässt Kinder hinter Hummel, Marienkäfer und Nachtfalter herfliegen: Blüte oder Blattlaus antippen, sonst fliegt das Tier selbst weiter. Gesichter statt Prozentwerten, große Knöpfe für Finger und Maus, auf Wunsch mit Vorlesen. Vorgelesen wird nur mit einer deutschen Stimme, die auf dem Gerät liegt; ohne sie fehlt der Knopf.
- **Profi-Ansicht** (oben rechts): alle Werte, Regler, Experimente und das Ereignis-Log.

Altersstufe, Ansicht und Sticker merkt sich nur der Browser, ohne Namen und ohne Übertragung.

## Starten

```sh
npm install
npm run build   # erzeugt dist/index.html: per Doppelklick öffnen, läuft offline
npm run dev     # Entwicklung auf http://127.0.0.1:8099
npm test        # Gleichgewicht, Kettenreaktionen, Eingriffe
```

Benötigt einen aktuellen Browser mit WebGL 2. Auf schwacher Grafik verringert die App von selbst zuerst die Kantenglättung und erst bei starkem Ruckeln die Auflösung der 3D-Ansicht.

## Aufbau

- `src/arten.js`: Arten, Verbindungen, Umweltregler und Experimente. Texte und Stärken hier ändern, danach `npm test`.
- `src/modell.js`: Simulation und Ereignisse, ohne Browser lauffähig
- `src/szene.js`: Licht, Himmel, Boden, Wind und Bewegung
- `src/stimmung.js`: Wolkenmeer, Pollen und Farbstimmung, reine Zierde
- `src/fahrt.js`: Kamerafahrt „Als Eichhörnchen erleben“ (Bahn, Geschichte, Blicksprünge, Blinzeln)
- `src/flug.js`: Flugbahn der Insekten zu angetippten Zielen (ohne Browser testbar)
- `src/insektenflug.js`: Tierflug in der Szene (Insekt, Zielknöpfe, Kamera, Fledermaus)
- `src/eichhoernchen.js`: Pfoten, Eichel, Vorrat im Bau und Habicht während der Kamerafahrt
- `src/regen.js`: regelmäßige Schauer, Länge je nach Feuchtigkeit, dazwischen welken Gras und Blumen; bleibt der Regen zu lange aus, verdursten die Arten
- `src/gestalten.js`: Formen und Zeichnung der Arten, vollständig im Code erzeugt (keine fremden Modelle oder Bilder)
- `src/auftraege.js`: Forscher-Aufträge und ihr Ablauf, ohne Browser lauffähig. Die Tests spielen jeden Auftrag am Modell durch.
- `src/kindertexte.js`: Altersstufen und alle Sätze der Arten
- `src/kinder.js`: Kinderansicht
- `src/vorlesen.js`: Sprachausgabe
- `src/main.js`: Profi-Ansicht, Zeit und Anbindung

Begriffe stehen in [GLOSSARY.md](GLOSSARY.md), die wichtigste Entscheidung in [ADR 0001](docs/adr/0001-bestaende-statt-individuen.md).
