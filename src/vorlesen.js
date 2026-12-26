// Nur Stimmen, die auf dem Gerät liegen: Manche Browser schicken Texte sonst zum Sprechen ins Internet.
export function deutscheStimme(stimmen)
{
    return stimmen.find((s) => s.localService && /^de\b/i.test(s.lang.replace('_', '-'))) ?? null;
}

export function baueVorlesen(beiAenderung)
{
    const synth = window.speechSynthesis;
    let stimme = null;
    const suche = () => {
        stimme = deutscheStimme(synth.getVoices());
        beiAenderung();
    };
    const vorleser = {
        get moeglich() { return Boolean(stimme); },
        sprich(text)
        {
            if (!stimme) return;
            synth.cancel();
            const satz = new SpeechSynthesisUtterance(text);
            Object.assign(satz, { voice: stimme, lang: stimme.lang, rate: 0.9 });
            synth.speak(satz);
        },
        still() { synth?.cancel(); },
    };
    if (synth)
    {
        // Viele Browser laden die Stimmen erst nach dem Start.
        synth.onvoiceschanged = suche;
        suche();
    }
    return vorleser;
}
