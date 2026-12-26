import * as THREE from 'three';

const ABSTAND = 70;
const TROPFEN = 5000;

// Schauer in festem Abstand. Je feuchter, desto länger; unter 20 % Feuchtigkeit bleibt es trocken.
export function regenstaerke(zeit, feuchtigkeit)
{
    const laenge = feuchtigkeit < 20 ? 0 : ABSTAND * (0.1 + feuchtigkeit / 100 * 0.4);
    const seit = (zeit + ABSTAND - 20) % ABSTAND;
    return Math.max(0, Math.min(1, seit / 4, (laenge - seit) / 5));
}

// Durst der Pflanzen, 0 bis 1: wächst ohne Regen langsam, ein Schauer löscht ihn schnell.
export function trockne(durst, regen, dt)
{
    return Math.max(0, Math.min(1, durst + dt * (regen > 0.1 ? -regen / 9 : 1 / 60)));
}

// Anteil des Wassers, der nach langer Trockenheit fehlt. Zwischen gewöhnlichen Schauern bleibt er 0.
export function wassermangel(regen, durst)
{
    return Math.max(0, (durst - 0.9) / 0.1) * (1 - regen);
}

export function baueRegen()
{
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('start', new THREE.InstancedBufferAttribute(new Float32Array(TROPFEN * 4).map(() => Math.random()), 4));
    const uniforms = { uZeit: { value: 0 }, uMitte: { value: new THREE.Vector3() }, uKasten: { value: new THREE.Vector3() }, uStaerke: { value: 0 } };
    const regen = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
            attribute vec4 start;
            uniform float uZeit;
            uniform vec3 uMitte, uKasten;
            varying vec2 vStelle;
            void main() {
                vec3 fall = vec3(1.6, -17.0 - start.w * 5.0, 0.7);
                // Tropfen wandern im Kasten um die Mitte im Kreis, so regnet es überall dort, wo man hinsieht.
                vec3 p = mod(start.xyz * uKasten + fall * uZeit - uMitte + uKasten * 0.5, uKasten) - uKasten * 0.5 + uMitte;
                vec3 zurKamera = cameraPosition - p;
                float weit = length(zurKamera);
                vec3 quer = normalize(cross(fall, zurKamera)) * max(0.004, weit * 0.0005);
                p += quer * position.x - normalize(fall) * position.y * (0.35 + start.w * 0.35);
                vStelle = vec2(position.y, smoothstep(0.9, 2.0, weit));
                gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
            }`,
        fragmentShader: `
            uniform float uStaerke;
            varying vec2 vStelle;
            void main() { gl_FragColor = vec4(0.72, 0.76, 0.9, (1.0 - vStelle.x) * vStelle.y * 0.42 * uStaerke); }`,
    }));
    regen.frustumCulled = false;
    regen.zeichne = (staerke, zeit, nah, ruhig) => {
        // Bei reduzierter Bewegung wird es nur trüb und nass.
        regen.visible = staerke > 0.01 && !ruhig;
        uniforms.uStaerke.value = staerke;
        uniforms.uZeit.value = zeit;
        uniforms.uKasten.value.set(...(nah ? [20, 14, 20] : [62, 34, 62]));
        if (nah) uniforms.uMitte.value.copy(nah);
        else uniforms.uMitte.value.set(0, 9, 0);
    };
    return regen;
}
