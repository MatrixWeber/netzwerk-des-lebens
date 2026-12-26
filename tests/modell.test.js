import { describe, expect, it } from 'vitest';
import { ARTEN, REGLER, VERBINDUNGEN } from '../src/arten.js';
import { kargheit, Modell } from '../src/modell.js';
import { T } from '../src/sprache.js';

const ids = ARTEN.map(({ id }) => id);

function nach(wochen, vorbereiten = () => {})
{
    const m = new Modell();
    vorbereiten(m);
    m.vor(wochen);
    return m;
}

function meldung(m, art, zustand)
{
    return m.log.find((e) => e.art === art && e.zustand === zustand);
}

describe('Gleichgewicht', () => {
    it('bleibt ohne Eingriff 520 Wochen zwischen 80 % und 120 %', () => {
        const m = new Modell();
        for (let woche = 0; woche < 520; woche++)
        {
            m.vor(1);
            for (const id of ids) expect(m.bestand[id], id).toSatisfy((b) => b >= 0.8 && b <= 1.2);
        }
        expect(m.log).toEqual([]);
    });

    it.each(Object.entries(REGLER).flatMap(([id, r]) => [[id, -0.1 * (r.max - r.min)], [id, 0.1 * (r.max - r.min)]]))(
        'kippt nicht bei kleiner Änderung von %s um %d', (id, delta) => {
            const { min, max, start } = REGLER[id];
            const m = nach(520, (x) => x.setzeRegler(id, Math.min(max, Math.max(min, start + delta))));
            for (const art of ids) expect(m.zustand[art], art).toBe('stabil');
        });

    it('findet nach einem halbierten Bestand aller Arten zurück', () => {
        const m = nach(600, (x) => { for (const id of ids) x.bestand[id] = 0.5; });
        for (const id of ids) expect(m.bestand[id], id).toBeCloseTo(1, 1);
    });
});

describe('Folgen', () => {
    it.each(ids)('ein Verlust von %s kippt nur Arten mit lebenswichtiger Verbindung', (weg) => {
        const m = nach(520, (x) => x.entfernen(weg));
        const erwartet = VERBINDUNGEN.filter((v) => v.lebenswichtig && v.von === weg).map((v) => v.zu);
        const gekippt = ids.filter((id) => id !== weg && ['gekippt', 'verschwunden'].includes(m.zustand[id]));
        expect(gekippt.sort()).toEqual(erwartet.sort());
    });

    it('Hummeln verschwinden: Blumen und danach Nachtfalter leiden', () => {
        const m = nach(100, (x) => x.starteExperiment('hummeln'));
        const blumen = meldung(m, 'blumen', 'geschwaecht');
        const falter = meldung(m, 'falter', 'geschwaecht');
        expect(blumen.ursacheArt).toBe('hummel');
        expect(falter.ursacheArt).toBe('blumen');
        expect(falter.woche).toBeGreaterThan(blumen.woche);
    });

    it('Pestizid-Sommer: Insekten leiden direkt, Fledermäuse über ihre Beute', () => {
        const m = nach(100, (x) => x.starteExperiment('pestizide'));
        expect(meldung(m, 'hummel', 'gekippt').text).toContain(T.umwelt.pestizide.ursache);
        expect(meldung(m, 'fledermaus', 'gekippt').ursacheArt).toBe('falter');
    });

    it('Dürre: Boden und Blumen leiden direkt, Hummeln über die Blumen', () => {
        const m = nach(100, (x) => x.starteExperiment('duerre'));
        expect(meldung(m, 'regenwurm', 'gekippt').text).toContain(T.umwelt.trocken.ursache);
        expect(meldung(m, 'blumen', 'gekippt').text).toContain(T.umwelt.trocken.ursache);
        expect(meldung(m, 'blumen', 'verschwunden').text).toContain(T.umwelt.trocken.ursache);
        expect(meldung(m, 'hummel', 'gekippt').ursacheArt).toBe('blumen');
    });

    it('Kälte: ab 12 °C folgenlos, bei 8 °C belastend, bei 5 °C bricht das Netz zusammen', () => {
        const bei = (grad) => nach(520, (x) => x.setzeRegler('temperatur', grad));
        const [mild, kuehl, kalt] = [12, 8, 5].map(bei);
        for (const id of ids) expect(mild.bestand[id], id).toBeCloseTo(1, 2);
        for (const id of ['falter', 'marienkaefer', 'fledermaus']) expect(kuehl.bestand[id], id).toBeLessThan(0.8);
        for (const id of ids) expect(['gekippt', 'verschwunden'], id).not.toContain(kuehl.zustand[id]);
        for (const id of ['blumen', 'hummel', 'falter', 'fledermaus']) expect(kalt.zustand[id], id).toBe('verschwunden');
        expect(kalt.zustand.marienkaefer).toBe('gekippt');
        expect(kalt.log.some((e) => e.art === 'falter' && e.text.includes(T.umwelt.kalt.ursache))).toBe(true);
    });

    it.each([[10, false], [8, false], [5, false], [10, true], [8, true], [5, true]])('Eichen wachsen bei %d °C nicht über den Normalbestand hinaus (ohne Hummeln: %s)', (grad, ohneHummeln) => {
        const m = nach(1000, (x) => { if (ohneHummeln) x.entfernen('hummel'); x.setzeRegler('temperatur', grad); });
        expect(m.bestand.eiche).toBeLessThanOrEqual(1);
    });
});

describe('Regen', () => {
    const mitWetter = (m, sekunden, tempo) => {
        for (let s = 0; s < sekunden; s += 0.1) { m.wettern(0.1, tempo); m.vor(0.1 * tempo); }
        return m;
    };

    it.each([40, 60, 80].flatMap((f) => [[f, 1], [f, 12]]))('hält das Netz bei %d %% Feuchtigkeit und %d-fachem Tempo stabil', (feuchtigkeit, tempo) => {
        const m = new Modell();
        m.setzeRegler('feuchtigkeit', feuchtigkeit);
        expect(mitWetter(m, 400, tempo).log).toEqual([]);
    });

    it('lässt ohne Regen alle Arten nach und nach sterben und nennt den Grund', () => {
        const m = new Modell();
        m.setzeRegen('aus');
        mitWetter(m, 300, 4);
        for (const id of ids) expect(m.zustand[id], id).toBe('verschwunden');
        expect(meldung(m, 'blumen', 'geschwaecht').text).toContain(T.umwelt.duerre.ursache);
        expect(m.log.find((e) => e.zustand === 'verschwunden').art).toBe('eiche');
    });

    it('rettet geschwächte Arten, wenn man ihn rechtzeitig einschaltet, auch in der Dürre', () => {
        const m = new Modell();
        m.setzeRegen('aus');
        while (m.zustand.blumen === 'stabil') mitWetter(m, 1, 1);
        m.setzeRegen('an');
        mitWetter(m, 200, 1);
        for (const id of ids) expect(m.zustand[id], id).toBe('stabil');

        const d = new Modell();
        d.starteExperiment('duerre');
        d.setzeRegen('an');
        mitWetter(d, 100, 4);
        for (const id of ids) expect(d.zustand[id], id).not.toBe('verschwunden');
    });
});

describe('Wiesenbild', () => {
    it('ist im Gleichgewicht saftig, ohne Hummeln teilweise und bei 5 °C fast ganz karg', () => {
        expect(kargheit(nach(520))).toBeCloseTo(0, 2);
        const ohneHummeln = kargheit(nach(520, (x) => x.entfernen('hummel')));
        expect(ohneHummeln).toBeGreaterThan(0.3);
        expect(ohneHummeln).toBeLessThan(0.6);
        expect(kargheit(nach(520, (x) => x.setzeRegler('temperatur', 5)))).toBeGreaterThan(0.85);
    });
});

describe('Eingriffe', () => {
    it('lässt eine verschwundene Art nur durch Wiederansiedeln zurückkehren', () => {
        const m = nach(200, (x) => x.entfernen('hummel'));
        m.staerken('hummel');
        expect(m.bestand.hummel).toBe(0);
        m.wiederansiedeln('hummel');
        expect(m.bestand.hummel).toBe(0.3);
        m.vor(300);
        expect(m.zustand.hummel).toBe('stabil');
        expect(m.zustand.blumen).toBe('stabil');
        expect(meldung(m, 'blumen', 'stabil').text).toContain(T.log.dankArt('hummel', true));
    });

    it('nennt den Grund, wenn das Wiederansiedeln scheitert', () => {
        const m = nach(100, (x) => x.starteExperiment('duerre'));
        m.wiederansiedeln('regenwurm');
        m.vor(100);
        expect(m.zustand.regenwurm).toBe('verschwunden');
        expect(m.log.find((e) => e.art === 'regenwurm').text).toContain(T.umwelt.trocken.ursache);
    });

    it('erholt sich erst ab 35 % vom Kippen', () => {
        const m = new Modell();
        for (const [bestand, zustand] of [[0.24, 'gekippt'], [0.3, 'gekippt'], [0.36, 'geschwaecht'], [0.3, 'geschwaecht'], [0.6, 'stabil']])
        {
            m.bestand.eiche = bestand;
            m.pruefeZustand('eiche');
            expect(m.zustand.eiche).toBe(zustand);
        }
    });

    it('stellt mit Zurücksetzen den Ausgangszustand exakt her', () => {
        const zustand = ({ naechsteId, ...rest }) => rest;
        const m = nach(77.6, (x) => x.starteExperiment('duerre'));
        m.zuruecksetzen();
        expect(zustand(m)).toEqual(zustand(new Modell()));
    });
});
