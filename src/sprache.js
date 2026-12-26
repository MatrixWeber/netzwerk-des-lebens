import de from './sprachen/de.js';
import en from './sprachen/en.js';
import es from './sprachen/es.js';
import ru from './sprachen/ru.js';

export const SPRACHEN = { en, de, es, ru };
const SPEICHER = 'netzwerk-des-lebens-sprache';

function merke(id)
{
    try { localStorage.setItem(SPEICHER, id); }
    catch { /* gesperrt: ?lang= in der Adresse genügt bis zum Schließen */ }
}

function bestimme()
{
    const gueltig = (id) => (id && Object.hasOwn(SPRACHEN, id) ? id : null);
    const gewuenscht = gueltig(new URLSearchParams(globalThis.location?.search).get('lang'));
    if (gewuenscht)
    {
        merke(gewuenscht);
        return gewuenscht;
    }
    try { return gueltig(localStorage.getItem(SPEICHER)) ?? 'en'; }
    catch { return 'en'; }
}

export const SPRACHE = bestimme();
// Alle Texte der gewählten Sprache. Ein Wechsel lädt die Seite neu, darum bleibt T währenddessen fest.
export const T = SPRACHEN[SPRACHE];

// Setzt die festen Texte in index.html ein und baut die Sprachauswahl.
export function uebersetzeSeite()
{
    document.documentElement.lang = SPRACHE;
    document.title = T.titel;
    document.querySelector('meta[name=description]').content = T.beschreibung;
    document.querySelector('h1').textContent = T.titel;
    for (const el of document.querySelectorAll('[data-t]'))
    {
        const text = T.seite[el.dataset.t];
        el.innerHTML = Array.isArray(text) ? text.map((punkt) => `<li>${punkt}</li>`).join('') : text;
    }
    for (const el of document.querySelectorAll('[data-t-label]')) el.setAttribute('aria-label', T.seite[el.dataset.tLabel]);
    document.getElementById('log').dataset.leer = T.seite.logLeer;
    for (const wahl of document.querySelectorAll('.sprachwahl'))
    {
        wahl.innerHTML = Object.entries(SPRACHEN).map(([id, { sprache }]) => `<option value="${id}" lang="${id}">${sprache}</option>`).join('');
        wahl.value = SPRACHE;
        wahl.addEventListener('change', () => {
            merke(wahl.value);
            location.search = `?lang=${wahl.value}`;
        });
    }
}
