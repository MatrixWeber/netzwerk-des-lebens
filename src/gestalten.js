import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Ein Körperteil mit fester Farbe; fluegel=1 lässt den Shader das Teil um die Körperachse schlagen. Vorn ist +z.
function teil(geo, farbe, { pos = [0, 0, 0], dreh = [0, 0, 0], skal = [1, 1, 1], fluegel = 0 } = {})
{
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)),
        new THREE.Vector3(...skal),
    ));
    const n = g.attributes.position.count;
    const c = new THREE.Color(farbe);
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(farben, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    g.setAttribute('fluegel', new THREE.BufferAttribute(new Float32Array(n).fill(fluegel), 1));
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    return g;
}

const kugel = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
const rohr = (oben, unten, h, n = 6) => new THREE.CylinderGeometry(oben, unten, h, n);

function fluegelpaar(punkte, farbe, y = 0)
{
    return [1, -1].map((seite) => {
        const ecken = [];
        for (let i = 1; i < punkte.length - 1; i++)
        {
            for (const [x, z] of [punkte[0], punkte[i], punkte[i + 1]]) ecken.push(x * seite, y, z);
        }
        const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3));
        return teil(g, farbe, { fluegel: 1 });
    });
}

function blume()
{
    const teile = [teil(rohr(0.025, 0.035, 0.9, 4), '#5d8a3a', { pos: [0, 0.45, 0] })];
    for (let i = 0; i < 6; i++)
    {
        const a = i / 6 * Math.PI * 2;
        teile.push(teil(kugel(0.15, 0), '#ffffff', { pos: [Math.cos(a) * 0.17, 0.93, Math.sin(a) * 0.17], skal: [1, 0.45, 1] }));
    }
    teile.push(teil(kugel(0.11, 0), '#f6c531', { pos: [0, 0.98, 0] }));
    teile.push(teil(kugel(0.14, 0), '#6d9a41', { pos: [0.12, 0.3, 0], skal: [1.2, 0.3, 0.6] }));
    return teile;
}

function eiche()
{
    return [
        teil(rohr(0.28, 0.55, 3.2, 7), '#6d4a33', { pos: [0, 1.6, 0] }),
        teil(rohr(0.1, 0.2, 1.8, 5), '#6d4a33', { pos: [0.75, 3, 0], dreh: [0, 0, -0.9] }),
        teil(rohr(0.1, 0.2, 1.8, 5), '#6d4a33', { pos: [-0.7, 2.8, 0.2], dreh: [0, 0, 0.9] }),
        teil(kugel(1.75), '#4f7a35', { pos: [0, 4.9, 0], skal: [1.1, 0.9, 1.1] }),
        teil(kugel(1.25), '#5e8c3b', { pos: [1.45, 4.1, 0.3] }),
        teil(kugel(1.2), '#456d31', { pos: [-1.4, 4, 0.2] }),
        teil(kugel(1.1), '#6a9840', { pos: [0.2, 4.2, 1.35] }),
        teil(kugel(1.1), '#3f652f', { pos: [-0.1, 4.2, -1.3] }),
    ];
}

function hummel()
{
    return [
        teil(kugel(0.2), '#2b2118', { pos: [0, 0, 0.26], skal: [1, 0.95, 0.85] }),
        teil(kugel(0.27), '#f2b01e', { pos: [0, 0.02, 0.05], skal: [1, 0.95, 0.6] }),
        teil(kugel(0.29), '#2b2118', { pos: [0, 0, -0.13], skal: [1, 0.95, 0.7] }),
        teil(kugel(0.21), '#fff4dc', { pos: [0, 0, -0.34], skal: [1, 0.9, 0.7] }),
        ...fluegelpaar([[0.08, 0.12], [0.6, 0.18], [0.62, -0.06], [0.1, -0.12]], '#e6eef5', 0.2),
    ];
}

function falter()
{
    return [
        teil(kugel(0.1), '#8a7358', { skal: [1, 1, 3] }),
        ...fluegelpaar([[0.05, 0.22], [0.72, 0.42], [0.62, -0.02], [0.05, -0.05]], '#dcc9a4'),
        ...fluegelpaar([[0.05, 0], [0.55, -0.04], [0.42, -0.42], [0.05, -0.2]], '#b99f77', -0.01),
        ...fluegelpaar([[0.36, 0.22], [0.48, 0.24], [0.46, 0.12], [0.36, 0.12]], '#6b533c', 0.012),
    ];
}

function blattlaus()
{
    const teile = [
        teil(rohr(0.025, 0.04, 0.7, 4), '#4c7a34', { pos: [0, 0.35, 0] }),
        teil(kugel(0.3, 0), '#5d8f3c', { pos: [0.2, 0.62, 0], skal: [1.3, 0.16, 0.7], dreh: [0, 0, 0.2] }),
        teil(kugel(0.26, 0), '#4f8036', { pos: [-0.18, 0.5, 0], skal: [1.3, 0.16, 0.7], dreh: [0, 0, -0.2] }),
    ];
    for (const [x, y, z] of [[0.12, 0.74, 0.05], [0.32, 0.78, -0.06], [-0.18, 0.6, 0.04], [0.04, 0.46, 0.06]])
    {
        teile.push(teil(kugel(0.09, 0), '#c5e86c', { pos: [x, y, z], skal: [1.3, 1, 1] }));
    }
    return teile;
}

function marienkaefer()
{
    const teile = [
        teil(kugel(0.26), '#d23a22', { skal: [1, 0.7, 1.15], pos: [0, 0.12, 0] }),
        teil(kugel(0.13), '#211a18', { pos: [0, 0.1, 0.3] }),
        teil(new THREE.BoxGeometry(0.025, 0.03, 0.5), '#211a18', { pos: [0, 0.3, -0.02] }),
    ];
    for (const [x, y, z] of [[0.13, 0.25, 0.1], [-0.13, 0.25, 0.1], [0.15, 0.23, -0.12], [-0.15, 0.23, -0.12]])
    {
        teile.push(teil(kugel(0.055, 0), '#211a18', { pos: [x, y, z] }));
    }
    return teile;
}

function regenwurm()
{
    const kurve = new THREE.CatmullRomCurve3([[-0.75, 0, 0], [-0.35, 0.2, 0.05], [0, -0.05, 0.1], [0.35, 0.16, 0.05], [0.75, 0, 0]].map((p) => new THREE.Vector3(...p)));
    return [
        teil(new THREE.TubeGeometry(kurve, 12, 0.1, 5), '#e08a80'),
        teil(kugel(0.125, 0), '#f3aea2', { pos: [0.33, 0.15, 0.05], skal: [1.5, 1, 1] }),
        teil(kugel(0.1, 0), '#e08a80', { pos: [0.75, 0, 0] }),
        teil(kugel(0.1, 0), '#e08a80', { pos: [-0.75, 0, 0] }),
    ];
}

function pilz()
{
    const teile = [];
    for (const [x, z, s] of [[0, 0, 1], [0.32, 0.12, 0.65], [-0.2, 0.26, 0.5]])
    {
        teile.push(teil(rohr(0.08 * s, 0.11 * s, 0.45 * s), '#f3e6cc', { pos: [x, 0.22 * s, z] }));
        teile.push(teil(new THREE.SphereGeometry(0.32 * s, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#c4743a', { pos: [x, 0.4 * s, z] }));
    }
    return teile;
}

function kohlmeise()
{
    return [
        teil(kugel(0.3), '#f0cf3c', { skal: [0.85, 0.85, 1.35] }),
        teil(kugel(0.26), '#7f9440', { pos: [0, 0.1, -0.08], skal: [0.85, 0.75, 1.3] }),
        teil(kugel(0.2), '#1d2430', { pos: [0, 0.17, 0.4] }),
        teil(kugel(0.1, 0), '#ffffff', { pos: [0.13, 0.13, 0.43] }),
        teil(kugel(0.1, 0), '#ffffff', { pos: [-0.13, 0.13, 0.43] }),
        teil(new THREE.ConeGeometry(0.05, 0.18, 4), '#1d2430', { pos: [0, 0.15, 0.66], dreh: [Math.PI / 2, 0, 0] }),
        teil(new THREE.BoxGeometry(0.18, 0.04, 0.5), '#50687e', { pos: [0, 0.03, -0.58] }),
        ...fluegelpaar([[0.15, 0.2], [0.85, 0.1], [0.75, -0.22], [0.15, -0.25]], '#5d7a94', 0.1),
    ];
}

function fledermaus()
{
    return [
        teil(kugel(0.19), '#6b4a3a', { skal: [1, 0.9, 1.6] }),
        teil(kugel(0.15), '#7d5846', { pos: [0, 0.07, 0.32] }),
        teil(new THREE.ConeGeometry(0.06, 0.18, 4), '#4a3229', { pos: [0.08, 0.23, 0.32] }),
        teil(new THREE.ConeGeometry(0.06, 0.18, 4), '#4a3229', { pos: [-0.08, 0.23, 0.32] }),
        ...fluegelpaar([[0.1, 0.2], [0.65, 0.42], [1.25, 0.1], [0.95, -0.08], [0.8, -0.32], [0.5, -0.15], [0.32, -0.36], [0.1, -0.2]], '#4d3540', 0.03),
    ];
}

export function gestalt(id)
{
    const bauen = { blumen: blume, eiche, hummel, falter, blattlaus, marienkaefer, regenwurm, pilze: pilz, kohlmeise, fledermaus };
    return mergeGeometries(bauen[id]());
}
