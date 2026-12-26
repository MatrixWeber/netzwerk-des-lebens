import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const STAUB = 260;

// Reine Zierde: Wolkenmeer unter der Insel, Pollen im Gegenlicht und die Farbstimmung des ganzen Bildes.
export function baueStimmung(szene, rauschen)
{
    const wolken = [[-7.5, 0.05, 0.55], [-13, 0.032, 0.95]].map(([hoehe, mass, deckkraft]) => {
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(150, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            uniforms: { uZeit: { value: 0 }, uRegen: { value: 0 } },
            vertexShader: 'varying vec2 vOrt; void main() { vOrt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `
                uniform float uZeit, uRegen;
                varying vec2 vOrt;
                ${rauschen}
                void main() {
                    vec3 p = vec3(vOrt * ${mass.toFixed(3)} + uZeit * 0.012, uZeit * 0.01 + ${mass.toFixed(3)} * 90.0);
                    float dreh = wolkig(p * 1.7) * 0.7;
                    float n = wolkig(p + dreh);
                    float hell = wolkig(p + vec3(-0.18, -0.07, 0.0) + dreh);
                    float dichte = smoothstep(0.4, 0.68, n) * smoothstep(150.0, 60.0, length(vOrt));
                    // Zur Sonne gewandte Ränder glühen, Täler bleiben violett.
                    vec3 c = mix(vec3(0.17, 0.12, 0.27), vec3(0.95, 0.5, 0.36), clamp(0.35 + (n - hell) * 5.0 + (n - 0.5) * 0.9, 0.0, 1.0));
                    gl_FragColor = vec4(c * (1.0 - 0.55 * uRegen), dichte * ${deckkraft.toFixed(2)});
                }`,
        }));
        mesh.position.y = hoehe;
        mesh.renderOrder = hoehe < -10 ? -2 : -1;
        szene.add(mesh);
        return mesh;
    });

    const orte = new Float32Array(STAUB * 4).map(() => Math.random());
    const punkte = new THREE.BufferGeometry();
    punkte.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(STAUB * 3), 3));
    punkte.setAttribute('start', new THREE.BufferAttribute(orte, 4));
    const staub = new THREE.Points(punkte, new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uZeit: { value: 0 }, uMenge: { value: 1 } },
        vertexShader: `
            attribute vec4 start;
            uniform float uZeit;
            varying float vHell;
            void main() {
                float a = start.x * 6.283 + uZeit * 0.02, q = sqrt(start.y) * 24.0;
                vec3 p = vec3(cos(a) * q, 1.0 + start.z * 8.0, sin(a) * q);
                p += vec3(sin(uZeit * 0.31 + start.w * 40.0), sin(uZeit * 0.43 + start.x * 50.0) * 0.6, cos(uZeit * 0.27 + start.z * 60.0));
                vHell = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uZeit * 1.1 + start.w * 60.0), 3.0);
                vec4 v = modelViewMatrix * vec4(p, 1.0);
                vHell *= smoothstep(1.0, 4.0, -v.z);
                gl_PointSize = min(9.0, 330.0 / -v.z * (0.6 + start.w * 0.7));
                gl_Position = projectionMatrix * v;
            }`,
        fragmentShader: `
            uniform float uMenge;
            varying float vHell;
            void main() {
                float r = length(gl_PointCoord - 0.5) * 2.0;
                gl_FragColor = vec4(vec3(1.5, 0.95, 0.42) * pow(max(0.0, 1.0 - r), 2.2), vHell * uMenge);
            }`,
    }));
    staub.frustumCulled = false;
    szene.add(staub);

    // Die Farbstimmung läuft im Ausgabeschritt mit, das spart einen Durchgang über das ganze Bild.
    const farben = new OutputPass();
    Object.assign(farben.uniforms, { uRegen: { value: 0 }, uDurst: { value: 0 } });
    farben.material.fragmentShader = farben.material.fragmentShader
        .replace('void main() {', 'uniform float uRegen, uDurst;\nvoid main() {')
        .replace(/\}\s*$/, `
                vec3 c = clamp(gl_FragColor.rgb, 0.0, 1.0);
                c = mix(c, c * c * (3.0 - 2.0 * c), 0.32);
                float grau = dot(c, vec3(0.3, 0.59, 0.11));
                c = mix(vec3(grau), c, 1.2 - 0.32 * uRegen - 0.18 * uDurst);
                // Kühle Schatten, warme Lichter; im Regen kühler, bei Durst staubig warm.
                c += mix(vec3(-0.012, 0.0, 0.028), vec3(0.03, 0.012, -0.022), smoothstep(0.1, 0.8, grau));
                c *= mix(mix(vec3(1.0), vec3(0.93, 0.99, 1.08), uRegen), vec3(1.06, 1.0, 0.88), uDurst * (1.0 - uRegen));
                c *= 1.0 - 0.3 * smoothstep(0.45, 0.95, length(vUv - 0.5) * 1.25);
                gl_FragColor = vec4(c, 1.0);
            }`);

    return {
        farben,
        zeichne(zeit, regen, durst, blumen, wolkenSichtbar)
        {
            for (const w of wolken)
            {
                w.visible = wolkenSichtbar;
                w.material.uniforms.uZeit.value = zeit;
                w.material.uniforms.uRegen.value = regen;
            }
            staub.material.uniforms.uZeit.value = zeit;
            staub.material.uniforms.uMenge.value = Math.min(1, blumen) * (1 - regen);
            farben.uniforms.uRegen.value = regen;
            farben.uniforms.uDurst.value = durst;
        },
    };
}
