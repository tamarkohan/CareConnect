// ── speech.ts ────────────────────────────────────────────────────────
// Reading text aloud with the phone's (or the browser's) own voices, through
// expo-speech: the word of the day in Hebrew, and each translation in its
// language. Free and nothing is sent to a server; which languages can be read
// depends on the voices installed on the device. Tapping 🔊 again stops it.
import * as React from "react";
import * as Speech from "expo-speech";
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

/** Does the device have a voice for this language? */
async function hasVoice(language: string): Promise<boolean> {
    try {
        // A browser without voices never answers: wait 2 seconds at most.
        const voices = await Promise.race([
            Speech.getAvailableVoicesAsync(),
            new Promise<Speech.Voice[]>((resolve) => setTimeout(() => resolve([]), 2000)),
        ]);
        if (!voices.length) return false;
        const want = language.toLowerCase().split("-")[0];
        // Older names some devices still use: iw = Hebrew, tl = Filipino.
        const alias: Record<string, string> = { he: "iw", fil: "tl" };
        return voices.some((v) => {
            const l = (v.language || "").toLowerCase().replace("_", "-").split("-")[0];
            return l === want || l === alias[want];
        });
    } catch {
        return true;
    }
}

/** Reads `text` aloud in `language` ("he-IL"…); the same key again stops it. */
export async function speak(key: string, text: string, language: string, appLang: LangCode) {
    if (speakingKey === key) {
        Speech.stop();
        setSpeaking(null);
        return;
    }
    Speech.stop();
    setSpeaking(null);
    if (!text.trim()) return;
    if (!(await hasVoice(language))) {
        showAlert("🔊", speechText(appLang).noVoice);
        return;
    }
    const done = () => {
        if (speakingKey === key) setSpeaking(null);
    };
    setSpeaking(key);
    Speech.speak(text, { language, rate: 0.9, onDone: done, onStopped: done, onError: done });
}
