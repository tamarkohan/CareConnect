import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    TextInput,
    Modal,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Audio } from "expo-av";
import { showAlert, uriToBase64, mimeFromDataUri, confirmAction } from "../api/platform";
import TopBar from "../components/TopBar";
import { useApp } from "../AppContext";
import { T, LangCode, formatRelativeTime } from "../translations";
import { BOT_T } from "../botStrings";
import {
    translateText,
    TranslateResponse,
    SavedTranslation,
    getTranslationHistory,
    clearTranslationHistory,
} from "../api/client";
import BottomNav from "../components/BottomNav";
import ListenButton from "../components/ListenButton";
import SlowNotice from "../components/SlowNotice";
import { SPEECH_LANG, APP_SPEECH_LANG } from "../speech";
import { tc, themedColors, themedStyles } from "../theme";

// ── Tokens ───────────────────────────────────────────────────────────
const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
    silver: "#c1c6d4",

    // Input mode colors
    blueMic: "#005dac",
    yellowType: "#e6a817",
    greenScan: "#4caf50",

    // Tag colors
    medicalBg: "#e8f5e9",
    medicalText: "#2e7d32",
    slanBg: "#fff3e0",
    slanText: "#e65100",
    transitBg: "#e3f2fd",
    transitText: "#1565c0",

    errorBg: "#ffebee",
    errorText: "#c62828",

    // Recording state
    recordingBg: "#ffebee",
    recordingText: "#c62828",
    recordingPulse: "#ef5350",
});


// ── Translation history data model ────────────────────────────────────
type TranslationCategory = "medical" | "slang" | "transit";

// Read when drawn (not once at start), so the tags follow the light/dark look.
const CATEGORY_STYLE: Record<TranslationCategory, { readonly bg: string; readonly text: string }> = {
    medical: { get bg() { return Color.medicalBg; }, get text() { return Color.medicalText; } },
    slang: { get bg() { return Color.slanBg; }, get text() { return Color.slanText; } },
    transit: { get bg() { return Color.transitBg; }, get text() { return Color.transitText; } },
};

const CATEGORY_LABEL_KEY: Record<TranslationCategory, "catMedical" | "catSlang" | "catTransit"> = {
    medical: "catMedical",
    slang: "catSlang",
    transit: "catTransit",
};

type TranslationEntry = {
    id: string;
    category?: TranslationCategory;
    tag?: string;
    tagBg?: string;
    tagText?: string;
    timestamp: number;
    hebrewText: string;
    phonetic?: Record<LangCode, string> | string;
    translated: Record<LangCode, string> | string;
    note?: Partial<Record<LangCode, string>> | string;
    /** Other likely meanings when the text was ambiguous. */
    alternatives?: { language: string; meaning: string }[];
    /** Why the text looks like a scam, if it does. */
    warning?: string;
    /** The language it was translated into ("English"…); the examples: the app's language. */
    targetLanguage?: string;
    /** The original's language ("Hebrew"…), to read it aloud. */
    sourceLanguage?: string;
};

// The app's languages by name, for reading the examples aloud.
const APP_LANG_NAME: Record<LangCode, string> = {
    en: "English", tl: "Tagalog", ml: "Malayalam", ru: "Russian", hi: "Hindi", ta: "Tamil", es: "Spanish",
};

const SEED_TRANSLATIONS: TranslationEntry[] = [
    {
        id: "1",
        category: "medical",
        timestamp: Date.now() - 2 * 60 * 60 * 1000,
        hebrewText: "לקחת פעמיים ביום אחרי האוכל",
        sourceLanguage: "Hebrew",
        phonetic: {
            en: "Lakachat pa'amayim bayom acharei ha'ochel",
            tl: "Lakachat pa'amayim bayom acharei ha'ochel",
            ml: "ലകാഹത് പഅമായിം ബയോം അഹറേയ് ഹാഓഹെൽ",
            ru: "Лакахат паамаим баём ахарей аохель",
            hi: "लकाखत पामइम बयोम अखरेई हाओखेल",
            ta: "லகாஹத் பஅமாயிம் பயோம் அஹரேய் ஹாஒஹெல்",
            es: "Lakajat pa'amaim bayom ajarei ha'ojel",
        },
        translated: {
            en: "Take twice a day after meals.",
            tl: "Inumin nang dalawang beses sa isang araw pagkatapos kumain.",
            ml: "ഭക്ഷണത്തിന് ശേഷം ദിവസത്തിൽ രണ്ടു തവണ കഴിക്കുക.",
            ru: "Принимайте два раза в день после еды.",
            hi: "खाने के बाद दिन में दो बार लें।",
            ta: "உணவுக்குப் பிறகு நாளுக்கு இரண்டு முறை எடுத்துக்கொள்ளவும்.",
            es: "Tomar dos veces al día después de comer.",
        },
    },
    {
        id: "2",
        category: "slang",
        timestamp: Date.now() - 26 * 60 * 60 * 1000,
        hebrewText: "הוא היום קצת סחוט",
        sourceLanguage: "Hebrew",
        phonetic: {
            en: "Hu hayom ktzat sachut",
            tl: "Hu hayom ktzat sachut",
            ml: "ഹു ഹയോം ക്റ്റാറ്റ് സഹൂത്",
            ru: "Ху хайом ктцат сахут",
            hi: "हू हयोम क्त्सत सखूत",
            ta: "ஹு ஹயோம் க்ட்ஸத் சஹூத்",
            es: "Ju hayom ktsat sajut",
        },
        translated: {
            en: "He's a bit exhausted today.",
            tl: "Medyo pagod siya ngayon.",
            ml: "അവന് ഇന്ന് അല്പം ക്ഷീണിതനാണ്.",
            ru: "Он сегодня немного вымотан.",
            hi: "वह आज थोड़ा थका हुआ है।",
            ta: "அவர் இன்று கொஞ்சம் சோர்வாக இருக்கிறார்.",
            es: "Hoy está un poco agotado.",
        },
        note: {
            en: "(Lit: he is wrung out)",
            tl: "(Literal: siya ay pinigain)",
            ml: "(അക്ഷരാർത്ഥത്തിൽ: അവൻ പിഴിഞ്ഞെടുത്തു)",
            ru: "(Букв.: он выжат)",
            hi: "(शब्दशः: वह निचोड़ा हुआ है)",
            ta: "(நேரடிப் பொருள்: அவர் பிழியப்பட்டவர்)",
            es: "(Literalmente: está exprimido)",
        },
    },
    {
        id: "3",
        category: "transit",
        timestamp: Date.now() - 4 * 24 * 60 * 60 * 1000,
        hebrewText: "תחנה מרכזית",
        sourceLanguage: "Hebrew",
        phonetic: {
            en: "Tachana Merkazit",
            tl: "Tachana Merkazit",
            ml: "തഹാന മെർകസീത്",
            ru: "Тахана Мерказит",
            hi: "तखाना मर्कज़ीत",
            ta: "தஹானா மெர்காசித்",
            es: "Tajana Merkazit",
        },
        translated: {
            en: "Central Station",
            tl: "Sentral na Istasyon",
            ml: "സെൻട്രൽ സ്റ്റേഷൻ",
            ru: "Центральная станция",
            hi: "केंद्रीय बस स्टेशन",
            ta: "மத்திய பேருந்து நிலையம்",
            es: "Estación central",
        },
    },
];

// ── Language options (must match what backend supports) ──────────────
const TARGET_LANGS = ["Hebrew", "English", "Tagalog", "Malayalam", "Russian", "Hindi", "Tamil", "Spanish"];


/** A translation from the server (or just made) → a card in the list. */
function toEntry(r: TranslateResponse, fallbackSource: string, inputType = "text", targetLanguage = ""): TranslationEntry {
    const category = r.category !== "general" ? r.category : undefined;
    const prefix = inputType === "image" ? "📷 " : inputType === "audio" ? "🎤 " : "";
    return {
        id: r.id ?? Date.now().toString(),
        category,
        tag: category ? undefined : `${prefix}${r.detectedLanguage} → ${targetLanguage}`,
        timestamp: r.createdAt ? new Date(r.createdAt).getTime() : Date.now(),
        hebrewText: r.sourceText || fallbackSource,
        phonetic: r.phonetic || undefined,
        translated: r.translatedText,
        note: r.note || undefined,
        alternatives: r.alternatives?.length ? r.alternatives : undefined,
        warning: r.warning || undefined,
        targetLanguage: targetLanguage || undefined,
        sourceLanguage: r.detectedLanguage || undefined,
    };
}

/** "Hebrew", "Spanish (Latin letters)", "Filipino"… → its speech language, or undefined. */
const SAME_AS: Record<string, string> = { Filipino: "Tagalog" };
const speechLangOf = (language?: string) => {
    const name = language?.split(/[\s(]/)[0] ?? "";
    return SPEECH_LANG[SAME_AS[name] ?? name];
};

// ── Translations kept outside the screen ─────────────────────────────
// Leaving the page and coming back makes a new Translator screen. A translation that
// is still being made, and its result, must be there when the user returns – so the
// list and the translations in progress live here, not in the screen.
type Pending = { id: number; kind: "text" | "image" | "audio"; startedAt: number };
type Store = { userId: string | null; recent: TranslationEntry[]; examples: boolean; pending: Pending[] };
const HISTORY_SIZE = 10;
let store: Store = { userId: null, recent: SEED_TRANSLATIONS, examples: true, pending: [] };
const storeListeners = new Set<() => void>();
const setStore = (change: (s: Store) => Store) => {
    store = change(store);
    storeListeners.forEach((l) => l());
};
const subscribeStore = (l: () => void) => {
    storeListeners.add(l);
    return () => {
        storeListeners.delete(l);
    };
};

/** A new translation at the top (the first real one replaces the examples). */
function addEntry(entry: TranslationEntry) {
    setStore((s) => ({
        ...s,
        examples: false,
        recent: [entry, ...(s.examples ? [] : s.recent.filter((e) => e.id !== entry.id))].slice(0, HISTORY_SIZE),
    }));
}

let nextPendingId = 1;
/** Makes a translation; until it's done the list shows "Translating…", also after leaving the page and coming back. */
async function runTranslation(kind: Pending["kind"], request: () => Promise<TranslateResponse>, fallbackSource: string, targetLanguage: string) {
    const id = nextPendingId++;
    const owner = store.userId;
    setStore((s) => ({ ...s, pending: [...s.pending, { id, kind, startedAt: Date.now() }] }));
    try {
        const result = await request();
        if (store.userId === owner) addEntry(toEntry(result, fallbackSource, kind, targetLanguage));
    } finally {
        setStore((s) => ({ ...s, pending: s.pending.filter((p) => p.id !== id) }));
    }
}

// ── Recording config ─────────────────────────────────────────────────
const RECORDING_OPTIONS: Audio.RecordingOptions = {
    android: {
        extension: ".m4a",
        outputFormat: Audio.AndroidOutputFormat.MPEG_4,
        audioEncoder: Audio.AndroidAudioEncoder.AAC,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
    },
    ios: {
        extension: ".m4a",
        outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
        audioQuality: Audio.IOSAudioQuality.HIGH,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
    },
    web: {
        mimeType: "audio/webm",
        bitsPerSecond: 128000,
    },
};

// ════════════════════════════════════════════════════════════════════
type Props = { navigation?: any; route?: any };

export default function TranslatorScreen({ navigation, route }: Props) {
    const insets = useSafeAreaInsets();
    const { lang, user } = useApp();
    const t = T[lang];
    const b = BOT_T[lang];

    // The user's last 10 translations (kept on the server) and those being made –
    // kept outside the screen (see runTranslation). Until the user has any, a few
    // examples show what the translator can do.
    const { recent: recentTranslations, examples: showingExamples, pending } = React.useSyncExternalStore(subscribeStore, () => store);

    React.useEffect(() => {
        const userId = user?.id ?? null;
        if (store.userId !== userId) setStore(() => ({ userId, recent: SEED_TRANSLATIONS, examples: true, pending: [] }));
        if (!user) return;
        let cancelled = false;
        getTranslationHistory()
            .then(({ translations }) => {
                if (cancelled || store.userId !== userId || !translations.length) return;
                const saved = translations.map((x: SavedTranslation) => toEntry(x, "", x.inputType, x.targetLanguage));
                setStore((s) => {
                    // One made here while the list was loading may not be in it yet.
                    const ids = new Set(saved.map((e) => e.id));
                    const newer = s.examples ? [] : s.recent.filter((e) => !ids.has(e.id) && e.timestamp > saved[0].timestamp);
                    return { ...s, examples: false, recent: [...newer, ...saved].slice(0, HISTORY_SIZE) };
                });
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [user?.id]);

    const handleClearHistory = async () => {
        if (!(await confirmAction(b.clearHistoryConfirm, b.clearHistory, b.cancel))) return;
        try {
            await clearTranslationHistory();
            setStore((s) => ({ ...s, recent: SEED_TRANSLATIONS, examples: true }));
        } catch (err: any) {
            showAlert("Error", err?.message);
        }
    };

    // ── Translate modal state ─────────────────────────────────────────
    const [modalVisible, setModalVisible] = React.useState(false);
    const [inputText, setInputText] = React.useState("");
    const [targetLang, setTargetLang] = React.useState("English");
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // ── Image scan state (a photo being translated, also after coming back) ──
    const scanLoading = pending.some((p) => p.kind === "image");

    // ── Voice recording state ─────────────────────────────────────────
    const [isRecording, setIsRecording] = React.useState(false);
    // Stopping and sending the recording here, or its translation still being made (also after coming back).
    const [sendingRecording, setSendingRecording] = React.useState(false);
    const recordingLoading = sendingRecording || pending.some((p) => p.kind === "audio");
    const [recordingSeconds, setRecordingSeconds] = React.useState(0);
    const recordingRef = React.useRef<Audio.Recording | null>(null);
    const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

    // Clean up recording on unmount
    React.useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            recordingRef.current?.stopAndUnloadAsync().catch(() => {});
        };
    }, []);

    const openModal = () => {
        setInputText("");
        setError(null);
        setModalVisible(true);
    };

    // Home's "Check a message" opens the typing box straight away.
    const openParam = route?.params?.open;
    React.useEffect(() => {
        if (openParam !== "type") return;
        openModal();
        navigation?.setParams({ open: undefined });
    }, [openParam]);

    const closeModal = () => {
        setModalVisible(false);
        setLoading(false);
        setError(null);
    };

    const handleTranslate = async () => {
        const trimmed = inputText.trim();
        if (!trimmed) return;

        setLoading(true);
        setError(null);

        try {
            await runTranslation(
                "text",
                () => translateText({ text: trimmed, targetLanguage: targetLang, readerLanguage: lang }),
                trimmed,
                targetLang
            );
            closeModal();
        } catch (err: any) {
            setError(err?.message ?? "Translation failed. Is the backend running?");
        } finally {
            setLoading(false);
        }
    };

    // ── 📷 Scan Photo handler ─────────────────────────────────────────
    const handleScanPhoto = async () => {
        if (scanLoading) return;

        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== "granted") {
                showAlert(
                    "Permission Required",
                    "Please allow photo library access in Settings so CareConnect can scan images for translation."
                );
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: false,
                quality: 0.8,
                base64: true,
            });

            if (result.canceled || !result.assets?.length) return;

            const asset = result.assets[0];
            let base64 = asset.base64 ?? null;

            // Fall back to reading from URI if base64 not provided inline
            if (!base64 && asset.uri) {
                base64 = await uriToBase64(asset.uri);
            }

            if (!base64) {
                showAlert("Error", "Could not read the selected image. Please try another.");
                return;
            }

            const imageMimeType = asset.mimeType ?? mimeFromDataUri(asset.uri) ?? "image/jpeg";
            await runTranslation(
                "image",
                () => translateText({ imageBase64: base64!, imageMimeType, targetLanguage: targetLang, readerLanguage: lang }),
                b.fromPhoto,
                targetLang
            );
        } catch (err: any) {
            showAlert("Scan Failed", err?.message ?? "Could not process the image. Is the backend running?");
        }
    };

    // ── 🎤 Voice recording handlers ───────────────────────────────────
    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== "granted") {
                showAlert(
                    "Microphone Required",
                    "Please allow microphone access in Settings so CareConnect can record your voice for translation."
                );
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(RECORDING_OPTIONS);
            recordingRef.current = recording;
            setIsRecording(true);
            setRecordingSeconds(0);

            timerRef.current = setInterval(() => {
                setRecordingSeconds((s) => s + 1);
            }, 1000);
        } catch (err: any) {
            showAlert("Recording Error", err?.message ?? "Could not start microphone. Please try again.");
        }
    };

    const stopRecordingAndTranslate = async () => {
        if (!recordingRef.current) return;

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        setIsRecording(false);
        setSendingRecording(true);

        try {
            await recordingRef.current.stopAndUnloadAsync();
            const uri = recordingRef.current.getURI();
            recordingRef.current = null;

            if (!uri) throw new Error("No recording URI returned.");

            const base64 = await uriToBase64(uri);

            const mimeType = Platform.OS === "web" ? "audio/webm" : "audio/m4a";

            const translation = runTranslation(
                "audio",
                () => translateText({ audioBase64: base64, audioMimeType: mimeType, targetLanguage: targetLang, readerLanguage: lang }),
                b.fromVoice,
                targetLang
            );
            // From here on the list shows "Translating…" (also after leaving the page).
            setSendingRecording(false);
            await translation;
        } catch (err: any) {
            showAlert("Translation Failed", err?.message ?? "Could not translate the recording. Is the backend running?");
        } finally {
            await Audio.setAudioModeAsync({ allowsRecordingIOS: false }).catch(() => {});
            setSendingRecording(false);
            setRecordingSeconds(0);
        }
    };

    const handleMicPress = () => {
        if (recordingLoading) return;
        if (isRecording) {
            stopRecordingAndTranslate();
        } else {
            startRecording();
        }
    };

    const formatSeconds = (s: number) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec.toString().padStart(2, "0")}`;
    };

    return (
        <View style={[s.root, { paddingTop: insets.top }]}>
            {/* ── Top bar ── */}
            <TopBar title={t.navTranslator} navigation={navigation} />

            {/* ── Content ── */}
            <ScrollView
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Heading + one small line about the translator (kept compact so
                    the recent translations get at least half of the screen) */}
                <Text style={s.heading}>{t.translatorHeading}</Text>
                <Text style={s.infoLine}>{t.infoCardText}</Text>

                {/* Input modes */}
                <View style={s.inputModes}>
                    {/* 🎤 Speak */}
                    <Pressable
                        style={[
                            s.mode,
                            s.modeMic,
                            (isRecording || recordingLoading) && s.modeMicActive,
                        ]}
                        onPress={handleMicPress}
                        disabled={recordingLoading}
                    >
                        {recordingLoading ? (
                            <ActivityIndicator color={Color.endeavour} size="small" />
                        ) : (
                            <Text style={s.modeEmoji}>{isRecording ? "⏹" : "🎤"}</Text>
                        )}
                        <Text
                            style={s.modeLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {recordingLoading
                                ? b.processing
                                : isRecording
                                ? `${b.stopRec}  ${formatSeconds(recordingSeconds)}`
                                : t.speakShort}
                        </Text>
                    </Pressable>

                    {/* ✏️ Write */}
                    <Pressable style={[s.mode, s.modeType]} onPress={openModal}>
                        <Text style={s.modeEmoji}>✏</Text>
                        <Text
                            style={s.modeLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {t.writeShort}
                        </Text>
                    </Pressable>

                    {/* 📷 Scan */}
                    <Pressable
                        style={[s.mode, s.modeScan, scanLoading && { opacity: 0.6 }]}
                        onPress={handleScanPhoto}
                        disabled={scanLoading}
                    >
                        {scanLoading ? (
                            <ActivityIndicator color={Color.endeavour} size="small" />
                        ) : (
                            <Text style={s.modeEmoji}>📷</Text>
                        )}
                        <Text
                            style={s.modeLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {scanLoading ? b.scanning : t.scanShort}
                        </Text>
                    </Pressable>
                </View>
                {/* A photo or a recording taking long: say sorry, and that it's coming */}
                {/* (Translations being made show in the list below, with their own message.) */}

                {/* Target language selector (always visible for scan & voice) */}
                <View>
                    <Text style={s.langRowLabel}>{b.translateInto}</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.langRow}
                    >
                        {TARGET_LANGS.map((l) => (
                            <Pressable
                                key={l}
                                style={[s.langChip, targetLang === l && s.langChipActive]}
                                onPress={() => setTargetLang(l)}
                            >
                                <Text style={[s.langChipText, targetLang === l && s.langChipTextActive]}>
                                    {l}
                                </Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                </View>


                {/* Recording active banner */}
                {isRecording && (
                    <View style={s.recordingBanner}>
                        <View style={s.recordingDot} />
                        <Text style={s.recordingBannerText}>
                            {b.recordingBanner.replace("{time}", formatSeconds(recordingSeconds))}
                        </Text>
                    </View>
                )}

                {/* Recent translations / history */}
                {!showingExamples && recentTranslations.length > 0 && (
                    <Pressable onPress={handleClearHistory} hitSlop={8} style={s.clearBtn}>
                        <Text style={s.clearText}>🗑 {b.clearHistory}</Text>
                    </Pressable>
                )}

                {recentTranslations.length > 0 && (
                    <>
                        <Text style={s.recentTitle}>{t.recentTranslations}</Text>
                        {showingExamples && <Text style={s.exampleNote}>{b.exampleNote}</Text>}
                        <View style={s.recentList}>
                            {/* Being translated now – also after leaving the page and coming back */}
                            {pending.map((p) => (
                                <View key={`pending-${p.id}`} style={[s.recentItem, s.pendingItem]}>
                                    <View style={s.pendingRow}>
                                        <ActivityIndicator color={Color.endeavour} size="small" />
                                        <Text style={s.pendingText}>
                                            {p.kind === "audio" ? "🎤" : p.kind === "image" ? "📷" : "✏"}  {b.translatingNow}
                                        </Text>
                                    </View>
                                    <SlowNotice active since={p.startedAt} />
                                </View>
                            ))}
                            {recentTranslations.map((item) => {
                                let tagBg = Color.transitBg;
                                let tagTextColor = Color.transitText;
                                let tagLabel = "";

                                if (item.category) {
                                    const catStyle = CATEGORY_STYLE[item.category];
                                    tagBg = catStyle.bg;
                                    tagTextColor = catStyle.text;
                                    tagLabel = t[CATEGORY_LABEL_KEY[item.category]];
                                } else if (item.tag) {
                                    tagLabel = item.tag;
                                    if (item.tagBg) tagBg = tc(item.tagBg);
                                    if (item.tagText) tagTextColor = tc(item.tagText);
                                }

                                const original = item.hebrewText;

                                let phonetic: string | undefined = undefined;
                                if (item.phonetic) {
                                    phonetic = typeof item.phonetic === "string"
                                        ? item.phonetic
                                        : item.phonetic[lang];
                                }

                                let translated = "";
                                if (typeof item.translated === "string") {
                                    translated = item.translated;
                                } else {
                                    translated = item.translated[lang];
                                }

                                let note: string | undefined = undefined;
                                if (item.note) {
                                    note = typeof item.note === "string"
                                        ? item.note
                                        : item.note[lang];
                                }

                                return (
                                    <Pressable key={item.id} style={s.recentItem} onPress={() => {}}>
                                        <View style={[s.tag, { backgroundColor: tagBg }]}>
                                            <Text style={[s.tagText, { color: tagTextColor }]}>
                                                {tagLabel}
                                            </Text>
                                            <Text style={s.tagTime}>
                                                {formatRelativeTime(new Date(item.timestamp), lang)}
                                            </Text>
                                        </View>

                                        {/* The original, and 🔊 to hear it (a Hebrew one without a Hebrew
                                            voice on the phone: its pronunciation, in the app language's voice) */}
                                        <View style={s.translatedLine}>
                                            <Text style={[s.originalText, { flex: 1 }]}>{original}</Text>
                                            {speechLangOf(item.sourceLanguage) && original ? (
                                                <ListenButton
                                                    id={`src-${item.id}`}
                                                    text={original}
                                                    language={speechLangOf(item.sourceLanguage)!}
                                                    fallback={phonetic ? { text: phonetic, language: APP_SPEECH_LANG[lang] } : undefined}
                                                />
                                            ) : null}
                                        </View>

                                        {phonetic ? (
                                            <Text style={s.phoneticText}>{phonetic}</Text>
                                        ) : null}

                                        <View style={s.translatedRow}>
                                            <Text style={s.translatedIcon}>↪</Text>
                                            <View style={s.translatedContent}>
                                                <View style={s.translatedLine}>
                                                    <Text style={[s.translatedText, { flex: 1 }]}>{translated}</Text>
                                                    {/* Hear the translation in its language (a Hebrew one: also its pronunciation as a fallback) */}
                                                    <ListenButton
                                                        id={`tr-${item.id}`}
                                                        text={translated}
                                                        language={SPEECH_LANG[item.targetLanguage ?? APP_LANG_NAME[lang]] ?? "en-US"}
                                                        fallback={item.targetLanguage === "Hebrew" && phonetic ? { text: phonetic, language: APP_SPEECH_LANG[lang] } : undefined}
                                                    />
                                                </View>
                                                {note ? (
                                                    <Text style={s.translatedNote}>{note}</Text>
                                                ) : null}
                                                {item.alternatives?.length ? (
                                                    <View style={s.altBox}>
                                                        <Text style={s.altTitle}>{b.alsoMeans}</Text>
                                                        {item.alternatives.map((a, i) => (
                                                            <Text key={i} style={s.altText}>
                                                                • {a.meaning}
                                                                {a.language ? <Text style={s.altLang}> ({a.language})</Text> : null}
                                                            </Text>
                                                        ))}
                                                    </View>
                                                ) : null}
                                            </View>
                                        </View>

                                        {/* Looks like a scam: why, and how to stay safe */}
                                        {item.warning ? (
                                            <View style={s.scamBox} accessibilityRole="alert">
                                                <Text style={s.scamTitle}>⚠️ {b.scamTitle}</Text>
                                                <Text style={s.scamText}>{item.warning}</Text>
                                                <Pressable onPress={() => navigation.navigate("Info", { page: "scams" })} accessibilityRole="link" hitSlop={6}>
                                                    <Text style={s.scamMore}>{b.scamMore}</Text>
                                                </Pressable>
                                            </View>
                                        ) : null}
                                    </Pressable>
                                );
                            })}
                        </View>
                    </>
                )}

                {recentTranslations.length === 0 && (
                    <View style={s.emptyState}>
                        <Text style={s.emptyEmoji}>🔤</Text>
                        <Text style={s.emptyText}>
                            Tap 🎤 to speak, ✏ to type, or 📷 to scan text for translation
                        </Text>
                    </View>
                )}
            </ScrollView>

            {/* ── Bottom navigation (the same on every main page) ── */}
            <BottomNav active="Translator" navigation={navigation} />

            {/* ── Translate modal ── */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={closeModal}
            >
                {/* No full-screen touch handler: on the web it stole the focus from the text box. */}
                <View style={s.modalOverlay}>
                        <Pressable
                            style={StyleSheet.absoluteFill}
                            onPress={Platform.OS === "web" ? undefined : Keyboard.dismiss}
                        />
                        <KeyboardAvoidingView
                            behavior={Platform.OS === "ios" ? "padding" : "height"}
                            style={s.modalSheet}
                        >
                            <View style={s.handleBar} />

                            <Text style={s.modalTitle}>{b.translateTitle}</Text>

                            <TextInput
                                style={s.modalInput}
                                placeholder={b.translatePh}
                                placeholderTextColor={Color.silver}
                                value={inputText}
                                onChangeText={setInputText}
                                multiline
                                autoFocus
                                textAlignVertical="top"
                            />

                            <Text style={s.modalLabel}>{b.translateInto}</Text>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={s.langRow}
                            >
                                {TARGET_LANGS.map((l) => (
                                    <Pressable
                                        key={l}
                                        style={[s.langChip, targetLang === l && s.langChipActive]}
                                        onPress={() => setTargetLang(l)}
                                    >
                                        <Text style={[s.langChipText, targetLang === l && s.langChipTextActive]}>
                                            {l}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>


                            {error && (
                                <View style={s.errorBox}>
                                    <Text style={s.errorText}>⚠ {error}</Text>
                                </View>
                            )}

                            <SlowNotice active={loading} style={{ textAlign: "center" }} />
                            <View style={s.modalButtons}>
                                <Pressable style={s.cancelBtn} onPress={closeModal}>
                                    <Text style={s.cancelText}>{b.cancel}</Text>
                                </Pressable>
                                <Pressable
                                    style={[
                                        s.translateBtn,
                                        (!inputText.trim() || loading) && s.translateBtnDisabled,
                                    ]}
                                    onPress={handleTranslate}
                                    disabled={!inputText.trim() || loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color={Color.white} size="small" />
                                    ) : (
                                        <Text style={s.translateBtnText}>{b.translateBtn}</Text>
                                    )}
                                </Pressable>
                            </View>
                        </KeyboardAvoidingView>
                </View>
            </Modal>
        </View>
    );
}

// ════════════════════════════════════════════════════════════════════
const s = themedStyles({
    root: { flex: 1, backgroundColor: Color.aliceBlue },
    scroll: { flex: 1 },
    scrollContent: {
        width: "100%",
        maxWidth: 720,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 40,
        gap: 12,
    },
    heading: { fontSize: 18, fontWeight: "700", color: Color.blackPearl },
    infoLine: { fontSize: 11, lineHeight: 15, color: Color.mako, opacity: 0.85, marginTop: -6 },
    subheading: { fontSize: 14, color: Color.mako, marginBottom: 4 },
    infoCard: {
        backgroundColor: "#f3e5f5",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e1bee7",
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: "row",
        gap: 12,
    },
    infoIcon: { fontSize: 20, color: "#7b1fa2", marginTop: 2 },
    infoContent: { flex: 1, gap: 8 },
    infoTitle: { fontSize: 13, color: "#6a1b9a", fontWeight: "600", lineHeight: 18 },
    infoHighlight: {
        fontSize: 11,
        color: "#6a1b9a",
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    inputModes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    // Same size and look as the "Translate into" language chips.
    mode: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Color.linkWater,
        backgroundColor: Color.aliceBlue,
    },
    modeMic: {},
    modeMicActive: { backgroundColor: "#fff0f0", borderColor: Color.recordingPulse },
    modeType: {},
    modeScan: {},
    modeEmoji: { fontSize: 14 },
    modeLabel: { fontSize: 13, fontWeight: "500", color: Color.mako },
    langRowLabel: { fontSize: 13, fontWeight: "600", color: Color.mako, marginBottom: 6 },
    langRow: { gap: 8, paddingVertical: 2 },
    langChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: Color.linkWater,
        backgroundColor: Color.aliceBlue,
    },
    langChipActive: {
        backgroundColor: Color.endeavour,
        borderColor: Color.endeavour,
    },
    langChipText: { fontSize: 13, color: Color.mako, fontWeight: "500" },
    langChipTextActive: { color: Color.white, fontWeight: "700" },
    recordingBanner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: Color.recordingBg,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    recordingDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Color.recordingPulse,
    },
    recordingBannerText: { fontSize: 13, color: Color.recordingText, fontWeight: "500" },
    clearBtn: { alignSelf: "flex-end", marginBottom: -8 },
    altBox: { marginTop: 6, gap: 2 },
    scamBox: { marginTop: 10, backgroundColor: "#fdecec", borderWidth: 1, borderColor: "#f3b4b4", borderRadius: 10, padding: 10, gap: 4 },
    scamTitle: { fontSize: 14, fontWeight: "800", color: "#a11d1d" },
    scamText: { fontSize: 13, color: "#5c1414", lineHeight: 18 },
    scamMore: { fontSize: 13, fontWeight: "700", color: "#a11d1d", marginTop: 2 },
    altTitle: { fontSize: 12, fontWeight: "700", color: Color.mako },
    altText: { fontSize: 13, color: Color.blackPearl },
    altLang: { fontSize: 12, color: Color.mako },
    clearText: { fontSize: 12, color: Color.mako, fontWeight: "600" },
    exampleNote: { fontSize: 12, color: Color.mako, fontStyle: "italic", marginTop: -10 },
    recentTitle: { fontSize: 16, fontWeight: "700", color: Color.blackPearl, marginTop: 8 },
    recentList: { gap: 12 },
    recentItem: {
        backgroundColor: Color.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Color.linkWater,
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    tag: {
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        rowGap: 2,
    },
    tagText: { fontSize: 11, fontWeight: "600" },
    tagTime: { fontSize: 10, color: Color.mako },
    originalText: { fontSize: 14, fontWeight: "600", color: Color.blackPearl, lineHeight: 20 },
    phoneticText: { fontSize: 12, color: Color.mako, fontStyle: "italic", lineHeight: 16, marginTop: -2 },
    translatedRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    translatedIcon: { fontSize: 14, color: Color.endeavour, marginTop: 2 },
    translatedContent: { flex: 1, gap: 2 },
    translatedText: { fontSize: 13, color: Color.endeavour, fontWeight: "500", lineHeight: 18 },
    translatedLine: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    pendingItem: { gap: 6 },
    pendingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    pendingText: { fontSize: 14, fontWeight: "600", color: Color.endeavour },
    translatedNote: { fontSize: 11, color: Color.mako, fontStyle: "italic" },
    emptyState: { alignItems: "center", paddingVertical: 32, gap: 10 },
    emptyEmoji: { fontSize: 40 },
    emptyText: { fontSize: 14, color: Color.mako, textAlign: "center" },

    // ── Modal ────────────────────────────────────────────────────────
    modalOverlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(0,0,0,0.4)",
    },
    modalSheet: {
        backgroundColor: Color.white,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 20,
        paddingBottom: 32,
        paddingTop: 12,
        gap: 14,
    },
    handleBar: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: Color.silver,
        alignSelf: "center",
        marginBottom: 4,
    },
    modalTitle: { fontSize: 18, fontWeight: "700", color: Color.blackPearl },
    modalInput: {
        borderWidth: 1,
        borderColor: Color.linkWater,
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: Color.blackPearl,
        minHeight: 120,
        backgroundColor: Color.aliceBlue,
    },
    modalLabel: { fontSize: 13, fontWeight: "600", color: Color.mako },
    errorBox: {
        backgroundColor: Color.errorBg,
        borderRadius: 8,
        padding: 12,
    },
    errorText: { fontSize: 13, color: Color.errorText },
    modalButtons: { flexDirection: "row", gap: 12 },
    cancelBtn: {
        flex: 1,
        borderWidth: 1,
        borderColor: Color.linkWater,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },
    cancelText: { fontSize: 15, color: Color.mako, fontWeight: "600" },
    translateBtn: {
        flex: 2,
        backgroundColor: Color.endeavour,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },
    translateBtnDisabled: { backgroundColor: Color.silver },
    translateBtnText: { fontSize: 15, color: Color.white, fontWeight: "700" },
});
