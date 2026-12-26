# Web of Life

**English** · [Deutsch](README.de.md)

**What happens to a meadow when the bumblebees disappear?** An interactive 3D world in the browser where children and adults can explore how ten species depend on each other.

### [▶ Play it in your browser](https://matrixweber.github.io/netzwerk-des-lebens/?lang=en)

The app speaks four languages: [English](https://matrixweber.github.io/netzwerk-des-lebens/?lang=en), [Deutsch](https://matrixweber.github.io/netzwerk-des-lebens/?lang=de), [Español](https://matrixweber.github.io/netzwerk-des-lebens/?lang=es) and [Русский](https://matrixweber.github.io/netzwerk-des-lebens/?lang=ru). It starts in English, and you can switch at any time at the top of the page.

![The 3D meadow in the kids' view](docs/bilder/en/kids-view.jpg)

> **A simplified learning model, not a forecast.** The percentages and the strength of the connections were chosen for learning, not measured. Real nature is much bigger.

## What you can do

- **Solve explorer missions:** guess what will happen, watch, then rescue the meadow.
- **Play "Who needs whom?":** tap two species. If they belong together, their connection lights up in the 3D scene.
- **Be an animal:** fly along with a bumblebee, a ladybird or a moth, or see the meadow through the eyes of a squirrel.
- **Change the weather:** rain, heat, cold or bug spray. If the rain stays away, the meadow wilts and species disappear one after another.
- **Collect stickers:** the explorer's book remembers what you have already done.

| Ladybird flight | Bumblebee flight |
|---|---|
| ![A ladybird sitting on a plant](docs/bilder/en/ladybird-flight.jpg) | ![A bumblebee flying across the meadow towards a blossom](docs/bilder/en/bumblebee-flight.jpg) |

## Two views

**Kids' view:** this is where the app starts. There are three age groups (4–6, 7–9 and 10–13), and the texts and the difficulty adapt to them. Faces show how each species is doing. The large buttons work with fingers and with a mouse, and texts can be read aloud if the device has a voice installed for the chosen language.

**Expert view:** all populations in percent, sliders for temperature, moisture, pesticides and disturbance, plus ready-made experiments. When a species suffers, the event log tells you why.

![Expert view after the bumblebees have disappeared](docs/bilder/en/expert-view.jpg)

## The ten species

| Group | Species | Role in the web |
|---|---|---|
| Plants | meadow flowers, oaks | food and shelter |
| Pollinators | bumblebees, moths | carry pollen, by day and by night |
| Insects | aphids, ladybirds | sap suckers and their hunters |
| Decomposers | earthworms, fungi | turn leaves and wood back into nutrients |
| Birds | great tits | keep caterpillars in check |
| Bats | common pipistrelles | hunt insects at night |

## Getting started

The easiest way is to [play it in your browser](https://matrixweber.github.io/netzwerk-des-lebens/?lang=en), with nothing to install. You need an up-to-date browser with WebGL 2.

To build the app yourself, you need [Node.js](https://nodejs.org) 22 (22.12 or later) or 24.

```sh
git clone https://github.com/MatrixWeber/netzwerk-des-lebens.git
cd netzwerk-des-lebens
npm install
npm run build
```

Then double-click `dist/index.html`. The file contains everything and runs without a server or an internet connection.

For development:

```sh
npm run dev     # http://127.0.0.1:8099
npm test        # balance, chain reactions, missions, flight paths and languages
```

## Privacy

There are no accounts and no ads, and the app does not transmit any data. The online version is hosted on GitHub Pages, which logs visits like any other website. Language, age group, view and stickers are stored only in your own browser, without a name. Texts are read aloud only with voices that are on the device itself.

## Technology

Built with [Three.js](https://threejs.org) and Vite. The simulation uses one population value per species and no randomness, so every chain reaction can be explained. Animals, plants and textures are generated entirely in code, with no third-party models or images. On weak graphics hardware the app first reduces anti-aliasing on its own, and lowers the resolution only if it stutters badly.

<details>
<summary>Source code layout</summary>

The code and its comments are in German.

- `src/arten.js`: species, connections, environment sliders and experiments. Change strengths here, then run `npm test`.
- `src/sprachen/`: all texts, one file per language. A test checks that no language is missing a text.
- `src/sprache.js`: language selection
- `src/modell.js`: simulation and events, runs without a browser
- `src/szene.js`: light, sky, ground, wind and movement
- `src/stimmung.js`: sea of clouds, pollen and colour mood, purely decorative
- `src/fahrt.js`: the squirrel camera ride (path, story, glances, blinking)
- `src/flug.js`: insect flight paths to tapped targets (testable without a browser)
- `src/insektenflug.js`: animal flights in the scene (insect, target buttons, camera, bat)
- `src/eichhoernchen.js`: paws, acorn, the store in the den and the hawk during the camera ride
- `src/regen.js`: regular showers whose length depends on moisture. Grass and flowers wilt in between, and species die of thirst if the rain stays away too long.
- `src/gestalten.js`: shapes and markings of the species, generated entirely in code
- `src/auftraege.js`: explorer missions and how they unfold, runs without a browser. The tests play every mission on the model.
- `src/kindertexte.js`: age groups and what each species says in its current situation
- `src/kinder.js`: kids' view
- `src/vorlesen.js`: reading aloud
- `src/main.js`: expert view, time and wiring

</details>

The project's terms are explained in the [glossary](GLOSSARY.md), and the most important decision in [ADR 0001](docs/adr/0001-bestaende-statt-individuen.md) (both in German).

No native speaker has proofread the translations yet. Corrections are welcome, especially for Spanish and Russian.

## Credits

The idea for the squirrel's perspective comes from [Squirrel View](https://github.com/Zambrini/squirrel-view-opus-5-6). The code here is independent.

## License

[MIT](LICENSE). The fonts Young Serif and Alegreya Sans are licensed under the SIL Open Font License.
