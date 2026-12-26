import { afterEach, describe, expect, it, vi } from 'vitest';
import { SPRACHEN } from '../src/sprache.js';

const { en, ...andere } = SPRACHEN;

// Beschreibt den Aufbau einer Sprache: gleiche Einträge, gleich lange Listen, gleich viele Werte je Satzbaustein.
function aufbau(wert, pfad = '')
{
    if (typeof wert === 'object') return Object.keys(wert).flatMap((k) => aufbau(wert[k], `${pfad}/${k}`));
    if (typeof wert === 'string' && !wert.trim()) return [`${pfad} ist leer`];
    return [typeof wert === 'function' ? `${pfad}(${wert.length})` : pfad];
}

async function lade(suche, gespeichert = null)
{
    vi.resetModules();
    vi.stubGlobal('location', { search: suche });
    const speicher = { getItem: () => gespeichert, setItem: vi.fn() };
    vi.stubGlobal('localStorage', speicher);
    return { ...await import('../src/sprache.js'), speicher };
}

afterEach(() => vi.unstubAllGlobals());

describe('Sprachen', () => {
    it.each(Object.entries(andere))('%s hat genau dieselben Texte wie Englisch', (_, texte) => {
        expect(aufbau(texte).sort()).toEqual(aufbau(en).sort());
    });

    it('beginnen mit Englisch, danach gilt die gespeicherte Wahl und zuerst die Adresse', async () => {
        expect((await lade('')).SPRACHE).toBe('en');
        expect((await lade('', 'es')).SPRACHE).toBe('es');
        expect((await lade('?lang=xx', 'constructor')).SPRACHE).toBe('en');
        const { SPRACHE, speicher } = await lade('?lang=ru', 'es');
        expect(SPRACHE).toBe('ru');
        expect(speicher.setItem).toHaveBeenCalledWith('netzwerk-des-lebens-sprache', 'ru');
    });

    it.each(Object.keys(SPRACHEN))('%s: Ereignisse und Hilfen ergeben vollständige Sätze', async (id) => {
        const { T } = await lade(`?lang=${id}`);
        const { Modell } = await import('../src/modell.js');
        const { Auftrag, AUFTRAEGE } = await import('../src/auftraege.js');
        const m = new Modell();
        const texte = [];
        for (const experiment of ['hummeln', 'pestizide', 'duerre'])
        {
            m.starteExperiment(experiment);
            m.vor(60);
            for (const art in m.bestand) m.wiederansiedeln(art);
            for (const [regler, wert] of Object.entries({ temperatur: 18, feuchtigkeit: 60, pestizide: 0 })) m.setzeRegler(regler, wert, true);
            m.vor(19);
            m.staerken('eiche');
            texte.push(...m.log.map((e) => e.text));
        }
        for (const a of AUFTRAEGE) texte.push(new Auftrag(m, a.id, 'gross').zurueck);
        for (const art in T.arten) texte.push(T.kinder.fehlen(art), T.kinder.keineMehr(art), T.profi.profitiert(art, true), T.log.dankArt(art, false));
        for (const text of texte) expect(text).not.toMatch(/undefined|null|NaN|\[object/);
    });
});
