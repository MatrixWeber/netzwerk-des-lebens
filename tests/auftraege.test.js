import { describe, expect, it } from 'vitest';
import { ARTEN, REGLER, VERBINDUNGEN } from '../src/arten.js';
import { Auftrag, AUFTRAEGE, auftraegeFuer } from '../src/auftraege.js';
import { befinden, hilfeZwischen, KINDERVERBINDUNG, klageUeber, STUFEN } from '../src/kindertexte.js';
import { Modell } from '../src/modell.js';
import { T } from '../src/sprache.js';

// Spielt wie im Browser: Sekunden laufen weiter, bis eine neue Phase beginnt.
function spiele(auftrag, sekunden = 40)
{
    for (let s = 0; s < sekunden; s += 0.1)
    {
        auftrag.modell.wettern(0.1, auftrag.tempo);
        auftrag.modell.vor(0.1 * auftrag.tempo);
        if (auftrag.pruefe()) return s;
    }
    throw new Error(`${auftrag.vorlage.id} bleibt in „${auftrag.phase}“ stecken`);
}

describe('Forscher-Aufträge', () => {
    for (const { id, antworten, danach, verbindung, rettung, treffer } of AUFTRAEGE) it(`„${id}“ löst sich im Modell wie erzählt auf und lässt sich retten`, () => {
        const m = new Modell();
        const auftrag = new Auftrag(m, id, 'gross');
        if (antworten)
        {
            expect(treffer(m)).toBe(false);
            auftrag.rate(antworten[1]);
            expect(auftrag.richtig).toBe(false);
        }
        expect(spiele(auftrag)).toBeLessThan(12);
        if (antworten)
        {
            // Keine der anderen Antworten darf ebenso stimmen.
            for (const a of antworten.slice(1)) expect(m.zustand[a], a).toBe('stabil');
            for (const a of antworten.slice(1)) expect(m.bestand[a], a).toBeLessThan(1.1);
            auftrag.weiter();
        }
        if (danach)
        {
            spiele(auftrag);
            for (const a of ['blumen', 'falter', 'fledermaus']) expect(m.zustand[a], a).not.toBe('stabil');
            auftrag.weiter();
        }
        if (verbindung) expect(KINDERVERBINDUNG).toHaveProperty([verbindung]);
        expect(auftrag.phase).toBe('retten');
        auftrag.hilf('warm');
        expect(auftrag).toMatchObject({ tipp: true, phase: 'retten' });
        for (const h of rettung) auftrag.hilf(h);
        expect(auftrag.phase).toBe('erholen');
        expect(spiele(auftrag)).toBeLessThan(15);
        expect(auftrag.phase).toBe('geschafft');
    });

    it('bietet je Altersstufe passend viele Antworten, die richtige ist immer dabei', () => {
        for (const stufe of Object.keys(STUFEN)) for (const { id, antworten } of auftraegeFuer(stufe))
        {
            const auftrag = new Auftrag(new Modell(), id, stufe);
            if (antworten) expect(auftrag.antworten).toHaveLength(STUFEN[stufe].antworten);
            if (antworten) expect(auftrag.antworten).toContain(antworten[0]);
            for (const h of auftrag.vorlage.rettung) expect(auftrag.hilfen).toContain(h);
        }
        expect(Object.keys(STUFEN).map((s) => auftraegeFuer(s).length)).toEqual([3, 5, 6]);
    });
});

describe('Kindertexte', () => {
    it('haben für jede Belastung und jede Hilfe einen Satz', () => {
        for (const v of VERBINDUNGEN)
        {
            const text = KINDERVERBINDUNG[`${v.von}>${v.zu}`];
            expect(text?.klage, `${v.von}>${v.zu}`).toBeTruthy();
            if (v.typ === 'foerdert') expect(text.hilft, `${v.von}>${v.zu}`).toBeTruthy();
        }
        for (const [regler, r] of Object.entries(REGLER)) for (const wert of [r.min, r.max])
        {
            const m = new Modell();
            m.setzeRegler(regler, wert);
            for (const { id } of ARTEN) for (const e of m.einfluesse(id)) if (e.wert < 0) expect(klageUeber(id, e), e.ursache).toBeTruthy();
        }
        const m = new Modell();
        m.durst = 1;
        expect(befinden(m, 'eiche')).toContain(T.umwelt.duerre.klage);
    });

    it('nennen den Grund, das Verschwinden und die Erholung', () => {
        const m = new Modell();
        expect(befinden(m, 'marienkaefer')).toBe(T.kinder.gut);
        m.entfernen('blattlaus');
        m.vor(5);
        expect(befinden(m, 'marienkaefer')).toBe(T.verbindungen['blattlaus>marienkaefer'].klage);
        expect(befinden(m, 'blattlaus')).toBe(T.kinder.keineMehr('blattlaus'));
        m.zuruecksetzen();
        m.entfernen('marienkaefer');
        m.wiederansiedeln('marienkaefer');
        expect(befinden(m, 'marienkaefer')).toBe(T.kinder.erhole);
    });

    it('erkennen Paare in beiden Reihenfolgen', () => {
        expect(hilfeZwischen('marienkaefer', 'blattlaus')).toEqual(['blattlaus>marienkaefer']);
        expect(hilfeZwischen('blumen', 'hummel').sort()).toEqual(['blumen>hummel', 'hummel>blumen']);
        expect(hilfeZwischen('pilze', 'fledermaus')).toEqual([]);
    });
});
