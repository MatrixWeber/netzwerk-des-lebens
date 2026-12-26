import * as THREE from 'three';
import { gestalt } from './gestalten.js';

const mische = THREE.MathUtils.lerp;

// Was man aus den Augen des Eichhörnchens zusätzlich sieht: eigene Pfoten, Haselnuss und Habicht.
export function baueBegleiter(szene, kamera, { material, tief })
{
    const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    const form = gestalt('pfote');
    const pfoten = [-1, 1].map((seite) => {
        const mesh = new THREE.Mesh(form, stoff);
        mesh.rotation.order = 'YXZ';
        kamera.add(mesh);
        return { seite, mesh };
    });
    const nuss = new THREE.Mesh(gestalt('haselnuss'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
    nuss.castShadow = true;
    const habicht = new THREE.InstancedMesh(gestalt('habicht'), material, 1);
    habicht.geometry.setAttribute('exemplar', new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1, 0]), 4));
    habicht.customDepthMaterial = tief;
    habicht.castShadow = true;
    habicht.frustumCulled = false;
    szene.add(habicht);
    const o = new THREE.Object3D();
    const ziel = new THREE.Vector3();

    function zeige(pose)
    {
        for (const { mesh } of pfoten) mesh.visible = Boolean(pose);
        nuss.visible = Boolean(pose);
        habicht.visible = Boolean(pose?.vogel);
        if (!pose) return;
        const { lauf, takt, greifen, halten, klettern, maul, nagen, vogel } = pose;
        for (const { seite, mesh } of pfoten)
        {
            const schritt = takt * 2 + seite * 0.45;
            const punkt = [seite * 0.115, mische(-0.36, -0.2 + 0.05 * Math.sin(schritt), lauf), -0.36 - 0.13 * Math.cos(schritt) * lauf];
            // Am Stamm greifen die Pfoten vor dem Gesicht in die Rinde, entlang der schräg durchs Bild laufenden Oberfläche.
            const zug = 0.1 * Math.cos(schritt) * lauf;
            const rinde = [seite * 0.13, -0.12 + zug * 0.58, -0.32 - zug];
            const griff = [seite * 0.075, -0.05, 0.1 - pose.nussweite];
            const halt = [seite * 0.08, -0.225 + nagen, -0.31];
            mesh.position.set(...punkt.map((p, i) => mische(mische(mische(p, rinde[i], klettern), griff[i], greifen), halt[i], halten)));
            const innen = Math.max(greifen * 0.4, halten * 0.35);
            mesh.rotation.set(mische(mische(-0.25 + 0.35 * Math.sin(schritt) * lauf, -0.5, klettern), -0.75, halten), Math.PI + seite * innen, -seite * halten * 0.9);
        }
        if (pose.gegriffen)
        {
            if (nuss.parent !== kamera) kamera.add(nuss);
            const hand = [0, mische(0, -0.15 + nagen, halten), mische(-pose.nussweite, -0.36, halten)];
            const mund = [0, -0.215, -0.24];
            nuss.position.set(...hand.map((h, i) => mische(h, mund[i], maul)));
            nuss.rotation.set(0.5, 0, mische(0.3, 1.5, maul));
        }
        else
        {
            if (nuss.parent !== szene) szene.add(nuss);
            nuss.position.set(...pose.nuss);
            nuss.rotation.set(0.5, 0, 0.9);
        }
        if (vogel)
        {
            o.position.set(...vogel.ort);
            o.lookAt(ziel.set(...vogel.voraus));
            o.scale.setScalar(1.5);
            o.updateMatrix();
            habicht.setMatrixAt(0, o.matrix);
            habicht.instanceMatrix.needsUpdate = true;
        }
    }
    zeige(null);
    return { zeige };
}
