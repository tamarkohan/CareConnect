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
import { getItem, setItem } from "./api/storage";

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

type SpeechStrings = {
    listen: string; stop: string; noVoice: string;
    // Settings: the read-aloud voice
    voiceTitle: string; voiceDefault: string; voiceFemale: string; voiceMale: string; voiceHint: string; voiceTry: string; sample: string;
};
const SPEECH_T: Record<LangCode, SpeechStrings> = {
    en: { listen: "Listen", stop: "Stop", noVoice: "This device has no voice for this language yet. On most phones it works; voices can be added in the phone's settings (Text-to-speech).", voiceTitle: "Read-aloud voice", voiceDefault: "Phone's choice", voiceFemale: "Female", voiceMale: "Male", voiceHint: "For the 🔊 buttons. Your phone's own voices are used: if a language has no female or male voice, the usual one sounds a little higher or deeper instead.", voiceTry: "Try it", sample: "Hello! This is my voice." },
    tl: { listen: "Pakinggan", stop: "Ihinto", noVoice: "Wala pang boses para sa wikang ito sa device na ito. Gumagana ito sa karamihan ng phone; puwedeng magdagdag ng boses sa settings ng phone (Text-to-speech).", voiceTitle: "Boses sa pagbasa", voiceDefault: "Pili ng phone", voiceFemale: "Babae", voiceMale: "Lalaki", voiceHint: "Para sa mga 🔊 button. Ginagamit ang mga boses ng phone mo: kung walang boses na babae o lalaki para sa isang wika, ang karaniwang boses ay gagawing mas mataas o mas malalim.", voiceTry: "Subukan", sample: "Hello! Ito ang boses ko." },
    ml: { listen: "കേൾക്കുക", stop: "നിർത്തുക", noVoice: "ഈ ഉപകരണത്തിൽ ഈ ഭാഷയ്ക്ക് ശബ്ദം ഇല്ല. മിക്ക ഫോണുകളിലും ഇത് പ്രവർത്തിക്കും; ഫോൺ ക്രമീകരണങ്ങളിൽ (Text-to-speech) ശബ്ദങ്ങൾ ചേർക്കാം.", voiceTitle: "വായിച്ചുകേൾപ്പിക്കുന്ന ശബ്ദം", voiceDefault: "ഫോണിന്റെ തിരഞ്ഞെടുപ്പ്", voiceFemale: "സ്ത്രീ", voiceMale: "പുരുഷൻ", voiceHint: "🔊 ബട്ടണുകൾക്ക്. ഫോണിലെ ശബ്ദങ്ങളാണ് ഉപയോഗിക്കുന്നത്: ഒരു ഭാഷയ്ക്ക് സ്ത്രീ/പുരുഷ ശബ്ദം ഇല്ലെങ്കിൽ, സാധാരണ ശബ്ദം കുറച്ച് ഉയർന്നോ താഴ്ന്നോ കേൾക്കും.", voiceTry: "പരീക്ഷിക്കുക", sample: "ഹലോ! ഇതാണ് എന്റെ ശബ്ദം." },
    ru: { listen: "Прослушать", stop: "Стоп", noVoice: "На этом устройстве пока нет голоса для этого языка. На большинстве телефонов это работает; голоса можно добавить в настройках телефона (Синтез речи).", voiceTitle: "Голос для озвучки", voiceDefault: "Как в телефоне", voiceFemale: "Женский", voiceMale: "Мужской", voiceHint: "Для кнопок 🔊. Используются голоса телефона: если для языка нет женского или мужского голоса, обычный голос звучит чуть выше или ниже.", voiceTry: "Послушать", sample: "Здравствуйте! Это мой голос." },
    hi: { listen: "सुनें", stop: "रोकें", noVoice: "इस डिवाइस पर इस भाषा की आवाज़ अभी नहीं है। ज़्यादातर फ़ोन पर यह चलता है; फ़ोन की सेटिंग्स (Text-to-speech) में आवाज़ें जोड़ी जा सकती हैं।", voiceTitle: "पढ़कर सुनाने वाली आवाज़", voiceDefault: "फ़ोन की पसंद", voiceFemale: "महिला", voiceMale: "पुरुष", voiceHint: "🔊 बटनों के लिए। फ़ोन की अपनी आवाज़ें इस्तेमाल होती हैं: अगर किसी भाषा के लिए महिला या पुरुष आवाज़ नहीं है, तो सामान्य आवाज़ थोड़ी ऊँची या भारी सुनाई देगी।", voiceTry: "सुनकर देखें", sample: "नमस्ते! यह मेरी आवाज़ है।" },
    ta: { listen: "கேளுங்கள்", stop: "நிறுத்து", noVoice: "இந்தச் சாதனத்தில் இந்த மொழிக்குக் குரல் இல்லை. பெரும்பாலான தொலைபேசிகளில் இது வேலை செய்யும்; தொலைபேசி அமைப்புகளில் (Text-to-speech) குரல்களைச் சேர்க்கலாம்.", voiceTitle: "படித்துக் காட்டும் குரல்", voiceDefault: "தொலைபேசியின் தேர்வு", voiceFemale: "பெண்", voiceMale: "ஆண்", voiceHint: "🔊 பொத்தான்களுக்கு. உங்கள் தொலைபேசியின் குரல்களே பயன்படுத்தப்படும்: ஒரு மொழிக்குப் பெண் அல்லது ஆண் குரல் இல்லையெனில், வழக்கமான குரல் சற்று உயர்ந்தோ ஆழமாகவோ ஒலிக்கும்.", voiceTry: "கேட்டுப் பாருங்கள்", sample: "வணக்கம்! இது என் குரல்." },
    es: { listen: "Escuchar", stop: "Detener", noVoice: "Este dispositivo todavía no tiene una voz para este idioma. En la mayoría de los teléfonos funciona; puedes agregar voces en la configuración del teléfono (Texto a voz).", voiceTitle: "Voz de lectura", voiceDefault: "La del teléfono", voiceFemale: "Femenina", voiceMale: "Masculina", voiceHint: "Para los botones 🔊. Se usan las voces de tu teléfono: si un idioma no tiene voz femenina o masculina, la voz de siempre suena un poco más aguda o más grave.", voiceTry: "Probar", sample: "¡Hola! Esta es mi voz." },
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

// ── Female or male voice (Settings) ─────────────────────────────────
// Phones and browsers don't say whether a voice is female or male, so it is read
// from the voice's name: Apple's ("Samantha", "Daniel"), Microsoft's ("Microsoft
// Avri"), Google's ("…#male_1", "Google UK English Male"). A language with no
// voice of the chosen kind keeps its usual voice, a little higher or deeper.
export type VoiceChoice = "default" | "female" | "male";
const VOICE_KEY = "careconnect.voice";
let voiceChoice: VoiceChoice = "default";
const choiceListeners = new Set<() => void>();
getItem(VOICE_KEY)
    .then((v) => {
        if (v === "female" || v === "male") {
            voiceChoice = v;
            choiceListeners.forEach((l) => l());
        }
    })
    .catch(() => {});
export function setVoiceChoice(choice: VoiceChoice) {
    voiceChoice = choice;
    choiceListeners.forEach((l) => l());
    setItem(VOICE_KEY, choice).catch(() => {});
}
/** The voice chosen in Settings. */
export function useVoiceChoice(): VoiceChoice {
    return React.useSyncExternalStore(
        (l) => {
            choiceListeners.add(l);
            return () => {
                choiceListeners.delete(l);
            };
        },
        () => voiceChoice
    );
}

const FEMALE_NAMES = new Set(
    ("samantha karen moira tessa fiona victoria allison ava susan zoe nicky kate serena martha catherine veena lekha " +
     "carmit milena katya paulina monica marisol angelica soledad isabela luciana joana amelie anna sara alice ellen ioana " +
     "yelda zuzana melina mariska nora kanya laura yuna kyoko damayanti zira hazel heera linda eva helena sabina hila " +
     "jenny aria swara sobhana pallavi svetlana blessica elvira dalia paloma emma michelle sonia neerja ana rosa salome " +
     "camila lucia ximena valentina dariya natasha shruti kalpana kavya gauri anjali priya meera").split(" ")
);
const MALE_NAMES = new Set(
    ("alex daniel fred tom aaron arthur gordon rishi oliver lee reed rocko eddy juan jorge diego carlos yuri maxim david " +
     "mark ravi guy davis madhur midhun valluvar dmitry pavel avri asaf angelo alvaro alonso thomas luca xander ralph " +
     "albert junior hemant prabhat raj aditya arjun kumar ryan brian andrew eric roger steffan christopher tony gonzalo " +
     "pablo enrique miguel gerardo raul sergio federico").split(" ")
);
// Google's voices on Android are named by a code ("he-il-x-hec-local"); which codes are female
// and which male, from Readium's lists of voices (github.com/readium/speech).
const GOOGLE_FEMALE = new Set(
    "hec hee tpc iob iog tpf sfg gba gbc gbg aua auc ena enc dfc ruc rue hia hic tac eee eea eec esc sfb".split(" ")
);
const GOOGLE_MALE = new Set(
    "heb hed iom iol tpd rjs gbb gbd aub aud end ene rud ruf hid hie tad eed eef esd esf".split(" ")
);
// The usual Google voice of a language on Android: the one a phone reads with until its owner picks
// another, and the one Chrome on Android uses (it doesn't say which voice it is). Hebrew's is male.
const ANDROID_USUAL: Record<string, "female" | "male"> = { he: "male", en: "female", hi: "female", ta: "female", es: "female" };
const onAndroid = () =>
    Platform.OS === "android" ||
    (Platform.OS === "web" && typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || ""));

/** "female", "male" or null (can't tell) from a voice's name and id. */
function voiceGender(name: string, id = ""): "female" | "male" | null {
    const text = `${name} ${id}`.toLowerCase();
    const code = text.match(/-x-([a-z]{3})(?![a-z])/)?.[1];
    if (code && GOOGLE_FEMALE.has(code)) return "female";
    if (code && GOOGLE_MALE.has(code)) return "male";
    if (/(^|[^a-z])female([^a-z]|$)/.test(text)) return "female";
    if (/(^|[^a-z])male([^a-z]|$)/.test(text)) return "male";
    const words = text.split(/[^a-zà-ÿ]+/).filter(Boolean);
    if (words.some((w) => FEMALE_NAMES.has(w))) return "female";
    if (words.some((w) => MALE_NAMES.has(w))) return "male";
    if (/^google /.test(name.toLowerCase())) return "female"; // Chrome's Google voices, apart from "… Male"
    return null;
}

type AnyVoice = { name: string; id: string; lang: string };
/**
 * The voice for a language, as chosen in Settings: one of that kind if the device
 * has it; else the usual one, a little higher (female) or deeper (male).
 */
function pickVoice<V extends AnyVoice>(voices: V[], language: string, choice: VoiceChoice): { voice: V | null; pitch: number } {
    const norm = (l: string) => l.toLowerCase().replace("_", "-");
    const same = voices.filter((v) => baseLanguage(v.lang) === baseLanguage(language));
    const ordered = [...same.filter((v) => norm(v.lang) === norm(language)), ...same.filter((v) => norm(v.lang) !== norm(language))];
    if (!ordered.length) return { voice: null, pitch: 1 };
    if (choice === "default") return { voice: ordered[0], pitch: 1 };
    const match = ordered.find((v) => voiceGender(v.name, v.id) === choice);
    if (match) return { voice: match, pitch: 1 };
    const usual = ordered[0];
    const gender =
        voiceGender(usual.name, usual.id) ??
        (onAndroid() || /-language$/i.test(usual.id || usual.name) ? ANDROID_USUAL[baseLanguage(usual.lang)] ?? null : null);
    if (gender === choice) return { voice: usual, pitch: 1 };
    // The other kind: clearly (a male voice needs a big step up to sound female); unknown: a little.
    if (gender) return { voice: usual, pitch: choice === "female" ? 1.4 : 0.75 };
    return { voice: usual, pitch: choice === "female" ? 1.12 : 0.88 };
}

// ── Phones and the installed app ────────────────────────────────────
let nativeVoices: Speech.Voice[] | null = null;
/** The device's voices (asked once; [] if it doesn't answer in 2 seconds). */
async function deviceVoices(): Promise<Speech.Voice[]> {
    if (nativeVoices?.length) return nativeVoices;
    try {
        nativeVoices = await Promise.race([
            Speech.getAvailableVoicesAsync(),
            new Promise<Speech.Voice[]>((resolve) => setTimeout(() => resolve([]), 2000)),
        ]);
    } catch {
        nativeVoices = [];
    }
    return nativeVoices;
}
const asAny = (v: Speech.Voice): AnyVoice & { v: Speech.Voice } => ({ name: v.name || "", id: v.identifier || "", lang: v.language || "", v });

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
const webAsAny = (v: SpeechSynthesisVoice): AnyVoice & { v: SpeechSynthesisVoice } => ({ name: v.name || "", id: v.voiceURI || "", lang: v.lang || "", v });

// The utterance being read, kept so the browser doesn't drop it before it ends.
let utterance: SpeechSynthesisUtterance | null = null;
const NOT_STARTED_MS = 5000;

function speakInBrowser(key: string, text: string, language: string, appLang: LangCode, fallback?: SpeechFallback) {
    const s = synth();
    const noVoice = () => showAlert("🔊", speechText(appLang).noVoice);
    if (!s || typeof SpeechSynthesisUtterance === "undefined") return noVoice();
    loadWebVoices();
    const list = webVoices.map(webAsAny);
    let say = text;
    let lang = language;
    let picked = pickVoice(list, language, voiceChoice);
    // The device lists its voices and none speaks this language: read the fallback (e.g. "Toda" in English).
    if (!picked.voice && list.length && fallback) {
        const other = pickVoice(list, fallback.language, voiceChoice);
        if (other.voice) {
            say = fallback.text;
            lang = fallback.language;
            picked = other;
        }
    }
    if (!picked.voice && list.length) return noVoice();

    const u = new SpeechSynthesisUtterance(say);
    u.lang = lang;
    if (picked.voice) u.voice = picked.voice.v;
    u.pitch = picked.pitch;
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
 * Reads `text` aloud in `language` ("he-IL"…), with the voice chosen in Settings;
 * the same key again stops it. `fallback`: what to read when the device has no
 * voice for `language`.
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
    const list = (await deviceVoices()).map(asAny);
    let say = text;
    let lang = language;
    let picked = pickVoice(list, language, voiceChoice);
    if (list.length && !picked.voice) {
        const other = fallback ? pickVoice(list, fallback.language, voiceChoice) : null;
        if (fallback && other?.voice) {
            say = fallback.text;
            lang = fallback.language;
            picked = other;
        } else {
            showAlert("🔊", speechText(appLang).noVoice);
            return;
        }
    }
    const done = () => {
        if (speakingKey === key) setSpeaking(null);
    };
    setSpeaking(key);
    Speech.speak(say, {
        language: lang,
        ...(picked.voice ? { voice: picked.voice.v.identifier } : {}),
        pitch: picked.pitch,
        rate: 0.9,
        onDone: done,
        onStopped: done,
        onError: done,
    });
}

/** For tests of the choice (no device needed). */
export const _forTests = { voiceGender, pickVoice };
