import { STUFEN } from './kindertexte.js';
import { T } from './sprache.js';

export const SPRITZEN = 85;

export const HILFEN = {
    zurueck: { symbol: 'zurueck', tu: (m) => { for (const id in m.bestand) m.wiederansiedeln(id); } },
    regen: { name: T.hilfen.regen, symbol: 'regen', tu: (m) => m.setzeRegen('an') },
    sauber: { name: T.hilfen.sauber, symbol: 'sauber', tu: (m) => m.setzeRegler('pestizide', 0) },
    warm: { name: T.hilfen.warm, symbol: 'sonne' },
    spritzen: { name: T.hilfen.spritzen, symbol: 'spritze' },
};

const geschwaecht = (id) => (m) => m.zustand[id] !== 'stabil';
const ohne = (id) => (m) => m.entfernen(id);

// antworten: die richtige zuerst. rettung: nötige Hilfen in dieser Reihenfolge, falsch: weitere Knöpfe zur Auswahl.
// Texte sind Satzlisten, je Altersstufe werden ein bis drei Sätze gezeigt.
export const AUFTRAEGE = [
    {
        id: 'hummeln', art: 'hummel', stufen: ['klein', 'mittel', 'gross'],
        start: ohne('hummel'), antworten: ['blumen', 'regenwurm', 'marienkaefer', 'pilze'], treffer: geschwaecht('blumen'),
        verbindung: 'hummel>blumen', rettung: ['zurueck'], falsch: ['warm', 'spritzen', 'regen'],
    },
    {
        id: 'blattlaeuse', art: 'blattlaus', stufen: ['klein', 'mittel', 'gross'],
        start: ohne('blattlaus'), antworten: ['marienkaefer', 'hummel', 'fledermaus', 'eiche'], treffer: geschwaecht('marienkaefer'),
        verbindung: 'blattlaus>marienkaefer', rettung: ['zurueck'], falsch: ['regen', 'warm', 'spritzen'],
    },
    {
        id: 'regen', art: 'regen', stufen: ['klein', 'mittel', 'gross'],
        start: (m) => { m.setzeRegen('aus'); m.durst = 0.95; }, treffer: geschwaecht('blumen'),
        rettung: ['regen'], falsch: ['warm', 'spritzen'],
    },
    {
        id: 'falter', art: 'falter', stufen: ['mittel', 'gross'],
        start: ohne('falter'), antworten: ['fledermaus', 'marienkaefer', 'regenwurm', 'kohlmeise'], treffer: geschwaecht('fledermaus'),
        verbindung: 'falter>fledermaus', rettung: ['zurueck'], falsch: ['regen', 'warm', 'spritzen'],
    },
    {
        id: 'marienkaefer', art: 'marienkaefer', stufen: ['mittel', 'gross'],
        start: ohne('marienkaefer'), antworten: ['blattlaus', 'falter', 'regenwurm', 'hummel'], treffer: (m) => m.bestand.blattlaus > 1.3,
        verbindung: 'marienkaefer>blattlaus', rettung: ['zurueck'], falsch: ['regen', 'warm'],
    },
    {
        id: 'spritzmittel', art: 'spritze', stufen: ['gross'],
        start: (m) => m.setzeRegler('pestizide', SPRITZEN), antworten: ['hummel', 'kohlmeise', 'eiche', 'pilze'], treffer: geschwaecht('hummel'),
        danach: (m) => m.bestand.hummel === 0,
        rettung: ['sauber', 'zurueck'], falsch: ['warm', 'regen'],
    },
].map((a) => ({ ...a, ...T.auftraege[a.id] }));

export const auftraegeFuer = (stufe) => AUFTRAEGE.filter((a) => a.stufen.includes(stufe));

function mische(liste)
{
    return liste.map((wert) => [Math.random(), wert]).sort(([a], [b]) => a - b).map(([, wert]) => wert);
}

const TEMPO = { zuschauen: 1, folgen: 4, erholen: 2 };

// Ablauf: raten → zuschauen → aufloesung (→ folgen → folge) → retten → erholen → geschafft. Ohne Ratefrage beginnt er mit zuschauen.
export class Auftrag
{
    constructor(modell, id, stufe)
    {
        this.modell = modell;
        this.vorlage = AUFTRAEGE.find((a) => a.id === id);
        this.antworten = mische((this.vorlage.antworten ?? []).slice(0, STUFEN[stufe].antworten));
        this.hilfen = mische([...this.vorlage.rettung, ...this.vorlage.falsch.slice(0, STUFEN[stufe].antworten - 1)]);
        this.offen = [...this.vorlage.rettung];
        this.antwort = null;
        this.tipp = false;
        this.phase = this.antworten.length ? 'raten' : 'zuschauen';
        modell.zuruecksetzen();
        this.vorlage.start(modell);
        this.zurueck = T.kinder.holeZurueck(Object.keys(modell.bestand).filter((a) => modell.bestand[a] === 0));
    }

    // 0 hält das Modell an, solange gelesen und gewählt wird.
    get tempo()
    {
        return TEMPO[this.phase] ?? 0;
    }

    get richtig()
    {
        return this.antwort === this.vorlage.antworten?.[0];
    }

    rate(id)
    {
        if (this.phase !== 'raten' || !this.antworten.includes(id)) return;
        this.antwort = id;
        this.phase = 'zuschauen';
    }

    weiter()
    {
        if (this.phase === 'aufloesung') this.phase = this.vorlage.danach ? 'folgen' : 'retten';
        else if (this.phase === 'folge') this.phase = 'retten';
    }

    hilf(id)
    {
        if (this.phase !== 'retten') return;
        this.tipp = id !== this.offen[0];
        if (this.tipp) return;
        HILFEN[id].tu(this.modell);
        this.offen.shift();
        this.hilfen = this.hilfen.filter((h) => h !== id);
        if (!this.offen.length) this.phase = 'erholen';
    }

    // Nach jedem Modellschritt aufrufen. Rückgabe: Hat eine neue Phase begonnen?
    pruefe()
    {
        const { modell, vorlage, phase } = this;
        if (phase === 'zuschauen' && vorlage.treffer(modell)) this.phase = vorlage.antworten ? 'aufloesung' : 'retten';
        else if (phase === 'folgen' && vorlage.danach(modell)) this.phase = 'folge';
        else if (phase === 'erholen' && Object.values(modell.zustand).every((z) => z === 'stabil') && Object.values(modell.bestand).every((b) => b < 1.3)) this.phase = 'geschafft';
        return this.phase !== phase;
    }
}
