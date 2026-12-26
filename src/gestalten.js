import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Fester Startwert: Die Wiese sieht bei jedem Laden gleich aus.
export function zufall(a)
{
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Ein Körperteil. Vorn ist +z. farbe: Farbwert oder Funktion (x, y, z) => Farbwert für Zeichnungen.
// merkmal = Flügel (schlägt um die Körperachse), Laub (1 = Blatttextur, 0.3 = Haar), Rauheit, Anteil der Exemplarfarbe.
function teil(geo, farbe, { pos = [0, 0, 0], dreh = [0, 0, 0], skal = [1, 1, 1], fluegel = 0, laub = 0, rau = 0.75, toenung = 0, alpha = 1, variante = 0 } = {})
{
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const c = new THREE.Color();
    const farben = new Float32Array(p.count * 4);
    const merkmale = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++)
    {
        c.set(typeof farbe === 'function' ? farbe(p.getX(i), p.getY(i), p.getZ(i)) : farbe).toArray(farben, i * 4);
        farben[i * 4 + 3] = alpha;
        merkmale.set([fluegel, laub, rau, toenung], i * 4);
    }
    g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)),
        new THREE.Vector3(...skal),
    ));
    g.setAttribute('color', new THREE.BufferAttribute(farben, 4));
    g.setAttribute('merkmal', new THREE.BufferAttribute(merkmale, 4));
    g.setAttribute('variante', new THREE.BufferAttribute(new Float32Array(p.count).fill(variante), 1));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    return g;
}

const kugel = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));

function netz(punkte, spalten, zeilen, { ring = false, wenden = false } = {})
{
    const index = [];
    for (let i = 0; i < zeilen - 1; i++)
    {
        for (let j = 0; j < (ring ? spalten : spalten - 1); j++)
        {
            const k = (j + 1) % spalten;
            const [a, b, c, d] = [i * spalten + j, i * spalten + k, (i + 1) * spalten + j, (i + 1) * spalten + k];
            index.push(...(wenden ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
        }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(punkte, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
}

// Glatter Wert zwischen Stützstellen [t, a, b, ...]
function weich(stuetzen, t, k)
{
    let i = 0;
    while (i < stuetzen.length - 2 && t > stuetzen[i + 1][0]) i++;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((n) => stuetzen[Math.min(stuetzen.length - 1, Math.max(0, i + n))]);
    return catmull(p0[k], p1[k], p2[k], p3[k], (t - p1[0]) / (p2[0] - p1[0]));
}

function catmull(a, b, c, d, t)
{
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

// Körper entlang z aus Querschnitten [z, Radius x, Radius y, Höhe]
function leib(ringe, { seg = 16, fein = 20 } = {})
{
    const punkte = [];
    const von = ringe[0][0];
    const bis = ringe.at(-1)[0];
    for (let i = 0; i <= fein; i++)
    {
        const z = von + (bis - von) * (0.5 - Math.cos(i / fein * Math.PI) / 2);
        for (let j = 0; j < seg; j++)
        {
            const a = j / seg * Math.PI * 2;
            punkte.push(Math.cos(a) * Math.max(0.002, weich(ringe, z, 1)), weich(ringe, z, 3) + Math.sin(a) * Math.max(0.002, weich(ringe, z, 2)), z);
        }
    }
    return netz(punkte, seg, fein + 1, { ring: true });
}

// Flügelpaar aus Querschnitten [x, z vorn, z hinten]
function fluegelpaar(profil, farbe, { y = 0, woelb = 0.04, nx = 12, nz = 5, eckig = false, ...rest } = {})
{
    const von = profil[0][0];
    const bis = profil.at(-1)[0];
    const wert = (x, k) => {
        if (!eckig) return weich(profil, x, k);
        const i = Math.min(profil.length - 2, Math.max(0, profil.findIndex((p) => p[0] >= x) - 1));
        return THREE.MathUtils.lerp(profil[i][k], profil[i + 1][k], (x - profil[i][0]) / (profil[i + 1][0] - profil[i][0]));
    };
    return [1, -1].map((seite) => {
        const punkte = [];
        for (let i = 0; i <= nx; i++)
        {
            const x = von + (bis - von) * i / nx;
            for (let j = 0; j <= nz; j++)
            {
                const v = j / nz;
                punkte.push(x * seite, y + Math.sin(v * Math.PI) * woelb, THREE.MathUtils.lerp(wert(x, 1), wert(x, 2), v));
            }
        }
        return teil(netz(punkte, nz + 1, nx + 1, { wenden: seite > 0 }), (x, _, z) => (typeof farbe === 'function' ? farbe(Math.abs(x), z) : farbe), { fluegel: 1, ...rest });
    });
}

function strich(a, b, r0, r1 = r0, n = 5)
{
    const von = new THREE.Vector3(...a);
    const achse = new THREE.Vector3(...b).sub(von);
    const g = new THREE.CylinderGeometry(r1, r0, achse.length(), n, 1, true);
    g.translate(0, achse.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), achse.clone().normalize()));
    return g.translate(...a);
}

const beide = (bauen) => [1, -1].flatMap(bauen);

// Kurze Haare auf einem Körperteil, in dessen Farbe
function pelz(koerper, anzahl, laenge, r)
{
    const { position: p, normal: n, color: c } = koerper.attributes;
    const punkte = [];
    const normalen = [];
    const farben = [];
    const [o, q, s, m] = [0, 0, 0, 0].map(() => new THREE.Vector3());
    for (let i = 0; i < anzahl; i++)
    {
        const k = Math.floor(r() * p.count);
        o.fromBufferAttribute(p, k).lerp(m.fromBufferAttribute(p, k - k % 3 + Math.floor(r() * 3)), r());
        q.fromBufferAttribute(n, k);
        s.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(q).normalize().multiplyScalar(laenge * 0.1);
        const spitze = m.copy(o).addScaledVector(q, laenge * (0.6 + r() * 0.7));
        spitze.z -= laenge * 0.9;
        const hell = 0.8 + r() * 0.5;
        for (const v of [o.clone().add(s), o.clone().sub(s), spitze])
        {
            punkte.push(v.x, v.y, v.z);
            normalen.push(q.x, q.y, q.z);
            farben.push(c.getX(k) * hell, c.getY(k) * hell, c.getZ(k) * hell);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(punkte, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
    const haar = teil(g, '#ffffff', { rau: 1, laub: 0.3 });
    for (let i = 0; i < farben.length / 3; i++) haar.attributes.color.setXYZ(i, farben[i * 3], farben[i * 3 + 1], farben[i * 3 + 2]);
    return haar;
}

// Gewölbtes Blatt entlang +x
function blatt(laenge, breite, { hoch = 0.1, spitz = 0.7, n = 5 } = {})
{
    const punkte = [];
    for (let i = 0; i <= n; i++)
    {
        const t = i / n;
        const b = Math.sin(Math.PI * Math.min(0.97, t ** spitz)) * breite + (i ? 0 : breite * 0.15);
        for (const s of [-1, 0, 1]) punkte.push(t * laenge, Math.sin(t * 2.2) * hoch + Math.abs(s) * b * 0.25, s * b);
    }
    return netz(punkte, 3, n + 1);
}

function stiel(variante)
{
    const gruen = '#55772f';
    return [
        teil(strich([0, 0, 0], [0.03, 0.5, 0.01], 0.022, 0.018, 3), gruen, { variante }),
        teil(strich([0.03, 0.5, 0.01], [0, 0.93, 0], 0.018, 0.015, 3), gruen, { variante }),
        ...[[0.12, 0.4], [0.24, 2.6], [0.38, 4.6]].map(([y, a]) => teil(blatt(0.32, 0.05, { n: 2 }), '#5f8a35', { pos: [0.02, y, 0], dreh: [0, a, 0.5], variante })),
    ];
}

function blume()
{
    const kranz = (n, bauen) => Array.from({ length: n }, (_, i) => bauen(i / n * Math.PI * 2, i));
    return [
        ...stiel(0),
        ...kranz(15, (a, i) => teil(blatt(0.27, 0.05, { hoch: 0.02, n: 2 }), '#ffffff', { pos: [Math.cos(a) * 0.05, 0.95, -Math.sin(a) * 0.05], dreh: [0, a, i % 2 * 0.12], toenung: 1 })),
        teil(kugel(0.095, 8), (x, y) => (y > 0.05 ? '#f3b81d' : '#d98f12'), { pos: [0, 0.96, 0], skal: [1, 0.6, 1], rau: 0.95 }),
        ...stiel(1),
        ...kranz(5, (a, i) => teil(blatt(0.3, 0.17, { hoch: 0.17, spitz: 1.5, n: 4 }), (x) => (x < 0.06 ? '#3a1d1d' : '#ffffff'), { pos: [0, 0.92 + i % 2 * 0.012, 0], dreh: [0, a, 0.25], toenung: 1, rau: 0.6, variante: 1 })),
        teil(kugel(0.055, 6), '#26291c', { pos: [0, 0.98, 0], variante: 1 }),
        ...stiel(2),
        teil(kugel(0.08, 6), '#4d5f2b', { pos: [0, 0.9, 0], variante: 2 }),
        ...kranz(14, (a, i) => teil(blatt(0.2 + i % 2 * 0.05, 0.04, { hoch: 0.06, spitz: 1.6, n: 2 }), '#ffffff', { pos: [0, 0.95, 0], dreh: [0, a, 0.35 + i % 3 * 0.3], toenung: 1, variante: 2 })),
    ];
}

function eiche()
{
    const r = zufall(41);
    const rinde = (x, y, z) => new THREE.Color('#5d4938').multiplyScalar(0.72 + 0.4 * Math.abs(Math.sin(Math.atan2(y, x) * 7 + z * 1.5)));
    const stamm = leib([[-0.15, 0.95, 0.95, 0], [0.25, 0.57, 0.58, 0], [1.2, 0.45, 0.44, 0.03], [3.6, 0.4, 0.4, 0], [5.4, 0.3, 0.3, -0.04], [7.4, 0.17, 0.17, 0.05], [9, 0.05, 0.05, 0]], { seg: 24, fein: 26 });
    const teile = [teil(stamm, rinde, { dreh: [-Math.PI / 2, 0, 0], rau: 0.95 })];
    const mitte = new THREE.Vector3(0, 8, 0);
    const karten = { p: [], n: [], u: [], farbe: [] };
    const normale = new THREE.Vector3();
    const punkt = new THREE.Vector3();
    const ecke = new THREE.Vector3();
    const drehung = new THREE.Quaternion();
    const gruen = new THREE.Color();
    for (let b = 0; b < 30; b++)
    {
        // Sonnenblumenmuster verteilt die Astbüschel gleichmäßig über die Krone.
        const h = 1 - (b + 0.5) / 30 * 1.6;
        const a = b * 2.4;
        const w = Math.sqrt(1 - h * h);
        const ort = new THREE.Vector3(Math.cos(a) * w * 2.7, 8 + h * 2.5 + r() * 0.3, Math.sin(a) * w * 2.7);
        const start = [0, 4.7 + r() * 1.7, 0];
        const knie = [ort.x * 0.45, start[1] + (ort.y - start[1]) * 0.4, ort.z * 0.45];
        if (b % 2) teile.push(teil(strich(start, knie, 0.13, 0.08), '#5a4636', { rau: 0.95 }), teil(strich(knie, ort.toArray(), 0.08, 0.025), '#5a4636', { rau: 0.95 }));
        const radius = 0.95 + r() * 0.35;
        for (let k = 0; k < 62; k++)
        {
            normale.set(r() - 0.5, r() - 0.42, r() - 0.5).normalize();
            const tief = 0.55 + 0.45 * Math.sqrt(r());
            punkt.copy(ort).addScaledVector(normale, radius * tief);
            drehung.setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3));
            const g = 0.36 + r() * 0.22;
            const licht = 0.5 + 0.3 * tief + 0.1 * (punkt.y - 8) + 0.12 * normale.y;
            gruen.setHSL(0.225 + r() * 0.035, 0.52, 0.31).multiplyScalar(Math.max(0.3, licht));
            normale.multiplyScalar(0.7).add(ecke.copy(punkt).sub(mitte).normalize()).normalize();
            for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]])
            {
                ecke.set(x * g, y * g, 0).applyQuaternion(drehung).add(punkt);
                karten.p.push(...ecke.toArray());
                karten.n.push(...normale.toArray());
                karten.u.push((x + 1) / 2, (y + 1) / 2);
                karten.farbe.push(gruen.r, gruen.g, gruen.b, 1);
            }
        }
    }
    const laub = new THREE.BufferGeometry();
    laub.setAttribute('position', new THREE.Float32BufferAttribute(karten.p, 3));
    laub.setAttribute('normal', new THREE.Float32BufferAttribute(karten.n, 3));
    laub.setAttribute('uv', new THREE.Float32BufferAttribute(karten.u, 2));
    const krone = teil(laub, '#ffffff', { laub: 1, toenung: 1, rau: 0.7 });
    krone.setAttribute('color', new THREE.Float32BufferAttribute(karten.farbe, 4));
    return [...teile, krone];
}

function hummel()
{
    const zeichnung = (x, y, z) => (z > 0.27 ? '#1d1712' : z > 0.13 ? '#eda91c' : z > -0.1 ? '#1d1712' : z > -0.2 ? '#eda91c' : z > -0.33 ? '#1d1712' : '#f3e9d6');
    const koerper = teil(leib([[-0.52, 0.01, 0.01, -0.06], [-0.4, 0.17, 0.16, -0.03], [-0.18, 0.27, 0.25, 0], [0.02, 0.2, 0.2, 0.03], [0.14, 0.24, 0.23, 0.04], [0.3, 0.13, 0.13, 0], [0.4, 0.14, 0.14, -0.03], [0.51, 0.02, 0.02, -0.06]], { seg: 18, fein: 26 }), zeichnung, { rau: 0.95 });
    return [
        koerper,
        pelz(koerper, 900, 0.06, zufall(5)),
        ...beide((s) => [
            teil(kugel(0.055, 8), '#120e0c', { pos: [s * 0.115, 0, 0.4], skal: [0.6, 1.2, 1], rau: 0.12 }),
            teil(strich([s * 0.05, 0.07, 0.46], [s * 0.12, 0.16, 0.58], 0.012), '#1a1512'),
            teil(strich([s * 0.12, 0.16, 0.58], [s * 0.16, 0.1, 0.7], 0.012), '#1a1512'),
            ...[0.2, 0.08, -0.08].flatMap((z, i) => [
                teil(strich([s * 0.12, -0.14, z], [s * 0.27, -0.2, z - i * 0.06], 0.02), '#1a1512'),
                teil(strich([s * 0.27, -0.2, z - i * 0.06], [s * 0.24, -0.37, z - 0.07 - i * 0.07], 0.018, 0.01), '#1a1512'),
            ]),
        ]),
        ...fluegelpaar([[0.06, 0.16, 0.08], [0.3, 0.24, 0], [0.55, 0.2, -0.05], [0.7, 0.06, 0]], '#dfe6ea', { y: 0.22, woelb: 0.015, alpha: 0.42, rau: 0.15 }),
        ...fluegelpaar([[0.06, 0.06, -0.02], [0.28, 0.04, -0.16], [0.46, -0.06, -0.12]], '#dfe6ea', { y: 0.2, woelb: 0.01, alpha: 0.36, rau: 0.15, nx: 6 }),
    ];
}

function falter()
{
    const koerper = teil(leib([[-0.36, 0.01, 0.01, 0], [-0.22, 0.06, 0.06, 0], [0, 0.085, 0.085, 0], [0.16, 0.11, 0.11, 0.02], [0.27, 0.07, 0.07, 0.01], [0.34, 0.02, 0.02, 0]]), (x, y, z) => (z < 0.02 && Math.sin(z * 75) > 0.3 ? '#7a6044' : '#a78c69'), { rau: 1 });
    const vorn = (x, z) => {
        if (Math.hypot(x - 0.43, z - 0.2) < 0.055) return '#3e2d20';
        if (x > 0.7) return '#8f7453';
        return Math.sin(x * 19 + z * 5) > 0.62 ? '#a38a66' : '#ead9b6';
    };
    return [
        koerper,
        pelz(koerper, 220, 0.07, zufall(6)),
        ...beide((s) => [
            teil(kugel(0.035, 8), '#17110d', { pos: [s * 0.06, 0.03, 0.29], rau: 0.15 }),
            teil(strich([s * 0.02, 0.05, 0.3], [s * 0.2, 0.12, 0.5], 0.014, 0.005), '#8a7050'),
        ]),
        ...fluegelpaar([[0.05, 0.2, 0], [0.35, 0.36, -0.03], [0.65, 0.42, 0.03], [0.82, 0.32, 0.14]], vorn, { y: 0.03, nx: 22, nz: 9, rau: 0.95 }),
        ...fluegelpaar([[0.05, 0.05, -0.16], [0.3, 0.05, -0.36], [0.52, 0, -0.34], [0.64, -0.08, -0.18]], (x, z) => (Math.hypot(x, z) > 0.52 ? '#b39a74' : '#e2cba0'), { y: 0.01, nx: 14, nz: 7, rau: 0.95 }),
    ];
}

function blattlaus()
{
    const teile = [
        teil(strich([0, 0, 0], [0.05, 0.5, 0], 0.035, 0.028), '#547a32'),
        teil(strich([0.05, 0.5, 0], [0, 1, 0.02], 0.028, 0.012), '#648c3a'),
        ...[[0.3, 0.2, 0.55], [0.44, 2.7, 0.5], [0.62, 1.4, 0.42], [0.76, 4.4, 0.36], [0.95, 0.6, 0.22]].map(([y, a, l]) => teil(blatt(l, l * 0.26, { hoch: 0.12, n: 6 }), (x, _, z) => (Math.abs(z) < 0.01 ? '#8bab55' : '#517f31'), { pos: [0.02, y, 0], dreh: [0, a, 0.35], rau: 0.55 })),
    ];
    const laus = leib([[-0.1, 0.01, 0.01, 0], [-0.05, 0.05, 0.05, 0.01], [0.02, 0.045, 0.045, 0], [0.09, 0.02, 0.02, -0.01], [0.1, 0.005, 0.005, -0.01]], { seg: 6, fein: 5 });
    for (const [x, y, z, a] of [[0.09, 0.53, 0.03, 0.4], [-0.03, 0.62, 0.05, 2], [0.09, 0.7, -0.02, 1.2], [-0.04, 0.8, 0.02, 3], [0.05, 0.86, 0.05, 5], [0.24, 0.54, -0.06, 1.7], [0.33, 0.55, -0.08, 0.6], [-0.22, 0.65, -0.1, 4.2], [0.05, 0.45, 0.06, 2.6]])
    {
        teile.push(teil(laus.clone(), '#bfe05c', { pos: [x, y, z], dreh: [-0.5, a, 0], skal: [1.35, 1.35, 1.35], rau: 0.3 }));
    }
    return teile;
}

function marienkaefer()
{
    const punkte = [[0.13, 0.1], [0.17, -0.1], [0.08, -0.2], [0, 0.17]];
    const panzer = (x, y, z) => {
        if (Math.abs(x) < 0.008) return '#3a0f0a';
        return punkte.some(([a, b]) => Math.hypot(Math.abs(x) - a, z - b) < 0.05) ? '#15100e' : '#cf2413';
    };
    return [
        teil(new THREE.SphereGeometry(0.27, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), panzer, { skal: [1, 0.78, 1.12], pos: [0, 0.03, -0.02], rau: 0.16 }),
        teil(kugel(0.24, 12), '#15100e', { skal: [1, 0.25, 1.1], pos: [0, 0.02, 0] }),
        teil(kugel(0.15, 14), (x, y, z) => (Math.abs(x) > 0.08 && z > 0 && y > 0 ? '#f2ead8' : '#15100e'), { pos: [0, 0.06, 0.26], skal: [1.1, 0.75, 0.7], rau: 0.2 }),
        teil(kugel(0.075, 10), '#15100e', { pos: [0, 0.04, 0.38], rau: 0.25 }),
        ...beide((s) => [
            teil(strich([s * 0.04, 0.06, 0.42], [s * 0.12, 0.1, 0.52], 0.01), '#2a1a12'),
            ...[0.16, 0, -0.16].flatMap((z) => [
                teil(strich([s * 0.18, 0.02, z], [s * 0.34, 0.05, z * 1.4], 0.018), '#15100e'),
                teil(strich([s * 0.34, 0.05, z * 1.4], [s * 0.41, -0.12, z * 1.7], 0.015, 0.008), '#15100e'),
            ]),
        ]),
    ];
}

function regenwurm()
{
    const ringe = [[-0.85, 0.02, 0.02, 0], [-0.75, 0.075, 0.07, 0], [-0.3, 0.095, 0.09, 0], [0.15, 0.095, 0.09, 0], [0.24, 0.12, 0.115, 0], [0.42, 0.12, 0.115, 0], [0.5, 0.09, 0.085, 0], [0.75, 0.06, 0.055, 0], [0.86, 0.01, 0.01, 0]];
    const g = leib(ringe, { seg: 10, fein: 70 });
    return [teil(g, (x, y, z) => new THREE.Color(z > 0.23 && z < 0.44 ? '#f2b09a' : '#dc8475').multiplyScalar(0.88 + 0.16 * Math.sin(z * 130)), { dreh: [0, Math.PI / 2, 0], rau: 0.25 })];
}

function pilz()
{
    const teile = [];
    for (const [x, z, s, kipp] of [[0, 0, 1, 0.06], [0.36, 0.12, 0.68, -0.2], [-0.24, 0.28, 0.5, 0.22]])
    {
        const o = { pos: [x, 0, z], dreh: [kipp, 0, -kipp], skal: [s, s, s] };
        const dreh = (profil, n = 16, punkte = 7) => new THREE.LatheGeometry(new THREE.SplineCurve(profil.map((p) => new THREE.Vector2(...p))).getPoints(punkte), n);
        teile.push(teil(dreh([[0.14, -0.05], [0.13, 0.1], [0.085, 0.3], [0.08, 0.46]], 8, 4), (_, y) => (y < 0.12 ? '#cdb994' : '#efe3c8'), { ...o, rau: 0.85 }));
        teile.push(teil(dreh([[0.36, 0.4], [0.37, 0.45], [0.3, 0.57], [0.16, 0.66], [0.001, 0.68]]), (a, y) => (y > 0.6 ? '#8a4a22' : y > 0.47 ? '#a8622f' : '#c98a4e'), { ...o, rau: 0.38 }));
        teile.push(teil(dreh([[0.07, 0.47], [0.2, 0.46], [0.36, 0.4]], 32, 1), (a, y, b) => (Math.sin(Math.atan2(b, a) * 20) > 0 ? '#e8d5ac' : '#b89a6b'), { ...o, rau: 0.95 }));
    }
    return teile;
}

function kohlmeise()
{
    const zeichnung = (x, y, z) => {
        if (z > 0.27)
        {
            if (Math.abs(x) > 0.09 && y > 0.02 && y < 0.2 && z < 0.5) return '#f4f2ea';
            return '#10151f';
        }
        if (z > 0.2 && y > 0.12) return '#a9b26a';
        if (y > 0.09) return z < -0.25 ? '#64788a' : '#76874a';
        if (y < 0 && Math.abs(x) < 0.05) return '#141a22';
        return z < -0.38 ? '#e9e6d4' : '#ecc93a';
    };
    const schwinge = (x, z) => {
        if (x > 0.2 && x < 0.62 && z > -0.07 && z < 0) return '#e9eef0';
        if (x > 0.62 || z < -0.17) return '#2f3a48';
        return z > 0.06 ? '#73899b' : '#566b7f';
    };
    return [
        teil(leib([[-0.62, 0.03, 0.02, 0.06], [-0.42, 0.12, 0.11, 0.03], [-0.1, 0.24, 0.24, 0], [0.12, 0.24, 0.245, 0.02], [0.29, 0.17, 0.18, 0.09], [0.42, 0.18, 0.175, 0.13], [0.55, 0.1, 0.1, 0.12], [0.6, 0.02, 0.02, 0.11]], { seg: 28, fein: 36 }), zeichnung, { rau: 0.85 }),
        teil(new THREE.ConeGeometry(0.04, 0.16, 8), '#1c1c20', { pos: [0, 0.11, 0.65], dreh: [Math.PI / 2, 0, 0], rau: 0.35 }),
        ...beide((s) => [
            teil(kugel(0.028, 8), '#050505', { pos: [s * 0.135, 0.17, 0.49], rau: 0.08 }),
            teil(strich([s * 0.07, -0.18, -0.2], [s * 0.06, -0.2, -0.42], 0.013), '#5a6470'),
            teil(blatt(0.52, 0.05, { hoch: 0.01, spitz: 1.3 }), '#3b4a5b', { pos: [s * 0.03, 0.06, -0.48], dreh: [0, Math.PI / 2 - s * 0.12, 0] }),
        ]),
        teil(blatt(0.5, 0.06, { hoch: 0.015, spitz: 1.3 }), '#50677c', { pos: [0, 0.07, -0.48], dreh: [0, Math.PI / 2, 0] }),
        ...fluegelpaar(Array.from({ length: 21 }, (_, i) => {
            const t = i / 20;
            const feder = t > 0.3 ? (i % 2) * 0.05 * t : 0;
            return [0.12 + t * 0.85, 0.2 + Math.sin(t * Math.PI * 0.9) * 0.1 - t * t * 0.27, -0.2 - Math.sin(t * 2.6) * 0.08 + t * t * 0.1 + feder];
        }), schwinge, { y: 0.1, woelb: 0.05, nx: 40, nz: 9, eckig: true, rau: 0.8 }),
    ];
}

function fledermaus()
{
    const koerper = teil(leib([[-0.32, 0.02, 0.02, 0], [-0.2, 0.12, 0.11, 0], [0.05, 0.18, 0.17, 0.01], [0.22, 0.13, 0.13, 0.05], [0.33, 0.13, 0.13, 0.08], [0.45, 0.06, 0.055, 0.05], [0.49, 0.02, 0.02, 0.04]], { seg: 16, fein: 22 }), (x, y, z) => (z > 0.41 ? '#2c1d18' : y < 0 ? '#94705a' : '#6a4632'), { rau: 1 });
    const finger = [0.62, 0.92, 1.12];
    const haut = (x, z) => {
        if (z > 0.17 && x < 0.62) return '#6b4b41';
        return finger.some((f) => Math.abs(x - f + z * 0.25) < 0.022) ? '#6b4b41' : '#2f2127';
    };
    return [
        koerper,
        pelz(koerper, 380, 0.045, zufall(8)),
        ...beide((s) => [
            teil(new THREE.ConeGeometry(0.055, 0.17, 8), '#3a2620', { pos: [s * 0.085, 0.23, 0.31], dreh: [0.1, 0, -s * 0.25], skal: [1, 1, 0.5] }),
            teil(kugel(0.018, 6), '#050505', { pos: [s * 0.075, 0.11, 0.42], rau: 0.1 }),
        ]),
        ...fluegelpaar([[0.08, 0.16, -0.24], [0.2, 0.22, -0.2], [0.36, 0.32, -0.36], [0.5, 0.36, -0.2], [0.68, 0.3, -0.38], [0.84, 0.22, -0.16], [1.0, 0.14, -0.24], [1.12, 0.06, -0.06], [1.28, -0.06, -0.08]], haut, { y: 0.03, woelb: 0.07, nx: 44, nz: 9, eckig: true, rau: 0.55 }),
    ];
}

// Vorderpfote des Eichhörnchens, Finger nach +z
function pfote()
{
    const arm = teil(leib([[-0.34, 0.06, 0.06, -0.03], [-0.12, 0.042, 0.042, 0], [0, 0.03, 0.026, 0], [0.05, 0.036, 0.022, 0], [0.085, 0.012, 0.01, -0.004]], { seg: 14, fein: 18 }), (x, y, z) => (z > 0.02 ? '#5f3d28' : y < -0.02 ? '#cdbba2' : '#80512f'), { rau: 1 });
    return [
        arm,
        pelz(arm, 2600, 0.02, zufall(9)),
        ...[-0.03, -0.011, 0.01, 0.029].flatMap((x, i) => {
            const l = [0.055, 0.075, 0.072, 0.05][i];
            const [a, b, c] = [[x, 0, 0.06], [x * 1.45, 0.012, 0.06 + l * 0.6], [x * 1.6, -0.016, 0.06 + l]];
            return [
                teil(strich(a, b, 0.0115, 0.0095, 7), '#573826', { rau: 0.95 }),
                teil(kugel(0.0098, 8), '#573826', { pos: b, rau: 0.95 }),
                teil(strich(b, c, 0.0095, 0.007, 7), '#4b3022', { rau: 0.95 }),
                teil(strich(c, [c[0], c[1] - 0.02, c[2] + 0.018], 0.006, 0.001, 6), '#1d1512', { rau: 0.3 }),
            ];
        }),
    ];
}

function haselnuss()
{
    const profil = [[0.001, -0.075], [0.04, -0.07], [0.068, -0.03], [0.072, 0.015], [0.05, 0.06], [0.016, 0.085], [0.001, 0.092]].map((p) => new THREE.Vector2(...p));
    return [teil(new THREE.LatheGeometry(new THREE.SplineCurve(profil).getPoints(18), 24), (x, y, z) => (y < -0.045 ? '#b8a183' : Math.sin(Math.atan2(z, x) * 11) > 0.75 ? '#54351f' : '#79502f'), { rau: 0.42 })];
}

function habicht()
{
    const brust = (x, y, z) => {
        if (z > 0.38) return y > 0.1 ? '#3b4148' : '#e9e2d2';
        if (y > 0.05) return '#565e66';
        return Math.sin(z * 62) > 0.15 ? '#ece6d8' : '#7a7468';
    };
    const schwinge = (x, z) => (Math.sin((z - x * 0.25) * 48) > 0.35 ? '#5f625f' : x > 0.95 ? '#9b978a' : '#cfc8b6');
    return [
        teil(leib([[-0.62, 0.04, 0.03, 0.04], [-0.4, 0.13, 0.12, 0.02], [-0.05, 0.21, 0.2, 0], [0.18, 0.2, 0.2, 0.02], [0.38, 0.13, 0.14, 0.07], [0.52, 0.13, 0.13, 0.1], [0.64, 0.06, 0.06, 0.08], [0.67, 0.02, 0.02, 0.07]], { seg: 24, fein: 34 }), brust, { rau: 0.9 }),
        teil(new THREE.ConeGeometry(0.045, 0.15, 8), '#23211f', { pos: [0, 0.06, 0.7], dreh: [Math.PI / 2 + 0.35, 0, 0], rau: 0.3 }),
        ...beide((s) => [
            teil(kugel(0.03, 8), '#f08a12', { pos: [s * 0.095, 0.13, 0.57], rau: 0.1 }),
            teil(kugel(0.017, 8), '#080604', { pos: [s * 0.112, 0.133, 0.585], rau: 0.1 }),
            teil(strich([s * 0.08, -0.14, 0.02], [s * 0.1, -0.34, 0.16], 0.03, 0.022), '#d9a520'),
            ...[-0.05, 0, 0.05].map((x) => teil(strich([s * 0.1, -0.34, 0.16], [s * 0.1 + x, -0.43, 0.27], 0.018, 0.003), '#2a2116')),
        ]),
        ...[-0.24, -0.08, 0.08, 0.24].map((a) => teil(blatt(0.85, 0.085, { hoch: 0.01, spitz: 1.4 }), (x) => (Math.sin(x * 23) > 0.2 ? '#6b6a63' : '#b9b3a4'), { pos: [0, 0.04, -0.42], dreh: [0, Math.PI / 2 + a, 0] })),
        ...fluegelpaar(Array.from({ length: 31 }, (_, i) => {
            const t = i / 30;
            const finger = t > 0.6 ? (i % 3) * 0.075 * t : 0;
            return [0.12 + t * 1.35, 0.26 + Math.sin(t * Math.PI) * 0.12 - t * t * 0.22, -0.3 - Math.sin(t * 2.4) * 0.12 + t * t * 0.12 + finger];
        }), schwinge, { y: 0.08, woelb: 0.06, nx: 60, nz: 14, eckig: true, rau: 0.85 }),
    ];
}

export function gestalt(id)
{
    const bauen = { blumen: blume, eiche, hummel, falter, blattlaus, marienkaefer, regenwurm, pilze: pilz, kohlmeise, fledermaus, pfote, haselnuss, habicht };
    return mergeVertices(mergeGeometries(bauen[id]()));
}

// Ein Büschel Eichenblätter für die Baumkronen
export function laubTextur()
{
    const flaeche = document.createElement('canvas');
    flaeche.width = flaeche.height = 256;
    const s = flaeche.getContext('2d');
    const r = zufall(12);
    for (let i = 0; i < 22; i++)
    {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 84;
        s.save();
        s.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
        s.rotate(a + (r() - 0.5) * 1.6);
        s.fillStyle = `hsl(${75 + r() * 25} 28% ${62 + r() * 34}%)`;
        s.beginPath();
        const breite = (t) => Math.sin(Math.PI * t ** 1.3) * 15 * (1 + 0.38 * Math.cos(t * Math.PI * 7)) + 1;
        for (let k = 0; k <= 30; k++) s.lineTo(k / 30 * 62 - 31, breite(k / 30));
        for (let k = 30; k >= 0; k--) s.lineTo(k / 30 * 62 - 31, -breite(k / 30));
        s.fill();
        s.strokeStyle = 'rgb(245 250 215 / 70%)';
        s.beginPath();
        s.moveTo(-31, 0);
        s.lineTo(28, 0);
        s.stroke();
        s.restore();
    }
    const t = new THREE.CanvasTexture(flaeche);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}
