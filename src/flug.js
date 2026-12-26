const TEMPO = 2.8;
const RAST = 1.6;
const GEDULD = 6;
const ABSTAND = 2.2;
export const FLUGHOEHE = 0.35;

const weich = (dt, staerke) => 1 - Math.exp(-dt * staerke);
const entfernung = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Nahe beieinander, aber mit Abstand, damit jedes Ziel einzeln anzutippen ist. Rückgabe: Nummern der Orte.
export function waehleZiele(orte, mitte, anzahl)
{
    const flach = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const wahl = [];
    for (const [i] of orte.map((o, i) => [i, flach(o, mitte)]).sort((a, b) => a[1] - b[1]))
    {
        if (wahl.length === anzahl) break;
        if (wahl.every((k) => flach(orte[k], orte[i]) >= ABSTAND)) wahl.push(i);
    }
    return wahl;
}

// Lenkt ein Insekt weich zu angetippten Zielen. Ohne Antippen fliegt es nach einer Weile selbst weiter.
export class Flug
{
    constructor(ziele, start, bodenhoehe, geduld = GEDULD)
    {
        Object.assign(this, { ziele, bodenhoehe, geduld, ort: { ...start }, tempo: { x: 0, y: 0, z: 0 }, ziel: null, sitzt: false, ruhe: 0, besucht: new Set() });
        const n = this.naechstes();
        this.richtung = Math.atan2(ziele[n].x - start.x, ziele[n].z - start.z);
    }

    get fertig()
    {
        return this.besucht.size === this.ziele.length && this.ruhe > RAST * 2;
    }

    naechstes()
    {
        return this.ziele.map((z, i) => [i, entfernung(z, this.ort)]).filter(([i]) => !this.besucht.has(i)).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
    }

    flieg(i)
    {
        if (this.besucht.has(i)) return;
        this.ziel = i;
        this.ruhe = 0;
    }

    // Rückgabe: Nummer des gerade erreichten Ziels oder null. springen: Standbilder statt Flug.
    vor(dt, springen = false)
    {
        const { ort, tempo, ziele } = this;
        this.ruhe += dt;
        if (this.ziel === null && this.ruhe > this.geduld && this.besucht.size < ziele.length) this.flieg(this.naechstes());
        const z = ziele[this.ziel];
        // Nach dem Besuch erst rasten, dann weiterfliegen.
        const los = z && (!this.sitzt || this.ruhe > 0.25);
        if (los) this.sitzt = false;
        const blick = z ?? ziele[this.naechstes()];
        if (blick)
        {
            const soll = Math.atan2(blick.x - ort.x, blick.z - ort.z) - this.richtung;
            if (Math.hypot(blick.x - ort.x, blick.z - ort.z) > 0.3) this.richtung += Math.atan2(Math.sin(soll), Math.cos(soll)) * (springen ? 1 : weich(dt, z ? 3 : 1.2));
        }
        if (los && springen) Object.assign(ort, z);
        const weite = z ? Math.hypot(z.x - ort.x, z.z - ort.z) : 0;
        for (const achse of ['x', 'y', 'z'])
        {
            // Unterwegs steigt das Insekt etwas auf und sinkt zum Ziel hin ab.
            const weg = los ? z[achse] + (achse === 'y' ? Math.min(0.8, weite * 0.4) : 0) - ort[achse] : 0;
            const lang = los ? Math.max(entfernung(z, ort), 0.001) : 1;
            tempo[achse] += (weg / lang * Math.min(TEMPO, lang * 2.5) - tempo[achse]) * weich(dt, 5);
            ort[achse] += tempo[achse] * dt;
        }
        ort.y = Math.max(ort.y, this.bodenhoehe(ort.x, ort.z) + FLUGHOEHE);
        if (!los || entfernung(z, ort) > 0.12) return null;
        const da = this.ziel;
        Object.assign(tempo, { x: 0, y: 0, z: 0 });
        Object.assign(this, { ziel: null, sitzt: true, ruhe: 0 });
        this.besucht.add(da);
        return da;
    }
}
