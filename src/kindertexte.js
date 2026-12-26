import { VERBINDUNGEN } from './arten.js';
import { T } from './sprache.js';

// saetze: Wie viele Sätze eines Textes gezeigt werden. Der erste Satz muss deshalb für sich allein stehen können.
export const STUFEN = {
    klein: { name: T.stufen.klein, saetze: 1, antworten: 2, paare: 3 },
    mittel: { name: T.stufen.mittel, saetze: 2, antworten: 3, paare: 5 },
    gross: { name: T.stufen.gross, saetze: 3, antworten: 4, paare: 8 },
};
export const fuerStufe = (stufe, saetze) => saetze.slice(0, STUFEN[stufe].saetze).join(' ');

export const KINDERART = Object.fromEntries(Object.entries(T.arten).map(([id, { kind, ich }]) => [id, { name: kind, ich }]));

// klage: was die belastete Art sagt. hilft: Erklärung der fördernden Verbindung.
export const KINDERVERBINDUNG = T.verbindungen;

export const klageUeber = (id, belastung) => (belastung.von ? KINDERVERBINDUNG[`${belastung.von}>${id}`] : T.umwelt[belastung.umwelt]).klage;

export function befinden(modell, id)
{
    if (modell.bestand[id] === 0) return T.kinder.keineMehr(id);
    const belastung = modell.staerksteBelastung(id);
    const stabil = modell.zustand[id] === 'stabil';
    if (belastung.wert > -0.1) return stabil ? T.kinder.gut : T.kinder.erhole;
    const klage = klageUeber(id, belastung);
    return stabil ? T.kinder.nochGut(klage) : klage;
}

// Alles, was zwei Arten füreinander tun, egal in welcher Reihenfolge sie genannt werden.
export const hilfeZwischen = (a, b) => VERBINDUNGEN
    .filter((v) => v.typ === 'foerdert' && ((v.von === a && v.zu === b) || (v.von === b && v.zu === a)))
    .map((v) => `${v.von}>${v.zu}`);

// besuch: ein Satz je erreichtem Ziel. lernen: Satzliste für das Ende.
export const FLUEGE = {
    hummel: { ziel: 'blumen', ...T.fluege.hummel },
    marienkaefer: { ziel: 'blattlaus', ...T.fluege.marienkaefer },
    falter: { ziel: 'blumen', nacht: true, ...T.fluege.falter },
    eichhoernchen: T.fluege.eichhoernchen,
};
