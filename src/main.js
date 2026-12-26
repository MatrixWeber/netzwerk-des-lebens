import './style.css';
import { ARTEN, EXPERIMENTE, REGEN, REGLER, VERBINDUNGEN, ZUSTAENDE } from './arten.js';
import { baueKinder } from './kinder.js';
import { artVon, Modell } from './modell.js';
import { wassermangel } from './regen.js';
import { gesicht, symbol } from './symbole.js';
import { erzeugeSzene } from './szene.js';

const $ = (id) => document.getElementById(id);
const prozent = (b) => `${Math.round(b * 100)} %`;
const modell = new Modell();
// hervor: Verbindungen „von>zu“, die dauerhaft leuchten. steht: Das Modell ruht, die Tiere bewegen sich weiter.
const ansicht = { auswahl: null, alleLinien: false, pausiert: false, hervor: new Set(), steht: false };
let kinder = null;
let tempo = 1;
let letzteMeldung = 0;

const TEMPI = [[0, '❚❚', 'Pause'], [1, '1×', 'Normales Tempo: eine Woche pro Sekunde'], [4, '4×', 'Vierfaches Tempo'], [12, '12×', 'Zwölffaches Tempo']];
$('tempo').innerHTML = TEMPI.map(([t, text, titel]) => `<button type="button" data-tempo="${t}" aria-label="${titel}" title="${titel}">${text}</button>`).join('');
$('artenliste').innerHTML = ARTEN.map(({ id, name }) => `<li><button type="button" data-art="${id}">${symbol(id)}<span class="name">${name}</span><span class="wert"></span><span class="siegel"></span></button></li>`).join('');
$('marken').innerHTML = ARTEN.map(({ id, name }) => `<button type="button" class="marke" tabindex="-1" data-art="${id}"><span class="ring">${symbol(id)}<span class="siegel"></span>${gesicht()}</span><span class="schild">${name}</span></button>`).join('');
$('regen').insertAdjacentHTML('beforeend', `<div class="gruppe">${symbol('regen')}<b>Regen</b>${Object.entries(REGEN).map(([id, name]) => `<button type="button" data-regen="${id}" aria-label="Regen: ${name}">${name}</button>`).join('')}</div>`);
$('umwelt').insertAdjacentHTML('beforeend', Object.entries(REGLER).map(([id, r]) => `<label><span>${r.name}</span><output id="wert-${id}"></output><input type="range" id="${id}" data-regler="${id}" min="${r.min}" max="${r.max}" value="${r.start}">${r.hinweis ? `<small>${r.hinweis}</small>` : ''}</label>`).join(''));
$('experimente').insertAdjacentHTML('beforeend', EXPERIMENTE.map(({ id, name }) => `<button type="button" data-experiment="${id}">${name}</button>`).join(''));

const zeilen = Object.fromEntries(ARTEN.map(({ id }) => [id, $('artenliste').querySelector(`[data-art=${id}]`)]));
const marken = Object.fromEntries(ARTEN.map(({ id }) => [id, $('marken').querySelector(`[data-art=${id}]`)]));

function setzeTempo(t)
{
    tempo = t;
    ansicht.pausiert = t === 0;
    for (const knopf of $('tempo').children) knopf.setAttribute('aria-pressed', String(Number(knopf.dataset.tempo) === t));
}

function trend(id)
{
    const v = modell.verlauf[id];
    const delta = modell.bestand[id] - v[Math.max(0, v.length - 5)];
    if (modell.bestand[id] === 0) return ['', 'nicht mehr vorhanden'];
    if (delta > 0.015) return ['↗', 'nimmt zu'];
    if (delta < -0.015) return ['↘', 'nimmt ab'];
    return ['→', 'gleichbleibend'];
}

function kurve(id)
{
    const v = [...modell.verlauf[id], modell.bestand[id]];
    const y = (b) => (62 - b * 30).toFixed(1);
    const punkte = v.map((b, i) => `${(i / (v.length - 1) * 260).toFixed(1)},${y(b)}`).join(' ');
    return `<line x1="0" x2="260" y1="${y(1)}" y2="${y(1)}" class="normal"/><line x1="0" x2="260" y1="${y(0.25)}" y2="${y(0.25)}" class="kipp"/><polyline points="${punkte}"/>`;
}

function einfluss(id)
{
    if (modell.bestand[id] === 0) return 'Diese Art fehlt. Sie kehrt nur zurück, wenn du sie wiederansiedelst.';
    const liste = modell.einfluesse(id);
    const schlecht = modell.staerksteBelastung(id);
    if (schlecht.wert < -0.03) return `Belastet, weil ${schlecht.ursache}.`;
    const gut = liste.reduce((a, b) => (b.wert > a.wert ? b : a));
    if (gut.wert > 0.03) return `Profitiert von ${gut.verbindung.typ === 'bremst' ? 'weniger' : 'mehr'} ${artVon[gut.von].name}.`;
    return 'Nichts belastet diese Art deutlich.';
}

function beziehungen(titel, liste, seite)
{
    if (!liste.length) return '';
    return `<h3>${titel}</h3><ul class="beziehungen">${liste.map((v) => `<li><button type="button" data-art="${v[seite]}">${symbol(v[seite])}<span>${artVon[v[seite]].name}</span><small>${v.grund}${v.lebenswichtig ? ' · <b>lebenswichtig</b>' : ''}</small></button></li>`).join('')}</ul>`;
}

function baueKarte()
{
    const id = kinder?.aktiv ? null : ansicht.auswahl;
    $('karte').hidden = !id;
    document.body.classList.toggle('karte-offen', Boolean(id));
    for (const { id: a } of ARTEN)
    {
        zeilen[a].setAttribute('aria-pressed', String(a === id));
        marken[a].classList.toggle('gewaehlt', a === ansicht.auswahl);
    }
    if (!id) return;
    const art = artVon[id];
    const filter = (seite, typ) => VERBINDUNGEN.filter((v) => v[seite] === id && v.typ === typ);
    $('karte').innerHTML = `
        <button type="button" id="schliessen" aria-label="Info schließen">✕</button>
        <div class="kopf">${symbol(id)}<div><p class="gruppe-name">${art.gruppe} · ${art.aktiv}</p><h2 tabindex="-1">${art.name}</h2></div></div>
        <p class="rolle">${art.rolle}</p>
        <p>${art.aufgabe}</p>
        <div class="entwicklung"><strong id="k-bestand"></strong><span><span id="k-zustand"></span><br><span id="k-trend"></span></span></div>
        <svg id="k-kurve" viewBox="0 0 260 64" preserveAspectRatio="none" role="img" aria-label="Verlauf des Bestands. Obere Linie: Normalwert, untere Linie: Kipppunkt."></svg>
        <p class="achse"><span>Verlauf der letzten Wochen</span><span>– – Normal &nbsp; <i>– – Kipppunkt</i></span></p>
        <p id="k-einfluss"></p>
        <div class="eingriffe">
            <button type="button" data-eingriff="staerken">Stärken</button>
            <button type="button" data-eingriff="entfernen">Entfernen</button>
            <button type="button" data-eingriff="wiederansiedeln">Wiederansiedeln</button>
        </div>
        ${beziehungen('Braucht', filter('zu', 'foerdert'), 'von')}
        ${beziehungen('Hilft', filter('von', 'foerdert'), 'zu')}
        ${beziehungen('Wird gebremst durch', filter('zu', 'bremst'), 'von')}
        ${beziehungen('Bremst', filter('von', 'bremst'), 'zu')}`;
    $('karte').scrollTop = 0;
}

function setzeText(el, text)
{
    if (el.textContent !== text) el.textContent = text;
}

function aktualisiere()
{
    setzeText($('woche'), `Woche ${Math.floor(modell.woche)}`);
    for (const { id, name } of ARTEN)
    {
        const zustand = modell.zustand[id];
        const { name: zustandsname, symbol: zeichen } = ZUSTAENDE[zustand];
        for (const el of [zeilen[id], marken[id]])
        {
            el.dataset.zustand = zustand;
            setzeText(el.querySelector('.siegel'), zeichen);
        }
        setzeText(zeilen[id].querySelector('.wert'), prozent(modell.bestand[id]));
        const beschriftung = `${name}: ${prozent(modell.bestand[id])}, ${zustandsname}`;
        if (zeilen[id].title !== beschriftung)
        {
            zeilen[id].title = beschriftung;
            zeilen[id].setAttribute('aria-label', beschriftung);
        }
        marken[id].style.setProperty('--fuellung', `${Math.min(100, modell.bestand[id] * 100)}%`);
    }
    const { regen, durst } = modell;
    setzeText($('boden'), regen > 0.1 ? 'Es regnet' : wassermangel(regen, durst) > 0 ? 'Boden ausgetrocknet' : durst > 0.5 ? 'Boden trocken' : 'Boden feucht');
    $('boden').classList.toggle('warnung', wassermangel(regen, durst) > 0);
    const moeglich = Boolean(szene?.fahrtMoeglich());
    $('eichhoernchen').disabled = !moeglich;
    setzeText($('eichhoernchen'), moeglich || !szene ? 'Als Eichhörnchen erleben' : 'Ohne Eichen kein Eichhörnchen');
    const id = kinder?.aktiv ? null : ansicht.auswahl;
    if (id)
    {
        const weg = modell.bestand[id] === 0;
        const [pfeil, wort] = trend(id);
        $('karte').dataset.zustand = modell.zustand[id];
        setzeText($('k-bestand'), prozent(modell.bestand[id]));
        setzeText($('k-zustand'), `${ZUSTAENDE[modell.zustand[id]].symbol} ${ZUSTAENDE[modell.zustand[id]].name}`);
        setzeText($('k-trend'), `${pfeil} ${wort}`);
        setzeText($('k-einfluss'), einfluss(id));
        $('k-kurve').innerHTML = kurve(id);
        for (const knopf of $('karte').querySelectorAll('[data-eingriff]')) knopf.disabled = (knopf.dataset.eingriff === 'wiederansiedeln') !== weg;
    }
    zeigeMeldungen();
    kinder?.aktualisiere();
}

function zeigeMeldungen()
{
    const neu = modell.log.filter((e) => e.id > letzteMeldung).reverse();
    for (const e of neu)
    {
        letzteMeldung = e.id;
        const li = document.createElement('li');
        li.dataset.zustand = e.zustand ?? '';
        li.classList.toggle('eingriff', Boolean(e.eingriff));
        li.innerHTML = `<${e.art ? `button type="button" data-art="${e.art}"` : 'div'}><small>Woche ${e.woche}</small>${e.text}</${e.art ? 'button' : 'div'}>`;
        $('log').prepend(li);
        if (e.schlechter && (!kinder?.aktiv || kinder.meldet(e))) szene?.impuls(e);
    }
    while ($('log').children.length > modell.log.length && $('log').lastChild) $('log').lastChild.remove();
}

function waehle(id)
{
    // Im Spiel beantwortet ein Klick auf eine Art die Frage, statt ihre Karte zu öffnen.
    if (kinder?.aktiv && kinder.faengtAb(id)) return;
    ansicht.auswahl = id;
    baueKarte();
    aktualisiere();
    szene?.blickeAuf(id);
    passeAnsichtAn();
}

function passeAnsichtAn()
{
    const breit = window.innerWidth > 900;
    szene?.setzeVersatz(!breit ? 0 : kinder?.aktiv ? (kinder.tafelOffen ? 130 : -40) : ansicht.auswahl ? 20 : -130, kinder?.aktiv && kinder.tafelOffen ? 0.13 : 0);
}

function zeigeRegler()
{
    for (const knopf of $('regen').querySelectorAll('button')) knopf.setAttribute('aria-pressed', String(knopf.dataset.regen === modell.regenModus));
    for (const [id, r] of Object.entries(REGLER))
    {
        $(id).value = modell.regler[id];
        setzeText($(`wert-${id}`), `${modell.regler[id]} ${r.einheit}`);
        $(id).setAttribute('aria-valuetext', `${modell.regler[id]} ${r.einheit}`);
    }
}

function neuStart(t)
{
    szene?.ruhe();
    setzeTempo(t);
    zeigeRegler();
    aktualisiere();
}

document.addEventListener('click', (e) => {
    const knopf = e.target.closest('button');
    if (!knopf) return;
    const { art, tempo: t, experiment, eingriff, regen } = knopf.dataset;
    if (art)
    {
        const ausListe = knopf.closest('#artenliste, #marken');
        waehle(ausListe && art === ansicht.auswahl ? null : art);
        if (knopf.closest('#karte')) $('karte').querySelector('h2').focus();
    }
    else if (t) setzeTempo(Number(t));
    else if (regen)
    {
        modell.setzeRegen(regen);
        zeigeRegler();
        aktualisiere();
    }
    else if (experiment)
    {
        modell.starteExperiment(experiment);
        neuStart(4);
    }
    else if (eingriff)
    {
        modell[eingriff](ansicht.auswahl);
        aktualisiere();
        if (knopf.disabled) $('karte').querySelector('[data-eingriff]:enabled').focus();
    }
    else if (knopf.id === 'eichhoernchen') starteFahrt('eichhoernchen', null, () => $('eichhoernchen').focus());
    else if (knopf.id === 'fahrt-beenden') szene.beendeFahrt();
    else if (knopf.id === 'schliessen') schliesseKarte();
    else if (knopf.id === 'zuruecksetzen')
    {
        modell.zuruecksetzen();
        neuStart(1);
    }
    else if (knopf.id === 'modell-hinweis') $('hinweis').showModal();
});

function starteFahrt(art, melde, beiEnde)
{
    const ende = (fertig) => {
        zeigeFahrt(false);
        beiEnde(fertig);
    };
    zeigeFahrt(true);
    $('fahrt-beenden').focus();
    $('fahrt').classList.toggle('insekt', art !== 'eichhoernchen');
    if (art === 'eichhoernchen') szene.starteFahrt($('fahrt'), ende);
    else szene.starteFlug(art, $('flug-ziele'), melde, ende);
}

function zeigeFahrt(an)
{
    $('fahrt').hidden = !an;
    document.body.classList.toggle('faehrt', an);
}

function schliesseKarte()
{
    const id = ansicht.auswahl;
    waehle(null);
    zeilen[id]?.focus();
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('fahrt').hidden) szene.beendeFahrt();
    else if (e.key === 'Escape' && !document.querySelector('dialog[open]'))
    {
        if (kinder.aktiv) kinder.schliesse();
        else if (ansicht.auswahl) schliesseKarte();
    }
});
$('umwelt').addEventListener('input', (e) => {
    modell.setzeRegler(e.target.dataset.regler, Number(e.target.value));
    zeigeRegler();
});
$('umwelt').addEventListener('change', (e) => {
    modell.setzeRegler(e.target.dataset.regler, Number(e.target.value), true);
    aktualisiere();
});
$('alle-linien').addEventListener('change', (e) => { ansicht.alleLinien = e.target.checked; });

if (window.innerWidth <= 900) for (const id of ['arten', 'ereignisse', 'pult']) $(id).open = false;

let szene = null;
try
{
    szene = erzeugeSzene($('szene'), marken, waehle);
}
catch (fehler)
{
    console.error(fehler);
    $('marken').innerHTML = '<p class="fehler blatt">Die 3D-Ansicht konnte nicht starten. Bitte aktiviere WebGL 2 oder nutze einen aktuellen Browser. Liste, Steuerung und Ereignisse funktionieren trotzdem.</p>';
}
window.addEventListener('resize', passeAnsichtAn);
setzeTempo(1);
kinder = baueKinder({ modell, ansicht, marken, waehle, setzeTempo, neuStart, passeAnsichtAn, setzeText, starteFahrt: szene && starteFahrt, fahrtMoeglich: () => szene.fahrtMoeglich() });
passeAnsichtAn();
zeigeRegler();
aktualisiere();

let zuletzt = performance.now();
let naechsteAnzeige = 0;
function bild(jetzt)
{
    // Nach einem Tabwechsel soll die Zeit nicht springen.
    const dt = Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000));
    zuletzt = jetzt;
    if (!ansicht.steht)
    {
        modell.wettern(ansicht.pausiert && $('fahrt').hidden ? 0 : dt, tempo);
        modell.vor(dt * tempo);
    }
    if (jetzt >= naechsteAnzeige)
    {
        naechsteAnzeige = jetzt + 150;
        aktualisiere();
    }
    szene?.zeichne(dt, modell, ansicht);
    requestAnimationFrame(bild);
}
requestAnimationFrame(bild);
