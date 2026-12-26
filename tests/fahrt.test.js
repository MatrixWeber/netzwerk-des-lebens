import { describe, expect, it } from 'vitest';
import { baueFahrt, DAUER, stammradius } from '../src/fahrt.js';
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
            expect(y - bodenhoehe(x, z)).toBeGreaterThan(0.35);
            const h = (y - baum.pos.y) / groesse;
            if (h < 3.8) expect(Math.hypot(x - baum.pos.x, z - baum.pos.z)).toBeGreaterThan(stammradius(Math.max(0, h)) * groesse + 0.1);
            expect(Math.hypot(x, z)).toBeLessThan(25);
            expect(Math.hypot(x - vorher[0], y - vorher[1], z - vorher[2])).toBeLessThan(0.2);
            vorher = [x, y, z];
        }
        expect(bahn(DAUER).lid).toBe(1);
        expect(Math.hypot(...bahn(DAUER).auge.map((a, i) => a - bahn(0).auge[i]))).toBeLessThan(0.05);
    });

    it('zeigt bei reduzierter Bewegung nur Standbilder', () => {
        const bahn = baueFahrt({ pos: { x: -20.5, z: 7 }, groesse: 1 }, bodenhoehe);
        expect(bahn(6, true).auge).toEqual(bahn(9, true).auge);
        expect(bahn(9, true)).toMatchObject({ rollen: 0, lid: 0 });
    });
});
