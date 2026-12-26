import { ARTEN, EXPERIMENTE, RANG, REGEN, REGLER, VERBINDUNGEN, ZUSTAENDE } from './arten.js';
import { regenstaerke, trockne, wassermangel } from './regen.js';

const SCHRITT = 0.25; // Wochen
const GENUG = 0.8; // Ab diesem Bestand versorgt ein Partner die anderen vollständig.
const VERLAUF_WOCHEN = 120;
const LOG_MAX = 80;

export const artVon = Object.fromEntries(ARTEN.map((art) => [art.id, art]));

// Nur für die Darstellung: 0 = saftige Wiese, 1 = karg. Gras ist keine eigene Art und wirkt nicht zurück.
export function kargheit({ bestand, regler })
{
    const fehlt = (id) => Math.max(0, 1 - bestand[id]);
    const kalt = Math.max(0, 10 - regler.temperatur) / 5;
    return Math.min(1, fehlt('blumen') * 0.45 + (fehlt('regenwurm') + fehlt('pilze')) * 0.45 + kalt * 0.25);
}

function startwerte()
{
    return {
        woche: 0,
        rest: 0,
        bestand: Object.fromEntries(ARTEN.map(({ id }) => [id, 1])),
        zustand: Object.fromEntries(ARTEN.map(({ id }) => [id, 'stabil'])),
        regler: Object.fromEntries(Object.entries(REGLER).map(([id, r]) => [id, r.start])),
        gemeldet: Object.fromEntries(Object.entries(REGLER).map(([id, r]) => [id, r.start])),
        verlauf: Object.fromEntries(ARTEN.map(({ id }) => [id, [1]])),
        beiAbstieg: {},
        regenModus: 'auto',
        regenZeit: 0,
        regen: 0,
        durst: 0,
        log: [],
    };
}

function zustandFuer(bestand, vorher)
{
    if (bestand === 0) return 'verschwunden';
    if (bestand < 0.25 || (vorher === 'gekippt' && bestand < 0.35)) return 'gekippt';
    return bestand < 0.6 ? 'geschwaecht' : 'stabil';
}

export class Modell
{
    constructor()
    {
        this.naechsteId = 1;
        this.zuruecksetzen();
    }

    zuruecksetzen()
    {
        Object.assign(this, startwerte());
    }

    // Alle Beiträge zum Zielbestand einer Art; negativ belastet, positiv hilft.
    einfluesse(id)
    {
        const liste = VERBINDUNGEN.filter((v) => v.zu === id).map((v) => {
            const b = this.bestand[v.von];
            const wirkung = v.typ === 'bremst' ? 1 - b : b > 1 ? (b - 1) / 2 : Math.min(0, b / GENUG - 1);
            return { schluessel: v.von, von: v.von, wert: wirkung * v.staerke, ursache: v.ursache, verbindung: v };
        });
        const { klima } = artVon[id];
        const mangel = wassermangel(this.regen, this.durst);
        const nass = Math.max(this.regler.feuchtigkeit * (1 - mangel), 60 * this.regen);
        for (const [regler, zuTief, zuHoch] of [['temperatur', 'es zu kalt ist', 'es zu heiß ist'], ['feuchtigkeit', 'es zu trocken ist', 'es zu nass ist']])
        {
            const [unten, oben, zuviel, zuwenig = zuviel] = klima[regler];
            const wert = regler === 'feuchtigkeit' ? nass : this.regler[regler];
            const verlust = Math.max((unten - wert) * zuwenig, (wert - oben) * zuviel, 0);
            liste.push({ schluessel: regler, wert: -verlust, ursache: wert < unten ? zuTief : zuHoch });
        }
        // Ganz ohne Wasser verdurstet auf Dauer jede Art, auch wenn sie Trockenheit sonst gut verträgt.
        const trocken = liste.at(-1);
        if (mangel > 0) Object.assign(trocken, { wert: trocken.wert - mangel * 0.85, ursache: 'es zu lange nicht geregnet hat' });
        liste.push({ schluessel: 'pestizide', wert: -this.regler.pestizide / 100 * klima.pestizide, ursache: 'die Belastung durch Pestizide zu hoch ist' });
        liste.push({ schluessel: 'stoerungen', wert: -this.regler.stoerungen / 100 * klima.stoerungen, ursache: 'Mähen, Lärm und Licht zu stark stören' });
        return liste;
    }

    staerksteBelastung(id)
    {
        return this.einfluesse(id).reduce((a, b) => (b.wert < a.wert ? b : a));
    }

    // Schauer laufen in echten Sekunden, damit sie bei 12-fachem Tempo nicht flackern.
    wettern(sekunden, tempo = 1)
    {
        this.regenZeit += sekunden;
        const { regenModus: modus, regler } = this;
        this.regen = modus === 'auto' ? regenstaerke(this.regenZeit, regler.feuchtigkeit) : Number(modus === 'an');
        this.durst = trockne(this.durst, this.regen, sekunden * (modus === 'aus' ? Math.max(2, tempo) : 1));
    }

    setzeRegen(modus)
    {
        if (modus === this.regenModus) return;
        this.regenModus = modus;
        this.melde({ eingriff: true, text: `Regen: ${REGEN[modus]}` });
    }

    vor(wochen)
    {
        this.rest += wochen;
        while (this.rest >= SCHRITT)
        {
            this.rest -= SCHRITT;
            this.schritt();
        }
    }

    schritt()
    {
        const neu = {};
        for (const { id, tempo } of ARTEN)
        {
            const b = this.bestand[id];
            if (b === 0) { neu[id] = 0; continue; }
            const ziel = Math.min(2, Math.max(0, 1 + this.einfluesse(id).reduce((s, e) => s + e.wert, 0)));
            const wert = b + (ziel - b) * (1 - Math.exp(-tempo * SCHRITT));
            neu[id] = wert < 0.02 ? 0 : wert;
        }
        this.bestand = neu;
        this.woche += SCHRITT;
        for (const { id } of ARTEN) this.pruefeZustand(id);
        if (Number.isInteger(this.woche))
        {
            for (const { id } of ARTEN)
            {
                this.verlauf[id].push(this.bestand[id]);
                if (this.verlauf[id].length > VERLAUF_WOCHEN) this.verlauf[id].shift();
            }
        }
    }

    pruefeZustand(id)
    {
        const vorher = this.zustand[id];
        const jetzt = zustandFuer(this.bestand[id], vorher);
        if (jetzt === vorher) return;
        this.zustand[id] = jetzt;
        const { name } = artVon[id];
        const schlechter = RANG.indexOf(jetzt) > RANG.indexOf(vorher);
        if (schlechter)
        {
            const belastung = this.staerksteBelastung(id);
            this.beiAbstieg[id] = this.einfluesse(id);
            // Nach „Stärken“ kann ein Bestand auch ohne Belastung auf seinen Normalwert zurückfallen.
            const grund = belastung.wert < 0 ? `, weil ${belastung.ursache}` : '';
            this.melde({ art: id, zustand: jetzt, schlechter, ursacheArt: belastung.von, text: `${name} sind ${ZUSTAENDE[jetzt].name}${grund}.` });
            return;
        }
        const damals = Object.fromEntries((this.beiAbstieg[id] ?? []).map((e) => [e.schluessel, e.wert]));
        const hilfe = this.einfluesse(id)
            .map((e) => ({ ...e, plus: e.wert - (damals[e.schluessel] ?? e.wert) }))
            .reduce((a, b) => (b.plus > a.plus ? b : a));
        const dank = hilfe.plus < 0.02 ? ''
            : hilfe.von ? `, vor allem durch ${hilfe.verbindung.typ === 'bremst' ? 'weniger' : 'mehr'} ${artVon[hilfe.von].name}`
                : `, vor allem durch bessere Werte bei ${REGLER[hilfe.schluessel].name}`;
        this.melde({ art: id, zustand: jetzt, schlechter, text: `${name} erholen sich (${ZUSTAENDE[jetzt].name})${dank}.` });
    }

    melde(eintrag)
    {
        this.log.unshift({ id: this.naechsteId++, woche: Math.floor(this.woche), ...eintrag });
        this.log.length = Math.min(this.log.length, LOG_MAX);
    }

    entfernen(id)
    {
        if (this.bestand[id] === 0) return;
        this.bestand[id] = 0;
        this.zustand[id] = 'verschwunden';
        this.beiAbstieg[id] = this.einfluesse(id);
        this.melde({ art: id, zustand: 'verschwunden', schlechter: true, eingriff: true, text: `Du hast ${artVon[id].name} entfernt.` });
    }

    staerken(id)
    {
        if (this.bestand[id] === 0) return;
        this.bestand[id] = Math.min(2, this.bestand[id] + 0.3);
        this.melde({ art: id, eingriff: true, text: `Du hast ${artVon[id].name} gestärkt.` });
        this.pruefeZustand(id);
    }

    wiederansiedeln(id)
    {
        if (this.bestand[id] !== 0) return;
        this.bestand[id] = 0.3;
        this.zustand[id] = 'geschwaecht';
        this.melde({ art: id, zustand: 'geschwaecht', eingriff: true, text: `Du hast ${artVon[id].name} wiederangesiedelt.` });
    }

    setzeRegler(id, wert, melden = false)
    {
        this.regler[id] = wert;
        const { name, einheit, min, max } = REGLER[id];
        if (!melden || Math.abs(wert - this.gemeldet[id]) < (max - min) / 10) return;
        this.melde({ eingriff: true, text: `${name}: ${this.gemeldet[id]} → ${wert} ${einheit}` });
        this.gemeldet[id] = wert;
    }

    starteExperiment(id)
    {
        const experiment = EXPERIMENTE.find((e) => e.id === id);
        this.zuruecksetzen();
        this.melde({ eingriff: true, text: `Experiment „${experiment.name}“ gestartet.` });
        for (const [regler, wert] of Object.entries(experiment.regler)) this.setzeRegler(regler, wert, true);
        for (const art of experiment.entfernen) this.entfernen(art);
    }
}
