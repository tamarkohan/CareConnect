// ── speech.ts ────────────────────────────────────────────────────────
// Reading text aloud with the phone's (or the browser's) own voices, through
// expo-speech: the word of the day in Hebrew, and each translation in its
// language. Free and nothing is sent to a server; which languages can be read
// depends on the voices installed on the device. Tapping 🔊 again stops it.
// Without a voice for the language, a fallback can be read instead (the word of
// the day: its pronunciation "Toda" in the app language's voice).
import * as React from "react";
import { Platform } from "react-native";
import * as Speech from "expo-speech";
import { Audio } from "expo-av";
import { LangCode } from "./translations";
import { showAlert } from "./api/platform";

/** The translator's language names → speech language codes. */
export const SPEECH_LANG: Record<string, string> = {
    Hebrew: "he-IL",
    English: "en-US",
    Tagalog: "fil-PH",
    Malayalam: "ml-IN",
    Russian: "ru-RU",
    Hindi: "hi-IN",
    Tamil: "ta-IN",
    Spanish: "es-US", // Latin American Spanish; any Spanish voice on the device is used if this one is missing
};

const SPEECH_T: Record<LangCode, { listen: string; stop: string; noVoice: string }> = {
    en: { listen: "Listen", stop: "Stop", noVoice: "This device has no voice for this language yet. On most phones it works; voices can be added in the phone's settings (Text-to-speech)." },
    tl: { listen: "Pakinggan", stop: "Ihinto", noVoice: "Wala pang boses para sa wikang ito sa device na ito. Gumagana ito sa karamihan ng phone; puwedeng magdagdag ng boses sa settings ng phone (Text-to-speech)." },
    ml: { listen: "കേൾക്കുക", stop: "നിർത്തുക", noVoice: "ഈ ഉപകരണത്തിൽ ഈ ഭാഷയ്ക്ക് ശബ്ദം ഇല്ല. മിക്ക ഫോണുകളിലും ഇത് പ്രവർത്തിക്കും; ഫോൺ ക്രമീകരണങ്ങളിൽ (Text-to-speech) ശബ്ദങ്ങൾ ചേർക്കാം." },
    ru: { listen: "Прослушать", stop: "Стоп", noVoice: "На этом устройстве пока нет голоса для этого языка. На большинстве телефонов это работает; голоса можно добавить в настройках телефона (Синтез речи)." },
    hi: { listen: "सुनें", stop: "रोकें", noVoice: "इस डिवाइस पर इस भाषा की आवाज़ अभी नहीं है। ज़्यादातर फ़ोन पर यह चलता है; फ़ोन की सेटिंग्स (Text-to-speech) में आवाज़ें जोड़ी जा सकती हैं।" },
    ta: { listen: "கேளுங்கள்", stop: "நிறுத்து", noVoice: "இந்தச் சாதனத்தில் இந்த மொழிக்குக் குரல் இல்லை. பெரும்பாலான தொலைபேசிகளில் இது வேலை செய்யும்; தொலைபேசி அமைப்புகளில் (Text-to-speech) குரல்களைச் சேர்க்கலாம்." },
    es: { listen: "Escuchar", stop: "Detener", noVoice: "Este dispositivo todavía no tiene una voz para este idioma. En la mayoría de los teléfonos funciona; puedes agregar voces en la configuración del teléfono (Texto a voz)." },
};
export const speechText = (lang: LangCode) => SPEECH_T[lang] ?? SPEECH_T.en;

// What is being read now (a key chosen by the screen), so its button shows ⏹.
let speakingKey: string | null = null;
const listeners = new Set<() => void>();
const setSpeaking = (key: string | null) => {
    speakingKey = key;
    listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
        listeners.delete(l);
    };
};

/** True while the text with this key is being read. */
export function useSpeaking(key: string): boolean {
    return React.useSyncExternalStore(subscribe, () => speakingKey === key);
}

// Language codes that name the same language: Hebrew is "he" or "iw", Filipino "fil" or "tl".
const SAME_LANGUAGE: Record<string, string> = { iw: "he", tl: "fil" };
const baseLanguage = (code: string) => {
    const b = (code || "").toLowerCase().replace("_", "-").split("-")[0];
    return SAME_LANGUAGE[b] ?? b;
};

/** The app language → the speech language of its voices (to read a word's pronunciation). */
export const APP_SPEECH_LANG: Record<LangCode, string> = {
    en: "en-US", tl: "fil-PH", ml: "ml-IN", ru: "ru-RU", hi: "hi-IN", ta: "ta-IN", es: "es-US",
};

/** When the device can't read the text in its language: another text and language to read instead. */
export type SpeechFallback = { text: string; language: string };

// An iPhone mutes the app's sound while its side switch is on silent, unless the
// app says it plays sound the person asked for (as a video does). Set once; the
// microphone code only changes whether recording is allowed.
let soundOnSilent = false;
async function allowSoundOnSilent() {
    if (Platform.OS !== "ios" || soundOnSilent) return;
    try {
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
        soundOnSilent = true;
    } catch {
        // speak anyway
    }
}

/** Does the device have a voice for this language? (Phones and the installed app.) */
async function hasVoice(language: string): Promise<boolean> {
    try {
        // A browser without voices never answers: wait 2 seconds at most.
        const voices = await Promise.race([
            Speech.getAvailableVoicesAsync(),
            new Promise<Speech.Voice[]>((resolve) => setTimeout(() => resolve([]), 2000)),
        ]);
        if (!voices.length) return false;
        const want = baseLanguage(language);
        return voices.some((v) => baseLanguage(v.language) === want);
    } catch {
        return true;
    }
}

// ── In the browser ──────────────────────────────────────────────────
// Browsers on phones only speak when speak() is called right in the tap (an
// iPhone ignores it after waiting for something), and they load their list of
// voices a moment after the page opens. So the list is asked for at the start,
// and speak() is called at once, with a voice of that language when the list
// has one.
const synth = (): SpeechSynthesis | null =>
    Platform.OS === "web" && typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

let webVoices: SpeechSynthesisVoice[] = [];
const loadWebVoices = () => {
    try {
        const list = synth()?.getVoices() ?? [];
        if (list.length) webVoices = list;
    } catch {
        // no voices
    }
};
if (synth()) {
    loadWebVoices();
    try {
        synth()!.addEventListener("voiceschanged", loadWebVoices);
    } catch {
        // an older browser: the list is read again on each tap
    }
}

/** The device's voice for this language: the exact one ("en-US") or another of the same language ("en-GB"). */
function webVoice(language: string): SpeechSynthesisVoice | null {
    const want = language.toLowerCase().replace("_", "-");
    return (
        webVoices.find((v) => v.lang.toLowerCase().replace("_", "-") === want) ??
        webVoices.find((v) => baseLanguage(v.lang) === baseLanguage(language)) ??
        null
    );
}

// The utterance being read, kept so the browser doesn't drop it before it ends.
let utterance: SpeechSynthesisUtterance | null = null;
const NOT_STARTED_MS = 5000;

function speakInBrowser(key: string, text: string, language: string, appLang: LangCode, fallback?: SpeechFallback) {
    const s = synth();
    const noVoice = () => showAlert("🔊", speechText(appLang).noVoice);
    if (!s || typeof SpeechSynthesisUtterance === "undefined") return noVoice();
    loadWebVoices();
    let say = text;
    let lang = language;
    let voice = webVoice(language);
    // The device lists its voices and none speaks this language: read the fallback (e.g. "Toda" in English).
    if (!voice && webVoices.length && fallback) {
        const other = webVoice(fallback.language);
        if (other) {
            say = fallback.text;
            lang = fallback.language;
            voice = other;
        }
    }
    if (!voice && webVoices.length) return noVoice();

    const u = new SpeechSynthesisUtterance(say);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = 0.9;
    let started = false;
    const done = () => {
        if (utterance === u) utterance = null;
        if (speakingKey === key) setSpeaking(null);
    };
    u.onstart = () => {
        started = true;
    };
    u.onend = done;
    u.onerror = done;
    utterance = u;
    if (s.speaking || s.pending) s.cancel();
    s.resume(); // Chrome on Android can be left paused
    s.speak(u);
    setSpeaking(key);
    // Nothing heard after a few seconds (the voice list was still empty and there's no
    // voice for this language, or the browser refused): stop and say why.
    setTimeout(() => {
        if (!started && utterance === u && speakingKey === key) {
            s.cancel();
            done();
            noVoice();
        }
    }, NOT_STARTED_MS);
}

/**
 * Reads `text` aloud in `language` ("he-IL"…); the same key again stops it.
 * `fallback`: what to read when the device has no voice for `language`.
 */
export async function speak(key: string, text: string, language: string, appLang: LangCode, fallback?: SpeechFallback) {
    const s = synth();
    if (speakingKey === key) {
        if (s) s.cancel();
        else Speech.stop();
        setSpeaking(null);
        return;
    }
    if (!text.trim()) return;
    // In the browser: at once, in the tap (see above).
    if (s) return speakInBrowser(key, text, language, appLang, fallback);

    Speech.stop();
    setSpeaking(null);
    await allowSoundOnSilent();
    let say = text;
    let lang = language;
    if (!(await hasVoice(language))) {
        if (fallback && (await hasVoice(fallback.language))) {
            say = fallback.text;
            lang = fallback.language;
        } else {
            showAlert("🔊", speechText(appLang).noVoice);
            return;
        }
    }
    const done = () => {
        if (speakingKey === key) setSpeaking(null);
    };
    setSpeaking(key);
    Speech.speak(say, { language: lang, rate: 0.9, onDone: done, onStopped: done, onError: done });
}
