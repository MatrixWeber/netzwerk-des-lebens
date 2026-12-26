// Kamerafahrt aus den Augen eines Eichhörnchens: Stamm hinunter, durch die Wiese, zurück und hinauf.
export const DAUER = 30;

// Zeit in s, am Stamm?, Abstand (am Stamm: von der Rinde), seitlich, Höhe (am Stamm: Anteil der Baumgröße), Drehung und Neigung in Grad.
// Drehung 0 blickt vom Baum zur Wiese, 180 zum Baum.
const STUETZEN = [
    [0, true, 0.35, 0, 2.5, -12, -8],
    [2.6, true, 0.35, 0, 2.5, 15, -12],
    [3.6, true, 0.3, 0, 2.4, 0, -60],
    [5.4, true, 0.28, 0, 1.2, 0, -64],
    [6.6, true, 0.3, 0, 0.45, 5, -45],
    [7.4, false, 1.9, 0.1, 0.5, 8, -5],
    [8.4, false, 2.3, 0.2, 0.42, -20, 4],
    [9.2, false, 2.4, 0.2, 0.42, 8, 0],
    [11.5, false, 7, 1.2, 0.42, 18, 2],
    [13.5, false, 11, 3, 0.42, 25, 2],
    [14.5, false, 11.8, 3.4, 0.5, 20, 4],
    [15.4, false, 11.8, 3.4, 1.25, -5, -3],
    [17.4, false, 11.8, 3.4, 1.25, 60, -6],
    [18.2, false, 11.7, 3.8, 0.42, 110, 0],
    [19.6, false, 10, 5.5, 0.42, 165, 3],
    [21.6, false, 5, 3.4, 0.42, 202, 5],
    [23, false, 1.9, 0.6, 0.45, 198, 14],
    [23.6, true, 0.35, 0, 0.5, 185, 48],
    [25.5, true, 0.3, 0, 1.6, 180, 60],
    [27.2, true, 0.35, 0, 2.5, 180, 45],
    [28, true, 0.35, 0, 2.5, 345, 0],
    [DAUER, true, 0.35, 0, 2.5, 368, -10],
];
const BLINZELN = [2.9, 9, 14.8, 17.9, 23.2, 27.6];
// Bei reduzierter Bewegung: Standbilder statt Fahrt
const STATIONEN = [1.3, 5, 8.6, 16.4, 21.6, 29.2];

const begrenzt = (x) => Math.min(1, Math.max(0, x));
const weich = (x) => begrenzt(x) ** 2 * (3 - 2 * begrenzt(x));
const zufallswert = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

export function stammradius(h)
{
    const profil = [[-0.15, 0.85], [0.25, 0.51], [1.2, 0.41], [2.6, 0.35], [3.8, 0.21]];
    const i = Math.max(1, profil.findIndex(([y]) => y >= h));
    const [[a, ra], [b, rb]] = [profil[i - 1], profil[i]];
    return ra + (rb - ra) * (h - a) / (b - a);
}

export function baueFahrt(baum, bodenhoehe)
{
    const zurWiese = Math.atan2(9 - baum.pos.z, -baum.pos.x);
    const [cos, sin] = [Math.cos(zurWiese), Math.sin(zurWiese)];
    const zeiten = STUETZEN.map(([t]) => t);
    const spuren = STUETZEN.map(([, amStamm, abstand, seite, h, dreh, neigung]) => (amStamm
        ? [stammradius(h) * baum.groesse + abstand, seite, h * baum.groesse, dreh, neigung]
        : [abstand, seite, h, dreh, neigung]));

    // Monotone Kurve: schießt nie über eine Stützstelle hinaus, also weder in den Boden noch in den Stamm.
    const anstieg = (i, k) => (spuren[i + 1][k] - spuren[i][k]) / (zeiten[i + 1] - zeiten[i]);
    const tangente = (i, k) => {
        if (i === 0 || i === zeiten.length - 1) return 0;
        const [a, b] = [anstieg(i - 1, k), anstieg(i, k)];
        return a * b <= 0 ? 0 : 2 * a * b / (a + b);
    };
    const spur = (t) => {
        const i = Math.min(zeiten.length - 2, Math.max(0, zeiten.findIndex((z) => z > t) - 1));
        const j = t >= DAUER ? zeiten.length - 2 : i;
        const d = zeiten[j + 1] - zeiten[j];
        const s = begrenzt((t - zeiten[j]) / d);
        return spuren[j].map((a, k) => (1 + 2 * s) * (1 - s) ** 2 * a + s * (1 - s) ** 2 * d * tangente(j, k)
            + s * s * (3 - 2 * s) * spuren[j + 1][k] + s * s * (s - 1) * d * tangente(j + 1, k));
    };

    return (zeit, ruhig) => {
        const station = Math.min(STATIONEN.length - 1, Math.floor(zeit / DAUER * STATIONEN.length));
        const t = ruhig ? STATIONEN[station] : zeit;
        let [weg, seite, h, dreh, neigung] = spur(t);
        let rollen = 0;
        let lid = Math.max(1 - zeit / 0.9, (zeit - DAUER + 0.7) / 0.6);
        if (ruhig)
        {
            const rest = zeit % (DAUER / STATIONEN.length);
            lid = Math.max(lid, 1 - Math.min(rest, DAUER / STATIONEN.length - rest) / 0.5);
        }
        else
        {
            const [a, b] = [spur(t - 0.05), spur(t + 0.05)];
            const lauf = begrenzt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.1 / 2);
            const takt = t * 10.5;
            h += Math.abs(Math.sin(takt)) * 0.09 * lauf;
            neigung += Math.cos(takt * 2) * 1.3 * lauf;
            rollen = Math.sin(takt) * 0.03 * lauf;
            // Blicksprünge: kurz und schnell, dazwischen ruht der Blick.
            const k = Math.floor(t / 0.75);
            const sprung = weich((t / 0.75 - k) / 0.17);
            const blick = (n) => zufallswert(k + n) * (1 - sprung) + zufallswert(k + 1 + n) * sprung;
            dreh += blick(0) * (13 - 9 * lauf);
            neigung += blick(50) * (5 - 3 * lauf);
            for (const m of BLINZELN) lid = Math.max(lid, 1.25 - Math.abs(t - m) / 0.11);
        }
        const x = baum.pos.x + cos * weg - sin * seite;
        const z = baum.pos.z + sin * weg + cos * seite;
        const richtung = zurWiese + dreh * Math.PI / 180;
        const hoch = neigung * Math.PI / 180;
        return {
            auge: [x, bodenhoehe(x, z) + h, z],
            blick: [Math.cos(richtung) * Math.cos(hoch), Math.sin(hoch), Math.sin(richtung) * Math.cos(hoch)],
            rollen,
            lid: weich(lid),
        };
    };
}
