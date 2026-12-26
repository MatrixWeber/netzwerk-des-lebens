import { KINDERART, STUFEN } from './kindertexte.js';

export const SPRITZEN = 85;

export const HILFEN = {
    zurueck: { symbol: 'zurueck', tu: (m) => { for (const id in m.bestand) m.wiederansiedeln(id); } },
    regen: { name: 'Regen machen', symbol: 'regen', tu: (m) => m.setzeRegen('an') },
    sauber: { name: 'Spritzmittel abstellen', symbol: 'sauber', tu: (m) => m.setzeRegler('pestizide', 0) },
    warm: { name: 'Wärmer machen', symbol: 'sonne' },
    spritzen: { name: 'Spritzmittel streuen', symbol: 'spritze' },
};

const geschwaecht = (id) => (m) => m.zustand[id] !== 'stabil';
const ohne = (id) => (m) => m.entfernen(id);

// antworten: die richtige zuerst. rettung: nötige Hilfen in dieser Reihenfolge, falsch: weitere Knöpfe zur Auswahl.
// Texte sind Satzlisten, je Altersstufe werden ein bis drei Sätze gezeigt.
export const AUFTRAEGE = [
    {
        id: 'hummeln', art: 'hummel', titel: 'Die Hummeln sind weg', stufen: ['klein', 'mittel', 'gross'],
        start: ohne('hummel'), antworten: ['blumen', 'regenwurm', 'marienkaefer', 'pilze'], treffer: geschwaecht('blumen'),
        frage: ['Wer vermisst die Hummeln zuerst?', 'Überleg mal: Wen besuchen Hummeln jeden Tag?'],
        loesung: ['Die Blumen vermissen die Hummeln.', 'Ohne Hummeln kommt zu wenig Pollen von Blume zu Blume.', 'Dann bilden die Blumen kaum Samen, und es wachsen weniger nach.'],
        verbindung: 'hummel>blumen', rettung: ['zurueck'], falsch: ['warm', 'spritzen', 'regen'], tipp: 'Schau genau: Wer fehlt auf der Wiese?',
        geschafft: ['Die Hummeln sind zurück, und die Blumen blühen wieder.', 'Beide brauchen einander: Hummeln bekommen Futter, Blumen bekommen Pollen.'],
    },
    {
        id: 'blattlaeuse', art: 'blattlaus', titel: 'Die Blattläuse sind weg', stufen: ['klein', 'mittel', 'gross'],
        start: ohne('blattlaus'), antworten: ['marienkaefer', 'hummel', 'fledermaus', 'eiche'], treffer: geschwaecht('marienkaefer'),
        frage: ['Wer bekommt jetzt Hunger?', 'Überleg mal: Wer frisst am liebsten Blattläuse?'],
        loesung: ['Die Marienkäfer haben Hunger.', 'Blattläuse sind ihr wichtigstes Futter.', 'Auch Tiere, die uns lästig sind, werden also gebraucht.'],
        verbindung: 'blattlaus>marienkaefer', rettung: ['zurueck'], falsch: ['regen', 'warm', 'spritzen'], tipp: 'Was fressen Marienkäfer?',
        geschafft: ['Die Marienkäfer sind wieder satt.', 'Ein paar Blattläuse gehören zu jeder gesunden Wiese.'],
    },
    {
        id: 'regen', art: 'regen', titel: 'Der Regen bleibt aus', stufen: ['klein', 'mittel', 'gross'],
        start: (m) => { m.setzeRegen('aus'); m.durst = 0.95; }, treffer: geschwaecht('blumen'),
        zuschauen: ['Schau mal, was mit der Wiese passiert.', 'Es hat lange nicht geregnet.'],
        frage: ['Alle haben Durst. Was braucht die Wiese?'],
        rettung: ['regen'], falsch: ['warm', 'spritzen'], tipp: 'Was trinken Pflanzen?',
        geschafft: ['Der Regen macht die Wiese wieder grün.', 'Pflanzen trinken mit den Wurzeln, und Tiere brauchen die Pflanzen.', 'Darum trifft eine lange Trockenheit am Ende alle.'],
    },
    {
        id: 'falter', art: 'falter', titel: 'Die Nachtfalter sind weg', stufen: ['mittel', 'gross'],
        start: ohne('falter'), antworten: ['fledermaus', 'marienkaefer', 'regenwurm', 'kohlmeise'], treffer: geschwaecht('fledermaus'),
        frage: ['Wer bekommt zuerst Hunger?', 'Überleg mal: Wer jagt in der Nacht?'],
        loesung: ['Die Fledermäuse haben Hunger.', 'Sie fressen vor allem Falter und andere Insekten, die nachts fliegen.', 'Auch den Meisen fehlen bald Raupen, sie finden aber leichter anderes Futter.'],
        verbindung: 'falter>fledermaus', rettung: ['zurueck'], falsch: ['regen', 'warm', 'spritzen'], tipp: 'Was fressen Fledermäuse?',
        geschafft: ['Die Fledermäuse jagen wieder.', 'Nachtfalter mögen dunkle Nächte und viele Blumen.'],
    },
    {
        id: 'marienkaefer', art: 'marienkaefer', titel: 'Die Marienkäfer sind weg', stufen: ['mittel', 'gross'],
        start: ohne('marienkaefer'), antworten: ['blattlaus', 'falter', 'regenwurm', 'hummel'], treffer: (m) => m.bestand.blattlaus > 1.3,
        frage: ['Von wem gibt es jetzt immer mehr?', 'Überleg mal: Wen haben die Marienkäfer gefressen?'],
        loesung: ['Es gibt immer mehr Blattläuse.', 'Niemand frisst sie mehr so eifrig wie die Marienkäfer.', 'Viele Blattläuse trinken viel Pflanzensaft, das schwächt die Blumen.'],
        verbindung: 'marienkaefer>blattlaus', rettung: ['zurueck'], falsch: ['regen', 'warm'], tipp: 'Wer hat die Blattläuse bisher gefressen?',
        geschafft: ['Die Marienkäfer passen wieder auf die Blumen auf.', 'So bleibt die Zahl der Blattläuse im Gleichgewicht.'],
    },
    {
        id: 'spritzmittel', art: 'spritze', titel: 'Spritzmittel auf der Wiese', stufen: ['gross'],
        start: (m) => m.setzeRegler('pestizide', SPRITZEN), antworten: ['hummel', 'kohlmeise', 'eiche', 'pilze'], treffer: geschwaecht('hummel'),
        frage: ['Wen trifft das Spritzmittel zuerst?', 'Es soll Schädlinge töten.', 'Aber es unterscheidet nicht gut zwischen den Tieren.'],
        loesung: ['Die Hummeln trifft es zuerst.', 'Das Mittel schadet vielen Insekten, auch den nützlichen.', 'Schau weiter zu, was danach passiert.'],
        danach: (m) => m.bestand.hummel === 0,
        folge: ['Jetzt sind die Hummeln weg.', 'Dadurch gibt es weniger Blumen und weniger Falter, und die Fledermäuse hungern.', 'So eine Folge nennt man Kettenreaktion.'],
        rettung: ['sauber', 'zurueck'], falsch: ['warm', 'regen'], tipp: 'Sorge zuerst für eine saubere Wiese. Hol danach zurück, wer fehlt.',
        geschafft: ['Die Wiese ist wieder sauber und voller Leben.', 'Abstellen allein genügte nicht: Wer ganz verschwunden ist, kommt hier nicht von selbst zurück.'],
    },
];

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
        this.zurueck = `${Object.keys(KINDERART).filter((a) => modell.bestand[a] === 0).map((a) => KINDERART[a].name).join(' und ') || 'Tiere'} zurückholen`;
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
