import { describe, expect, it } from 'vitest';
import { baueFahrt, BAU, DAUER, stammradius } from '../src/fahrt.js';
import { regenstaerke, trockne } from '../src/regen.js';
import { bodenhoehe } from '../src/szene.js';

describe('Kamerafahrt', () => {
    for (const groesse of [0.8, 1.65]) it(`bleibt bei Baumgröße ${groesse} über dem Boden, außerhalb des Stamms und auf der Insel`, () => {
        const baum = { pos: { x: -20.5, y: bodenhoehe(-20.5, 7), z: 7 }, groesse };
        const bahn = baueFahrt(baum, bodenhoehe);
        let vorher = bahn(0).auge;
        for (let t = 0; t <= DAUER; t += 0.02)
        {
            const { auge: [x, y, z], blick, lid } = bahn(t);
            expect(Math.hypot(...blick)).toBeCloseTo(1);
            expect(lid >= 0 && lid <= 1).toBe(true);
            expect(y - bodenhoehe(x, z)).toBeGreaterThan(0.3);
            const h = (y - baum.pos.y) / groesse;
            // Nur durch die Öffnung der Baumhöhle geht es in den Stamm.
            if (Math.abs(h - BAU.hoehe) > 0.2) expect(Math.hypot(x - baum.pos.x, z - baum.pos.z)).toBeGreaterThan(stammradius(Math.max(0, h)) * groesse + 0.1);
            expect(Math.hypot(x, z)).toBeLessThan(25);
            expect(Math.hypot(x - vorher[0], y - vorher[1], z - vorher[2])).toBeLessThan(0.2);
            vorher = [x, y, z];
        }
        expect(bahn(DAUER).lid).toBe(1);
        expect(Math.hypot(...bahn(DAUER).auge.map((a, i) => a - bahn(0).auge[i]))).toBeLessThan(0.05);
    });

    it('zeigt bei reduzierter Bewegung nur Standbilder', () => {
        const bahn = baueFahrt({ pos: { x: -20.5, z: 7 }, groesse: 1 }, bodenhoehe);
        expect(bahn(7, true).auge).toEqual(bahn(11, true).auge);
        expect(bahn(9, true)).toMatchObject({ rollen: 0, lid: 0 });
    });

    it('greift die Eichel, sieht dann den Habicht und flieht', () => {
        const bahn = baueFahrt({ pos: { x: -20.5, z: 7 }, groesse: 1.1 }, bodenhoehe);
        const zu = (a, b) => b.map((v, i) => v - a[i]);
        const blickAuf = ({ auge, blick }, ziel) => { const d = zu(auge, ziel); return d.reduce((s, v, i) => s + v * blick[i], 0) / Math.hypot(...d); };
        const griff = bahn(16.4);
        expect(Math.hypot(...zu(griff.auge, bahn.eichel))).toBeLessThan(0.8);
        expect(blickAuf(griff, bahn.eichel)).toBeGreaterThan(0.99);
        for (const t of [20.3, 21, 21.6]) expect(blickAuf(bahn(t), bahn(t).vogel.ort)).toBeGreaterThan(0.85);
        expect(Math.hypot(...zu(bahn(22.4).auge, bahn(22.4).vogel.ort))).toBeLessThan(2);
        expect(bahn(28)).toMatchObject({ maul: 1, vogel: null });
    });

    it('legt die Eichel im Bau genau auf den Vorrat', () => {
        const baum = { pos: { x: -20.5, y: bodenhoehe(-20.5, 7), z: 7 }, groesse: 1.1 };
        const bahn = baueFahrt(baum, bodenhoehe);
        const { auge, blick, reichweite, halten, maul } = bahn(33.99);
        expect({ halten, maul }).toEqual({ halten: 0, maul: 0 });
        auge.forEach((a, i) => expect(a + blick[i] * reichweite).toBeCloseTo(bahn.ablage[i], 2));
        expect(Math.hypot(bahn.ablage[0] - baum.pos.x, bahn.ablage[2] - baum.pos.z)).toBeLessThan(0.2);
        expect(bahn(34.1)).toMatchObject({ gegriffen: false, eichel: bahn.ablage });
    });
});

describe('Regen', () => {
    const nasseSekunden = (f) => Array.from({ length: 700 }, (_, t) => regenstaerke(t, f)).filter((s) => s > 0).length;

    it('kommt regelmäßig wieder, länger bei Feuchtigkeit und nie bei Dürre', () => {
        expect(regenstaerke(0, 60)).toBe(0);
        expect(regenstaerke(30, 60)).toBe(1);
        expect(regenstaerke(100, 60)).toBe(1);
        expect(nasseSekunden(12)).toBe(0);
        expect(nasseSekunden(90)).toBeGreaterThan(nasseSekunden(40));
        expect(nasseSekunden(100)).toBeLessThan(400);
    });

    it('lässt Pflanzen zwischen den Schauern langsam welken und richtet sie wieder auf', () => {
        const verlauf = (f) => { let d = 0; return Array.from({ length: 300 }, (_, t) => (d = trockne(d, regenstaerke(t, f), 1))); };
        const normal = verlauf(60);
        expect(normal[88]).toBeGreaterThan(0.6);
        expect(normal[88] - normal[78]).toBeLessThan(0.3);
        expect(normal[112]).toBe(0);
        expect(verlauf(12).at(-1)).toBe(1);
    });
});
