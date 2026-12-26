import { T } from './sprache.js';

// Klima: [untere Grenze, obere Grenze, Verlust je Einheit darüber, Verlust je Einheit darunter (sonst gleich)]. Pestizide/Störungen: Verlust bei 100 %.
// tempo: Anteil, um den sich der Bestand pro Woche seinem Zielwert nähert.
export const ARTEN = [
    { id: 'blumen', tempo: 0.16, klima: { temperatur: [10, 27, 0.03, 0.06], feuchtigkeit: [35, 85, 0.032], pestizide: 0.1, stoerungen: 0.55 } },
    { id: 'eiche', tempo: 0.012, klima: { temperatur: [12, 30, 0.02, 0.045], feuchtigkeit: [30, 90, 0.008], pestizide: 0.05, stoerungen: 0.1 } },
    { id: 'hummel', tempo: 0.28, klima: { temperatur: [10, 28, 0.03, 0.08], feuchtigkeit: [20, 95, 0.005], pestizide: 0.9, stoerungen: 0.2 } },
    { id: 'falter', tempo: 0.24, klima: { temperatur: [12, 30, 0.03, 0.09], feuchtigkeit: [20, 90, 0.006], pestizide: 0.8, stoerungen: 0.35 } },
    { id: 'blattlaus', tempo: 0.35, klima: { temperatur: [10, 29, 0.03, 0.08], feuchtigkeit: [25, 90, 0.005], pestizide: 0.6, stoerungen: 0.05 } },
    { id: 'marienkaefer', tempo: 0.22, klima: { temperatur: [12, 31, 0.03, 0.08], feuchtigkeit: [20, 95, 0.005], pestizide: 0.7, stoerungen: 0.15 } },
    { id: 'regenwurm', tempo: 0.1, klima: { temperatur: [7, 25, 0.03, 0.05], feuchtigkeit: [40, 90, 0.02], pestizide: 0.35, stoerungen: 0.15 } },
    { id: 'pilze', tempo: 0.1, klima: { temperatur: [7, 27, 0.02, 0.05], feuchtigkeit: [40, 100, 0.018], pestizide: 0.3, stoerungen: 0.1 } },
    { id: 'kohlmeise', tempo: 0.12, klima: { temperatur: [5, 33, 0.02, 0.02], feuchtigkeit: [15, 100, 0.003], pestizide: 0.15, stoerungen: 0.4 } },
    { id: 'fledermaus', tempo: 0.12, klima: { temperatur: [11, 33, 0.03, 0.07], feuchtigkeit: [15, 95, 0.003], pestizide: 0.15, stoerungen: 0.5 } },
].map((art) => ({ ...art, ...T.arten[art.id] }));

// staerke: Verlust in Anteilen des Normalbestands, wenn der Partner ganz fehlt (fördert) bzw. sich verdoppelt (bremst).
const foerdert = (von, zu, staerke, lebenswichtig = false) => ({ von, zu, typ: 'foerdert', staerke, lebenswichtig, ...T.verbindungen[`${von}>${zu}`] });
const bremst = (von, zu, staerke) => ({ von, zu, typ: 'bremst', staerke, lebenswichtig: false, ...T.verbindungen[`${von}>${zu}`] });

export const VERBINDUNGEN = [
    foerdert('hummel', 'blumen', 0.65),
    foerdert('falter', 'blumen', 0.18),
    foerdert('regenwurm', 'blumen', 0.16),
    foerdert('pilze', 'blumen', 0.12),
    bremst('blattlaus', 'blumen', 0.15),

    foerdert('pilze', 'eiche', 0.3),
    foerdert('regenwurm', 'eiche', 0.15),
    bremst('falter', 'eiche', 0.12),
    bremst('blattlaus', 'eiche', 0.08),

    foerdert('blumen', 'hummel', 0.95, true),

    foerdert('blumen', 'falter', 0.8),
    foerdert('eiche', 'falter', 0.3),
    bremst('kohlmeise', 'falter', 0.12),
    bremst('fledermaus', 'falter', 0.12),

    foerdert('blumen', 'blattlaus', 0.4),
    foerdert('eiche', 'blattlaus', 0.25),
    bremst('marienkaefer', 'blattlaus', 0.45),
    bremst('kohlmeise', 'blattlaus', 0.12),

    foerdert('blattlaus', 'marienkaefer', 0.95, true),

    foerdert('eiche', 'regenwurm', 0.3),
    foerdert('blumen', 'regenwurm', 0.25),

    foerdert('eiche', 'pilze', 0.45),
    foerdert('blumen', 'pilze', 0.12),

    foerdert('falter', 'kohlmeise', 0.45),
    foerdert('blattlaus', 'kohlmeise', 0.12),
    foerdert('eiche', 'kohlmeise', 0.2),

    foerdert('falter', 'fledermaus', 0.9, true),
    foerdert('eiche', 'fledermaus', 0.15),
];

export const REGLER = {
    temperatur: { einheit: '°C', min: 5, max: 40, start: 18, ...T.regler.temperatur },
    feuchtigkeit: { einheit: '%', min: 0, max: 100, start: 60, ...T.regler.feuchtigkeit },
    pestizide: { einheit: '%', min: 0, max: 100, start: 0, ...T.regler.pestizide },
    stoerungen: { einheit: '%', min: 0, max: 100, start: 0, ...T.regler.stoerungen },
};

export const REGEN = T.regen;

export const EXPERIMENTE = [
    { id: 'hummeln', name: T.experimente.hummeln, entfernen: ['hummel'], regler: {} },
    { id: 'pestizide', name: T.experimente.pestizide, entfernen: [], regler: { pestizide: 85 } },
    { id: 'duerre', name: T.experimente.duerre, entfernen: [], regler: { temperatur: 34, feuchtigkeit: 12 } },
];

export const ZUSTAENDE = {
    stabil: { name: T.zustaende.stabil, symbol: '✓' },
    geschwaecht: { name: T.zustaende.geschwaecht, symbol: '▼' },
    gekippt: { name: T.zustaende.gekippt, symbol: '!' },
    verschwunden: { name: T.zustaende.verschwunden, symbol: '✕' },
};
export const RANG = Object.keys(ZUSTAENDE);
