import * as THREE from 'three';
import { Flug, FLUGHOEHE, waehleZiele } from './flug.js';
import { gestalt } from './gestalten.js';
import { FLUEGE } from './kindertexte.js';
import { symbol } from './symbole.js';

const MITTE = { x: -7, z: 9 };
const ZIELE = 5;
const GROESSE = { hummel: 0.62, falter: 0.66, marienkaefer: 0.66 };
const JAGD = 2.6;
const RAND = 48;
const KNOPF = 82;

// Flug hinter einem Insekt her: Held, Ziele als Knöpfe, Kamera und die jagende Fledermaus.
export function baueInsektenflug(szene, kamera, gruppen, kaefermaterial)
{
    const gruppe = Object.fromEntries(gruppen.map((g) => [g.id, g]));
    const helden = {};
    const blick = new THREE.Vector3();
    const platz = new THREE.Vector3();
    const m = new THREE.Matrix4();
    let f = null;

    function einzeln(form, material, anzahl = 1)
    {
        const mesh = new THREE.InstancedMesh(gestalt(form), material, anzahl);
        mesh.geometry.setAttribute('exemplar', new THREE.InstancedBufferAttribute(new Float32Array(anzahl * 4).fill(1), 4));
        mesh.setMatrixAt(0, m.identity());
        mesh.frustumCulled = false;
        szene.add(mesh);
        return mesh;
    }

    // Erst beim ersten Flug bauen, damit der Start der App nicht länger dauert.
    function hole(art)
    {
        if (helden[art]) return helden[art];
        const material = gruppe[art].mesh.material;
        const h = { flug: einzeln(art === 'marienkaefer' ? 'kaeferflug' : art, art === 'marienkaefer' ? kaefermaterial.material : material), pollen: [] };
        if (art === 'marienkaefer')
        {
            h.sitz = einzeln('marienkaefer', material);
            h.ranken = einzeln('ranke', gruppe.blattlaus.mesh.material, ZIELE);
        }
        if (art === 'falter') h.jaeger = einzeln('fledermaus', gruppe.fledermaus.mesh.material);
        if (art === 'hummel')
        {
            h.pollen = [-1, 1].map((s) => {
                const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 2), new THREE.MeshStandardMaterial({ color: '#f5a81c', roughness: 1 }));
                p.position.set(s * 0.26, -0.27, -0.2);
                h.flug.add(p);
                return p;
            });
        }
        return helden[art] = h;
    }

    function zeigeZiele(breite, hoehe)
    {
        const grenze = (wert, von, bis) => Math.min(bis, Math.max(von, wert));
        const punkte = [];
        f.knoepfe.forEach((k, i) => {
            if (!k.isConnected) return;
            blick.copy(f.flug.ziele[i]).project(kamera);
            const hinten = blick.z > 1;
            const x = (hinten ? -blick.x : blick.x) * 0.5 + 0.5;
            const y = hinten ? 1 : 0.5 - blick.y * 0.5;
            // Ziele außerhalb des Bildes warten am Rand.
            punkte.push({ k, fest: f.flug.ziel === i, x: grenze(x * breite, RAND, breite - RAND), y: grenze(y * hoehe, RAND + 90, hoehe - RAND - 80) });
            k.setAttribute('aria-pressed', String(f.flug.ziel === i));
        });
        // Überlappende Knöpfe auseinanderschieben, damit jeder einzeln zu treffen ist
        for (let runde = 0; runde < 4; runde++)
        {
            for (const a of punkte) for (const b of punkte)
            {
                const dx = b.x - a.x || 0.01;
                const zuNah = KNOPF - Math.hypot(dx, b.y - a.y);
                if (a === b || zuNah <= 0 || b.fest) continue;
                b.x = grenze(b.x + Math.sign(dx) * zuNah * 0.6, RAND, breite - RAND);
                if (b.x === RAND || b.x === breite - RAND) b.y = grenze(b.y - zuNah * 0.6, RAND + 90, hoehe);
            }
        }
        for (const { k, x, y } of punkte) k.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }

    function besuche(i)
    {
        const { art, flug, knoepfe, orte, held } = f;
        const knopf = knoepfe[i];
        const hatteFokus = knopf === document.activeElement;
        knopf?.remove();
        if (hatteFokus) knoepfe.find((k) => k.isConnected)?.focus();
        const n = flug.besucht.size;
        if (art === 'marienkaefer' && orte)
        {
            const g = gruppe.blattlaus;
            g.mesh.getMatrixAt(orte[i], m);
            held.ranken.setMatrixAt(n - 1, m);
            held.ranken.count = n;
            held.ranken.instanceMatrix.needsUpdate = true;
            g.plaetze[orte[i]].versteckt = true;
            g.gezeichnet = -1;
        }
        // Die Warnung vor der Fledermaus bleibt stehen, solange sie jagt.
        if (orte && !(f.jagd && f.zeit < f.jagdAb + JAGD)) f.melde('besucht', n);
        if (held.jaeger && n === Math.min(2, flug.ziele.length) && gruppe.fledermaus.gezeigt > 0) f.jagdAb = f.zeit + 1.2;
    }

    function jage()
    {
        const { jaeger } = f.held;
        const t = f.zeit - f.jagdAb;
        jaeger.visible = t >= 0 && t < JAGD;
        if (!jaeger.visible) return 0;
        if (!f.jagd)
        {
            f.jagd = true;
            f.melde('fledermaus');
        }
        // Sie kommt von vorn mit offenen Flügeln und zieht knapp über Falter und Kamera hinweg.
        const { ort: { x, y, z }, richtung } = f.flug;
        const vor = f.ruhig ? 3 : 10 - 14 * t / JAGD;
        jaeger.position.set(x + Math.sin(richtung) * vor, y + (vor > 0 ? 1 + vor * 0.16 : 1 - vor * 0.8), z + Math.cos(richtung) * vor);
        jaeger.rotation.set(0.15, richtung + Math.PI, 0, 'YXZ');
        jaeger.scale.setScalar(0.7);
        return Math.exp(-((vor / 2.5) ** 2));
    }

    return {
        get nacht() { return Boolean(f && FLUEGE[f.art].nacht); },
        starte(art, bodenhoehe, knopfplatz, melde)
        {
            const g = gruppe[FLUEGE[art].ziel];
            const held = hole(art);
            const da = g.plaetze.filter((p, i) => i < g.gezeigt * g.d.anzahl);
            const hoch = (p) => p.pos.y + (g.id === 'blumen' ? p.groesse + 0.28 : p.groesse * 0.98);
            const orte = waehleZiele(da.map((p) => p.pos), MITTE, Math.max(1, Math.round(ZIELE * Math.min(1, g.gezeigt))));
            const auf = (x, z, h) => ({ x, y: bodenhoehe(x, z) + h, z });
            const ziele = orte.map((i) => ({ x: da[i].pos.x, y: hoch(da[i]), z: da[i].pos.z }));
            // Ohne Nahrung sucht das Insekt ein paar Stellen ab und bleibt hungrig.
            const leer = !ziele.length;
            if (leer) ziele.push(auf(-9, 7, 1.2), auf(-5, 9, 1.2), auf(-8, 11, 1.2));
            const flug = new Flug(ziele, auf(MITTE.x + 1, MITTE.z + 7, 1.7), bodenhoehe, leer ? 0.8 : undefined);
            knopfplatz.innerHTML = leer ? '' : ziele.map((_, i) => `<button type="button" data-ziel="${i}" aria-label="${FLUEGE[art].zielname} ${i + 1}">${symbol(g.id)}</button>`).join('');
            const knoepfe = [...knopfplatz.children];
            knopfplatz.onclick = (e) => {
                const k = e.target.closest('button');
                if (k) flug.flieg(Number(k.dataset.ziel));
            };
            f = { art, flug, held, knoepfe, knopfplatz, orte: leer ? null : orte, melde, zeit: 0, jagdAb: Infinity, jagd: false, kameraort: null };
            if (held.ranken) held.ranken.count = 0;
            melde(leer ? 'leer' : 'start');
            knoepfe[0]?.focus();
        },
        // Rückgabe: Ist der Flug zu Ende?
        bewege(dt, ruhig, breite, hoehe)
        {
            const { flug, held } = f;
            f.zeit += dt;
            f.ruhig = ruhig;
            const da = flug.vor(dt, ruhig);
            if (da !== null) besuche(da);
            const { ort, richtung, sitzt } = flug;
            const ducken = held.jaeger ? jage() : 0;
            const schweben = sitzt || ruhig ? 0 : Math.sin(f.zeit * 5) * 0.04;
            const boden = flug.bodenhoehe(ort.x, ort.z) + FLUGHOEHE;
            const schlaeft = sitzt && held.sitz;
            held.flug.visible = !schlaeft;
            if (held.sitz) held.sitz.visible = Boolean(schlaeft);
            for (const mesh of [held.flug, held.sitz])
            {
                if (!mesh) continue;
                mesh.position.set(ort.x, Math.max(boden, ort.y + schweben + (sitzt ? 0.08 : 0) - ducken * 0.5), ort.z);
                mesh.rotation.set(0, richtung, 0);
                mesh.scale.setScalar(GROESSE[f.art]);
            }
            const w = held.flug.geometry.attributes.exemplar;
            w.setW(0, w.getW(0) + ((sitzt ? 0 : 1) - w.getW(0)) * (1 - Math.exp(-dt * 8)));
            w.needsUpdate = true;
            for (const p of held.pollen) p.scale.setScalar(Math.max(0.001, f.orte ? flug.besucht.size / flug.ziele.length : 0));

            const weit = sitzt ? 1.5 : 2;
            platz.set(ort.x - Math.sin(richtung) * weit, ort.y + (sitzt ? 0.75 : 1.05), ort.z - Math.cos(richtung) * weit);
            platz.y = Math.max(platz.y, flug.bodenhoehe(platz.x, platz.z) + 1.1);
            if (!f.kameraort) f.kameraort = platz.clone();
            f.kameraort.lerp(platz, ruhig ? 1 : 1 - Math.exp(-dt * 2.6));
            kamera.position.copy(f.kameraort);
            kamera.lookAt(blick.set(ort.x + Math.sin(richtung) * 0.8, ort.y + 0.1, ort.z + Math.cos(richtung) * 0.8));
            kamera.updateMatrixWorld();
            zeigeZiele(breite, hoehe);
            return flug.fertig && f.zeit > f.jagdAb + JAGD === Number.isFinite(f.jagdAb);
        },
        // Rückgabe: Hat das Insekt etwas gefunden?
        beende()
        {
            const satt = Boolean(f.orte) && f.flug.fertig;
            for (const mesh of Object.values(f.held).flat()) if (mesh.isInstancedMesh) mesh.visible = false;
            for (const p of gruppe.blattlaus.plaetze) p.versteckt = false;
            gruppe.blattlaus.gezeichnet = -1;
            f.knopfplatz.innerHTML = '';
            f.knopfplatz.onclick = null;
            f = null;
            return satt;
        },
    };
}
