# Netzwerk des Lebens

Interaktive 3D-Wiese, die zeigt, wie zehn Arten voneinander abhängen. **Vereinfachtes Lernmodell, keine Vorhersage:** Prozentwerte und Verbindungsstärken sind für das Lernen gewählt, nicht gemessen.

## Starten

```sh
npm install
npm run build   # erzeugt dist/index.html: per Doppelklick öffnen, läuft offline
npm run dev     # Entwicklung auf http://127.0.0.1:8099
npm test        # Gleichgewicht, Kettenreaktionen, Eingriffe
```

Benötigt einen aktuellen Browser mit WebGL 2.

## Aufbau

- `src/arten.js`: Arten, Verbindungen, Umweltregler und Experimente. Texte und Stärken hier ändern, danach `npm test`.
- `src/modell.js`: Simulation und Ereignisse, ohne Browser lauffähig
- `src/szene.js`, `src/gestalten.js`: 3D-Darstellung
- `src/main.js`: Bedienung

Begriffe stehen in [GLOSSARY.md](GLOSSARY.md), die wichtigste Entscheidung in [ADR 0001](docs/adr/0001-bestaende-statt-individuen.md).
