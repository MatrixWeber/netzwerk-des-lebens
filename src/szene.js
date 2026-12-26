import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ARTEN, VERBINDUNGEN } from './arten.js';
import { gestalt } from './gestalten.js';

const RADIUS = 26;
const TIEFE = 5;
const IMPULS_DAUER = 5;

// anzahl: sichtbare Exemplare bei 100 %. ort: Mittelpunkt für Marke und Verbindungen.
const DARSTELLUNG = {
    blumen: { anzahl: 460, ort: [2, 2.4, 13], art: 'pflanze', groesse: 1, klick: 16 },
    eiche: { anzahl: 26, ort: [-3, 9.4, -17], art: 'pflanze', groesse: 1.15, klick: 0 },
    hummel: { anzahl: 44, ort: [-5, 4.4, 5], art: 'flug', groesse: 1.15, weite: 14, hoehe: 1.1, tempo: 0.5, schlag: 48, ausschlag: 0.5, klick: 24 },
    falter: { anzahl: 40, ort: [17, 6, 8], art: 'flug', groesse: 1.05, weite: 12, hoehe: 2.2, tempo: 0.4, schlag: 13, ausschlag: 0.6, klick: 24 },
    blattlaus: { anzahl: 110, ort: [-13, 2.4, 11], art: 'pflanze', groesse: 1.1, klick: 18 },
    marienkaefer: { anzahl: 46, ort: [-17, 3.2, 1], art: 'krabbel', groesse: 1, klick: 24 },
    regenwurm: { anzahl: 54, ort: [8, -1.8, 25.2], art: 'boden', groesse: 1.15, klick: 26 },
    pilze: { anzahl: 90, ort: [12, 2.4, -7], art: 'pflanze', groesse: 1.25, klick: 22 },
    kohlmeise: { anzahl: 12, ort: [-13, 9, -8], art: 'flug', groesse: 1.25, weite: 11, hoehe: 7, tempo: 0.42, schlag: 15, ausschlag: 0.7, klick: 30 },
    fledermaus: { anzahl: 12, ort: [10, 11.5, -10], art: 'flug', groesse: 1.35, weite: 12, hoehe: 9.5, tempo: 0.55, schlag: 11, ausschlag: 0.7, klick: 30 },
};
const BLUETEN = ['#ffffff', '#f58fb0', '#a98be8', '#ff7a59', '#fff0a8', '#86a9f5'];

// Fester Startwert: Die Wiese sieht bei jedem Laden gleich aus.
function zufall(a)
{
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function bodenhoehe(x, z)
{
    return Math.sin(x * 0.19) * 0.5 + Math.cos(z * 0.16 + x * 0.07) * 0.55 + Math.max(0, -z - 6) * 0.06;
}

function baueInsel()
{
    const gruppe = new THREE.Group();
    const r = zufall(3);
    const ringe = 20;
    const segmente = 72;
    const punkt = (i, j) => {
        const a = (j % segmente) / segmente * Math.PI * 2;
        const d = i / ringe * RADIUS;
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        return [x, bodenhoehe(x, z), z];
    };
    const ecken = [];
    const farben = [];
    const c = new THREE.Color();
    for (let i = 0; i < ringe; i++)
    {
        for (let j = 0; j < segmente; j++)
        {
            for (const dreieck of [[[i, j], [i + 1, j + 1], [i + 1, j]], [[i, j], [i, j + 1], [i + 1, j + 1]]])
            {
                c.setHSL(0.25 + r() * 0.025, 0.58, 0.3 + r() * 0.05);
                for (const [a, b] of dreieck) { ecken.push(...punkt(a, b)); farben.push(c.r, c.g, c.b); }
            }
        }
    }
    const flaeche = new THREE.BufferGeometry();
    flaeche.setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3));
    flaeche.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
    flaeche.computeVertexNormals();
    const boden = new THREE.Mesh(flaeche, new THREE.MeshLambertMaterial({ vertexColors: true }));
    boden.receiveShadow = true;
    gruppe.add(boden);

    const schichten = ['#5a7a33', '#4a3323', '#5c402b', '#76543a', '#8f6d4c'];
    const tiefen = [0, 0.35, 1.5, 2.8, 4, TIEFE];
    const seite = [];
    const seitenfarben = [];
    const rand = (k, j) => {
        const a = (j % segmente) / segmente * Math.PI * 2;
        const d = RADIUS - tiefen[k] * 0.45 - (k > 1 ? Math.sin(j * 2.3 + k) * 0.18 : 0);
        return [Math.cos(a) * d, bodenhoehe(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS) * (1 - tiefen[k] / TIEFE) - tiefen[k], Math.sin(a) * d];
    };
    for (let k = 0; k < schichten.length; k++)
    {
        for (let j = 0; j < segmente; j++)
        {
            c.set(schichten[k]).offsetHSL(0, 0, (r() - 0.5) * 0.03);
            for (const [a, b] of [[k, j], [k, j + 1], [k + 1, j + 1], [k, j], [k + 1, j + 1], [k + 1, j]])
            {
                seite.push(...rand(a, b));
                seitenfarben.push(c.r, c.g, c.b);
            }
        }
    }
    const schnitt = new THREE.BufferGeometry();
    schnitt.setAttribute('position', new THREE.Float32BufferAttribute(seite, 3));
    schnitt.setAttribute('color', new THREE.Float32BufferAttribute(seitenfarben, 3));
    schnitt.computeVertexNormals();
    gruppe.add(new THREE.Mesh(schnitt, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

    const halm = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, 0.03, 0.6, 0.05, 0, 0, -0.05, 0, 0, 0.05, 0.06, 0.45, 0], 3));
    halm.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const gras = new THREE.InstancedMesh(halm, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 6000);
    const o = new THREE.Object3D();
    for (let i = 0; i < gras.count; i++)
    {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * (RADIUS - 0.3);
        o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
        o.position.y = bodenhoehe(o.position.x, o.position.z) - 0.05;
        o.rotation.y = r() * 6.3;
        o.scale.setScalar(0.6 + r() * 0.8);
        o.updateMatrix();
        gras.setMatrixAt(i, o.matrix);
        gras.setColorAt(i, c.setHSL(0.23 + r() * 0.06, 0.55, 0.3 + r() * 0.12));
    }
    gruppe.add(gras);
    return { gruppe, boden, gras };
}

function artMaterial(d)
{
    const uniforms = { uZeit: { value: 0 }, uBlass: { value: 0 } };
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: d.art === 'flug' ? THREE.DoubleSide : THREE.FrontSide });
    material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = `attribute float fluegel;\nuniform float uZeit;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.y += fluegel * abs(position.x) * sin(uZeit * ${(d.schlag ?? 0).toFixed(1)} + float(gl_InstanceID) * 1.7) * ${(d.ausschlag ?? 0).toFixed(2)};
            ${d.art === 'pflanze' ? 'transformed.x += sin(uZeit * 1.3 + instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.3) * position.y * 0.035;' : ''}`);
        s.fragmentShader = `uniform float uBlass;\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * 0.7 + 0.16), uBlass);`);
    };
    material.customProgramCacheKey = () => JSON.stringify([d.art, d.schlag, d.ausschlag]);
    return { material, uniforms };
}

function platziere(id, d, i, r)
{
    const p = { phase: r() * 100, dreh: r() * Math.PI * 2, groesse: d.groesse * (0.8 + r() * 0.4), pos: new THREE.Vector3() };
    const aufRing = (von, bis, winkelVon, winkelBis) => {
        const a = winkelVon + r() * (winkelBis - winkelVon);
        const q = Math.sqrt(von * von + r() * (bis * bis - von * von));
        p.pos.set(Math.cos(a) * q, 0, Math.sin(a) * q);
    };
    if (id === 'eiche')
    {
        if (i % 9 === 4) p.pos.set(i % 2 ? 20 : -20.5, 0, 3 + (i % 5));
        else aufRing(15, 24, Math.PI * 1.03, Math.PI * 1.97);
        p.groesse *= 0.85 + r() * 0.35;
    }
    else if (id === 'pilze') aufRing(9, 23, Math.PI * 1.02, Math.PI * 2.02);
    else if (id === 'blattlaus') aufRing(3, 24.5, -0.2, Math.PI * 1.2);
    else if (d.art === 'boden')
    {
        const a = r() * Math.PI * 2;
        const t = 0.7 + r() * 2.9;
        const q = RADIUS - t * 0.45 + 0.02;
        p.pos.set(Math.cos(a) * q, bodenhoehe(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS) * (1 - t / TIEFE) - t, Math.sin(a) * q);
        p.dreh = Math.PI / 2 - a;
        p.kipp = (r() - 0.5) * 1.6;
        return p;
    }
    else aufRing(0, 24.5, -0.25, Math.PI * 1.25);
    p.pos.y = bodenhoehe(p.pos.x, p.pos.z);
    if (d.art === 'flug')
    {
        const a = r() * Math.PI * 2;
        const q = Math.sqrt(r()) * d.weite;
        p.pos.set(d.ort[0] * 0.6 + Math.cos(a) * q, d.hoehe * (0.75 + r() * 0.6), d.ort[2] * 0.7 + Math.sin(a) * q);
    }
    return p;
}

function flugbahn(p, d, t, ziel)
{
    const s = t * d.tempo + p.phase;
    ziel.set(
        p.pos.x + Math.sin(s) * 3 + Math.sin(s * 2.3 + p.dreh) * 0.9,
        0,
        p.pos.z + Math.cos(s * 0.83 + p.dreh) * 3 + Math.sin(s * 1.9) * 0.9,
    );
    const zuWeit = Math.hypot(ziel.x, ziel.z) / (RADIUS - 1.5);
    if (zuWeit > 1) { ziel.x /= zuWeit; ziel.z /= zuWeit; }
    ziel.y = bodenhoehe(ziel.x, ziel.z) + p.pos.y + Math.sin(s * 2.7) * 0.35;
    return ziel;
}

function baueHimmel()
{
    return new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vP;
            void main() {
                float h = vP.y;
                vec3 c = mix(vec3(0.95, 0.62, 0.42), vec3(0.62, 0.45, 0.55), smoothstep(-0.12, 0.22, h));
                c = mix(c, vec3(0.20, 0.23, 0.42), smoothstep(0.15, 0.75, h));
                c = mix(c, vec3(0.30, 0.27, 0.40), smoothstep(-0.05, -0.7, h));
                float sonne = max(dot(vP, normalize(vec3(-0.75, 0.2, -0.62))), 0.0);
                c += vec3(1.0, 0.62, 0.28) * (pow(sonne, 9.0) * 0.4 + pow(sonne, 220.0) * 0.7);
                gl_FragColor = vec4(c, 1.0);
            }`,
    }));
}

function baueVerbindung(v)
{
    const a = new THREE.Vector3(...DARSTELLUNG[v.von].ort);
    const b = new THREE.Vector3(...DARSTELLUNG[v.zu].ort);
    const quer = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 1, 0)).normalize();
    // Seitlicher Versatz trennt Hin- und Rückrichtung desselben Paars.
    const mitte = a.clone().lerp(b, 0.5).addScaledVector(quer, 1.6);
    mitte.y += 2 + a.distanceTo(b) * 0.22;
    const kurve = new THREE.QuadraticBezierCurve3(a, mitte, b);
    const farbe = v.typ === 'foerdert' ? '#ffe28a' : '#ff7f66';
    const material = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    const gruppe = new THREE.Group();
    if (v.typ === 'foerdert') gruppe.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, 0.07, 5), material));
    else
    {
        const n = Math.round(kurve.getLength() / 0.65);
        const punkte = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), material, n);
        const m = new THREE.Matrix4();
        for (let i = 0; i < n; i++) punkte.setMatrixAt(i, m.setPosition(kurve.getPointAt((i + 0.5) / n)));
        gruppe.add(punkte);
    }
    const laeufer = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, depthTest: false }));
    laeufer.renderOrder = 1;
    gruppe.add(laeufer);
    gruppe.visible = false;
    return { v, kurve, material, gruppe, laeufer, farbe, deckkraft: 0, impulsAb: -Infinity, phase: a.x * 0.37 + b.z * 0.21 };
}

export function erzeugeSzene(canvas, marken, beiAuswahl)
{
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    const szene = new THREE.Scene();
    szene.fog = new THREE.Fog('#b98c86', 60, 150);
    const kamera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    kamera.position.set(7, 19, 59);
    const steuerung = new OrbitControls(kamera, canvas);
    steuerung.target.set(0, 1.5, 0);
    Object.assign(steuerung, { enableDamping: true, minDistance: 9, maxDistance: 85, maxPolarAngle: Math.PI * 0.56, enablePan: false });

    szene.add(baueHimmel());
    szene.add(new THREE.HemisphereLight('#c9c4f0', '#7a6a4a', 2.1));
    const sonne = new THREE.DirectionalLight('#ffc48a', 3.2);
    sonne.position.set(-34, 24, 14);
    sonne.castShadow = true;
    sonne.shadow.mapSize.set(2048, 2048);
    Object.assign(sonne.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
    sonne.shadow.normalBias = 0.12;
    szene.add(sonne);

    const insel = baueInsel();
    szene.add(insel.gruppe);

    const gruppen = ARTEN.map(({ id }, nummer) => {
        const d = DARSTELLUNG[id];
        const r = zufall(100 + nummer);
        const { material, uniforms } = artMaterial(d);
        const mesh = new THREE.InstancedMesh(gestalt(id), material, d.anzahl * 2);
        mesh.frustumCulled = false;
        mesh.castShadow = id === 'eiche';
        const plaetze = Array.from({ length: d.anzahl * 2 }, (_, i) => platziere(id, d, i, r));
        if (id === 'blumen')
        {
            const c = new THREE.Color();
            for (let i = 0; i < plaetze.length; i++) mesh.setColorAt(i, c.set(BLUETEN[Math.floor(r() * BLUETEN.length)]));
        }
        szene.add(mesh);
        return { id, d, mesh, uniforms, plaetze, gezeigt: 1, gezeichnet: -1, ort: new THREE.Vector3(...d.ort), marke: marken[id] };
    });
    const verbindungen = VERBINDUNGEN.map(baueVerbindung);
    for (const { gruppe } of verbindungen) szene.add(gruppe);

    const wenigBewegung = window.matchMedia('(prefers-reduced-motion: reduce)');
    const o = new THREE.Object3D();
    const voraus = new THREE.Vector3();
    const projiziert = new THREE.Vector3();
    const feucht = new THREE.Color();
    let breite = 1;
    let hoehe = 1;
    let versatz = 0;
    let uhr = 0;
    let bewegung = 0;
    let blickziel = null;
    let schattenBei = -1;

    function setzeExemplare(g)
    {
        const { d, mesh, plaetze } = g;
        const ruhend = d.art === 'pflanze' || d.art === 'boden';
        if (ruhend && g.gezeichnet === g.gezeigt) return;
        g.gezeichnet = g.gezeigt;
        const sichtbar = g.gezeigt * d.anzahl;
        mesh.count = Math.min(plaetze.length, Math.ceil(sichtbar));
        for (let i = 0; i < mesh.count; i++)
        {
            const p = plaetze[i];
            o.rotation.set(0, p.dreh, 0);
            if (d.art === 'flug')
            {
                flugbahn(p, d, bewegung, o.position);
                o.lookAt(flugbahn(p, d, bewegung + 0.12, voraus));
            }
            else if (d.art === 'krabbel')
            {
                const a = bewegung * 0.12 + p.phase;
                o.position.set(p.pos.x + Math.cos(a) * 1.2, 0, p.pos.z + Math.sin(a) * 1.2);
                o.position.y = bodenhoehe(o.position.x, o.position.z) + 0.22;
                o.rotation.y = -a;
            }
            else
            {
                o.position.copy(p.pos);
                if (p.kipp) { o.rotation.order = 'YXZ'; o.rotation.z = p.kipp; }
            }
            o.scale.setScalar(p.groesse * Math.min(1, sichtbar - i));
            o.updateMatrix();
            mesh.setMatrixAt(i, o.matrix);
        }
        o.rotation.order = 'XYZ';
        mesh.instanceMatrix.needsUpdate = true;
        // three.js merkt sich die Hülle für Raycasts; sie gilt nur für die alte Anzahl.
        mesh.boundingSphere = null;
        if (g.id === 'eiche' && Math.abs(schattenBei - g.gezeigt) > 0.02)
        {
            schattenBei = g.gezeigt;
            renderer.shadowMap.needsUpdate = true;
        }
    }

    function aufBildschirm(v)
    {
        projiziert.copy(v).project(kamera);
        return { x: (projiziert.x + 1) / 2 * breite, y: (1 - projiziert.y) / 2 * hoehe, vorn: projiziert.z < 1 };
    }

    function artBei(x, y)
    {
        let beste = null;
        const m = new THREE.Matrix4();
        const v = new THREE.Vector3();
        for (const g of gruppen)
        {
            if (!g.d.klick) continue;
            for (let i = 0; i < g.mesh.count; i++)
            {
                g.mesh.getMatrixAt(i, m);
                v.setFromMatrixPosition(m);
                if (g.d.art === 'pflanze') v.y += 0.6;
                const p = aufBildschirm(v);
                const wert = Math.hypot(p.x - x, p.y - y) / g.d.klick;
                if (p.vorn && wert < 1 && (!beste || wert < beste.wert)) beste = { id: g.id, wert, tiefe: v.distanceTo(kamera.position) };
            }
        }
        const strahl = new THREE.Raycaster();
        strahl.setFromCamera(new THREE.Vector2(x / breite * 2 - 1, 1 - y / hoehe * 2), kamera);
        const baum = strahl.intersectObject(gruppen.find((g) => g.id === 'eiche').mesh)[0];
        const grund = strahl.intersectObject(insel.gruppe.children[1])[0] ?? strahl.intersectObject(insel.boden)[0];
        if (baum && (!grund || baum.distance < grund.distance) && (!beste || baum.distance < beste.tiefe - 2)) return 'eiche';
        // Tiere auf der abgewandten Seite der Insel sind nicht anklickbar.
        if (beste && grund && grund.distance < beste.tiefe - 6) return null;
        return beste?.id ?? null;
    }

    let druck = null;
    canvas.addEventListener('pointerdown', (e) => { druck = e.isPrimary ? [e.clientX, e.clientY] : null; });
    canvas.addEventListener('pointerup', (e) => {
        if (!druck || Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 6) return;
        const rahmen = canvas.getBoundingClientRect();
        beiAuswahl(artBei(e.clientX - rahmen.left, e.clientY - rahmen.top));
    });
    steuerung.addEventListener('start', () => { blickziel = null; });

    function groesse()
    {
        breite = canvas.clientWidth;
        hoehe = canvas.clientHeight;
        renderer.setSize(breite, hoehe, false);
        kamera.aspect = breite / hoehe;
        kamera.fov = breite < hoehe ? 62 : breite < 1200 ? 52 : 42;
        // Die Szene sitzt in der Mitte der freien Fläche, nicht unter Leisten und Karten.
        kamera.setViewOffset(breite, hoehe, versatz, breite > 900 ? hoehe * 0.075 : 0, breite, hoehe);
    }
    new ResizeObserver(groesse).observe(canvas);
    groesse();

    return {
        setzeVersatz(px)
        {
            versatz = px;
            groesse();
        },
        blickeAuf(id)
        {
            blickziel = id ? new THREE.Vector3(...DARSTELLUNG[id].ort).multiplyScalar(0.35) : new THREE.Vector3(0, 1.5, 0);
        },
        impuls(eintrag)
        {
            for (const vb of verbindungen)
            {
                const ausgehend = vb.v.von === eintrag.art && vb.v.typ === 'foerdert';
                const ausloesend = vb.v.von === eintrag.ursacheArt && vb.v.zu === eintrag.art;
                if (ausgehend || ausloesend) vb.impulsAb = uhr;
            }
        },
        ruhe()
        {
            for (const vb of verbindungen) vb.impulsAb = -Infinity;
        },
        zeichne(dt, modell, { auswahl, alleLinien, pausiert })
        {
            uhr += dt;
            const ruhig = wenigBewegung.matches;
            if (!pausiert) bewegung += dt * (ruhig ? 0.15 : 1);
            for (const g of gruppen)
            {
                const ziel = modell.bestand[g.id];
                g.gezeigt = Math.abs(ziel - g.gezeigt) < 0.002 ? ziel : g.gezeigt + (ziel - g.gezeigt) * (1 - Math.exp(-dt * 4));
                g.uniforms.uZeit.value = ruhig ? 0 : bewegung;
                g.uniforms.uBlass.value = Math.min(1, Math.max(0, (0.85 - g.gezeigt) / 0.65));
                setzeExemplare(g);
            }
            const nass = Math.min(1, modell.regler.feuchtigkeit / 45);
            insel.boden.material.color.lerp(feucht.setRGB(1.75 - 0.75 * nass, 1.2 - 0.2 * nass, 0.8 + 0.2 * nass), 1 - Math.exp(-dt * 2));
            insel.gras.material.color.copy(insel.boden.material.color);

            for (const vb of verbindungen)
            {
                const alter = uhr - vb.impulsAb;
                const impuls = alter < IMPULS_DAUER;
                const gewaehlt = auswahl && (vb.v.von === auswahl || vb.v.zu === auswahl);
                const soll = impuls ? 0.95 : gewaehlt ? 0.85 : alleLinien ? (auswahl ? 0.12 : 0.5) : 0;
                vb.deckkraft += (soll - vb.deckkraft) * (1 - Math.exp(-dt * 6));
                vb.gruppe.visible = vb.deckkraft > 0.02;
                if (!vb.gruppe.visible) continue;
                vb.material.opacity = vb.deckkraft;
                vb.laeufer.material.opacity = vb.deckkraft;
                vb.laeufer.material.color.set(impuls ? '#ff3b1f' : vb.farbe);
                vb.laeufer.scale.setScalar(impuls ? 1.5 : 1);
                const t = ruhig ? 0.7 : impuls ? alter / 1.6 % 1 : (uhr * 0.22 + vb.phase + 100) % 1;
                vb.laeufer.position.copy(vb.kurve.getPointAt(t));
            }

            if (blickziel)
            {
                steuerung.target.lerp(blickziel, ruhig ? 1 : 1 - Math.exp(-dt * 3));
                if (steuerung.target.distanceTo(blickziel) < 0.05) blickziel = null;
            }
            steuerung.update();
            renderer.render(szene, kamera);
            for (const g of gruppen)
            {
                const p = aufBildschirm(g.ort);
                g.marke.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
                g.marke.style.visibility = p.vorn ? 'visible' : 'hidden';
            }
        },
    };
}
