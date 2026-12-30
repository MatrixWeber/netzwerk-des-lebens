import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ARTEN, VERBINDUNGEN } from './arten.js';
import { baueBegleiter } from './eichhoernchen.js';
import { baueFahrt, BAU, DAUER, zurWiese } from './fahrt.js';
import { kargheit } from './modell.js';
import { gestalt, laubTextur, zufall } from './gestalten.js';
import { baueStimmung } from './stimmung.js';
import { baueInsektenflug } from './insektenflug.js';
import { entzerre } from './marken.js';
import { baueRegen } from './regen.js';

const RADIUS = 26;
const TIEFE = 5;
const IMPULS_DAUER = 5;
// Einzelbaum am Wiesenrand, der bei schwindenden Eichen am längsten steht
const HEIMATBAUM = 4;
const HALME = 36000;
// Zusätzliche Halme entlang der Kamerafahrt, nur während der Fahrt sichtbar
const HALME_NAH = 16000;
// Bleiben beim Nachtfalterflug unsichtbar
const TAGAKTIV = ['hummel', 'kohlmeise', 'marienkaefer'];
const OBEN = new THREE.Vector3(0, 1, 0);
const SONNE = new THREE.Vector3(-0.76, 0.46, -0.3).normalize();

// anzahl: sichtbare Exemplare bei 100 %. ort: Mittelpunkt für Marke und Verbindungen.
const DARSTELLUNG = {
    blumen: { anzahl: 460, ort: [2, 2.4, 13], art: 'pflanze', groesse: 1, klick: 16 },
    eiche: { anzahl: 26, ort: [-3, 16.3, -17], art: 'pflanze', groesse: 1.15, klick: 0 },
    hummel: { anzahl: 44, ort: [-5, 4.4, 5], art: 'flug', groesse: 1.15, weite: 14, hoehe: 1.1, tempo: 0.3, schlag: 70, ausschlag: 0.75, klick: 24 },
    falter: { anzahl: 40, ort: [17, 6, 8], art: 'flug', groesse: 1.05, weite: 12, hoehe: 2.2, tempo: 0.4, kreis: 3, schlag: 15, ausschlag: 0.95, klick: 24 },
    blattlaus: { anzahl: 110, ort: [-13, 2.4, 11], art: 'pflanze', groesse: 1.1, klick: 18 },
    marienkaefer: { anzahl: 46, ort: [-17, 3.2, 1], art: 'krabbel', groesse: 1, klick: 24 },
    regenwurm: { anzahl: 54, ort: [8, -1.8, 25.2], art: 'boden', groesse: 1.15, klick: 26 },
    pilze: { anzahl: 90, ort: [12, 2.4, -7], art: 'pflanze', groesse: 1.25, klick: 22 },
    kohlmeise: { anzahl: 12, ort: [-13, 13.5, -8], art: 'flug', groesse: 1.25, weite: 9, hoehe: 11.5, tempo: 0.42, kreis: 8, schlag: 17, ausschlag: 0.8, klick: 30 },
    fledermaus: { anzahl: 12, ort: [10, 17.5, -10], art: 'flug', groesse: 1.35, weite: 9, hoehe: 14, tempo: 0.5, kreis: 7, schlag: 12, ausschlag: 0.75, klick: 30 },
};
// Farben je Blütenform: Margerite, Mohn, Flockenblume
const BLUETEN = [['#ffffff', '#fffaf0', '#f9dfe6'], ['#e2331c', '#d8281a', '#f0532a'], ['#8d63d6', '#a75fc9', '#5f7be0']];

const RAUSCHEN = `
    float streu(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.23, 0.37)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float rauschen(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(streu(i), streu(i + vec3(1,0,0)), f.x), mix(streu(i + vec3(0,1,0)), streu(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(streu(i + vec3(0,0,1)), streu(i + vec3(1,0,1)), f.x), mix(streu(i + vec3(0,1,1)), streu(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float wolkig(vec3 p) { return rauschen(p) * 0.53 + rauschen(p * 2.1 + 3.1) * 0.29 + rauschen(p * 4.3 + 7.7) * 0.18; }
`;
// Feine Höhen für die Nahansicht. vViewPosition ist erst nach den three.js-Bausteinen bekannt.
const RELIEF = `
    vec3 relief(vec3 n, float h) {
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 a = cross(dy, n), b = cross(n, dx);
        float det = dot(dx, a);
        return normalize(abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b));
    }
`;
// Böen ziehen als breite Wellen über die Wiese, dazu zittert jede Pflanze für sich.
const WIND = `
    uniform float uZeit;
    vec3 wind(vec2 p) {
        float boe = 0.5 + 0.5 * sin(dot(p, vec2(0.21, 0.12)) - uZeit * 1.25 + sin(p.y * 0.17 + uZeit * 0.31) * 1.4);
        float zittern = sin(uZeit * 3.1 + p.x * 1.7 + p.y * 2.3) * 0.16;
        return vec3(boe * 0.75 + zittern - 0.1, 0.0, boe * 0.3 + zittern * 0.6);
    }
    vec3 lokalerWind(mat4 m) { return wind(m[3].xz) * mat3(m) / dot(m[0].xyz, m[0].xyz); }
`;
// Blätter und Halme leuchten gegen die Sonne.
const GEGENLICHT = `
    uniform vec3 uSonne;
    vec3 gegenlicht(vec3 farbe, vec3 blick) {
        float g = max(dot(normalize(-blick), normalize((viewMatrix * vec4(uSonne, 0.0)).xyz)), 0.0);
        return farbe * vec3(1.0, 0.8, 0.35) * (0.1 + 1.5 * g * g * g);
    }
`;

function waldanteil(x, z)
{
    return THREE.MathUtils.smoothstep(-z + Math.sin(x * 0.4) * 1.5, 6, 13);
}

export function bodenhoehe(x, z)
{
    return Math.sin(x * 0.19) * 0.5 + Math.cos(z * 0.16 + x * 0.07) * 0.55 + Math.max(0, -z - 6) * 0.06;
}

function bodenMaterial(zeichnung, uniforms, optionen)
{
    const material = new THREE.MeshStandardMaterial({ roughness: 0.95, ...optionen });
    material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = `varying vec3 vOrt;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position;');
        s.fragmentShader = `uniform float uKarg;\nuniform float uDurst;\nvarying vec3 vOrt;\n${RAUSCHEN}\n${s.fragmentShader}`
            .replace('void main() {', `${RELIEF}\nvoid main() {`)
            .replace('#include <color_fragment>', `${zeichnung}
                float nah = smoothstep(9.0, 2.0, length(vViewPosition));
                float krume = nah > 0.0 ? wolkig(vOrt * 15.0) : 0.5;
                diffuseColor.rgb *= f * mix(1.0, 0.35 + 1.3 * krume, nah);`)
            .replace('#include <normal_fragment_maps>', `
                float hier = rauschen(vOrt * 5.0);
                vec3 hang = vec3(rauschen(vOrt * 5.0 + vec3(0.3, 0, 0)), rauschen(vOrt * 5.0 + vec3(0, 0.3, 0)), rauschen(vOrt * 5.0 + vec3(0, 0, 0.3))) - hier;
                normal = normalize(normal - mat3(viewMatrix) * hang * 1.3);
                normal = relief(normal, krume * 0.05 * nah);`);
    };
    material.customProgramCacheKey = () => zeichnung;
    return material;
}

function baueInsel()
{
    const gruppe = new THREE.Group();
    const r = zufall(3);
    const uniforms = { uZeit: { value: 0 }, uSonne: { value: SONNE }, uKarg: { value: 0 }, uDurst: { value: 0 }, uEichel: { value: new THREE.Vector2(999, 999) } };
    const segmente = 180;
    const flaeche = new THREE.RingGeometry(0.001, RADIUS, segmente, 60).rotateX(-Math.PI / 2);
    const p = flaeche.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, bodenhoehe(p.getX(i), p.getZ(i)));
    flaeche.computeVertexNormals();
    const boden = new THREE.Mesh(flaeche, bodenMaterial(`
        float grob = wolkig(vOrt * vec3(0.35)), fein = wolkig(vOrt * vec3(3.2));
        float wald = smoothstep(6.0, 13.0, -vOrt.z + (grob - 0.5) * 9.0);
        vec3 f = mix(vec3(0.045, 0.075, 0.018), vec3(0.10, 0.135, 0.032), grob);
        f = mix(f, mix(vec3(0.05, 0.034, 0.018), vec3(0.15, 0.085, 0.035), fein), wald * 0.8);
        f = mix(f, vec3(0.11, 0.075, 0.04), smoothstep(0.6, 0.75, grob) * 0.55);
        // Ausgetrocknete Erde reißt in Schollen auf.
        float risse = smoothstep(0.5, 1.0, uDurst) * (1.0 - wald * 0.6);
        if (risse > 0.0) {
        vec2 schief = vOrt.xz * 1.15 + (vec2(rauschen(vOrt * 2.3), rauschen(vOrt * 2.3 + 9.0)) - 0.5) * 0.9;
        float d1 = 9.0, d2 = 9.0;
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
            vec2 zelle = floor(schief) + vec2(a, b);
            float w = distance(schief, zelle + vec2(streu(vec3(zelle, 1.0)), streu(vec3(zelle, 2.0))));
            if (w < d1) { d2 = d1; d1 = w; } else d2 = min(d2, w);
        }
        f = mix(f, vec3(0.17, 0.115, 0.062), risse * 0.55);
        f *= 1.0 - 0.8 * risse * smoothstep(0.09, 0.02, d2 - d1);
        }
        f = mix(f, vec3(0.12, 0.09, 0.05), smoothstep(0.75, 0.35, grob + 0.4 - uKarg * 0.5) * uKarg * (1.0 - wald * 0.7)) * (0.65 + 0.7 * fein);
`, uniforms));
    boden.receiveShadow = true;
    // Zuletzt gezeichnet, damit verdeckter Boden keine Rechenzeit kostet.
    boden.renderOrder = 1;
    gruppe.add(boden);

    // Unter den Erdschichten läuft die Insel als Fels spitz zu.
    const profil = [[0, 0], [0.12, 0], [0.4, 0.12], [1.5, 0.6], [2.8, 1.2], [4, 1.8], [TIEFE, 2.6], [6.2, 6], [7.6, 11.5], [8.8, 18], [9.6, RADIUS]];
    const seite = [];
    const index = [];
    for (let k = 0; k < profil.length; k++)
    {
        const [t, ein] = profil[k];
        for (let j = 0; j < segmente; j++)
        {
            const a = j / segmente * Math.PI * 2;
            const zacken = k > 6 ? (Math.sin(j * 0.7 + k) + Math.sin(j * 1.9 + k * 3)) * 0.45 : k > 2 ? Math.sin(j * 0.9 + k) * 0.07 : 0;
            const q = Math.max(0, RADIUS - ein + (ein < RADIUS ? zacken : 0));
            const rand = bodenhoehe(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS) * Math.max(0, 1 - t / TIEFE);
            seite.push(Math.cos(a) * q, rand - t - (k > 6 ? zacken : 0), Math.sin(a) * q);
            if (k === profil.length - 1) continue;
            const [e, f] = [k * segmente + j, k * segmente + (j + 1) % segmente];
            index.push(e, f, e + segmente, f, f + segmente, e + segmente);
        }
    }
    const schnitt = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seite, 3));
    schnitt.setIndex(index);
    schnitt.computeVertexNormals();
    gruppe.add(new THREE.Mesh(schnitt, bodenMaterial(`
        float grob = wolkig(vOrt * 0.55), fein = wolkig(vOrt * 3.5);
        float t = -vOrt.y + (grob - 0.5) * 1.3;
        vec3 f = mix(vec3(0.09, 0.055, 0.03), vec3(0.2, 0.115, 0.06), smoothstep(0.6, 1.5, t));
        f = mix(f, vec3(0.34, 0.205, 0.105), smoothstep(2.0, 3.0, t));
        f = mix(f, vec3(0.25, 0.22, 0.2), smoothstep(4.0, 5.0, t));
        f *= 0.55 + 0.9 * fein;
        float stein = smoothstep(0.7, 0.76, rauschen(vOrt * vec3(1.5, 2.3, 1.5) + 4.0)) * smoothstep(0.9, 1.8, t);
        f = mix(f, vec3(0.4, 0.36, 0.31) * (0.7 + 0.5 * fein), stein);
        float wurzel = smoothstep(0.035, 0.0, abs(rauschen(vOrt * vec3(1.6, 0.55, 1.6)) - 0.5)) * smoothstep(2.6, 0.6, t);
        f = mix(f, vec3(0.34, 0.25, 0.15), wurzel * 0.6);
`, uniforms, { side: THREE.DoubleSide })));

    const halme = [];
    const normalen = [];
    const spalten = [];
    for (let k = 0; k <= 3; k++)
    {
        const t = k / 3;
        for (const s of k < 3 ? [-1, 1] : [0])
        {
            halme.push(s * 0.026 * (1 - t * 0.55), t * 0.62, t * t * 0.2);
            normalen.push(s * 0.35, 1, 0.25);
        }
        if (k < 2) spalten.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    spalten.push(4, 5, 6);
    const halm = new THREE.BufferGeometry();
    halm.setAttribute('position', new THREE.Float32BufferAttribute(halme, 3));
    halm.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
    halm.setIndex(spalten);
    const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.7 });
    material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = `uniform float uKarg;\nuniform float uDurst;\nuniform vec2 uEichel;\nvarying float vHoch;\nvarying float vDuerr;\n${WIND}\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
            vHoch = position.y / 0.62;
            // Halme vergilben fleckenweise nacheinander, ein Teil verschwindet ganz.
            float los = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
            vec2 stelle = instanceMatrix[3].xz;
            float fleck = 0.5 + 0.25 * sin(stelle.x * 0.55 + sin(stelle.y * 0.4) * 2.0) + 0.25 * sin(stelle.y * 0.7 - stelle.x * 0.25);
            float schwelle = los * 0.5 + fleck * 0.5;
            vDuerr = smoothstep(schwelle, schwelle + 0.25, uKarg * 1.25);
            transformed *= 1.0 - vDuerr * (fract(los * 57.0) < 0.3 + 0.5 * smoothstep(0.85, 1.0, uDurst) ? 1.0 : 0.12);
            // Ohne Regen wird es nach und nach matt und strohig, erholt sich aber wieder.
            float matt = smoothstep(schwelle * 0.6, schwelle * 0.6 + 0.4, uDurst);
            transformed.y *= 1.0 - 0.28 * matt;
            transformed.z += matt * vHoch * vHoch * 0.22;
            vDuerr = max(vDuerr, matt * 0.8);
            // Um die Eichel herum ist das Gras niedergedrückt.
            transformed *= mix(0.12, 1.0, smoothstep(0.25, 0.75, distance(stelle, uEichel)));
            transformed.x *= mix(0.4, 1.0, smoothstep(0.5, 6.0, distance(cameraPosition.xz, stelle)));
            transformed += lokalerWind(instanceMatrix) * vHoch * vHoch * 0.3;`);
        s.fragmentShader = `varying float vHoch;\nvarying float vDuerr;\n${GEGENLICHT}\n${s.fragmentShader}`
            .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.27, 0.12), vDuerr * 0.85) * mix(0.28, 1.25, vHoch);')
            .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gegenlicht(diffuseColor.rgb, vViewPosition) * vHoch;');
    };
    const gras = new THREE.InstancedMesh(halm, material, HALME + HALME_NAH);
    gras.receiveShadow = true;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < gras.count; i++)
    {
        let x;
        let z;
        do
        {
            const a = r() * Math.PI * 2;
            const nah = i >= HALME;
            const d = nah ? r() * 10 : Math.sqrt(r()) * (RADIUS - 0.1);
            x = Math.cos(a) * d - (nah ? 14.5 : 0);
            z = Math.sin(a) * d + (nah ? 9 : 0);
        } while (Math.hypot(x, z) > RADIUS - 0.1 || r() < waldanteil(x, z) * 0.82);
        const fleck = 0.5 + 0.25 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) + 0.25 * Math.sin(z * 0.9 + x * 0.3);
        o.position.set(x, bodenhoehe(x, z) - 0.03, z);
        o.rotation.y = r() * 6.3;
        o.scale.set(0.8 + r() * 0.6, 0.45 + fleck * 0.45 + r() * 0.4, 1);
        o.scale.z = o.scale.x;
        o.updateMatrix();
        gras.setMatrixAt(i, o.matrix);
        gras.setColorAt(i, c.setHSL(0.215 + r() * 0.05 + fleck * 0.04, 0.5 + r() * 0.15, 0.29 + r() * 0.1));
    }
    gras.count = HALME;
    gruppe.add(gras);
    return { gruppe, boden, gras, uniforms };
}

function artMaterial(id, d, laub)
{
    const uniforms = { uZeit: { value: 0 }, uBlass: { value: 0 }, uDurst: { value: 0 }, uKahl: { value: 0 }, uLaub: { value: laub }, uSonne: { value: SONNE } };
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: id === 'hummel' || id === 'kaeferflug' });
    const tief = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    const nr = 'float(gl_InstanceID)';
    const bewegung = {
        // exemplar.w: 1 fliegt, 0 sitzt mit angelegten Flügeln im Regenschutz
        flug: `
            float gleiten = ${id === 'kohlmeise' ? `smoothstep(-0.35, 0.15, sin(uZeit * 1.1 + ${nr} * 2.4))` : '1.0'};
            float spanne = abs(position.x);
            float winkel = merkmal.x * (sin(uZeit * ${d.schlag?.toFixed(1)} + ${nr} * 1.7 - spanne * 1.1) * ${d.ausschlag?.toFixed(2)} * gleiten * exemplar.w + 0.14 + (1.0 - exemplar.w) * ${id === 'falter' ? '1.15' : '0.35'});
            transformed.xy = mix(transformed.xy, vec2(sign(position.x) * cos(winkel) * spanne, position.y + sin(winkel) * spanne), merkmal.x);
            transformed.y -= (1.0 - merkmal.x) * sin(uZeit * ${d.schlag?.toFixed(1)} + ${nr} * 1.7) * gleiten * exemplar.w * ${id === 'hummel' ? '0.0' : '0.05'};`,
        pflanze: id === 'pilze' ? '' : id === 'eiche' ? `
            // Jede Krone ist anders breit und hoch.
            float oben = smoothstep(5.5, 8.5, position.y);
            transformed.xz *= 1.0 + oben * (exemplar.w * 0.16 - 0.06);
            transformed.y += oben * (exemplar.w - 1.0) * 0.45 * (position.y - 7.0) / 4.0;
            float h = max(0.0, position.y - 1.0) / 10.5;
            transformed += lokalerWind(instanceMatrix) * h * h * 0.22;
            transformed += merkmal.y * 0.035 * sin(uZeit * vec3(2.3, 2.9, 2.6) + position.zxy * 4.0 + instanceMatrix[3].x);` : `
            transformed += lokalerWind(instanceMatrix) * position.y * position.y * 0.2;`,
        boden: `
            transformed.x *= 1.0 + 0.09 * sin(uZeit * 1.7 + ${nr} + position.x * 2.0);
            transformed.y += sin(position.x * 4.5 - uZeit * 1.5 + ${nr} * 2.0) * 0.09;`,
        krabbel: `transformed.y += sin(uZeit * 9.0 + ${nr}) * 0.008;`,
    }[d.art];
    const kopf = `attribute vec4 merkmal;\nattribute float variante;\nattribute vec4 exemplar;\nvarying vec4 vMerkmal;\nvarying vec2 vBlatt;\nvarying vec3 vOrt;\nvarying float vWelk;\nuniform float uDurst;\n${WIND}\n`;
    const ecke = `#include <begin_vertex>
        vMerkmal = merkmal;
        vBlatt = uv;
        vOrt = position;
        // Durstige Blumen lassen nacheinander die Köpfe hängen.
        float eigen = fract(sin(${nr} * 12.9898) * 43758.5453) * 0.5;
        vWelk = smoothstep(eigen, eigen + 0.5, uDurst);
        float knick = vWelk * 1.9 * smoothstep(0.4, 0.85, position.y);
        vec2 hals = transformed.xy - vec2(0.0, 0.62);
        if (knick > 0.0) transformed.xy = vec2(0.0, 0.62) + vec2(cos(knick) * hals.x + sin(knick) * hals.y, cos(knick) * hals.y - sin(knick) * hals.x);
        ${bewegung}
        ${id === 'blumen' ? 'if (abs(variante - exemplar.w) > 0.5) transformed = vec3(0.0);' : ''}`;
    const hoehle = id === 'eiche' ? `if (vMerkmal.y < 0.5 && vOrt.x > 0.0 && length(vec2((vOrt.y - ${BAU.hoehe.toFixed(2)}) / ${BAU.hoch.toFixed(2)}, vOrt.z / ${BAU.breit.toFixed(2)})) < 1.0) discard;\n` : '';
    const luecken = `${hoehle}if (vMerkmal.y > 0.5 && (texture2D(uLaub, vBlatt).a < 0.4 || (uKahl > 0.0 && rauschen(vOrt * 2.6) < uKahl * 0.75))) discard;\n#include <alphatest_fragment>`;
    material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = (kopf + s.vertexShader)
            .replace('#include <begin_vertex>', ecke)
            .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), exemplar.rgb, merkmal.w);');
        const rinde = id === 'eiche' ? `
                float nah = smoothstep(9.0, 2.0, length(vViewPosition));
                float furche = 1.0;
                if (vMerkmal.y < 0.5 && nah > 0.0) {
                    vec3 q = vOrt * vec3(15.0, 1.7, 15.0) + rauschen(vOrt * 3.0) * 0.9;
                    float platten = abs(rauschen(q) - 0.5) * 1.5 + abs(rauschen(q * vec3(2.1, 3.2, 2.1) + 5.0) - 0.5) * 0.9;
                    furche = smoothstep(0.02, 0.6, platten) * 0.8 + 0.2 * wolkig(vOrt * 45.0);
                    diffuseColor.rgb *= mix(vec3(1.0), (0.7 + 2.6 * furche) * vec3(1.0, 0.97, 0.92), nah);
                }
                // Baumhöhle: innen dunkel, außen ein Wulst aus Rinde
                float rand = vOrt.x > 0.0 && vMerkmal.y < 0.5 ? length(vec2((vOrt.y - ${BAU.hoehe.toFixed(2)}) / ${BAU.hoch.toFixed(2)}, vOrt.z / ${BAU.breit.toFixed(2)})) : 9.0;
                float wulst = smoothstep(1.45, 1.12, rand);
                diffuseColor.rgb *= 1.0 + wulst * 0.7;
                furche += wulst * 2.0;
                if (vMerkmal.y < 0.5 && !gl_FrontFacing) diffuseColor.rgb *= 0.18;` : '';
        s.fragmentShader = `varying float vWelk;\nuniform float uBlass;\nuniform float uKahl;\nuniform sampler2D uLaub;\nvarying vec4 vMerkmal;\nvarying vec2 vBlatt;\nvarying vec3 vOrt;\n${RAUSCHEN}\n${GEGENLICHT}\n${s.fragmentShader}`
            .replace('#include <color_fragment>', `#include <color_fragment>
                if (vMerkmal.y > 0.5) { vec4 b = texture2D(uLaub, vBlatt); diffuseColor.rgb *= b.rgb / max(b.a, 0.3) * 1.25; diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) * vec3(1.9, 1.0, 0.3), uKahl); }
                else diffuseColor.rgb *= 0.8 + 0.4 * rauschen(vOrt * ${id === 'eiche' ? 'vec3(9.0, 2.0, 9.0)' : 'vec3(38.0)'});
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * 0.7 + 0.09), uBlass);
                diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * vec3(1.15, 0.75, 0.38) + vec3(0.05, 0.03, 0.01), vWelk * 0.72);${rinde}`)
            .replace('void main() {', `${RELIEF}\nvoid main() {`)
            .replace('#include <alphatest_fragment>', luecken)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMerkmal.z;')
            .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vMerkmal.y > 0.1) normal = normalize(vNormal);' + (id === 'eiche' ? '\nelse normal = relief(normal, furche * 0.022 * nah);' : ''))
            .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += gegenlicht(diffuseColor.rgb, vViewPosition) * ${id === 'eiche' ? 'vMerkmal.y * 0.7' : ['blumen', 'blattlaus'].includes(id) ? '0.6' : 'vMerkmal.x * 0.4'};`);
    };
    tief.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = (kopf + s.vertexShader).replace('#include <begin_vertex>', ecke);
        s.fragmentShader = `uniform float uKahl;\nuniform sampler2D uLaub;\nvarying vec4 vMerkmal;\nvarying vec2 vBlatt;\nvarying vec3 vOrt;\n${RAUSCHEN}\n${s.fragmentShader}`.replace('#include <alphatest_fragment>', luecken);
    };
    material.customProgramCacheKey = tief.customProgramCacheKey = () => id;
    return { material, tief, uniforms };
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
        if (i % 9 === 4)
        {
            p.pos.set(i % 2 ? 20 : -20.5, 0, 3 + (i % 5));
            // Die Baumhöhle zeigt zur Wiese.
            p.dreh = -zurWiese(p.pos);
        }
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

// Platz bei Regen: Hummeln im Gras unter den Blüten, Falter am Stamm, Meisen und Fledermäuse in der Krone.
function sucheSchutz(id, p, baeume, r)
{
    const start = p.blueten?.[0] ?? p.pos;
    p.schutz = 0;
    p.schwelle = 0.25 + r() * 0.45;
    p.unterschlupf = start.clone();
    p.haltung = new THREE.Quaternion().setFromAxisAngle(OBEN, p.dreh);
    if (id !== 'hummel')
    {
        // Die ersten Eichen sterben zuletzt.
        const nahe = baeume.slice(0, 14).sort((a, b) => a.pos.distanceTo(start) - b.pos.distanceTo(start));
        p.baum = nahe[Math.floor(r() * 5)];
        const a = Math.atan2(-p.baum.pos.z, -p.baum.pos.x) + (r() - 0.5) * 2.2;
        const aussen = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        const falter = id === 'falter';
        p.unterschlupf.copy(p.baum.pos).addScaledVector(aussen, p.baum.groesse * (falter ? 0.5 : 1 + r() * 1.2));
        p.unterschlupf.y += p.baum.groesse * (falter ? 1 + r() * 3.4 : 9 + r() * 1.5);
        if (falter) p.haltung.setFromRotationMatrix(new THREE.Matrix4().makeBasis(aussen.clone().cross(OBEN), aussen, OBEN));
    }
    p.grund = bodenhoehe(p.unterschlupf.x, p.unterschlupf.z) + 0.3;
    if (id === 'hummel') p.unterschlupf.y = p.grund;
}

function flugbahn(p, d, t, ziel)
{
    const s = t * d.tempo + p.phase;
    ziel.set(
        p.pos.x + Math.sin(s) * d.kreis + Math.sin(s * 2.3 + p.dreh) * 0.9,
        0,
        p.pos.z + Math.cos(s * 0.83 + p.dreh) * d.kreis + Math.sin(s * 1.9) * 0.9,
    );
    const zuWeit = Math.hypot(ziel.x, ziel.z) / (RADIUS - 1.5);
    if (zuWeit > 1) { ziel.x /= zuWeit; ziel.z /= zuWeit; }
    ziel.y = bodenhoehe(ziel.x, ziel.z) + p.pos.y + Math.sin(s * 2.7) * 0.35;
    return ziel;
}

// Hummeln fliegen reihum die Blüten ihrer Umgebung an und verweilen dort. Rückgabe: Blickrichtung.
function bluetenflug(p, d, t, ziel)
{
    const s = t * d.tempo + p.phase;
    const k = Math.floor(s);
    const [vor, a, b] = [-1, 0, 1].map((n) => p.blueten[(k + n + p.blueten.length) % p.blueten.length]);
    const f = THREE.MathUtils.smootherstep(s - k, 0, 0.5);
    ziel.lerpVectors(a, b, f);
    ziel.y += Math.sin(f * Math.PI) * 0.9 + Math.sin(s * 19) * 0.05;
    ziel.x += Math.sin(s * 13) * 0.07;
    ziel.z += Math.cos(s * 11) * 0.07;
    const richtung = (von, zu) => Math.atan2(zu.x - von.x, zu.z - von.z);
    const alt = richtung(vor, a);
    const dreh = richtung(a, b) - alt;
    return alt + Math.atan2(Math.sin(dreh), Math.cos(dreh)) * THREE.MathUtils.smoothstep(s - k, 0, 0.14);
}

function baueHimmel()
{
    return new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uSonne: { value: SONNE } },
        vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vP;
            uniform vec3 uSonne;
            ${RAUSCHEN}
            void main() {
                float h = vP.y;
                vec3 c = mix(vec3(0.80, 0.33, 0.13), vec3(0.30, 0.17, 0.25), smoothstep(-0.12, 0.16, h));
                c = mix(c, vec3(0.055, 0.085, 0.21), smoothstep(0.12, 0.8, h));
                c = mix(c, vec3(0.055, 0.05, 0.115), smoothstep(-0.03, -0.5, h));
                float sonne = max(dot(vP, uSonne), 0.0);
                c += vec3(1.0, 0.5, 0.18) * pow(sonne, 6.0) * 0.45;
                vec3 w = vec3(vP.x, vP.y * 3.6, vP.z) * 5.0;
                float dichte = smoothstep(0.46, 0.66, wolkig(w + wolkig(w * 1.7) * 0.9)) * smoothstep(-0.45, -0.1, h);
                vec3 wolke = mix(vec3(0.30, 0.21, 0.29), vec3(1.15, 0.62, 0.38), smoothstep(0.35, 0.0, h - 0.02) * 0.65 + pow(sonne, 4.0) * 0.5);
                c = mix(c, wolke, dichte * 0.75);
                c += vec3(6.0, 3.6, 1.7) * smoothstep(0.9988, 0.9994, sonne) * (1.0 - dichte * 0.8);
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
    const farbe = v.typ === 'foerdert' ? '#ffc02e' : '#ff4a2e';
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
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const szene = new THREE.Scene();
    szene.fog = new THREE.Fog('#a8736a', 55, 190);
    const kamera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    kamera.position.set(7, 20, 64);
    const steuerung = new OrbitControls(kamera, canvas);
    steuerung.target.set(0, 2.6, 0);
    Object.assign(steuerung, { enableDamping: true, minDistance: 9, maxDistance: 85, maxPolarAngle: Math.PI * 0.56, enablePan: false });

    // Der Himmel steht still: einmal in eine Würfeltextur zeichnen statt in jedem Bild neu berechnen.
    const nurHimmel = new THREE.Scene().add(baueHimmel());
    const wuerfel = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
    new THREE.CubeCamera(1, 300, wuerfel).update(renderer, nurHimmel);
    szene.background = wuerfel.texture;
    const pmrem = new THREE.PMREMGenerator(renderer);
    szene.environment = pmrem.fromScene(nurHimmel, 0.03).texture;
    szene.environmentIntensity = 0.85;
    pmrem.dispose();
    szene.add(new THREE.HemisphereLight('#aebdf0', '#6b5638', 0.75));
    const sonne = new THREE.DirectionalLight('#ffb577', 4.6);
    sonne.position.copy(SONNE).multiplyScalar(50);
    sonne.castShadow = true;
    sonne.shadow.mapSize.set(2048, 2048);
    Object.assign(sonne.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 95 });
    sonne.shadow.normalBias = 0.06;
    sonne.shadow.radius = 2.5;
    szene.add(sonne);

    // Schwaches Himmelslicht aus Blickrichtung, sonst läge der Erdschnitt mit den Regenwürmern im Dunkeln.
    const aufheller = new THREE.DirectionalLight('#c9cdf5', 1.5);
    szene.add(aufheller);

    // Mehrfachabtastung glättet Halme und Fühler, auch durch die Nachbearbeitung hindurch.
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: 4, resolveDepthBuffer: false }));
    // Nur die Szene selbst (renderTarget2) braucht Kantenglättung. Die Kopie erspart dem Schein ein zweites Auflösen.
    composer.renderTarget1.samples = 0;
    composer.addPass(new RenderPass(szene, kamera));
    composer.addPass(new ShaderPass(CopyShader));
    const schein = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.6, 0.95);
    composer.addPass(schein);
    const stimmung = baueStimmung(szene, RAUSCHEN);
    composer.addPass(stimmung.farben);

    const laub = laubTextur();
    let blueten;
    let baeume;
    const insel = baueInsel();
    szene.add(insel.gruppe);

    const gruppen = ARTEN.map(({ id }, nummer) => {
        const d = DARSTELLUNG[id];
        const r = zufall(100 + nummer);
        const { material, tief, uniforms } = artMaterial(id, d, laub);
        const mesh = new THREE.InstancedMesh(gestalt(id), material, d.anzahl * 2);
        mesh.frustumCulled = false;
        mesh.castShadow = d.art === 'flug' || id === 'eiche';
        mesh.receiveShadow = true;
        mesh.customDepthMaterial = tief;
        const plaetze = Array.from({ length: d.anzahl * 2 }, (_, i) => {
            const p = platziere(id, d, i, r);
            // Pflanzen fallen zur Inselmitte hin um, nicht über den Rand.
            return Object.assign(p, { leben: i < d.anzahl ? 1 : 0, stirbt: i >= d.anzahl, kippachse: new THREE.Vector3(-p.pos.z, 0, p.pos.x).normalize() });
        });
        // Farbe und Blütenform je Exemplar
        const exemplar = new Float32Array(plaetze.length * 4);
        const c = new THREE.Color();
        for (let i = 0; i < plaetze.length; i++)
        {
            const form = Math.floor(r() ** 1.3 * 3);
            if (id === 'blumen') c.set(BLUETEN[form][Math.floor(r() * 3)]);
            else c.setRGB(0.85 + r() * 0.45, 0.85 + r() * 0.25, 0.7 + r() * 0.3);
            exemplar.set([c.r, c.g, c.b, d.art === 'flug' ? 1 : form], i * 4);
        }
        mesh.geometry.setAttribute('exemplar', new THREE.InstancedBufferAttribute(exemplar, 4));
        if (id === 'blumen') blueten = plaetze.slice(0, 140).map((p) => p.pos.clone().setY(p.pos.y + p.groesse + 0.28));
        if (id === 'eiche') baeume = plaetze;
        if (id === 'hummel')
        {
            for (const p of plaetze)
            {
                const start = blueten[Math.floor(r() * blueten.length)];
                p.blueten = blueten.toSorted((a, b) => a.distanceTo(start) - b.distanceTo(start)).slice(0, 7).sort(() => r() - 0.5);
            }
        }
        if (d.art === 'flug') for (const p of plaetze) sucheSchutz(id, p, baeume, r);
        szene.add(mesh);
        return { id, d, mesh, uniforms, plaetze, gezeigt: 1, gezeichnet: -1, imWandel: false, ort: new THREE.Vector3(...d.ort), marke: marken[id] };
    });
    const verbindungen = VERBINDUNGEN.map(baueVerbindung);
    for (const { gruppe } of verbindungen) szene.add(gruppe);

    // Pfoten und Eichel hängen an der Kamera, dafür muss sie Teil der Szene sein.
    szene.add(kamera);
    const habicht = artMaterial('habicht', { art: 'flug', schlag: 11, ausschlag: 0.55 }, laub);
    const begleiter = baueBegleiter(szene, kamera, habicht);
    const insekten = baueInsektenflug(szene, kamera, gruppen, artMaterial('kaeferflug', { art: 'flug', schlag: 60, ausschlag: 0.7 }, laub));
    const schauer = baueRegen();
    szene.add(schauer);

    const wenigBewegung = window.matchMedia('(prefers-reduced-motion: reduce)');
    const o = new THREE.Object3D();
    const voraus = new THREE.Vector3();
    const richtung = new THREE.Vector3();
    const danach = new THREE.Vector3();
    const projiziert = new THREE.Vector3();
    const feucht = new THREE.Color();
    let breite = 1;
    let hoehe = 1;
    let versatz = 0;
    let anheben = 0;
    let uhr = 0;
    let bewegung = 0;
    let blickziel = null;
    let fahrt = null;
    let regen = 0;
    let aufloesung = Math.min(window.devicePixelRatio, 1.5);
    // Die ersten Bilder zählen nicht, da übersetzt der Browser noch Shader.
    let bilder = -60;
    let bilderzeit = 0;
    let zaeh = 0;

    function glaette(stufe)
    {
        composer.renderTarget2.samples = stufe;
        composer.renderTarget2.dispose();
    }

    // Zuerst Kantenglättung opfern: Weniger Bildpunkte als der Bildschirm machen alles unscharf.
    function entlaste(fps)
    {
        zaeh = fps < 46 ? zaeh + 1 : 0;
        // Ein einzelner Ruckler zählt nicht.
        if (zaeh < 2) return;
        zaeh = 0;
        const { samples } = composer.renderTarget2;
        if (aufloesung > 1) aufloesung = Math.max(1, aufloesung * 0.85);
        else if (samples > 2) return glaette(2);
        else if (fps > 24) return;
        else if (samples) return glaette(0);
        else if (aufloesung > 0.7) aufloesung = Math.max(0.7, aufloesung * 0.85);
        else return;
        groesse();
    }

    // Fallen, liegen bleiben, vergehen. leben läuft dabei von 1 nach 0.
    function stirb(p, d, i)
    {
        const t = 1 - p.leben;
        const fall = Math.min(1, t * 1.9) ** 2;
        if (d.art === 'pflanze') o.rotateOnWorldAxis(p.kippachse, fall * 1.5);
        else if (d.art !== 'boden')
        {
            const grund = bodenhoehe(o.position.x, o.position.z) + 0.3;
            o.position.y += (grund - o.position.y) * fall;
            o.rotateZ((i % 2 ? 1 : -1) * Math.PI * Math.min(1, t * 1.9));
        }
        return 1 - THREE.MathUtils.smoothstep(t, 0.72, 1);
    }

    // Jedes Tier entscheidet für sich, wann der Regen zu stark wird, und fliegt danach wieder los.
    function schuetze(p, i, schritt, ruhig, exemplar)
    {
        const ziel = regen > p.schwelle ? 1 : 0;
        if (!p.stirbt) p.schutz = ruhig ? ziel : THREE.MathUtils.clamp(p.schutz + (ziel ? schritt : -schritt) / 3.5, 0, 1);
        const f = THREE.MathUtils.smootherstep(p.schutz, 0, 1);
        exemplar.setW(i, 1 - THREE.MathUtils.smoothstep(p.schutz, 0.85, 1));
        if (!f) return;
        // Ohne Baum bleibt nur der Boden.
        voraus.copy(p.unterschlupf);
        if (p.baum) voraus.y = THREE.MathUtils.lerp(p.grund, voraus.y, p.baum.leben);
        o.position.lerp(voraus, f);
        o.quaternion.slerp(p.haltung, f);
    }

    function setzeExemplare(g, dt, schritt, ruhig)
    {
        const { d, mesh, plaetze } = g;
        const ruhend = d.art === 'pflanze' || d.art === 'boden';
        if (ruhend && !g.imWandel && g.gezeichnet === g.gezeigt) return;
        g.gezeichnet = g.gezeigt;
        const sichtbar = g.gezeigt * d.anzahl;
        g.imWandel = false;
        let letzte = 0;
        for (let i = 0; i < plaetze.length; i++)
        {
            const p = plaetze[i];
            // Über 100 % zählt nur ein ganzes Exemplar, sonst wüchse und fiele bei jeder kleinen Schwankung eine Eiche.
            const lebt = i < d.anzahl ? i < sichtbar : i + 1 <= sichtbar;
            const ziel = lebt ? 1 : 0;
            if (p.leben !== ziel)
            {
                g.imWandel = true;
                if (!lebt && !p.stirbt) p.todeszeit = bewegung;
                p.stirbt = !lebt;
                p.leben = ruhig ? ziel : THREE.MathUtils.clamp(p.leben + dt * (lebt ? 1.2 : -1 / (g.id === 'eiche' ? 5 : 3)), 0, 1);
            }
            if (p.leben > 0) letzte = i + 1;
        }
        mesh.count = letzte;
        for (let i = 0; i < mesh.count; i++)
        {
            const p = plaetze[i];
            // Sterbende halten auf ihrer Bahn an.
            const zeit = p.stirbt ? p.todeszeit : bewegung;
            o.rotation.set(0, p.dreh, 0);
            if (d.art === 'flug')
            {
                if (p.blueten) o.rotation.y = bluetenflug(p, d, zeit, o.position);
                else
                {
                    flugbahn(p, d, zeit, o.position);
                    o.lookAt(flugbahn(p, d, zeit + 0.12, voraus));
                    // In die Kurve legen: Richtungsänderung bis zum übernächsten Punkt
                    richtung.subVectors(voraus, o.position);
                    flugbahn(p, d, zeit + 0.4, danach).sub(voraus);
                    const kurve = Math.atan2(richtung.z * danach.x - richtung.x * danach.z, richtung.x * danach.x + richtung.z * danach.z);
                    o.rotateZ(THREE.MathUtils.clamp(-kurve * 2.2, -0.9, 0.9));
                }
                schuetze(p, i, schritt, ruhig, mesh.geometry.attributes.exemplar);
            }
            else if (d.art === 'krabbel')
            {
                const a = zeit * 0.12 + p.phase;
                o.position.set(p.pos.x + Math.cos(a) * 1.2, 0, p.pos.z + Math.sin(a) * 1.2);
                o.position.y = bodenhoehe(o.position.x, o.position.z) + 0.36;
                o.rotation.y = -a;
            }
            else
            {
                o.position.copy(p.pos);
                if (p.kipp) { o.rotation.order = 'YXZ'; o.rotation.z = p.kipp; }
            }
            // Aus der Nähe wären die vergrößerten Tiere so groß wie das Eichhörnchen selbst.
            // Beim Tierflug bleibt zusätzlich der Blick auf das eigene Insekt frei.
            const klein = fahrt && (d.art === 'flug' || d.art === 'krabbel') ? 0.4 * (fahrt.insekt ? THREE.MathUtils.smoothstep(o.position.distanceTo(kamera.position), 3, 5) : 1) : 1;
            const rest = p.versteckt ? 0 : p.stirbt ? stirb(p, d, i) : THREE.MathUtils.smoothstep(p.leben, 0, 1);
            o.scale.setScalar(Math.max(1e-4, p.groesse * klein * rest));
            o.updateMatrix();
            mesh.setMatrixAt(i, o.matrix);
        }
        o.rotation.order = 'XYZ';
        mesh.instanceMatrix.needsUpdate = true;
        if (d.art === 'flug') mesh.geometry.attributes.exemplar.needsUpdate = true;
        // three.js merkt sich die Hülle für Raycasts; sie gilt nur für die alte Anzahl.
        mesh.boundingSphere = null;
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
        if (fahrt || !druck || Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 6) return;
        const rahmen = canvas.getBoundingClientRect();
        beiAuswahl(artBei(e.clientX - rahmen.left, e.clientY - rahmen.top));
    });
    steuerung.addEventListener('start', () => { blickziel = null; });

    function groesse()
    {
        breite = canvas.clientWidth;
        hoehe = canvas.clientHeight;
        renderer.setPixelRatio(aufloesung);
        renderer.setSize(breite, hoehe, false);
        composer.setPixelRatio(aufloesung);
        composer.setSize(breite, hoehe);
        schein.setSize(breite * aufloesung / 2, hoehe * aufloesung / 2);
        kamera.aspect = breite / hoehe;
        // Hochkant bestimmt die Breite den Bildwinkel, damit die ganze Insel zu sehen ist.
        kamera.fov = breite < hoehe ? Math.max(62, THREE.MathUtils.radToDeg(2 * Math.atan((breite < 340 ? 0.44 : 0.36) * hoehe / breite))) : hoehe <= 500 ? 58 : breite < 1200 ? 52 : 42;
        insel.gras.count = fahrt ? HALME + HALME_NAH : HALME;
        kamera.near = fahrt ? 0.04 : 0.5;
        if (fahrt)
        {
            kamera.fov = breite < hoehe ? 92 : 74;
            kamera.clearViewOffset();
            return;
        }
        // Die Szene sitzt in der Mitte der freien Fläche, nicht unter Leisten und Karten.
        kamera.setViewOffset(breite, hoehe, versatz, breite > 900 && hoehe > 500 ? hoehe * 0.075 : hoehe * anheben, breite, hoehe);
    }
    const eichen = gruppen.find((g) => g.id === 'eiche');
    const fahrtMoeglich = () => eichen.gezeigt * eichen.d.anzahl >= HEIMATBAUM + 1;

    function beendeFahrt(fertig = false)
    {
        if (!fahrt) return;
        const { vorher, beiEnde, insekt } = fahrt;
        const geschafft = insekt ? insekten.beende() && fertig : fertig;
        fahrt = null;
        kamera.position.copy(vorher.position);
        aufloesung = vorher.aufloesung;
        glaette(vorher.samples);
        steuerung.enabled = true;
        begleiter.zeige(null);
        insel.uniforms.uEichel.value.set(999, 999);
        groesse();
        beiEnde(geschafft);
    }

    function fahre(dt, ruhig)
    {
        if (fahrt.insekt)
        {
            if (insekten.bewege(dt, ruhig, breite, hoehe)) beendeFahrt(true);
            return;
        }
        fahrt.zeit += dt;
        if (fahrt.zeit >= DAUER) return beendeFahrt(true);
        if (!fahrtMoeglich()) return beendeFahrt();
        const pose = fahrt.bahn(fahrt.zeit, ruhig);
        const { auge, blick, rollen, lid } = pose;
        kamera.position.set(...auge);
        kamera.lookAt(voraus.set(...blick).add(kamera.position));
        kamera.rotateZ(rollen);
        begleiter.zeige(pose);
        habicht.uniforms.uZeit.value = ruhig ? 0 : fahrt.zeit;
        fahrt.lider.style.setProperty('--lid', lid.toFixed(3));
    }

    new ResizeObserver(groesse).observe(canvas);
    groesse();

    return {
        // hoch: Anteil der Bildhöhe, um den die Szene auf schmalen Geräten nach oben rückt
        setzeVersatz(px, hoch = 0)
        {
            versatz = px;
            anheben = hoch;
            groesse();
        },
        blickeAuf(id)
        {
            blickziel = id ? new THREE.Vector3(...DARSTELLUNG[id].ort).multiplyScalar(0.35) : new THREE.Vector3(0, 2.6, 0);
        },
        fahrtMoeglich,
        beendeFahrt,
        starteFlug(art, knopfplatz, melde, beiEnde)
        {
            if (fahrt) return;
            fahrt = { insekt: true, beiEnde, vorher: { position: kamera.position.clone(), aufloesung, samples: composer.renderTarget2.samples } };
            steuerung.enabled = false;
            insekten.starte(art, bodenhoehe, knopfplatz, melde);
            groesse();
        },
        starteFahrt(lider, beiEnde)
        {
            if (fahrt || !fahrtMoeglich()) return;
            const bahn = baueFahrt(eichen.plaetze[HEIMATBAUM], bodenhoehe);
            insel.uniforms.uEichel.value.set(bahn.eichel[0], bahn.eichel[2]);
            fahrt = { zeit: 0, bahn, lider, beiEnde, vorher: { position: kamera.position.clone(), aufloesung, samples: composer.renderTarget2.samples } };
            lider.style.setProperty('--lid', 1);
            steuerung.enabled = false;
            groesse();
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
        zeichne(dt, modell, { auswahl, alleLinien, pausiert, hervor })
        {
            uhr += dt;
            if (++bilder > 0) bilderzeit += dt;
            if (bilder === 60)
            {
                entlaste(60 / bilderzeit);
                bilder = bilderzeit = 0;
            }
            const ruhig = wenigBewegung.matches;
            if (fahrt) fahre(dt, ruhig);
            const schritt = pausiert && !fahrt ? 0 : dt * (ruhig ? 0.15 : 1);
            bewegung += schritt;
            const { durst } = modell;
            renderer.shadowMap.needsUpdate = bilder % 2 === 0;
            for (const g of gruppen)
            {
                const ziel = modell.bestand[g.id];
                g.gezeigt = Math.abs(ziel - g.gezeigt) < 0.002 ? ziel : g.gezeigt + (ziel - g.gezeigt) * (1 - Math.exp(-dt * 4));
                g.uniforms.uZeit.value = ruhig ? 0 : bewegung;
                g.uniforms.uBlass.value = Math.min(1, Math.max(0, (0.85 - g.gezeigt) / 0.65));
                if (g.id === 'blumen') g.uniforms.uDurst.value = durst;
                if (g.id === 'eiche') g.uniforms.uKahl.value = Math.min(1, Math.max(0, (1 - g.gezeigt) * 2.5));
                setzeExemplare(g, dt, schritt, ruhig);
            }
            insel.uniforms.uKarg.value += (kargheit(modell) - insel.uniforms.uKarg.value) * (1 - Math.exp(-dt * 2));
            insel.uniforms.uDurst.value = durst;
            insel.uniforms.uZeit.value = ruhig ? 0 : bewegung;
            const nass = Math.min(1, modell.regler.feuchtigkeit / 45) * (1 - 0.35 * durst);
            regen += (modell.regen - regen) * (1 - Math.exp(-dt * 1.5));
            schauer.zeichne(regen, bewegung, fahrt && kamera.position, ruhig);
            const nacht = insekten.nacht ? 1 : 0;
            for (const g of gruppen) if (TAGAKTIV.includes(g.id)) g.mesh.visible = !nacht;
            stimmung.zeichne(ruhig ? 0 : bewegung, Math.max(regen, 0.75 * nacht), durst, gruppen[0].gezeigt, !fahrt);
            sonne.color.set(nacht ? '#8fa8ff' : '#ffb577');
            sonne.intensity = (4.6 - 2.9 * regen) * (1 - 0.78 * nacht);
            szene.fog.color.setRGB(0.39 - 0.23 * regen, 0.17 - 0.03 * regen, 0.145 + 0.03 * regen).multiplyScalar(1 - 0.75 * nacht);
            szene.fog.near = 55 - 10 * regen;
            szene.fog.far = 190 - 35 * regen;
            szene.backgroundIntensity = (1 - 0.62 * regen) * (1 - 0.78 * nacht);
            szene.environmentIntensity = (0.85 - 0.25 * regen) * (1 - 0.35 * nacht);
            insel.boden.material.roughness = 0.95 - 0.45 * regen;
            insel.boden.material.color.lerp(feucht.setRGB(1.75 - 0.75 * nass, 1.2 - 0.2 * nass, 0.8 + 0.2 * nass).multiplyScalar(1 - 0.35 * regen), 1 - Math.exp(-dt * 2));
            insel.gras.material.color.copy(insel.boden.material.color);

            for (const vb of verbindungen)
            {
                const alter = uhr - vb.impulsAb;
                const impuls = alter < IMPULS_DAUER;
                const gewaehlt = auswahl && (vb.v.von === auswahl || vb.v.zu === auswahl);
                const soll = impuls || hervor.has(`${vb.v.von}>${vb.v.zu}`) ? 0.95 : gewaehlt ? 0.85 : alleLinien ? (auswahl ? 0.12 : 0.5) : 0;
                vb.deckkraft += (soll - vb.deckkraft) * (1 - Math.exp(-dt * 6));
                vb.gruppe.visible = !fahrt && vb.deckkraft > 0.02;
                if (!vb.gruppe.visible) continue;
                vb.material.opacity = vb.deckkraft;
                vb.laeufer.material.opacity = vb.deckkraft;
                vb.laeufer.material.color.set(impuls ? '#ff3b1f' : vb.farbe);
                vb.laeufer.scale.setScalar(impuls ? 1.5 : 1);
                const t = ruhig ? 0.7 : impuls ? alter / 1.6 % 1 : (uhr * 0.22 + vb.phase + 100) % 1;
                vb.laeufer.position.copy(vb.kurve.getPointAt(t));
            }

            if (blickziel && !fahrt)
            {
                steuerung.target.lerp(blickziel, ruhig ? 1 : 1 - Math.exp(-dt * 3));
                if (steuerung.target.distanceTo(blickziel) < 0.05) blickziel = null;
            }
            if (!fahrt) steuerung.update();
            if (fahrt) kamera.getWorldDirection(aufheller.position).negate();
            else aufheller.position.copy(kamera.position);
            composer.render(dt);
            if (fahrt) return;
            const orte = gruppen.map((g) => ({ g, ...aufBildschirm(g.ort), b: g.marke.offsetWidth, h: g.marke.offsetHeight }));
            for (const { g, vorn } of orte) g.marke.style.visibility = vorn ? 'visible' : 'hidden';
            const sichtbar = orte.filter((p) => p.vorn);
            const f = 1 - Math.exp(-dt * 10);
            entzerre(sichtbar, breite).forEach((ziel, i) => {
                const { g, x, y } = sichtbar[i];
                // Nur das Ausweichen wird geglättet, der Kamera folgen die Marken sofort.
                g.weiche ??= { x: ziel.x - x, y: ziel.y - y };
                g.weiche.x += (ziel.x - x - g.weiche.x) * f;
                g.weiche.y += (ziel.y - y - g.weiche.y) * f;
                g.marke.style.transform = `translate(${(x + g.weiche.x).toFixed(1)}px, ${(y + g.weiche.y).toFixed(1)}px) translate(-50%, -50%)`;
            });
        },
    };
}
