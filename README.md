# Netzwerk des Lebens

Interaktive 3D-Wiese, die zeigt, wie zehn Arten voneinander abhängen. **Vereinfachtes Lernmodell, keine Vorhersage:** Prozentwerte und Verbindungsstärken sind für das Lernen gewählt, nicht gemessen.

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
- `src/eichhoernchen.js`: Pfoten, Eichel, Vorrat im Bau und Habicht während der Kamerafahrt
- `src/regen.js`: regelmäßige Schauer, Länge je nach Feuchtigkeit, dazwischen welken Gras und Blumen; bleibt der Regen zu lange aus, verdursten die Arten
- `src/gestalten.js`: Formen und Zeichnung der Arten, vollständig im Code erzeugt (keine fremden Modelle oder Bilder)
- `src/main.js`: Bedienung

Begriffe stehen in [GLOSSARY.md](GLOSSARY.md), die wichtigste Entscheidung in [ADR 0001](docs/adr/0001-bestaende-statt-individuen.md).
