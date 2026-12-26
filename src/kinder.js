import { ARTEN, VERBINDUNGEN } from './arten.js';
import { Auftrag, auftraegeFuer, HILFEN, SPRITZEN } from './auftraege.js';
import { befinden, fuerStufe, KINDERART, STUFEN } from './kindertexte.js';
import { gesicht, symbol } from './symbole.js';
import { baueVorlesen } from './vorlesen.js';

const $ = (id) => document.getElementById(id);
const SPEICHER = 'netzwerk-des-lebens';
const WAERME = [[5, 'schnee', 'Kalt'], [18, 'blumen', 'Mild'], [36, 'sonne', 'Heiß']];
const RUF_DAUER = 7000;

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

export function baueKinder({ modell, ansicht, marken, waehle, setzeTempo, neuStart, passeAnsichtAn, setzeText })
{
    const stand = lade();
    let stufe = stand.stufe ?? 'mittel';
    let auftrag = null;
    let karte = null;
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

    $('spiele').innerHTML = knopf('data-kind="auftraege"', 'lupe', 'Forscher-Aufträge');
    $('werkzeuge').innerHTML = `
        ${knopf('data-kind="regen"', 'regen', 'Regen')}
        <div class="waerme" role="group" aria-label="Wärme">${WAERME.map(([grad, bild, name]) => knopf(`data-grad="${grad}"`, bild, name)).join('')}</div>
        ${knopf('data-kind="spritzen"', 'spritze', 'Spritzmittel')}
        <button type="button" data-kind="zeit"></button>
        ${knopf('data-kind="neu"', 'neu', 'Neue Wiese')}`;
    $('stufen').innerHTML = Object.entries(STUFEN).map(([id, { name }], i) => knopf(`data-stufe="${id}"`, ['marienkaefer', 'hummel', 'fledermaus'][i], name)).join('');

    function zeigeEcke()
    {
        $('ecke').innerHTML = `
            ${vorleser?.moeglich ? `<button type="button" data-kind="ton" aria-pressed="${liestVor()}">${symbol('ton')}<span>Vorlesen</span></button>` : ''}
            <button type="button" data-kind="alter">${STUFEN[stufe].name}</button>
            <button type="button" data-kind="profi">Profi-Ansicht</button>`;
    }

    function zeigeTafel({ titel, bild, saetze = '', inhalt = '', lies = '', klasse = '' })
    {
        const war = $('tafel').hidden;
        if (war) zuvor = document.activeElement;
        $('tafel').hidden = false;
        $('tafel').className = klasse;
        $('tafel').innerHTML = `
            <button type="button" class="zu" data-kind="zu" aria-label="Schließen">✕</button>
            <div class="tafel-kopf">${bild ? symbol(bild) : ''}<h2 id="tafel-titel" tabindex="-1">${titel}</h2></div>
            <p class="sagt">${saetze}</p>${inhalt}
            ${vorleser.moeglich ? knopf('data-kind="lies"', 'ton', 'Vorlesen', 'lies') : ''}`;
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

    function raeumeAuf()
    {
        stille();
        if (auftrag) { auftrag = null; modell.zuruecksetzen(); neuStart(1); }
        karte = null;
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
                ${freunde.length ? `<h3>Mich brauchen</h3><div class="chips">${freunde.map((f) => knopf(`data-art="${f}"`, f, KINDERART[f].name)).join('')}</div>` : ''}
                ${knopf('data-kind="weg"', id, 'Was wäre ohne mich?', 'gross')}${knopf('data-kind="her"', 'zurueck', 'Zurückholen', 'gross gut')}`,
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
            titel: 'Forscher-Aufträge', bild: 'lupe', saetze: 'Rate, was passiert. Schau zu. Dann hilf der Wiese!',
            inhalt: `<div class="liste">${auftraegeFuer(stufe).map((a) => knopf(`data-auftrag="${a.id}"`, a.art, `${a.titel}${stand.sticker.includes(`auftrag:${a.id}`) ? ' <b class="geschafft">geschafft</b>' : ''}`)).join('')}</div>`,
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

    const wer = (id) => KINDERART[id].name;
    const nochmal = 'Fast! ';
    function zeigePhase()
    {
        const { vorlage: v, phase, antwort, antworten, hilfen, richtig, tempo } = auftrag;
        ansicht.steht = tempo === 0;
        stille();
        setzeTempo(tempo || 1);
        ansicht.hervor = new Set(phase === 'aufloesung' && v.verbindung ? [v.verbindung] : []);
        const weiter = (name) => knopf('data-kind="weiter"', 'weiter', name, 'gross gut');
        const tafel = { titel: v.titel, bild: v.art, klasse: `phase-${phase}` };
        if (phase === 'raten') Object.assign(tafel, { saetze: text(v.frage), inhalt: `<div class="wahl">${antworten.map((a) => knopf(`data-art="${a}"`, a, wer(a))).join('')}</div>`, lies: antworten.map(wer).join(' oder ') });
        if (phase === 'zuschauen') Object.assign(tafel, { titel: 'Schau genau hin!', saetze: v.zuschauen ? text(v.zuschauen) : `Du hast geraten: ${wer(antwort)}. Mal sehen!` });
        if (phase === 'aufloesung') Object.assign(tafel, { titel: richtig ? 'Richtig geraten!' : `${nochmal}Es sind die ${wer(v.antworten[0])}.`, bild: v.antworten[0], saetze: text(v.loesung), inhalt: weiter(v.danach ? 'Weiter zuschauen' : 'Jetzt helfen') });
        if (phase === 'folgen') Object.assign(tafel, { titel: 'Was passiert danach?', saetze: 'Schau zu, wen es als Nächstes trifft.' });
        if (phase === 'folge') Object.assign(tafel, { titel: 'Eine Kettenreaktion', saetze: text(v.folge), inhalt: weiter('Jetzt helfen') });
        if (phase === 'retten')
        {
            const name = (h) => HILFEN[h].name ?? auftrag.zurueck;
            const saetze = auftrag.tipp ? `Das hilft hier noch nicht. ${v.tipp}` : auftrag.offen.length < v.rettung.length ? 'Gut! Aber da fehlt noch etwas.' : v.antworten ? 'Was hilft der Wiese?' : text(v.frage);
            Object.assign(tafel, { titel: 'Kannst du helfen?', saetze, inhalt: `<div class="wahl">${hilfen.map((h) => knopf(`data-hilfe="${h}"`, HILFEN[h].symbol, name(h))).join('')}</div>`, lies: hilfen.map(name).join(' oder ') });
        }
        if (phase === 'erholen') Object.assign(tafel, { titel: 'Gute Idee!', saetze: 'Schau zu, wie sich alle erholen.' });
        if (phase === 'geschafft')
        {
            vergib(`auftrag:${v.id}`);
            Object.assign(tafel, { titel: 'Geschafft!', saetze: text(v.geschafft), inhalt: `<div class="sticker neu">${symbol(v.art)}</div>${knopf('data-kind="auftraege"', 'lupe', 'Noch ein Auftrag', 'gross gut')}` });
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
            zeit.innerHTML = `${symbol(ansicht.pausiert ? 'weiter' : 'pause')}<span>${ansicht.pausiert ? 'Weiter' : 'Anhalten'}</span>`;
        }
        for (const { id } of ARTEN)
        {
            const wort = { stabil: 'geht es gut', geschwaecht: 'geht es nicht so gut', gekippt: 'geht es schlecht', verschwunden: 'gibt es hier nicht mehr' }[zustand[id]];
            const name = `${KINDERART[id].name}: ${wort}`;
            if (marken[id].getAttribute('aria-label') !== name) marken[id].setAttribute('aria-label', name);
        }
        if (karte) zeigeBefinden();
        if (rufBis && performance.now() > rufBis) stille();
        if (auftrag?.pruefe()) zeigePhase();
    }

    const taten = {
        auftraege: zeigeAuftraege,
        zu: schliesse,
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
        const { kind, stufe: neu, grad, auftrag: id, hilfe } = k.dataset;
        if (kind) taten[kind]();
        else if (grad) modell.setzeRegler('temperatur', Number(grad), true);
        else if (id) starteAuftrag(id);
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
