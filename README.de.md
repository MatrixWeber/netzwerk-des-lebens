# Netzwerk des Lebens

[English](README.md) · **Deutsch**

**Was passiert mit der Wiese, wenn die Hummeln verschwinden?** Eine interaktive 3D-Welt im Browser, in der Kinder und Erwachsene ausprobieren, wie zehn Arten voneinander abhängen.

### [▶ Jetzt im Browser spielen](https://matrixweber.github.io/netzwerk-des-lebens/?lang=de)

Die App gibt es in vier Sprachen: [English](https://matrixweber.github.io/netzwerk-des-lebens/?lang=en), [Deutsch](https://matrixweber.github.io/netzwerk-des-lebens/?lang=de), [Español](https://matrixweber.github.io/netzwerk-des-lebens/?lang=es) und [Русский](https://matrixweber.github.io/netzwerk-des-lebens/?lang=ru). Sie startet auf Englisch, umschalten kannst du jederzeit oben auf der Seite.

![Die 3D-Wiese in der Kinderansicht](docs/bilder/kinderansicht.jpg)

> **Vereinfachtes Lernmodell, keine Vorhersage.** Prozentwerte und die Stärke der Verbindungen sind für das Lernen gewählt, nicht gemessen. Echte Natur ist viel größer.

## Was man machen kann

- **Forscher-Aufträge lösen:** raten, was passiert, zuschauen und die Wiese wieder retten.
- **„Wer braucht wen?“ spielen:** zwei Arten antippen. Stimmt das Paar, leuchtet ihre Verbindung in der 3D-Szene auf.
- **Als Tier erleben:** mit Hummel, Marienkäfer oder Nachtfalter fliegen oder die Wiese mit den Augen eines Eichhörnchens sehen.
- **Ins Wetter eingreifen:** Regen, Hitze, Kälte oder Spritzmittel. Bleibt der Regen aus, welkt die Wiese, und nach und nach verschwinden Arten.
- **Sticker sammeln:** Das Forscherheft merkt sich, was schon geschafft ist.

| Marienkäferflug | Hummelflug |
|---|---|
| ![Ein Marienkäfer sitzt auf einer Pflanze](docs/bilder/marienkaeferflug.jpg) | ![Eine Hummel fliegt über die Wiese zu einer Blüte](docs/bilder/hummelflug.jpg) |

## Zwei Ansichten

**Kinderansicht:** Damit startet die App. Zur Wahl stehen drei Altersstufen (4–6, 7–9 und 10–13 Jahre), an die sich Texte und Schwierigkeit anpassen. Gesichter zeigen, wie es den Arten geht. Die großen Knöpfe sind für Finger und Maus gedacht, und Texte lassen sich vorlesen, wenn auf dem Gerät eine Stimme der gewählten Sprache installiert ist.

**Profi-Ansicht:** Alle Bestände in Prozent, Regler für Temperatur, Feuchtigkeit, Pestizide und Störungen, dazu fertige Experimente. Das Ereignis-Log nennt den Grund, wenn eine Art leidet.

![Profi-Ansicht nach dem Verschwinden der Hummeln](docs/bilder/profi-ansicht.jpg)

## Die zehn Arten

| Gruppe | Arten | Aufgabe im Netz |
|---|---|---|
| Pflanzen | Wiesenblumen, Eichen | Nahrung und Wohnraum |
| Bestäuber | Erdhummeln, Nachtfalter | tragen Pollen, am Tag und in der Nacht |
| Insekten | Blattläuse, Marienkäfer | Pflanzensauger und ihre Jäger |
| Zersetzer | Regenwürmer, Pilze | machen aus Laub und Holz wieder Nährstoffe |
| Vögel | Kohlmeisen | begrenzen Raupen |
| Fledermäuse | Zwergfledermäuse | jagen nachts Insekten |

## Starten

Am einfachsten [direkt im Browser](https://matrixweber.github.io/netzwerk-des-lebens/?lang=de), ohne Installation. Nötig ist ein aktueller Browser mit WebGL 2.

Wer die App selbst bauen möchte, benötigt [Node.js](https://nodejs.org) 22 (ab 22.12) oder 24.

```sh
git clone https://github.com/MatrixWeber/netzwerk-des-lebens.git
cd netzwerk-des-lebens
npm install
npm run build
```

Danach `dist/index.html` per Doppelklick öffnen. Die Datei enthält alles und läuft ohne Server und Internet.

Für die Entwicklung:

```sh
npm run dev     # http://127.0.0.1:8099
npm test        # Gleichgewicht, Kettenreaktionen, Aufträge, Flugbahnen und Sprachen
```

## Datenschutz

Es gibt kein Konto, keine Werbung, und die App überträgt keine Daten. Die Online-Fassung liegt bei GitHub Pages, dort fallen beim Aufruf wie bei jeder Webseite Zugriffsdaten an. Sprache, Altersstufe, Ansicht und Sticker speichert nur der eigene Browser, ohne Namen. Vorgelesen wird nur mit Stimmen, die auf dem Gerät selbst liegen.

## Technik

Gebaut mit [Three.js](https://threejs.org) und Vite. Die Simulation rechnet mit einem Bestand je Art und ohne Zufall, damit sich jede Kettenreaktion erklären lässt. Tiere, Pflanzen und Texturen entstehen vollständig im Code, es gibt keine fremden Modelle oder Bilder. Auf schwacher Grafik verringert die App von selbst zuerst die Kantenglättung und erst bei starkem Ruckeln die Auflösung.

<details>
<summary>Aufbau des Quellcodes</summary>

- `src/arten.js`: Arten, Verbindungen, Umweltregler und Experimente. Stärken hier ändern, danach `npm test`.
- `src/sprachen/`: alle Texte, eine Datei je Sprache. Ein Test prüft, dass keiner Sprache ein Text fehlt.
- `src/sprache.js`: Sprachwahl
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
- `src/kindertexte.js`: Altersstufen und die Sätze der Arten passend zur Lage
- `src/kinder.js`: Kinderansicht
- `src/vorlesen.js`: Sprachausgabe
- `src/main.js`: Profi-Ansicht, Zeit und Anbindung

</details>

Die Begriffe des Projekts stehen im [Glossar](GLOSSARY.md), die wichtigste Entscheidung in [ADR 0001](docs/adr/0001-bestaende-statt-individuen.md).

Die Übersetzungen hat noch kein Muttersprachler gegengelesen. Verbesserungen sind willkommen, besonders für Spanisch und Russisch.

## Dank

Die Idee zur Eichhörnchen-Perspektive stammt von [Squirrel View](https://github.com/Zambrini/squirrel-view-opus-5-6), der Code hier ist eigenständig.

## Lizenz

[MIT](LICENSE). Die Schriften Young Serif und Alegreya Sans stehen unter der SIL Open Font License.
