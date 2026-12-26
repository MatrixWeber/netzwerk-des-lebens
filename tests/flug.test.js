import { describe, expect, it } from 'vitest';
import { Flug, FLUGHOEHE, waehleZiele } from '../src/flug.js';
import { bodenhoehe } from '../src/szene.js';

const auf = (x, z, h = 1.3) => ({ x, y: bodenhoehe(x, z) + h, z });
const ziele = [auf(-9, 7), auf(-3, 10), auf(-14, 13), auf(-7, 3), auf(20, -8)];

function fliege(flug, waehle = () => {})
{
    const erreicht = [];
    let vorher = { ...flug.ort };
    for (let t = 0; t < 120 && !flug.fertig; t += 1 / 60)
    {
        waehle(flug, t);
        const da = flug.vor(1 / 60);
        if (da !== null) erreicht.push(da);
        const { x, y, z } = flug.ort;
        expect(y - bodenhoehe(x, z)).toBeGreaterThanOrEqual(FLUGHOEHE - 1e-9);
        expect(Math.hypot(x, z)).toBeLessThan(25);
        expect(Math.hypot(x - vorher.x, y - vorher.y, z - vorher.z)).toBeLessThan(0.08);
        vorher = { ...flug.ort };
    }
    expect(flug.fertig).toBe(true);
    return erreicht;
}

describe('Tierflug', () => {
    it('besucht ohne Antippen jedes Ziel genau einmal', () => {
        expect(fliege(new Flug(ziele, auf(-6, 16), bodenhoehe)).toSorted()).toEqual([0, 1, 2, 3, 4]);
    });

    it('folgt dem Antippen, auch wenn es sich unterwegs ändert', () => {
        const flug = new Flug(ziele, auf(-6, 16), bodenhoehe);
        const erreicht = fliege(flug, (f, t) => {
            if (t === 0) f.flieg(4);
            if (Math.abs(t - 1) < 0.01) f.flieg(2);
        });
        expect(erreicht[0]).toBe(2);
        expect(erreicht).toHaveLength(5);
    });

    it('springt bei reduzierter Bewegung direkt zum Ziel', () => {
        const flug = new Flug(ziele, auf(-6, 16), bodenhoehe);
        flug.flieg(3);
        expect(flug.vor(1 / 60, true)).toBe(3);
    });

    it('wählt nahe Ziele mit Abstand zueinander', () => {
        const orte = [{ x: 0, z: 0 }, { x: 0.5, z: 0 }, { x: 3, z: 0 }, { x: 9, z: 0 }];
        expect(waehleZiele(orte, { x: 0, z: 0 }, 2)).toEqual([0, 2]);
        expect(waehleZiele([], { x: 0, z: 0 }, 5)).toEqual([]);
    });
});
