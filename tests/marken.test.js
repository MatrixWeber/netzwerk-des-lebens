import { describe, expect, it } from 'vitest';
import { entzerre } from '../src/marken.js';

const marke = (x, y) => ({ x, y, b: 48, h: 48 });

describe('Marken auf dem Handy', () => {
    it('holt angeschnittene Marken ganz ins Bild', () => {
        const [links, rechts] = entzerre([marke(4, 300), marke(386, 500)], 390);
        expect(links.x - 24).toBeGreaterThanOrEqual(0);
        expect(rechts.x + 24).toBeLessThanOrEqual(390);
    });

    it('trennt Marken, die sich verdecken, auch an derselben Stelle', () => {
        for (const paar of [[marke(120, 400), marke(140, 420)], [marke(200, 400), marke(200, 400)]])
        {
            const [a, b] = entzerre(paar, 390);
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(48);
        }
    });

    it('lässt freie Marken stehen und holt weit entfernte nicht zurück', () => {
        const frei = [marke(100, 200), marke(300, 200)];
        expect(entzerre(frei, 390)).toEqual(frei.map(({ x, y }) => ({ x, y })));
        expect(entzerre([marke(-200, 200)], 390)[0].x).toBeLessThan(-24);
    });
});
