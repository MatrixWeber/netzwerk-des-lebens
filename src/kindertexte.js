import { VERBINDUNGEN } from './arten.js';

// saetze: Wie viele Sätze eines Textes gezeigt werden. Der erste Satz muss deshalb für sich allein stehen können.
export const STUFEN = {
    klein: { name: '4 bis 6 Jahre', saetze: 1, antworten: 2, paare: 3 },
    mittel: { name: '7 bis 9 Jahre', saetze: 2, antworten: 3, paare: 5 },
    gross: { name: '10 bis 13 Jahre', saetze: 3, antworten: 4, paare: 8 },
};
export const fuerStufe = (stufe, saetze) => saetze.slice(0, STUFEN[stufe].saetze).join(' ');

export const KINDERART = {
    blumen: { name: 'Blumen', ich: ['Ich bin eine Wiesenblume und habe Futter für Hummeln und Falter.', 'Das Futter heißt Nektar und Pollen.', 'Wenn ich verwelke, fressen Regenwürmer meine Reste.'] },
    eiche: { name: 'Eichen', ich: ['Ich bin eine Eiche und ein Zuhause für viele Tiere.', 'Meisen brüten in mir, Fledermäuse schlafen in mir.', 'Mein Laub ist Futter für Regenwürmer und Pilze.'] },
    hummel: { name: 'Hummeln', ich: ['Ich bin eine Hummel und trage Pollen von Blume zu Blume.', 'So können die Blumen Samen bilden.', 'Das nennt man Bestäubung.'] },
    falter: { name: 'Nachtfalter', ich: ['Ich bin ein Nachtfalter und besuche die Blumen in der Nacht.', 'Meine Kinder heißen Raupen und fressen Blätter.', 'Meisen fressen unsere Raupen, Fledermäuse fressen uns.'] },
    blattlaus: { name: 'Blattläuse', ich: ['Ich bin eine Blattlaus und trinke Saft aus Pflanzen.', 'Marienkäfer fressen mich gern.', 'Gibt es zu viele von uns, werden die Pflanzen schwach.'] },
    marienkaefer: { name: 'Marienkäfer', ich: ['Ich bin ein Marienkäfer und fresse Blattläuse.', 'So schütze ich die Blumen.', 'Schon meine Larven jagen mit.'] },
    regenwurm: { name: 'Regenwürmer', ich: ['Ich bin ein Regenwurm und mache die Erde locker.', 'Dann bekommen die Wurzeln Luft und Wasser.', 'Dabei ziehe ich Laub in den Boden und mache daraus gute Erde.'] },
    pilze: { name: 'Pilze', ich: ['Ich bin ein Pilz und mache aus altem Laub neue Nahrung für Pflanzen.', 'Manche von uns bringen den Bäumen sogar Wasser.', 'Wir heißen Zersetzer, weil wir Altes zerlegen.'] },
    kohlmeise: { name: 'Meisen', ich: ['Ich bin eine Meise und füttere meine Kinder mit Raupen.', 'So werden nicht alle Blätter aufgefressen.', 'Mein Nest baue ich in einer Baumhöhle.'] },
    fledermaus: { name: 'Fledermäuse', ich: ['Ich bin eine Fledermaus und jage nachts Falter.', 'Am Tag schlafe ich zum Beispiel in einer Eiche.', 'Im Dunkeln finde ich meine Beute mit den Ohren.'] },
};

// klage: was die belastete Art sagt. hilft: Erklärung der fördernden Verbindung.
export const KINDERVERBINDUNG = {
    'hummel>blumen': { klage: 'Mich besuchen zu wenige Hummeln.', hilft: 'Hummeln bringen Pollen zu den Blumen.' },
    'falter>blumen': { klage: 'Nachts besuchen mich zu wenige Falter.', hilft: 'Nachtfalter bringen den Blumen nachts Pollen.' },
    'regenwurm>blumen': { klage: 'Meine Erde ist zu fest, mir fehlen Regenwürmer.', hilft: 'Regenwürmer lockern die Erde für die Blumen.' },
    'pilze>blumen': { klage: 'Mir fehlt Nahrung im Boden, denn es gibt zu wenige Pilze.', hilft: 'Pilze machen aus alten Resten neue Nahrung für die Blumen.' },
    'blattlaus>blumen': { klage: 'Zu viele Blattläuse saugen an mir.' },
    'pilze>eiche': { klage: 'Mir fehlen Pilze, die mir Wasser und Nahrung bringen.', hilft: 'Pilze bringen den Eichen Wasser und Nahrung.' },
    'regenwurm>eiche': { klage: 'Meine Erde ist zu fest, mir fehlen Regenwürmer.', hilft: 'Regenwürmer lockern die Erde für die Eichen.' },
    'falter>eiche': { klage: 'Zu viele Raupen fressen meine Blätter.' },
    'blattlaus>eiche': { klage: 'Zu viele Blattläuse saugen an mir.' },
    'blumen>hummel': { klage: 'Ich habe Hunger, mir fehlen Blumen.', hilft: 'Blumen geben den Hummeln Futter.' },
    'blumen>falter': { klage: 'Ich habe Hunger, mir fehlen Blumen.', hilft: 'Blumen geben den Nachtfaltern süßen Nektar.' },
    'eiche>falter': { klage: 'Meine Raupen finden zu wenige Eichenblätter.', hilft: 'Die Raupen der Nachtfalter fressen Eichenblätter.' },
    'kohlmeise>falter': { klage: 'Zu viele Meisen fressen meine Raupen.' },
    'fledermaus>falter': { klage: 'Zu viele Fledermäuse jagen mich.' },
    'blumen>blattlaus': { klage: 'Mir fehlen Blumen mit gutem Saft.', hilft: 'Blattläuse trinken Saft aus den Blumen.' },
    'eiche>blattlaus': { klage: 'Mir fehlen Eichen mit gutem Saft.', hilft: 'Blattläuse trinken Saft aus den Eichen.' },
    'marienkaefer>blattlaus': { klage: 'Zu viele Marienkäfer fressen uns.' },
    'kohlmeise>blattlaus': { klage: 'Zu viele Meisen fressen uns.' },
    'blattlaus>marienkaefer': { klage: 'Ich habe Hunger, mir fehlen Blattläuse.', hilft: 'Blattläuse sind das Futter der Marienkäfer.' },
    'eiche>regenwurm': { klage: 'Mir fehlt Laub von den Eichen.', hilft: 'Das Laub der Eichen ist Futter für die Regenwürmer.' },
    'blumen>regenwurm': { klage: 'Mir fehlen welke Blumen als Futter.', hilft: 'Welke Blumen sind Futter für die Regenwürmer.' },
    'eiche>pilze': { klage: 'Mir fehlen Holz und Laub von den Eichen.', hilft: 'Pilze leben vom Holz und Laub der Eichen.' },
    'blumen>pilze': { klage: 'Mir fehlen welke Blumen als Nahrung.', hilft: 'Pilze leben auch von welken Blumen.' },
    'falter>kohlmeise': { klage: 'Ich finde zu wenige Raupen für meine Kinder.', hilft: 'Meisen füttern ihre Kinder mit den Raupen der Falter.' },
    'blattlaus>kohlmeise': { klage: 'Ich finde zu wenige Blattläuse.', hilft: 'Meisen fressen auch Blattläuse.' },
    'eiche>kohlmeise': { klage: 'Mir fehlt eine Baumhöhle für mein Nest.', hilft: 'In den Eichen finden Meisen Höhlen für ihr Nest.' },
    'falter>fledermaus': { klage: 'Ich habe Hunger, mir fehlen Nachtfalter.', hilft: 'Nachtfalter sind das Futter der Fledermäuse.' },
    'eiche>fledermaus': { klage: 'Mir fehlt eine Eiche zum Schlafen.', hilft: 'Fledermäuse schlafen in den Eichen.' },
};

const UMWELTKLAGE = {
    'es zu kalt ist': 'Mir ist zu kalt.',
    'es zu heiß ist': 'Mir ist zu heiß.',
    'es zu trocken ist': 'Mir ist es zu trocken.',
    'es zu nass ist': 'Mir ist es zu nass.',
    'es zu lange nicht geregnet hat': 'Ich habe Durst, es fehlt Regen.',
    'die Belastung durch Pestizide zu hoch ist': 'Das Spritzmittel macht mich krank.',
    'Mähen, Lärm und Licht zu stark stören': 'Hier wird zu oft gemäht, und es ist zu laut.',
};

export const klageUeber = (id, belastung) => (belastung.von ? KINDERVERBINDUNG[`${belastung.von}>${id}`].klage : UMWELTKLAGE[belastung.ursache]);

export function befinden(modell, id)
{
    if (modell.bestand[id] === 0) return `Hier gibt es keine ${KINDERART[id].name} mehr.`;
    const belastung = modell.staerksteBelastung(id);
    const stabil = modell.zustand[id] === 'stabil';
    if (belastung.wert > -0.1) return stabil ? 'Mir geht es gut.' : 'Ich erhole mich gerade.';
    return `${stabil ? 'Noch geht es mir gut. Aber: ' : ''}${klageUeber(id, belastung)}`;
}

// Alles, was zwei Arten füreinander tun, egal in welcher Reihenfolge sie genannt werden.
export const hilfeZwischen = (a, b) => VERBINDUNGEN
    .filter((v) => v.typ === 'foerdert' && ((v.von === a && v.zu === b) || (v.von === b && v.zu === a)))
    .map((v) => `${v.von}>${v.zu}`);

// besuch: ein Satz je erreichtem Ziel. lernen: Satzliste für das Ende.
export const FLUEGE = {
    hummel: {
        name: 'Hummelflug', ziel: 'blumen', zielname: 'Blüte', start: 'Ich habe Hunger! Tippe auf eine Blüte.',
        besuch: ['Mmh, Nektar! Und Pollen klebt an meinen Beinen.', 'Etwas Pollen fällt ab. Jetzt kann diese Blume Samen bilden.', 'Schau, meine Beine werden ganz gelb vom Pollen!', 'Von Blüte zu Blüte trage ich den Pollen weiter.', 'Ich bin satt, und die Blumen sind bestäubt.'],
        leer: 'Keine Blüte weit und breit. Ich bleibe hungrig.',
        lernen: ['Hummeln trinken Nektar und bringen dabei Pollen zu den Blumen.', 'So entstehen Samen, aus denen neue Blumen wachsen.', 'Einen Teil vom Pollen tragen sie als Futter ins Nest.'],
    },
    marienkaefer: {
        name: 'Marienkäferflug', ziel: 'blattlaus', zielname: 'Pflanze mit Blattläusen', start: 'Ich suche Blattläuse! Tippe auf eine Pflanze.',
        besuch: ['Lecker, Blattläuse! Diese Pflanze ist sie los.', 'Hier saßen auch welche. Jetzt nicht mehr!', 'Die Pflanze behält ihren Saft und kann besser wachsen.', 'Ich fresse jeden Tag viele Blattläuse.', 'Ich bin satt, und die Pflanzen atmen auf.'],
        leer: 'Keine einzige Blattlaus. Ich bleibe hungrig.',
        lernen: ['Marienkäfer fressen Blattläuse und schützen so die Pflanzen.', 'Zum Fliegen klappen sie die roten Deckflügel auf.', 'Ganz ohne Blattläuse hätten sie nichts zu fressen.'],
    },
    falter: {
        name: 'Nachtfalterflug', ziel: 'blumen', zielname: 'Blüte', nacht: true, start: 'Es wird dunkel. Tippe auf eine Blüte!',
        besuch: ['Im Dunkeln finde ich die Blüten am Duft.', 'Auch nachts kommt so Pollen von Blume zu Blume.', 'Mein langer Rüssel reicht tief in die Blüte.', 'Am Tag schlafe ich gut versteckt.', 'Ich bin satt. Gute Nacht!'],
        fledermaus: 'Achtung, eine Fledermaus! Schnell ausweichen.',
        leer: 'Keine Blüte in der Dunkelheit. Ich bleibe hungrig.',
        lernen: ['Nachtfalter besuchen Blumen, wenn die Hummeln schlafen.', 'Fledermäuse jagen sie, denn Falter sind ihr wichtigstes Futter.', 'Viel Licht in der Nacht verwirrt die Falter.'],
    },
    eichhoernchen: {
        name: 'Eichhörnchen-Lauf',
        lernen: ['Eichhörnchen sammeln Eicheln als Vorrat.', 'Viele vergraben sie einzeln in der Erde.', 'Aus vergessenen Eicheln können neue Eichen wachsen.'],
    },
};
