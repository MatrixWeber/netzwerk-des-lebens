// Kamerafahrt aus den Augen eines Eichhörnchens: aus dem Bau den Stamm hinunter, durch die Wiese zu einer Eichel,
// dann erschreckt ein Habicht das Tier, es flieht zurück in den Bau und legt die Eichel zum Vorrat.
export const DAUER = 39;
// Baumhöhle in Einheiten der Baumgröße, auf der +x-Seite der Eiche: Lage und halbe Öffnung
export const BAU = { hoehe: 4.4, hoch: 0.19, breit: 0.14 };
const GRIFF = 16.4;
const SCHRECK = 22.4;
const ABLAGE = 34;
// So tief unter den Augen liegt der Vorrat im Bau.
const VORRAT_TIEFE = 0.46;

// Zeit in s, Ort, Abstand (am Stamm: von der Rinde), seitlich, Höhe (im Bau und am Stamm: Anteil der Baumgröße), Drehung und Neigung in Grad.
// Drehung 0 blickt vom Baum zur Wiese, 180 zum Baum.
const STUETZEN = [
    [0, 'bau', 0.2, 0, BAU.hoehe, -8, -4],
    [2.4, 'bau', 0.2, 0, BAU.hoehe, 8, -8],
    [3.4, 'stamm', 0.2, 0, BAU.hoehe, 0, -22],
    [4.4, 'stamm', 0.3, 0, 3.8, 0, -62],
    [7, 'stamm', 0.28, 0, 1.2, 0, -64],
    [8, 'stamm', 0.3, 0, 0.45, 5, -45],
    [8.8, 'boden', 1.9, 0.1, 0.5, 8, -5],
    [9.6, 'boden', 2.3, 0.2, 0.42, -20, 4],
    [10.3, 'boden', 2.4, 0.2, 0.42, 8, 0],
    [12.6, 'boden', 7, 1.2, 0.42, 18, 0],
    [14.6, 'boden', 10.8, 2.9, 0.42, 24, -8],
    [15.6, 'boden', 11.4, 3.2, 0.42, 20, -36],
    [GRIFF, 'boden', 11.45, 3.22, 0.38, 20, -40],
    [17.5, 'boden', 11.4, 3.2, 0.95, 8, -10],
    [19.4, 'boden', 11.4, 3.2, 0.95, -4, -12],
    [20.1, 'boden', 11.4, 3.2, 0.95, -12, 36],
    [21.6, 'boden', 11.4, 3.2, 0.95, -12, 36],
    [SCHRECK, 'boden', 11.4, 3.25, 0.9, -12, 40],
    [22.8, 'boden', 11.1, 3.7, 0.4, 70, 8],
    [23.8, 'boden', 9.3, 5, 0.42, 175, 3],
    [25.4, 'boden', 5, 3.2, 0.42, 204, 5],
    [26.7, 'boden', 1.9, 0.6, 0.45, 198, 14],
    [27.2, 'stamm', 0.35, 0, 0.5, 185, 48],
    [29.6, 'stamm', 0.3, 0, 3.6, 180, 60],
    [30.5, 'stamm', 0.3, 0, BAU.hoehe, 180, 5],
    [31.3, 'bau', 0.12, 0, BAU.hoehe, 180, -10],
    [32.2, 'bau', 0.12, 0, BAU.hoehe, 180, -62],
    [35.1, 'bau', 0.12, 0, BAU.hoehe, 180, -62],
    [36.3, 'bau', 0.2, 0, BAU.hoehe, 350, -4],
    [DAUER, 'bau', 0.2, 0, BAU.hoehe, 366, -8],
];
const BLINZELN = [3, 9.9, 15.1, 18.4, 24.4, ABLAGE, 37.3];
// Bei reduzierter Bewegung: Standbilder statt Fahrt
const STATIONEN = [1.3, 6, 16, 18.8, 21.5, 34.2];

const begrenzt = (x) => Math.min(1, Math.max(0, x));
const weich = (x) => begrenzt(x) ** 2 * (3 - 2 * begrenzt(x));
const zufallswert = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

export function stammradius(h)
{
    const profil = [[-0.15, 0.95], [0.25, 0.59], [1.2, 0.48], [4.4, 0.41], [6.6, 0.35]];
    const i = Math.max(1, profil.findIndex(([y]) => y >= h));
    const [[a, ra], [b, rb]] = [profil[i - 1], profil[i]];
    return ra + (rb - ra) * (h - a) / (b - a);
}

// Winkel vom Baum zur Wiesenmitte
export const zurWiese = (pos) => Math.atan2(9 - pos.z, -pos.x);

export function baueFahrt(baum, bodenhoehe)
{
    const winkel = zurWiese(baum.pos);
    const [cos, sin] = [Math.cos(winkel), Math.sin(winkel)];
    const zeiten = STUETZEN.map(([t]) => t);
    const spuren = STUETZEN.map(([, ort, abstand, seite, h, dreh, neigung]) => [
        ort === 'stamm' ? stammradius(h) * baum.groesse + abstand : abstand,
        seite,
        ort === 'boden' ? h : h * baum.groesse,
        dreh,
        neigung,
    ]);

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

    const stelle = (weg, seite, h) => {
        const x = baum.pos.x + cos * weg - sin * seite;
        const z = baum.pos.z + sin * weg + cos * seite;
        return [x, bodenhoehe(x, z) + h, z];
    };
    const richtung = (dreh, neigung) => {
        const [a, b] = [winkel + dreh * Math.PI / 180, neigung * Math.PI / 180];
        return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    };
    const plus = (a, b, k) => a.map((v, i) => v + b[i] * k);

    // Die Eichel liegt genau dort, wohin das Eichhörnchen beim Zugreifen schaut.
    const beimGriff = spur(GRIFF);
    const griffAuge = stelle(...beimGriff);
    const griffBlick = richtung(beimGriff[3], beimGriff[4]);
    let eichelweite = 0.3;
    while (eichelweite < 1 && griffAuge[1] + griffBlick[1] * eichelweite - 0.06 > bodenhoehe(griffAuge[0] + griffBlick[0] * eichelweite, griffAuge[2] + griffBlick[2] * eichelweite)) eichelweite += 0.01;
    const eichel = plus(griffAuge, griffBlick, eichelweite);

    // Ebenso beim Ablegen auf den Vorrat
    const beimAblegen = spur(ABLAGE);
    const ablageweite = VORRAT_TIEFE / -Math.sin(beimAblegen[4] * Math.PI / 180);
    const ablage = plus(stelle(...beimAblegen), richtung(beimAblegen[3], beimAblegen[4]), ablageweite);

    // Der Habicht stößt aus der Blickrichtung herab, streicht knapp über den Kopf und zieht davon.
    const beimSchreck = spur(SCHRECK);
    const vogelblick = richtung(beimSchreck[3], beimSchreck[4]);
    const ueberKopf = plus(stelle(...beimSchreck), [vogelblick[0], 0.75, vogelblick[2]], 1);
    const vogelort = (t) => {
        const s = t - SCHRECK;
        const ort = plus(ueberKopf, vogelblick, s < 0 ? s * s * 1.6 - s * 3.5 : 0);
        return s < 0 ? plus(ort, [-sin, 0, cos], Math.sin(s * 1.7) * 1.4) : plus(ort, [-vogelblick[0], 0.35, -vogelblick[2]], s * 9);
    };

    const pose = (zeit, ruhig) => {
        const station = Math.min(STATIONEN.length - 1, Math.floor(zeit / DAUER * STATIONEN.length));
        const t = ruhig ? STATIONEN[station] : zeit;
        let [weg, seite, h, dreh, neigung] = spur(t);
        let rollen = 0;
        let lauf = 0;
        const takt = t * 10.5;
        const verlauf = (von, dauer) => weich((t - von) / dauer);
        let lid = Math.max(1 - zeit / 0.9, (zeit - DAUER + 0.7) / 0.6);
        if (ruhig)
        {
            const rest = zeit % (DAUER / STATIONEN.length);
            lid = Math.max(lid, 1 - Math.min(rest, DAUER / STATIONEN.length - rest) / 0.5);
        }
        else
        {
            const [a, b] = [spur(t - 0.05), spur(t + 0.05)];
            lauf = begrenzt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.1 / 2);
            // Am Stamm und im engen Eingang hüpft es nicht.
            h += Math.abs(Math.sin(takt)) * 0.09 * lauf * verlauf(8, 0.6) * (1 - verlauf(26.5, 0.5));
            neigung += Math.cos(takt * 2) * 1.3 * lauf;
            rollen = Math.sin(takt) * 0.03 * lauf;
            // Blicksprünge: kurz und schnell, dazwischen ruht der Blick.
            const k = Math.floor(t / 0.75);
            const sprung = weich((t / 0.75 - k) / 0.17);
            const blick = (n) => zufallswert(k + n) * (1 - sprung) + zufallswert(k + 1 + n) * sprung;
            // Beim Zugreifen, beim Blick zum Habicht und beim Ablegen bleibt der Blick fest.
            const frei = (1 - verlauf(15.2, 0.4) + verlauf(17, 0.5)) * (1 - verlauf(19.4, 0.4) + verlauf(23, 0.5)) * (1 - verlauf(31.8, 0.4) + verlauf(35, 0.5));
            dreh += blick(0) * (13 - 9 * lauf) * frei;
            neigung += blick(50) * (5 - 3 * lauf) * frei;
            const zucken = Math.max(0, 1 - Math.abs(t - SCHRECK - 0.15) / 0.3);
            rollen += Math.sin(t * 60) * 0.05 * zucken;
            for (const m of BLINZELN) lid = Math.max(lid, 1.25 - Math.abs(t - m) / 0.11);
        }
        const maul = verlauf(SCHRECK, 0.25) * (1 - verlauf(32.4, 0.5));
        const halten = verlauf(GRIFF, 0.7) * (1 - verlauf(SCHRECK, 0.25)) + verlauf(32.4, 0.5) * (1 - verlauf(33.2, 0.75));
        return {
            auge: stelle(weg, seite, h),
            blick: richtung(dreh, neigung),
            rollen,
            lid: weich(lid),
            lauf,
            takt,
            greifen: verlauf(GRIFF - 0.6, 0.5) * (1 - verlauf(GRIFF, 0.7)) + verlauf(33.2, 0.75) * (1 - verlauf(34.2, 0.6)),
            halten,
            klettern: verlauf(26.8, 0.5) * (1 - verlauf(30.2, 0.5)),
            maul,
            nagen: ruhig ? 0 : Math.sin(t * 24) * 0.006 * halten * (t > 17.6 && t < 19.4 ? 1 : 0),
            gegriffen: t >= GRIFF && t < ABLAGE,
            eichel: t < ABLAGE ? eichel : ablage,
            reichweite: t < SCHRECK ? eichelweite : ablageweite,
            ablage,
            vogel: t > 18.5 && t < SCHRECK + 3 ? { ort: vogelort(t), voraus: vogelort(t + 0.05) } : null,
        };
    };
    return Object.assign(pose, { eichel, ablage });
}
