// Klima: [untere Grenze, obere Grenze, Verlust je Einheit darüber, Verlust je Einheit darunter (sonst gleich)]. Pestizide/Störungen: Verlust bei 100 %.
// tempo: Anteil, um den sich der Bestand pro Woche seinem Zielwert nähert.
export const ARTEN = [
    {
        id: 'blumen', name: 'Wiesenblumen', gruppe: 'Pflanzen', aktiv: 'blühen den ganzen Sommer', tempo: 0.16,
        rolle: 'Nahrungsquelle der Wiese',
        aufgabe: 'Sie liefern Nektar und Pollen für Bestäuber. Ihre welken Teile ernähren das Leben im Boden.',
        klima: { temperatur: [10, 27, 0.03, 0.06], feuchtigkeit: [35, 85, 0.032], pestizide: 0.1, stoerungen: 0.55 },
    },
    {
        id: 'eiche', name: 'Eichen', gruppe: 'Pflanzen', aktiv: 'wachsen sehr langsam', tempo: 0.012,
        rolle: 'Großes Wohnhaus am Waldrand',
        aufgabe: 'Sie bieten Raupen Nahrung, Vögeln Bruthöhlen und Fledermäusen Quartiere. Laub und Holz versorgen die Zersetzer.',
        klima: { temperatur: [12, 30, 0.02, 0.045], feuchtigkeit: [30, 90, 0.008], pestizide: 0.05, stoerungen: 0.1 },
    },
    {
        id: 'hummel', name: 'Erdhummeln', gruppe: 'Bestäuber', aktiv: 'am Tag aktiv', tempo: 0.28,
        rolle: 'Wichtigste Bestäuber am Tag',
        aufgabe: 'Sie tragen Pollen von Blüte zu Blüte. Erst dadurch bilden viele Wiesenblumen Samen.',
        klima: { temperatur: [10, 28, 0.03, 0.08], feuchtigkeit: [20, 95, 0.005], pestizide: 0.9, stoerungen: 0.2 },
    },
    {
        id: 'falter', name: 'Nachtfalter', gruppe: 'Bestäuber', aktiv: 'in der Nacht aktiv', tempo: 0.24,
        rolle: 'Nachtschicht und Beute',
        aufgabe: 'Die Falter bestäuben nachts. Ihre Raupen füttern junge Vögel, die Falter selbst sind Beute für Fledermäuse.',
        klima: { temperatur: [12, 30, 0.03, 0.09], feuchtigkeit: [20, 90, 0.006], pestizide: 0.8, stoerungen: 0.35 },
    },
    {
        id: 'blattlaus', name: 'Blattläuse', gruppe: 'Insekten', aktiv: 'Tag und Nacht aktiv', tempo: 0.35,
        rolle: 'Pflanzensauger und Beute',
        aufgabe: 'Sie saugen Pflanzensaft und bremsen damit das Wachstum. Für Marienkäfer sind sie die wichtigste Nahrung.',
        klima: { temperatur: [10, 29, 0.03, 0.08], feuchtigkeit: [25, 90, 0.005], pestizide: 0.6, stoerungen: 0.05 },
    },
    {
        id: 'marienkaefer', name: 'Marienkäfer', gruppe: 'Insekten', aktiv: 'am Tag aktiv', tempo: 0.22,
        rolle: 'Jäger der Blattläuse',
        aufgabe: 'Käfer und Larven fressen Blattläuse. So schützen sie Wiesenblumen und Eichen.',
        klima: { temperatur: [12, 31, 0.03, 0.08], feuchtigkeit: [20, 95, 0.005], pestizide: 0.7, stoerungen: 0.15 },
    },
    {
        id: 'regenwurm', name: 'Regenwürmer', gruppe: 'Zersetzer', aktiv: 'vor allem nachts aktiv', tempo: 0.1,
        rolle: 'Bodenbauer',
        aufgabe: 'Sie ziehen Laub in den Boden und lockern ihn. Wurzeln bekommen so Luft, Wasser und Nährstoffe.',
        klima: { temperatur: [7, 25, 0.03, 0.05], feuchtigkeit: [40, 90, 0.02], pestizide: 0.35, stoerungen: 0.15 },
    },
    {
        id: 'pilze', name: 'Pilze', gruppe: 'Zersetzer', aktiv: 'wachsen meist im Verborgenen', tempo: 0.1,
        rolle: 'Wiederverwerter',
        aufgabe: 'Sie bauen Holz und Laub ab und geben Nährstoffe zurück. Manche versorgen Baumwurzeln direkt mit Wasser.',
        klima: { temperatur: [7, 27, 0.02, 0.05], feuchtigkeit: [40, 100, 0.018], pestizide: 0.3, stoerungen: 0.1 },
    },
    {
        id: 'kohlmeise', name: 'Kohlmeisen', gruppe: 'Vögel', aktiv: 'am Tag aktiv', tempo: 0.12,
        rolle: 'Raupenjägerin',
        aufgabe: 'Für ihre Jungen sammeln sie Raupen und kleine Insekten. Damit begrenzen sie den Fraß an Bäumen.',
        klima: { temperatur: [5, 33, 0.02, 0.02], feuchtigkeit: [15, 100, 0.003], pestizide: 0.15, stoerungen: 0.4 },
    },
    {
        id: 'fledermaus', name: 'Zwergfledermäuse', gruppe: 'Fledermäuse', aktiv: 'in der Nacht aktiv', tempo: 0.12,
        rolle: 'Jägerin der Nacht',
        aufgabe: 'Sie jagen Nachtfalter und andere fliegende Insekten. So bleibt deren Zahl im Gleichgewicht.',
        klima: { temperatur: [11, 33, 0.03, 0.07], feuchtigkeit: [15, 95, 0.003], pestizide: 0.15, stoerungen: 0.5 },
    },
];

// staerke: Verlust in Anteilen des Normalbestands, wenn der Partner ganz fehlt (fördert) bzw. sich verdoppelt (bremst).
const foerdert = (von, zu, staerke, grund, ursache, lebenswichtig = false) => ({ von, zu, typ: 'foerdert', staerke, grund, ursache, lebenswichtig });
const bremst = (von, zu, staerke, grund, ursache) => ({ von, zu, typ: 'bremst', staerke, grund, ursache, lebenswichtig: false });

export const VERBINDUNGEN = [
    foerdert('hummel', 'blumen', 0.65, 'Bestäubung am Tag', 'Erdhummeln als Bestäuber fehlen'),
    foerdert('falter', 'blumen', 0.18, 'Bestäubung in der Nacht', 'Nachtfalter als Bestäuber fehlen'),
    foerdert('regenwurm', 'blumen', 0.16, 'lockerer Boden', 'Regenwürmer den Boden nicht mehr genug lockern'),
    foerdert('pilze', 'blumen', 0.12, 'Nährstoffe', 'Pilze zu wenige Nährstoffe freisetzen'),
    bremst('blattlaus', 'blumen', 0.15, 'saugen Pflanzensaft', 'zu viele Blattläuse an ihnen saugen'),

    foerdert('pilze', 'eiche', 0.3, 'Nährstoffe und Wasser', 'Pilze zu wenige Nährstoffe liefern'),
    foerdert('regenwurm', 'eiche', 0.15, 'lockerer Boden', 'Regenwürmer den Boden nicht mehr genug lockern'),
    bremst('falter', 'eiche', 0.12, 'Raupen fressen Blätter', 'zu viele Raupen ihre Blätter fressen'),
    bremst('blattlaus', 'eiche', 0.08, 'saugen Pflanzensaft', 'zu viele Blattläuse an ihnen saugen'),

    foerdert('blumen', 'hummel', 0.95, 'Nektar und Pollen', 'Wiesenblumen als Nahrung fehlen', true),

    foerdert('blumen', 'falter', 0.8, 'Nektar', 'Wiesenblumen als Nektarquelle fehlen'),
    foerdert('eiche', 'falter', 0.3, 'Blätter für die Raupen', 'Eichen als Raupennahrung fehlen'),
    bremst('kohlmeise', 'falter', 0.12, 'fressen Raupen', 'zu viele Kohlmeisen Raupen fressen'),
    bremst('fledermaus', 'falter', 0.12, 'jagen Falter', 'zu viele Zwergfledermäuse Falter jagen'),

    foerdert('blumen', 'blattlaus', 0.4, 'Pflanzensaft', 'Wiesenblumen als Saftquelle fehlen'),
    foerdert('eiche', 'blattlaus', 0.25, 'Pflanzensaft', 'Eichen als Saftquelle fehlen'),
    bremst('marienkaefer', 'blattlaus', 0.45, 'fressen Blattläuse', 'zu viele Marienkäfer sie fressen'),
    bremst('kohlmeise', 'blattlaus', 0.12, 'fressen Blattläuse', 'zu viele Kohlmeisen sie fressen'),

    foerdert('blattlaus', 'marienkaefer', 0.95, 'Beute', 'Blattläuse als Beute fehlen', true),

    foerdert('eiche', 'regenwurm', 0.3, 'Laub', 'Laub von Eichen fehlt'),
    foerdert('blumen', 'regenwurm', 0.25, 'Pflanzenreste', 'Pflanzenreste der Wiesenblumen fehlen'),

    foerdert('eiche', 'pilze', 0.45, 'Holz und Laub', 'Holz und Laub von Eichen fehlen'),
    foerdert('blumen', 'pilze', 0.12, 'Pflanzenreste', 'Pflanzenreste der Wiesenblumen fehlen'),

    foerdert('falter', 'kohlmeise', 0.45, 'Raupen für die Jungen', 'Raupen der Nachtfalter als Futter fehlen'),
    foerdert('blattlaus', 'kohlmeise', 0.12, 'kleine Beute', 'Blattläuse als Futter fehlen'),
    foerdert('eiche', 'kohlmeise', 0.2, 'Bruthöhlen', 'Bruthöhlen in Eichen fehlen'),

    foerdert('falter', 'fledermaus', 0.9, 'Beute', 'Nachtfalter als Beute fehlen', true),
    foerdert('eiche', 'fledermaus', 0.15, 'Quartiere', 'Quartiere in Eichen fehlen'),
];

export const REGLER = {
    temperatur: { name: 'Temperatur', einheit: '°C', min: 5, max: 40, start: 18, hinweis: 'gilt dauerhaft, ohne Winterruhe' },
    feuchtigkeit: { name: 'Feuchtigkeit', einheit: '%', min: 0, max: 100, start: 60 },
    pestizide: { name: 'Pestizide', einheit: '%', min: 0, max: 100, start: 0 },
    stoerungen: { name: 'Störungen', einheit: '%', min: 0, max: 100, start: 0, hinweis: 'häufiges Mähen, Lärm und Licht' },
};

export const REGEN = { aus: 'Aus', auto: 'Automatisch', an: 'An' };

export const EXPERIMENTE = [
    { id: 'hummeln', name: 'Hummeln verschwinden', entfernen: ['hummel'], regler: {} },
    { id: 'pestizide', name: 'Pestizid-Sommer', entfernen: [], regler: { pestizide: 85 } },
    { id: 'duerre', name: 'Dürre', entfernen: [], regler: { temperatur: 34, feuchtigkeit: 12 } },
];

export const ZUSTAENDE = {
    stabil: { name: 'stabil', symbol: '✓' },
    geschwaecht: { name: 'geschwächt', symbol: '▼' },
    gekippt: { name: 'gekippt', symbol: '!' },
    verschwunden: { name: 'verschwunden', symbol: '✕' },
};
export const RANG = Object.keys(ZUSTAENDE);
