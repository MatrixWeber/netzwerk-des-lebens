// Platz für Smiley und Siegel, die über den Ring hinausragen
const LUFT = 14;

/** Rückt Marken vom seitlichen Bildrand ab. Was weit außerhalb liegt, bleibt außerhalb. */
function rand(m, breite)
{
    const r = m.b / 2 + LUFT;
    if (m.x < r) m.x = Math.min(r, m.x + r);
    else if (m.x > breite - r) m.x = Math.max(breite - r, m.x - r);
}

/**
 * Schiebt Marken auseinander, die sich verdecken.
 * @param marken Mittelpunkte mit Maßen: { x, y, b, h }
 * @returns neue Mittelpunkte in derselben Reihenfolge
 */
export function entzerre(marken, breite)
{
    const neu = marken.map((m) => ({ ...m }));
    for (const m of neu) rand(m, breite);
    for (let runde = 0; runde < 12; runde++)
    {
        let ruhig = true;
        for (let i = 0; i < neu.length; i++) for (let j = i + 1; j < neu.length; j++)
        {
            const a = neu[i], b = neu[j];
            const rx = (a.b + b.b) / 2 + LUFT, ry = (a.h + b.h) / 2 + LUFT;
            const dx = (b.x - a.x) / rx, dy = (b.y - a.y) / ry;
            const nah = Math.hypot(dx, dy);
            if (nah >= 0.999) continue;
            ruhig = false;
            const schub = (1 - nah) / 2;
            const ex = nah ? dx / nah : 0, ey = nah ? dy / nah : 1;
            a.x -= ex * schub * rx;
            b.x += ex * schub * rx;
            a.y -= ey * schub * ry;
            b.y += ey * schub * ry;
        }
        if (ruhig) break;
    }
    return neu.map(({ x, y }) => ({ x, y }));
}
