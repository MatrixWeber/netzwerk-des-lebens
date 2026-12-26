import { ARTEN, VERBINDUNGEN } from './arten.js';
import { Auftrag, AUFTRAEGE, auftraegeFuer, HILFEN, SPRITZEN } from './auftraege.js';
import { befinden, FLUEGE, fuerStufe, hilfeZwischen, KINDERART, KINDERVERBINDUNG, STUFEN } from './kindertexte.js';
import { T } from './sprache.js';
import { gesicht, symbol } from './symbole.js';
import { baueVorlesen } from './vorlesen.js';

const $ = (id) => document.getElementById(id);
const K = T.kinder;
const SPEICHER = 'netzwerk-des-lebens';
const WAERME = [[5, 'schnee', K.kalt], [18, 'blumen', K.mild], [36, 'sonne', K.heiss]];
const RUF_DAUER = 7000;
// Für die Jüngsten genügen sechs Arten, zwischen denen fünf Paare zu finden sind.
const WENIGE = ['hummel', 'blumen', 'blattlaus', 'marienkaefer', 'falter', 'fledermaus'];

// Ohne Speicher, etwa im privaten Modus, gilt der Stand nur bis zum Schließen.
function lade()
{
    let alt = {};
    try { alt = JSON.parse(localStorage.getItem(SPEICHER)) ?? {}; }
    catch { /* unlesbar oder gesperrt: neu beginnen */ }
    return {
        stufe: Object.hasOwn(STUFEN, alt.stufe) ? alt.stufe : null,
        profi: alt.profi === true,
        vorlesen: typeof alt.vorlesen === 'boolean' ? alt.vorlesen : null,
        sticker: Array.isArray(alt.sticker) ? alt.sticker.filter((s) => typeof s === 'string') : [],
    };
}

export function baueKinder({ modell, ansicht, marken, waehle, setzeTempo, neuStart, passeAnsichtAn, setzeText, starteFahrt, fahrtMoeglich })
{
    const stand = lade();
    let stufe = stand.stufe ?? 'mittel';
    let auftrag = null;
    let karte = null;
    let paare = null;
    let vorlesetext = '';
    let rufBis = 0;
    let vorleser = null;
    let zuvor = null;
    const liestVor = () => stand.vorlesen ?? stufe === 'klein';
    const text = (saetze) => fuerStufe(stufe, saetze);

    function speichere()
    {
        try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); }
        catch { /* gesperrt: der Stand gilt nur bis zum Schließen */ }
    }

    const knopf = (daten, bild, name, klasse = '') => `<button type="button" class="${klasse}" ${daten}>${symbol(bild)}<span>${name}</span></button>`;

    $('spiele').innerHTML = knopf('data-kind="auftraege"', 'lupe', K.auftraege) + knopf('data-kind="paare"', 'paar', K.paare) + (starteFahrt ? knopf('data-kind="tiere"', 'hummel', K.tiere) : '') + knopf('data-kind="heft"', 'buch', K.heft);
    $('werkzeuge').innerHTML = `
        ${knopf('data-kind="regen"', 'regen', K.regen)}
        <div class="waerme" role="group" aria-label="${K.waerme}">${WAERME.map(([grad, bild, name]) => knopf(`data-grad="${grad}"`, bild, name)).join('')}</div>
        ${knopf('data-kind="spritzen"', 'spritze', K.spritzmittel)}
        <button type="button" data-kind="zeit"></button>
        ${knopf('data-kind="neu"', 'neu', K.neueWiese)}`;
    $('stufen').innerHTML = Object.entries(STUFEN).map(([id, { name }], i) => knopf(`data-stufe="${id}"`, ['marienkaefer', 'hummel', 'fledermaus'][i], name)).join('');

    function zeigeEcke()
    {
        $('ecke').innerHTML = `
            ${vorleser?.moeglich ? `<button type="button" data-kind="ton" aria-pressed="${liestVor()}">${symbol('ton')}<span>${K.vorlesen}</span></button>` : ''}
            <button type="button" data-kind="alter">${STUFEN[stufe].name}</button>
            <button type="button" data-kind="profi">${K.profi}</button>`;
    }

    function zeigeTafel({ titel, bild, saetze = '', inhalt = '', lies = '', klasse = '' })
    {
        const war = $('tafel').hidden;
        if (war) zuvor = document.activeElement;
        $('tafel').hidden = false;
        $('tafel').className = klasse;
        $('tafel').innerHTML = `
            <button type="button" class="zu" data-kind="zu" aria-label="${K.schliessen}">✕</button>
            <div class="tafel-kopf">${bild ? symbol(bild) : ''}<h2 id="tafel-titel" tabindex="-1">${titel}</h2></div>
            <p class="sagt">${saetze}</p>${inhalt}
            ${vorleser.moeglich ? knopf('data-kind="lies"', 'ton', K.vorlesen, 'lies') : ''}`;
        $('tafel').scrollTop = 0;
        $('tafel-titel').focus({ preventScroll: true });
        vorlesetext = `${titel}. ${saetze} ${lies}`;
        if (liestVor()) vorleser.sprich(vorlesetext);
        if (war) passeAnsichtAn();
    }

    function stille()
    {
        rufBis = 0;
        $('ruf').innerHTML = '';
    }

    let regenpause = false;

    function raeumeAuf()
    {
        stille();
        if (auftrag) { auftrag = null; modell.zuruecksetzen(); neuStart(1); }
        if (paare) markiere(null);
        // Der Regen pausiert nur bis zum Abflug, sonst vertrocknet danach die Wiese.
        if (regenpause && modell.regenModus === 'aus') modell.setzeRegen('auto');
        regenpause = false;
        karte = paare = null;
        ansicht.hervor = new Set();
        ansicht.steht = false;
        document.body.classList.remove('im-spiel');
        vorleser.still();
    }

    function schliesse()
    {
        raeumeAuf();
        const offen = !$('tafel').hidden;
        $('tafel').hidden = true;
        if (ansicht.auswahl) waehle(null);
        if (offen) zuvor?.focus();
        passeAnsichtAn();
    }

    function beginne()
    {
        raeumeAuf();
        if (ansicht.auswahl) waehle(null);
    }

    function vergib(sticker)
    {
        if (stand.sticker.includes(sticker)) return;
        stand.sticker.push(sticker);
        speichere();
    }

    function zeigeArt(id)
    {
        karte = id;
        const { name, ich } = KINDERART[id];
        const freunde = [...new Set(VERBINDUNGEN.filter((v) => v.von === id && v.typ === 'foerdert').map((v) => v.zu))];
        zeigeTafel({
            titel: name, bild: id, saetze: text(ich), lies: befinden(modell, id),
            inhalt: `
                <p class="befinden">${gesicht()}<span></span></p>
                ${freunde.length ? `<h3>${K.michBrauchen}</h3><div class="chips">${freunde.map((f) => knopf(`data-art="${f}"`, f, KINDERART[f].name)).join('')}</div>` : ''}
                ${knopf('data-kind="weg"', id, K.ohneMich, 'gross')}${knopf('data-kind="her"', 'zurueck', K.zurueckholen, 'gross gut')}`,
        });
        zeigeBefinden();
    }

    function zeigeBefinden()
    {
        const weg = modell.bestand[karte] === 0;
        $('tafel').dataset.zustand = modell.zustand[karte];
        setzeText($('tafel').querySelector('.befinden span'), befinden(modell, karte));
        $('tafel').querySelector('[data-kind="weg"]').hidden = weg;
        $('tafel').querySelector('[data-kind="her"]').hidden = !weg;
    }

    function zeigeAuftraege()
    {
        beginne();
        zeigeTafel({
            titel: K.auftraege, bild: 'lupe', saetze: K.auftraegeText,
            inhalt: `<div class="liste">${auftraegeFuer(stufe).map((a) => knopf(`data-auftrag="${a.id}"`, a.art, `${a.titel}${stand.sticker.includes(`auftrag:${a.id}`) ? ` <b class="geschafft">${K.erledigt}</b>` : ''}`)).join('')}</div>`,
            lies: auftraegeFuer(stufe).map((a) => a.titel).join('. '),
        });
    }

    function starteAuftrag(id)
    {
        beginne();
        document.body.classList.add('im-spiel');
        auftrag = new Auftrag(modell, id, stufe);
        neuStart(1);
        zeigePhase();
    }

    function starteVerbinden()
    {
        beginne();
        document.body.classList.add('im-spiel');
        ansicht.steht = true;
        paare = { erste: null, gefunden: 0 };
        const arten = stufe === 'klein' ? WENIGE : ARTEN.map(({ id }) => id);
        zeigeTafel({
            titel: K.paare, bild: 'paar', saetze: K.paareText,
            inhalt: `<p class="punkte" role="img"></p><div class="paare">${arten.map((id) => knopf(`data-paar="${id}" aria-pressed="false"`, id, wer(id))).join('')}</div>`,
        });
        $('tafel').querySelector('.sagt').setAttribute('role', 'status');
        zeigePunkte();
    }

    function zeigePunkte()
    {
        const { paare: ziel } = STUFEN[stufe];
        const punkte = $('tafel').querySelector('.punkte');
        punkte.innerHTML = Array.from({ length: ziel }, (_, i) => `<i class="${i < paare.gefunden ? 'voll' : ''}"></i>`).join('');
        punkte.setAttribute('aria-label', K.punkte(paare.gefunden, ziel));
    }

    function markiere(id)
    {
        paare.erste = id;
        for (const a in marken) marken[a].classList.toggle('gewaehlt', a === id);
        for (const k of $('tafel').querySelectorAll('[data-paar]')) k.setAttribute('aria-pressed', String(k.dataset.paar === id));
    }

    function tippePaar(id)
    {
        const { erste } = paare;
        if (!erste || erste === id) return markiere(erste ? null : id);
        markiere(null);
        const hilfe = hilfeZwischen(erste, id);
        let satz = K.keinPaar(erste, id);
        if (hilfe.some((h) => ansicht.hervor.has(h))) satz = K.schonPaar(erste, id);
        else if (hilfe.length)
        {
            hilfe.forEach((h) => ansicht.hervor.add(h));
            paare.gefunden++;
            satz = `${K.ja} ${hilfe.map((h) => KINDERVERBINDUNG[h].hilft).join(' ')}`;
            zeigePunkte();
        }
        setzeText($('tafel').querySelector('.sagt'), satz);
        vorlesetext = satz;
        if (paare.gefunden === STUFEN[stufe].paare)
        {
            vergib('paare');
            zeigeTafel({
                titel: K.geschafft, bild: 'paar', saetze: `${satz} ${K.zusammenhang}`,
                inhalt: `<div class="sticker neu">${symbol('paar')}</div>${knopf('data-kind="paare"', 'neu', K.nochEinmal, 'gross gut')}`,
            });
        }
        else if (liestVor()) vorleser.sprich(satz);
    }

    // Warum ein Tier gerade nicht zu erleben ist
    function hindernis(id)
    {
        if (id === 'eichhoernchen') return fahrtMoeglich() ? '' : T.profi.ohneEichen;
        if (modell.bestand[id] === 0) return K.keineMehr(id).slice(0, -1);
        return modell.regen > 0.1 ? K.fliegtNicht : '';
    }

    function zeigeTiere()
    {
        beginne();
        zeigeTafel({
            titel: K.tiere, bild: 'hummel', saetze: K.welchesTier,
            inhalt: `<div class="liste">${Object.entries(FLUEGE).map(([id, { name }]) => `<button type="button" data-tier="${id}">${symbol(id)}<span>${name}<small></small></span></button>`).join('')}</div>${knopf('data-kind="trocken" hidden', 'sonne', K.regenAnhalten, 'gross gut')}`,
        });
        zeigeHindernisse();
    }

    function zeigeHindernisse()
    {
        for (const k of $('tafel').querySelectorAll('[data-tier]'))
        {
            const grund = hindernis(k.dataset.tier);
            k.disabled = Boolean(grund);
            setzeText(k.querySelector('small'), grund);
        }
        const trocken = $('tafel').querySelector('[data-kind="trocken"]');
        if (trocken) trocken.hidden = modell.regen <= 0.1;
    }

    function erlebe(id)
    {
        const flug = FLUEGE[id];
        beginne();
        $('tafel').hidden = true;
        ansicht.steht = id !== 'eichhoernchen';
        const sage = (satz) => {
            setzeText($('flug-text'), satz);
            if (liestVor() && satz) vorleser.sprich(satz);
        };
        let gefunden = true;
        sage('');
        starteFahrt(id, (was, n) => {
            if (was === 'leer') gefunden = false;
            sage(was === 'besucht' ? flug.besuch[n - 1] : flug[was]);
        }, (fertig) => {
            if (!fertig && gefunden) return zeigeTiere();
            raeumeAuf();
            if (fertig) vergib(`tier:${id}`);
            zeigeTafel({
                titel: fertig ? K.geschafft : K.hungrig, bild: id,
                saetze: fertig ? text(flug.lernen) : K.fehlen(flug.ziel),
                inhalt: `${fertig ? `<div class="sticker neu">${symbol(id)}</div>` : ''}${knopf('data-kind="tiere"', 'hummel', K.nochEinTier, 'gross gut')}`,
            });
        });
    }

    function zeigeHeft()
    {
        beginne();
        const alle = [
            ...AUFTRAEGE.filter((a) => a.stufen.includes(stufe) || stand.sticker.includes(`auftrag:${a.id}`)).map((a) => [`auftrag:${a.id}`, a.art, a.titel]),
            ['paare', 'paar', K.paare],
            ...Object.entries(FLUEGE).map(([id, { name }]) => [`tier:${id}`, id, name]),
        ];
        const hat = alle.filter(([id]) => stand.sticker.includes(id)).length;
        zeigeTafel({
            titel: K.meinHeft, bild: 'buch', saetze: hat === alle.length ? K.heftVoll : hat ? K.heftStand(hat, alle.length) : K.heftLeer,
            inhalt: `<ul class="heft">${alle.map(([id, bild, name]) => {
                const da = stand.sticker.includes(id);
                return `<li><div class="sticker ${da ? '' : 'fehlt'}">${symbol(bild)}</div>${name}<span class="unsichtbar">, ${da ? K.gesammelt : K.fehltNoch}</span></li>`;
            }).join('')}</ul>${hat ? `<button type="button" class="leise" data-kind="leeren">${K.leeren}</button>` : ''}`,
        });
    }

    function leereHeft()
    {
        const k = $('tafel').querySelector('[data-kind="leeren"]');
        if (!k.dataset.sicher)
        {
            k.dataset.sicher = 'ja';
            k.textContent = K.leerenSicher;
            return;
        }
        stand.sticker = [];
        speichere();
        zeigeHeft();
    }

    const wer = (id) => KINDERART[id].name;
    function zeigePhase()
    {
        const { vorlage: v, phase, antwort, antworten, hilfen, richtig, tempo } = auftrag;
        ansicht.steht = tempo === 0;
        stille();
        setzeTempo(tempo || 1);
        ansicht.hervor = new Set(phase === 'aufloesung' && v.verbindung ? [v.verbindung] : []);
        const weiter = (name) => knopf('data-kind="weiter"', 'weiter', name, 'gross gut');
        const tafel = { titel: v.titel, bild: v.art, klasse: `phase-${phase}` };
        if (phase === 'raten') Object.assign(tafel, { saetze: text(v.frage), inhalt: `<div class="wahl">${antworten.map((a) => knopf(`data-art="${a}"`, a, wer(a))).join('')}</div>`, lies: antworten.map(wer).join(` ${K.oder} `) });
        if (phase === 'zuschauen') Object.assign(tafel, { titel: K.hinschauen, saetze: v.zuschauen ? text(v.zuschauen) : K.geraten(antwort) });
        if (phase === 'aufloesung') Object.assign(tafel, { titel: richtig ? K.richtig : K.fast(v.antworten[0]), bild: v.antworten[0], saetze: text(v.loesung), inhalt: weiter(v.danach ? K.weiterZuschauen : K.jetztHelfen) });
        if (phase === 'folgen') Object.assign(tafel, { titel: K.danach, saetze: K.danachText });
        if (phase === 'folge') Object.assign(tafel, { titel: K.kette, saetze: text(v.folge), inhalt: weiter(K.jetztHelfen) });
        if (phase === 'retten')
        {
            const name = (h) => HILFEN[h].name ?? auftrag.zurueck;
            const saetze = auftrag.tipp ? `${K.hilftNicht} ${v.tipp}` : auftrag.offen.length < v.rettung.length ? K.fehltEtwas : v.antworten ? K.wasHilft : text(v.frage);
            Object.assign(tafel, { titel: K.helfen, saetze, inhalt: `<div class="wahl">${hilfen.map((h) => knopf(`data-hilfe="${h}"`, HILFEN[h].symbol, name(h))).join('')}</div>`, lies: hilfen.map(name).join(` ${K.oder} `) });
        }
        if (phase === 'erholen') Object.assign(tafel, { titel: K.guteIdee, saetze: K.erholen });
        if (phase === 'geschafft')
        {
            vergib(`auftrag:${v.id}`);
            Object.assign(tafel, { titel: K.geschafft, saetze: text(v.geschafft), inhalt: `<div class="sticker neu">${symbol(v.art)}</div>${knopf('data-kind="auftraege"', 'lupe', K.nochEinAuftrag, 'gross gut')}` });
        }
        zeigeTafel(tafel);
    }

    function setzeAnsicht(profi)
    {
        schliesse();
        stand.profi = profi;
        speichere();
        document.body.classList.toggle('kinder-an', !profi);
        // Die Artenliste ist ausgeblendet, darum müssen die Marken selbst per Tastatur und Vorleseprogramm erreichbar sein.
        $('marken').setAttribute('aria-hidden', String(profi));
        for (const { id, name } of ARTEN)
        {
            marken[id].tabIndex = profi ? -1 : 0;
            setzeText(marken[id].querySelector('.schild'), profi ? name : KINDERART[id].name);
        }
        neuStart(1);
        passeAnsichtAn();
    }

    function aktualisiere()
    {
        if (stand.profi) return;
        const { regler, regen, zustand } = modell;
        const druecke = (wahl, an) => $('werkzeuge').querySelector(wahl).setAttribute('aria-pressed', String(an));
        druecke('[data-kind="regen"]', regen > 0.1);
        druecke('[data-kind="spritzen"]', regler.pestizide > 0);
        for (const [grad] of WAERME) druecke(`[data-grad="${grad}"]`, regler.temperatur === grad);
        const zeit = $('werkzeuge').querySelector('[data-kind="zeit"]');
        const haelt = String(ansicht.pausiert);
        if (zeit.dataset.haelt !== haelt)
        {
            zeit.dataset.haelt = haelt;
            zeit.innerHTML = `${symbol(ansicht.pausiert ? 'weiter' : 'pause')}<span>${ansicht.pausiert ? K.weiter : K.anhalten}</span>`;
        }
        for (const { id } of ARTEN)
        {
            const name = `${KINDERART[id].name}: ${K.lage[zustand[id]]}`;
            if (marken[id].getAttribute('aria-label') !== name) marken[id].setAttribute('aria-label', name);
        }
        if (karte) zeigeBefinden();
        zeigeHindernisse();
        if (rufBis && performance.now() > rufBis) stille();
        if (auftrag?.pruefe()) zeigePhase();
    }

    const taten = {
        auftraege: zeigeAuftraege,
        zu: schliesse,
        paare: starteVerbinden,
        heft: zeigeHeft,
        tiere: zeigeTiere,
        trocken: () => { regenpause = true; modell.setzeRegen('aus'); },
        leeren: leereHeft,
        weiter: () => { auftrag.weiter(); zeigePhase(); },
        weg: () => { modell.entfernen(karte); $('tafel-titel').focus(); },
        her: () => { modell.wiederansiedeln(karte); $('tafel-titel').focus(); },
        regen: () => modell.setzeRegen(modell.regen > 0.1 ? 'aus' : 'an'),
        spritzen: () => modell.setzeRegler('pestizide', modell.regler.pestizide ? 0 : SPRITZEN, true),
        zeit: () => setzeTempo(ansicht.pausiert ? 1 : 0),
        neu: () => { stille(); modell.zuruecksetzen(); neuStart(1); },
        lies: () => vorleser.sprich(vorlesetext),
        ton: () => { stand.vorlesen = !liestVor(); vorleser.still(); speichere(); zeigeEcke(); },
        alter: () => $('alter').showModal(),
        profi: () => { $('alter').close(); setzeAnsicht(true); },
        kinderansicht: () => setzeAnsicht(false),
    };

    document.addEventListener('click', (e) => {
        const k = e.target.closest('button');
        if (!k) return;
        const { kind, stufe: neu, grad, auftrag: id, hilfe, paar, tier } = k.dataset;
        if (kind) taten[kind]();
        else if (grad) modell.setzeRegler('temperatur', Number(grad), true);
        else if (id) starteAuftrag(id);
        else if (paar) tippePaar(paar);
        else if (tier) erlebe(tier);
        else if (hilfe) { auftrag.hilf(hilfe); zeigePhase(); }
        else if (neu)
        {
            stufe = stand.stufe = neu;
            speichere();
            $('alter').close();
            schliesse();
            zeigeEcke();
        }
        else return;
        aktualisiere();
    });

    vorleser = baueVorlesen(zeigeEcke);
    zeigeEcke();
    setzeAnsicht(stand.profi);
    if (!stand.profi && !stand.stufe) $('alter').showModal();

    return {
        get aktiv() { return !stand.profi; },
        get tafelOffen() { return !$('tafel').hidden; },
        aktualisiere,
        schliesse,
        // Rückgabe: Ist die Auswahl damit erledigt?
        faengtAb(id)
        {
            if (auftrag)
            {
                if (auftrag.phase !== 'raten') return true;
                auftrag.rate(id);
                if (auftrag.antwort) zeigePhase();
                return true;
            }
            if (paare)
            {
                if (id && $('tafel').querySelector('.paare')) tippePaar(id);
                return true;
            }
            if (id) zeigeArt(id);
            else if (karte) { karte = null; $('tafel').hidden = true; }
            return false;
        },
        // Kettenreaktion als Ruf der betroffenen Art. Rückgabe: Darf die Verbindung aufleuchten?
        meldet(e)
        {
            if (!e.eingriff)
            {
                $('ruf').innerHTML = `${symbol(e.art)}<span><b>${KINDERART[e.art].name}</b> ${befinden(modell, e.art)}</span>`;
                rufBis = performance.now() + RUF_DAUER;
            }
            return !auftrag || auftrag.phase === 'folgen';
        },
    };
}
