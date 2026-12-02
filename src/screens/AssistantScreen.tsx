import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Modal,
    ActivityIndicator,
    Keyboard,
    Linking,
    Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as Clipboard from "expo-clipboard";
import { showAlert, uriToBase64, confirmAction, hasShareMenu } from "../api/platform";
import TopBar from "../components/TopBar";
import MarkdownText from "../components/MarkdownText";
import { useApp } from "../AppContext";
import { T } from "../translations";
import { BOT_T } from "../botStrings";
import {
    uploadContract,
    uploadContractFile,
    getContract,
    legalAsk,
    getLegalHistory,
    clearLegalHistory,
    deleteContract,
    translateText,
    translateMessages,
    updateMe,
    ContractInfo,
    ContractFile,
    LegalAskResponse,
    LegalMessage,
    UploadContractResponse,
    LegalSource,
    SUMMARY_FIELDS,
} from "../api/client";
import { loadContractToken, saveContractToken, clearContractToken } from "../api/contractToken";
import { getItem, setItem } from "../api/storage";
import BottomNav from "../components/BottomNav";
import SlowNotice from "../components/SlowNotice";
import { CHECK_T, fillCheck } from "../contractCheckStrings";
import { themedColors, themedStyles } from "../theme";

// ── Tokens ───────────────────────────────────────────────────────────
const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
    silver: "rgba(193,198,212,0.3)",
    silverSolid: "#c1c6d4",
    lightPurple: "#f0e6ff",
    purple: "#7c3aed",
    lightBlue: "#e8f4ff",
    errorBg: "#ffebee",
    errorText: "#c62828",
});

// Bump when the disclaimer text changes, so everyone sees it again once.
const DISCLAIMER_VERSION = 1;
const GUEST_DISCLAIMER_KEY = "careconnect.disclaimerVersion";

// Base64 makes files about a third bigger; the server accepts 8 MB of file.
const MAX_UPLOAD_BYTES = 7 * 1024 * 1024;
const MAX_PHOTOS = 5;
const FILE_TYPES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "image/*",
];


// ── Message type ─────────────────────────────────────────────────────
type Message = {
    id: string;
    role: "user" | "assistant";
    text: string;
    isError?: boolean;
    sources?: LegalSource[];
    /** Language it was written in ("English"…); null/undefined = unknown. */
    lang?: string | null;
    /** App notices ("contract saved"…) are shown from botStrings in the current language. */
    noticeKey?: "contractReady" | "contractDeleted" | "noAnswer" | CheckNotice;
    /** Names to put into a notice ({name}, {contractName}). */
    noticeVars?: Record<string, string>;
};

/**
 * Chat text for sending. WhatsApp shows *one star* as bold; anywhere else
 * (copy, other apps) the stars are removed.
 */
function toPlainText(text: string, whatsapp: boolean) {
    return text
        .replace(/\*\*(.+?)\*\*/g, whatsapp ? "*$1*" : "$1")
        .replace(/__(.+?)__/g, whatsapp ? "*$1*" : "$1")
        .replace(/^\s*[-*•]\s+/gm, "• ")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/^([-*_]\s*){3,}$/gm, "")
        .trim();
}

// ── Language mapping (app lang → full name for backend) ───────────────
const LANG_NAMES: Record<string, string> = {
    en: "English",
    tl: "Tagalog",
    ml: "Malayalam",
    ru: "Russian",
    hi: "Hindi",
    ta: "Tamil",
    es: "Spanish",
};

// The "Translating the chat…" toast closes by itself after this long (the translation goes on).
const TOAST_MAX_MS = 30_000;

// Chat messages already sent for translation, `${id}|${language}`. Kept outside
// the component so a re-mount (or React's development double-run) never asks twice.
const requestedTranslations = new Set<string>();
// Finished translations, so leaving and re-opening the screen doesn't ask again.
const translationCache: Record<string, string> = {};

const approxBytes = (base64: string) => Math.floor((base64.length * 3) / 4);

// Notices after a contract was added: what the check for the Community found.
type CheckNotice = "checkOpen" | "checkNameSet" | "checkNotContract" | "checkNameMismatch" | "checkNoName";
const CHECK_NOTICE: Record<CheckNotice, "open" | "nameSet" | "notContract" | "nameMismatch" | "noName"> = {
    checkOpen: "open",
    checkNameSet: "nameSet",
    checkNotContract: "notContract",
    checkNameMismatch: "nameMismatch",
    checkNoName: "noName",
};

// ── The chat, kept outside the screen ────────────────────────────────
// Each visit to the Assistant from the bottom bar opens a new copy of this screen.
// Keeping the chat here means that a question still waiting for its answer – with
// the "thinking" dots – is still there when the user comes back, and the answer
// shows up as soon as it arrives. It belongs to one account and starts empty when
// another account opens the Assistant.
type ChatState = {
    owner: string | null | undefined;   // the account's id (null: no account; undefined: nobody yet)
    loaded: boolean;                     // the saved chat was loaded from the server
    messages: Message[];
    sending: boolean;                    // a question is waiting for its answer
};
let chat: ChatState = { owner: undefined, loaded: false, messages: [], sending: false };
const chatListeners = new Set<() => void>();
function updateChat(change: Partial<ChatState>) {
    chat = { ...chat, ...change };
    chatListeners.forEach((listener) => listener());
}
const subscribeChat = (listener: () => void) => {
    chatListeners.add(listener);
    return () => {
        chatListeners.delete(listener);
    };
};
const NO_MESSAGES: Message[] = [];

const fromServer = (m: LegalMessage): Message => ({
    id: m.id, role: m.role, text: m.text, sources: m.sources, lang: m.language,
});
// The last question has no answer and none is coming (e.g. the server restarted).
const noAnswerNotice = (): Message => ({ id: `noanswer-${Date.now()}`, role: "assistant", text: "", noticeKey: "noAnswer", isError: true });
const endsWithQuestion = (list: Message[]) => list.length > 0 && list[list.length - 1].role === "user";

// After a restart of the app the saved chat may end with a question the server is
// still answering. Show it with "thinking" and check every few seconds until the
// answer is saved (at most a few minutes), wherever the user is in the app.
const CHECK_EVERY_MS = 3000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;
let waitingFor: string | null | undefined;   // the account being checked for
async function waitForAnswer(owner: string | null) {
    if (waitingFor === owner) return;
    waitingFor = owner;
    const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
    try {
        while (Date.now() < giveUpAt) {
            await new Promise((r) => setTimeout(r, CHECK_EVERY_MS));
            if (chat.owner !== owner || !chat.sending) return;   // another account, or answered here
            try {
                const h = await getLegalHistory();
                if (chat.owner !== owner) return;
                if (!h.waiting) {
                    const known = new Set(chat.messages.map((m) => m.id));
                    const messages = [...chat.messages, ...h.messages.filter((m) => !known.has(m.id)).map(fromServer)];
                    updateChat({ messages: endsWithQuestion(messages) ? [...messages, noAnswerNotice()] : messages, sending: false });
                    return;
                }
            } catch {
                // No connection right now: try again.
            }
        }
        if (chat.owner === owner) updateChat({ messages: [...chat.messages, noAnswerNotice()], sending: false });
    } finally {
        waitingFor = undefined;
    }
}

// ════════════════════════════════════════════════════════════════════
type Props = { navigation?: any };

export default function AssistantScreen({ navigation }: Props) {
    const insets = useSafeAreaInsets();
    const { lang, user, setUser } = useApp();
    const t = T[lang];
    const b = BOT_T[lang];
    const responseLang = LANG_NAMES[lang] ?? "English";

    // Messages are kept as written: switching the app language never resets them.
    // They live in `chat` (above), so they stay when the user leaves and comes back.
    const owner = user?.id ?? null;
    const chatNow = React.useSyncExternalStore(subscribeChat, () => chat);
    const mine = chatNow.owner === owner;
    const messages = mine ? chatNow.messages : NO_MESSAGES;
    const isSending = mine && chatNow.sending;
    const setMessages = (next: Message[] | ((prev: Message[]) => Message[])) =>
        updateChat({ messages: typeof next === "function" ? next(chat.messages) : next });
    const [loadingHistory, setLoadingHistory] = React.useState(false);

    const [inputText, setInputText] = React.useState("");
    const [isInputFocused, setIsInputFocused] = React.useState(false);
    // Signed-in users: the contract linked to their account.
    // Guests: only a secret token on this device (no summary).
    const [contract, setContract] = React.useState<ContractInfo | null>(null);
    const [guestToken, setGuestToken] = React.useState<string | null>(null);
    const contractUploaded = contract !== null || guestToken !== null;
    const [showSummary, setShowSummary] = React.useState(false);
    const scrollRef = React.useRef<ScrollView>(null);
    const inputRef = React.useRef<TextInput>(null);

    // ── Upload state ──────────────────────────────────────────────────
    const [uploadMenuVisible, setUploadMenuVisible] = React.useState(false);
    const [pasteVisible, setPasteVisible] = React.useState(false);
    const [contractText, setContractText] = React.useState("");
    const [isUploading, setIsUploading] = React.useState(false);
    const [uploadError, setUploadError] = React.useState<string | null>(null);

    // ── Disclaimer (shown once, then a small line under the input) ────
    const [disclaimerVisible, setDisclaimerVisible] = React.useState(false);
    // "Contract uploaded ✓ – the summary is at the top", after an upload.
    const [uploadedPopup, setUploadedPopup] = React.useState(false);
    const seeSummary = () => {
        setUploadedPopup(false);
        setShowSummary(true);
        setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 50);
    };

    // ── Voice recording state ─────────────────────────────────────────
    const [isRecording, setIsRecording] = React.useState(false);
    const [recordingLoading, setRecordingLoading] = React.useState(false);
    const recordingRef = React.useRef<Audio.Recording | null>(null);
    const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

    // ── Earlier messages shown in the current app language ────────────
    // key `${id}|${language}` → translated text. Kept in memory only.
    const [translations, setTranslations] = React.useState<Record<string, string>>(() => ({ ...translationCache }));
    const [showOriginal, setShowOriginal] = React.useState<Set<string>>(new Set());
    const [translatingChat, setTranslatingChat] = React.useState(false);
    // Translations of the chat running now (the toast hides when the last one ends),
    // and whether the user closed the toast (or it closed itself after a while).
    const chatRunsRef = React.useRef(0);
    const [toastClosed, setToastClosed] = React.useState(false);
    React.useEffect(() => {
        if (!translatingChat) return;
        setToastClosed(false);
        const timer = setTimeout(() => setToastClosed(true), TOAST_MAX_MS);
        return () => clearTimeout(timer);
    }, [translatingChat]);

    // ── Export / share ────────────────────────────────────────────────
    // The messages being exported (whole chat, or one question + answer).
    const [exportList, setExportList] = React.useState<Message[] | null>(null);
    const [copied, setCopied] = React.useState(false);
    const [copiedId, setCopiedId] = React.useState<string | null>(null);

    const scrollToEnd = (delay = 80) =>
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), delay);
    const addBotMessage = (text: string, isError = false) =>
        setMessages((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, role: "assistant", text, isError }]);
    const addNotice = (noticeKey: Message["noticeKey"], noticeVars?: Record<string, string>) =>
        setMessages((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, role: "assistant", text: "", noticeKey, noticeVars }]);

    // Load the saved contract and chat (signed in) or the guest's contract token.
    // The chat is loaded from the server once; coming back to the page shows it as it
    // is, with a question that is still waiting for its answer.
    React.useEffect(() => {
        let cancelled = false;
        if (chat.owner !== owner) updateChat({ owner, loaded: false, messages: [], sending: false });
        (async () => {
            if (user) {
                const needHistory = !chat.loaded;
                if (needHistory) setLoadingHistory(true);
                try {
                    const [c, h] = await Promise.all([getContract(), needHistory ? getLegalHistory() : null]);
                    if (cancelled) return;
                    setContract(c.contract);
                    if (h && chat.owner === owner && !chat.loaded) {
                        const saved = h.messages.map(fromServer);
                        // Keep anything added while it was loading (e.g. a notice).
                        const messages = [...saved, ...chat.messages];
                        if (h.waiting) {
                            // A question asked before the app was closed or reloaded: still being answered.
                            updateChat({ loaded: true, messages, sending: true });
                            waitForAnswer(owner);
                        } else {
                            updateChat({ loaded: true, messages: endsWithQuestion(saved) && !chat.messages.length ? [...messages, noAnswerNotice()] : messages });
                        }
                    }
                    // To the newest message; an empty chat stays at the top (the card and the examples).
                    if (chat.messages.length) scrollToEnd(150);
                } catch (err: any) {
                    if (!cancelled) addBotMessage(`⚠ ${err?.status ? err.message : b.errAsk}`, true);
                } finally {
                    if (!cancelled) setLoadingHistory(false);
                }
            } else {
                updateChat({ loaded: true });   // without an account nothing is saved on the server
                const token = await loadContractToken();
                if (!cancelled && token) setGuestToken(token);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [user?.id]);

    // Show the disclaimer the first time ever (or when its text changes).
    React.useEffect(() => {
        (async () => {
            const accepted = user
                ? user.disclaimerVersion ?? 0
                : Number(await getItem(GUEST_DISCLAIMER_KEY)) || 0;
            if (accepted < DISCLAIMER_VERSION) setDisclaimerVisible(true);
        })();
    }, [user?.id]);

    // When the app language changes (or the chat loads), translate earlier
    // messages written in another language. Small batches, newest first, so the
    // messages on screen change quickly and long chats never hit size limits.
    const mountedRef = React.useRef(true);
    React.useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    React.useEffect(() => {
        const lang = responseLang;
        const todo = messages
            .filter((m) => !m.noticeKey && !m.isError && m.text && m.lang !== lang)
            .filter((m) => {
                const key = `${m.id}|${lang}`;
                return translations[key] === undefined && !requestedTranslations.has(key);
            })
            .slice(-40)
            .reverse();
        if (!todo.length) return;
        todo.forEach((m) => requestedTranslations.add(`${m.id}|${lang}`));

        const batches: Message[][] = [];
        let batch: Message[] = [];
        let chars = 0;
        for (const m of todo) {
            if (batch.length && (batch.length >= 6 || chars + m.text.length > 8000)) {
                batches.push(batch);
                batch = [];
                chars = 0;
            }
            batch.push(m);
            chars += m.text.length;
        }
        if (batch.length) batches.push(batch);

        (async () => {
            chatRunsRef.current += 1;
            setTranslatingChat(true);
            for (const part of batches) {
                try {
                    const { translations: got } = await translateMessages(
                        lang,
                        part.map((m) => ({ id: m.id, text: m.text.slice(0, 8000) }))
                    );
                    for (const m of part) translationCache[`${m.id}|${lang}`] = got[m.id] ?? m.text;
                    if (mountedRef.current) setTranslations({ ...translationCache });
                } catch {
                    // Leave these in the original language; try again on the next language change.
                    part.forEach((m) => requestedTranslations.delete(`${m.id}|${lang}`));
                }
            }
            chatRunsRef.current -= 1;
            if (mountedRef.current && chatRunsRef.current === 0) setTranslatingChat(false);
        })();
    }, [responseLang, messages]);

    /** The text to show for a message in the current language. */
    const displayText = (m: Message) => {
        if (m.noticeKey && m.noticeKey in CHECK_NOTICE) {
            return fillCheck(CHECK_T[lang][CHECK_NOTICE[m.noticeKey as CheckNotice]], m.noticeVars ?? {});
        }
        if (m.noticeKey) return b[m.noticeKey as "contractReady" | "contractDeleted" | "noAnswer"];
        if (showOriginal.has(m.id)) return m.text;
        return translations[`${m.id}|${responseLang}`] ?? m.text;
    };
    const isTranslated = (m: Message) =>
        !m.noticeKey && translations[`${m.id}|${responseLang}`] !== undefined &&
        translations[`${m.id}|${responseLang}`] !== m.text;

    const toggleOriginal = (id: string) =>
        setShowOriginal((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });

    // ── Export ────────────────────────────────────────────────────────
    /**
     * whatsapp: *bold* for WhatsApp · plain: no formatting marks ·
     * markdown: for the preview on screen (shown with real bold).
     */
    const buildExport = (list: Message[], style: "whatsapp" | "plain" | "markdown") => {
        const bold = (t: string) => (style === "whatsapp" ? `*${t}*` : style === "markdown" ? `**${t}**` : t);
        const body = (t: string) => (style === "markdown" ? t : toPlainText(t, style === "whatsapp"));
        const lines = [`⚖️ ${b.exportHeader}`, new Date().toLocaleDateString(), ""];
        for (const m of list) {
            if (m.isError) continue;
            lines.push(bold(`${m.role === "user" ? b.exportYou : b.exportBot}:`));
            lines.push(body(displayText(m)));
            if (m.sources?.length) {
                lines.push(`${b.exportSources}:`);
                m.sources.forEach((src) => lines.push(`[${src.id}] ${src.title} – ${src.url}`));
            }
            lines.push("");
        }
        lines.push(b.disclaimerFooter);
        return lines.join("\n");
    };

    const openExport = (list: Message[]) => {
        setCopied(false);
        setExportList(list);
    };

    /** The question before an answer + the answer itself. */
    const pairFor = (msg: Message) => {
        const i = messages.findIndex((m) => m.id === msg.id);
        const q = [...messages.slice(0, i)].reverse().find((m) => m.role === "user");
        return q ? [q, msg] : [msg];
    };

    const shareWhatsApp = () => {
        if (!exportList) return;
        Linking.openURL(`https://wa.me/?text=${encodeURIComponent(buildExport(exportList, "whatsapp"))}`);
        setExportList(null);
    };

    const copyText = async (text: string) => {
        try {
            await Clipboard.setStringAsync(text);
            return true;
        } catch {
            showAlert(b.copyText, text);
            return false;
        }
    };

    const copyExport = async () => {
        if (exportList && (await copyText(buildExport(exportList, "plain")))) setCopied(true);
    };

    const shareOther = async () => {
        if (!exportList) return;
        // On a computer: copy instead (see hasShareMenu).
        if (!hasShareMenu()) {
            await copyExport();
            return;
        }
        try {
            await Share.share({ message: buildExport(exportList, "plain") });
            setExportList(null);
        } catch {
            // closed the share sheet
        }
    };

    /** Copies one answer (with its sources) from the chat. */
    const copyAnswer = async (msg: Message) => {
        const lines = [toPlainText(displayText(msg), false)];
        if (msg.sources?.length) {
            lines.push("", `${b.exportSources}:`);
            msg.sources.forEach((src) => lines.push(`[${src.id}] ${src.title} – ${src.url}`));
        }
        if (await copyText(lines.join("\n"))) {
            setCopiedId(msg.id);
            setTimeout(() => setCopiedId((id) => (id === msg.id ? null : id)), 2000);
        }
    };

    const acceptDisclaimer = async () => {
        setDisclaimerVisible(false);
        if (user) {
            try {
                setUser((await updateMe({ disclaimerVersion: DISCLAIMER_VERSION })).user);
            } catch {
                // Shown again next time; not worth bothering the user now.
            }
        } else {
            await setItem(GUEST_DISCLAIMER_KEY, String(DISCLAIMER_VERSION));
        }
    };

    React.useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            recordingRef.current?.stopAndUnloadAsync().catch(() => {});
        };
    }, []);

    // ── Upload contract ───────────────────────────────────────────────
    const onUploaded = async (res: UploadContractResponse) => {
        if (user) {
            setContract(res.contract);
        } else if (res.contractToken) {
            await saveContractToken(res.contractToken);
            setGuestToken(res.contractToken);
            setContract(res.contract);
        }
        setShowSummary(true);
        addNotice("contractReady");
        // After the paste sheet has closed (on an iPhone a window can't open while another is closing).
        setTimeout(() => setUploadedPopup(true), 600);
        // Signed in: what the check for the Community found (and the name, if it was set from the contract).
        if (res.user) setUser(res.user);
        const check = res.communityCheck;
        if (check?.ok) {
            addNotice("checkOpen");
            if (check.nameFilled) addNotice("checkNameSet", { name: check.nameFilled });
        } else if (check?.reason === "notCaregiverContract") {
            addNotice("checkNotContract");
        } else if (check?.reason === "nameMismatch") {
            addNotice("checkNameMismatch", {
                name: res.user?.displayName ?? "",
                contractName: res.user?.communityAccess?.contractName ?? "",
            });
        } else if (check?.reason === "noName") {
            addNotice("checkNoName");
        }
        scrollToEnd();
    };

    // Always in the app's language (the server's own messages are in English).
    const uploadErrorText = (err: any) => {
        if (err?.code === "tooLarge" || err?.status === 413) return b.errTooLarge;
        if (err?.code === "tooMany") return b.errTooManyPhotos;
        if (err?.code === "notDocument") return b.errNotDocument;
        if (err?.code === "unsupported" || err?.code === "mixed") return b.errFileType;
        if (err?.code === "noText") return b.errNoText;
        return b.errUpload;
    };

    const sendFiles = async (files: ContractFile[]) => {
        if (files.reduce((n, f) => n + approxBytes(f.base64), 0) > MAX_UPLOAD_BYTES) {
            showAlert(b.errTooLarge);
            return;
        }
        setIsUploading(true);
        scrollToEnd();
        try {
            await onUploaded(await uploadContractFile(files, guestToken ?? undefined));
        } catch (err: any) {
            addBotMessage(`⚠ ${uploadErrorText(err)}`, true);
            scrollToEnd(300); // to the message, also when the chat was scrolled up (e.g. to the summary)
        } finally {
            setIsUploading(false);
        }
    };

    const assetsToFiles = async (
        assets: { uri: string; base64?: string | null; mimeType?: string | null; fileName?: string | null; name?: string }[]
    ): Promise<ContractFile[]> =>
        Promise.all(
            assets.map(async (a) => ({
                base64: a.base64 || (await uriToBase64(a.uri)),
                mimeType: a.mimeType ?? undefined,
                name: a.fileName ?? a.name ?? undefined,
            }))
        );

    const handleTakePhoto = async () => {
        setUploadMenuVisible(false);
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== "granted") {
                showAlert("Camera", "Please allow camera access in Settings so CareConnect can photograph your contract.");
                return;
            }
            const result = await ImagePicker.launchCameraAsync({ quality: 0.5, base64: true });
            if (result.canceled || !result.assets?.length) return;
            await sendFiles(await assetsToFiles(result.assets));
        } catch (err: any) {
            showAlert("Camera", err?.message ?? b.errUpload);
        }
    };

    const handleChoosePhotos = async () => {
        setUploadMenuVisible(false);
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsMultipleSelection: true,
                selectionLimit: MAX_PHOTOS,
                orderedSelection: true,
                quality: 0.5,
                base64: true,
            });
            if (result.canceled || !result.assets?.length) return;
            if (result.assets.length > MAX_PHOTOS) {
                showAlert(b.errTooManyPhotos);
                return;
            }
            await sendFiles(await assetsToFiles(result.assets));
        } catch (err: any) {
            showAlert("Photos", err?.message ?? b.errUpload);
        }
    };

    // Opens the phone's file chooser, which also lists Google Drive / iCloud
    // when those apps are installed.
    const handleChooseFile = async () => {
        setUploadMenuVisible(false);
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: FILE_TYPES,
                multiple: false,
                copyToCacheDirectory: true,
            });
            if (result.canceled || !result.assets?.length) return;
            const asset = result.assets[0];
            if (asset.size && asset.size > MAX_UPLOAD_BYTES) {
                showAlert(b.errTooLarge);
                return;
            }
            await sendFiles(await assetsToFiles([asset]));
        } catch (err: any) {
            showAlert("Files", err?.message ?? b.errUpload);
        }
    };

    const handleUploadText = async () => {
        const trimmed = contractText.trim();
        if (!trimmed) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const res = await uploadContract({
                contractText: trimmed,
                contractToken: guestToken ?? undefined,
            });
            setPasteVisible(false);
            setContractText("");
            await onUploaded(res);
        } catch (err: any) {
            setUploadError(uploadErrorText(err));
        } finally {
            setIsUploading(false);
        }
    };

    // ── Remove contract ───────────────────────────────────────────────
    const handleRemoveContract = async () => {
        if (!contractUploaded) return;
        if (!(await confirmAction(`${t.removeContract}?`, t.removeContract, b.cancel))) return;
        try {
            await deleteContract(user ? undefined : guestToken ?? undefined);
        } catch (err: any) {
            showAlert("Error", err?.message ?? "Could not remove the contract. Please try again.");
            return;
        }
        await clearContractToken();
        setGuestToken(null);
        setContract(null);
        addNotice("contractDeleted");
    };

    // ── Clear chat ────────────────────────────────────────────────────
    const handleClearChat = async () => {
        if (!(await confirmAction(b.clearChatConfirm, b.clearChat, b.cancel))) return;
        try {
            if (user) await clearLegalHistory();
            setMessages([]);
        } catch (err: any) {
            showAlert("Error", err?.message ?? b.errAsk);
        }
    };

    // ── Send question ─────────────────────────────────────────────────
    const sendMessage = async (overrideText?: string) => {
        const trimmed = (overrideText ?? inputText).trim();
        // Not while the saved chat is loading: it may hold a question still being answered.
        if (!trimmed || isSending || loadingHistory) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: "user",
            text: trimmed,
            lang: responseLang,
        };

        // The answer goes to this account's chat, even if the user has left the page by then.
        const askedBy = chat.owner;
        const stillSameChat = () => chat.owner === askedBy;
        setMessages((prev) => [...prev, userMsg]);
        setInputText("");
        updateChat({ sending: true });

        // Scroll to bottom
        scrollToEnd();

        try {
            const res: LegalAskResponse = await legalAsk({
                question: trimmed,
                language: responseLang,
                contractToken: user ? undefined : guestToken ?? undefined,
            });

            // The server no longer has the contract (expired or deleted).
            if (contractUploaded && !res.contractAvailable) {
                await clearContractToken();
                setGuestToken(null);
                setContract(null);
            }

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                text: res.answer,
                sources: res.sources,
                lang: res.language,
            };
            if (stillSameChat()) setMessages((prev) => [...prev, botMsg]);
        } catch (err: any) {
            if (stillSameChat()) addBotMessage(`⚠ ${err?.status ? err.message : b.errAsk}`, true);
        } finally {
            if (stillSameChat()) updateChat({ sending: false });
            scrollToEnd(100);
        }
    };

    // ── Voice recording handlers ──────────────────────────────────────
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
        web: { mimeType: "audio/webm", bitsPerSecond: 128000 },
    };

    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== "granted") {
                showAlert(
                    "Microphone Required",
                    "Please allow microphone access in Settings so CareConnect can record your voice."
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
        } catch (err: any) {
            showAlert("Recording Error", err?.message ?? "Could not start microphone.");
        }
    };

    const stopRecordingAndSend = async () => {
        if (!recordingRef.current) return;
        setIsRecording(false);
        setRecordingLoading(true);
        try {
            await recordingRef.current.stopAndUnloadAsync();
            const uri = recordingRef.current.getURI();
            recordingRef.current = null;
            if (!uri) throw new Error("No recording URI returned.");

            const base64 = await uriToBase64(uri);
            const mimeType = Platform.OS === "web" ? "audio/webm" : "audio/m4a";

            // Transcribe audio via translation endpoint (returns transcribed text).
            // Not saved to the translator's history.
            const transcribed = await translateText({
                audioBase64: base64,
                audioMimeType: mimeType,
                targetLanguage: responseLang,
                save: false,
            });

            // Use the transcribed text as the message
            if (transcribed.translatedText) {
                await sendMessage(transcribed.translatedText);
            }
        } catch (err: any) {
            showAlert("Voice Error", err?.message ?? "Could not process the recording.");
        } finally {
            await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
            setRecordingLoading(false);
        }
    };

    const handleMicPress = () => {
        if (recordingLoading) return;
        if (isRecording) {
            stopRecordingAndSend();
        } else {
            startRecording();
        }
    };

    // Because the input is multiline, the keyboard's return key doesn't
    // fire onSubmitEditing — it just inserts a line break. We intercept
    // that here: if a newline shows up in the typed text, treat it as
    // "send" instead of letting it become part of the message.
    const handleChangeText = (text: string) => {
        if (text.includes("\n")) {
            const withoutNewline = text.replace(/\n/g, "");
            sendMessage(withoutNewline);
            return;
        }
        setInputText(text);
    };

    const dismissKeyboard = () => {
        Keyboard.dismiss();
        inputRef.current?.blur();
    };

    const openCitation = (sources: LegalSource[] | undefined, id: number) => {
        const src = sources?.find((x) => x.id === id);
        if (src) Linking.openURL(src.url);
    };

    const summary = contract?.summary?.[lang] ?? contract?.summary?.en ?? null;   // older summaries have no Hindi / Tamil / Spanish
    const summaryRows = summary ? SUMMARY_FIELDS.filter((f) => summary[f]) : [];

    return (
        // Outer View holds TopBar + KeyboardAvoidingView + BottomNav
        <View style={[s.root, { paddingTop: insets.top }]}>

            {/* TopBar is OUTSIDE KeyboardAvoidingView so it never moves */}
            <TopBar title={t.navAssistant} navigation={navigation} />

            {/* KeyboardAvoidingView only wraps chat + input */}
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={0}
            >
                {/* ── Scrollable chat area ── */}
                <ScrollView
                    ref={scrollRef}
                    style={s.scroll}
                    contentContainerStyle={s.scrollContent}
                    showsVerticalScrollIndicator={false}
                    // Lets the user drag the chat down to dismiss the
                    // keyboard, same gesture as iMessage/WhatsApp —
                    // the main fix for "hard to exit the keyboard".
                    keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                    keyboardShouldPersistTaps="handled"
                    // Down to the newest message; with no messages yet the page stays at its top
                    // (the card, the title and the examples), also when it is a little taller than the screen.
                    onContentSizeChange={() => {
                        if (messages.length > 0) scrollRef.current?.scrollToEnd({ animated: true });
                    }}
                >
                    <View style={s.headingRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={s.heading}>{t.assistantHeading}</Text>
                            {/* (While the chat is empty, the line beside the ⚖️ below says the same.) */}
                            {messages.length > 0 && <Text style={[s.subheading, { marginTop: 2 }]}>{t.assistantSub}</Text>}
                        </View>
                        {messages.length > 0 && (
                            <View style={s.headerActions}>
                                <Pressable onPress={() => openExport(messages)} hitSlop={8} style={s.clearChatBtn}>
                                    <Text style={s.clearChatText}>📤 {b.exportChat}</Text>
                                </Pressable>
                                <Pressable onPress={handleClearChat} hitSlop={8} style={s.clearChatBtn}>
                                    <Text style={s.clearChatText}>🗑 {b.clearChat}</Text>
                                </Pressable>
                            </View>
                        )}
                    </View>

                    {!user && <Text style={s.guestNote}>{b.guestChatNote}</Text>}

                    {/* Upload contract card (hidden once uploaded) */}
                    {!contractUploaded && (
                        <Pressable
                            style={s.uploadCard}
                            onPress={() => {
                                setUploadError(null);
                                setUploadMenuVisible(true);
                            }}
                            disabled={isUploading}
                        >
                            {/* Compact: the icon beside the text, so the examples below fit on the screen */}
                            <View style={s.uploadIconCircle}>
                                <Text style={s.uploadIconEmoji}>📄</Text>
                            </View>
                            <View style={s.uploadTextCol}>
                                <Text style={s.uploadTitle}>{t.uploadTitle.replace(/\n/g, " ")}</Text>
                                <Text style={s.uploadDesc}>{t.uploadDesc}</Text>
                                {/* A checked contract opens the Community's people features */}
                                {user && <Text style={[s.uploadDesc, s.uploadCommunity]}>{CHECK_T[lang].uploadOpensCommunity}</Text>}
                            </View>
                        </Pressable>
                    )}

                    {/* Uploaded badge + summary */}
                    {contractUploaded && (
                        <View style={s.contractCard}>
                            <View style={s.contractCardHeader}>
                                <View style={s.uploadedBadge}>
                                    <Text style={s.uploadedText}>
                                        {t.contractUploaded}
                                        {contract?.fileName ? ` · ${contract.fileName}` : ""}
                                    </Text>
                                </View>
                                <Pressable onPress={() => setUploadMenuVisible(true)} hitSlop={8} disabled={isUploading}>
                                    <Text style={s.linkText}>{b.replaceContract}</Text>
                                </Pressable>
                            </View>

                            {contract && (
                                <Pressable onPress={() => setShowSummary((v) => !v)} hitSlop={6}>
                                    <Text style={s.linkText}>
                                        {showSummary ? `▾ ${b.hideSummary}` : `▸ ${b.summaryTitle}`}
                                    </Text>
                                </Pressable>
                            )}

                            {contract && showSummary && (
                                <View style={s.summaryBox}>
                                    {summary ? (
                                        <>
                                            <Text style={s.summaryTitle}>{b.summaryTitle}</Text>
                                            {summaryRows.map((f) => (
                                                <View key={f} style={s.summaryRow}>
                                                    <Text style={s.summaryLabel}>{b.fields[f]}</Text>
                                                    <Text style={s.summaryValue}>{summary[f]}</Text>
                                                </View>
                                            ))}
                                            {summary.concerns.length > 0 && (
                                                <View style={s.concernsBox}>
                                                    <Text style={s.concernsTitle}>⚠️ {b.concernsTitle}</Text>
                                                    {summary.concerns.map((c, i) => (
                                                        <Text key={i} style={s.concernText}>• {c}</Text>
                                                    ))}
                                                </View>
                                            )}
                                        </>
                                    ) : (
                                        <Text style={s.summaryValue}>{b.summaryUnavailable}</Text>
                                    )}
                                </View>
                            )}

                            <View style={s.contractWarning}>
                                <Text style={s.contractWarningText}>{t.contractStoredNote}</Text>
                                <Pressable onPress={handleRemoveContract} hitSlop={8}>
                                    <Text style={s.removeContractText}>{t.removeContract}</Text>
                                </Pressable>
                            </View>
                        </View>
                    )}

                    {loadingHistory && <ActivityIndicator color={Color.endeavour} />}

                    {/* Empty state before any message */}
                    {messages.length === 0 && !loadingHistory && (
                        <View style={s.emptyState}>
                            {/* Centred: the ⚖️ in a soft circle, a short title, and that a question needs no
                                contract (with one, the answers fit the user's own job) */}
                            <View style={s.emptyHead}>
                                <View style={s.emptyIcon}>
                                    <Text style={s.emptyEmoji}>⚖️</Text>
                                </View>
                                <Text style={s.emptyTitle}>{b.emptyTitle}</Text>
                                <Text style={s.emptyText}>
                                    {contractUploaded ? b.emptyWithContract : b.emptyNoContract}
                                </Text>
                            </View>
                            {/* Examples that look like the user's own messages (right side): a tap sends it */}
                            <View style={s.suggestions}>
                                <Text style={s.suggestionsHint}>{b.suggestionsHint}</Text>
                                {b.suggestions.map((q) => (
                                    <Pressable
                                        key={q}
                                        style={({ pressed }) => [s.suggestionChip, pressed && s.suggestionPressed]}
                                        onPress={() => sendMessage(q)}
                                        accessibilityRole="button"
                                    >
                                        <Text style={s.suggestionText}>{q}</Text>
                                        <Text style={s.suggestionSend}>➤</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Messages */}
                    <View style={s.messagesContainer}>
                        {messages.map((msg) => (
                            <View
                                key={msg.id}
                                style={[
                                    s.messageBubble,
                                    msg.role === "user" ? s.userBubble : s.botBubble,
                                ]}
                            >
                                {msg.role === "assistant" && (
                                    <View style={s.botAvatarRow}>
                                        <View style={s.botAvatar}>
                                            <Text style={s.botAvatarIcon}>✦</Text>
                                        </View>
                                    </View>
                                )}
                                <View
                                    style={[
                                        msg.role === "user" ? s.userTextWrap : s.botTextWrap,
                                        msg.isError && s.errorTextWrap,
                                    ]}
                                >
                                    {msg.role === "assistant" ? (
                                        <MarkdownText
                                            style={s.botText}
                                            citationStyle={s.citation}
                                            onCitation={
                                                msg.sources?.length
                                                    ? (id) => openCitation(msg.sources, id)
                                                    : undefined
                                            }
                                        >
                                            {displayText(msg)}
                                        </MarkdownText>
                                    ) : (
                                        <Text style={s.userText}>{displayText(msg)}</Text>
                                    )}
                                    {!!msg.sources?.length && (
                                        <View style={s.sourcesBox}>
                                            <Text style={s.sourcesLabel}>{t.sourcesLabel}</Text>
                                            {msg.sources.map((src) => (
                                                <Text
                                                    key={src.id}
                                                    style={s.sourceLink}
                                                    onPress={() => Linking.openURL(src.url)}
                                                >
                                                    [{src.id}] {src.title}
                                                </Text>
                                            ))}
                                        </View>
                                    )}
                                    {(isTranslated(msg) || (msg.role === "assistant" && !msg.isError && !msg.noticeKey)) && (
                                        <View style={s.msgActions}>
                                            {isTranslated(msg) && (
                                                <Pressable onPress={() => toggleOriginal(msg.id)} hitSlop={6}>
                                                    <Text style={s.msgActionText}>
                                                        🌐 {showOriginal.has(msg.id) ? b.showTranslation : b.showOriginal}
                                                    </Text>
                                                </Pressable>
                                            )}
                                            {msg.role === "assistant" && !msg.isError && !msg.noticeKey && (
                                                <>
                                                    <Pressable onPress={() => openExport(pairFor(msg))} hitSlop={6}>
                                                        <Text style={s.msgActionText}>↗ {b.shareAnswer}</Text>
                                                    </Pressable>
                                                    <Pressable onPress={() => copyAnswer(msg)} hitSlop={6}>
                                                        <Text style={s.msgActionText}>
                                                            📋 {copiedId === msg.id ? b.copied : b.copyShort}
                                                        </Text>
                                                    </Pressable>
                                                </>
                                            )}
                                        </View>
                                    )}
                                </View>
                            </View>
                        ))}

                        {/* Typing / reading indicator */}
                        {(isSending || isUploading) && (
                            <View style={[s.messageBubble, s.botBubble]}>
                                <View style={s.botAvatarRow}>
                                    <View style={s.botAvatar}>
                                        <Text style={s.botAvatarIcon}>✦</Text>
                                    </View>
                                </View>
                                <View style={[s.botTextWrap, s.typingWrap]}>
                                    <View style={s.typingRow}>
                                        <ActivityIndicator
                                            size="small"
                                            color={Color.endeavour}
                                        />
                                        {isUploading && <Text style={s.botText}>{b.readingContract}</Text>}
                                    </View>
                                    {/* A long wait: say sorry, and that it's coming */}
                                    <SlowNotice active={isSending || isUploading} />
                                </View>
                            </View>
                        )}
                    </View>
                </ScrollView>

                {/* ── Keyboard-dismiss tab — only visible while typing ── */}
                {isInputFocused && (
                    <Pressable style={s.dismissTab} onPress={dismissKeyboard} hitSlop={8}>
                        <Text style={s.dismissTabIcon}>⌄</Text>
                    </Pressable>
                )}

                {/* ── Input bar — inside KAV so it rises with keyboard ── */}
                <View style={s.inputArea}>
                    <View style={s.inputBar}>
                        {/* Mic button */}
                        <Pressable
                            style={[
                                s.micBtn,
                                isRecording && s.micBtnActive,
                                recordingLoading && { opacity: 0.5 },
                            ]}
                            onPress={handleMicPress}
                            disabled={isSending || recordingLoading}
                        >
                            {recordingLoading ? (
                                <ActivityIndicator size="small" color={Color.endeavour} />
                            ) : (
                                <Text style={s.micIcon}>{isRecording ? "⏹" : "🎤"}</Text>
                            )}
                        </Pressable>

                        <TextInput
                            ref={inputRef}
                            style={s.textInput}
                            placeholder={t.typeMessage}
                            placeholderTextColor={Color.mako}
                            value={inputText}
                            onChangeText={handleChangeText}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onSubmitEditing={() => sendMessage()}
                            blurOnSubmit={false}
                            returnKeyType="send"
                            multiline
                            editable={!isSending && !isRecording}
                        />
                        <Pressable
                            style={[s.sendBtn, isSending && s.sendBtnDisabled]}
                            onPress={() => sendMessage()}
                            disabled={isSending}
                        >
                            {isSending ? (
                                <ActivityIndicator size="small" color={Color.white} />
                            ) : (
                                <Text style={s.sendIcon}>▶</Text>
                            )}
                        </Pressable>
                    </View>
                    {/* Permanent, short disclaimer instead of one in every answer */}
                    <Pressable onPress={() => setDisclaimerVisible(true)} hitSlop={4}>
                        <Text style={s.disclaimerFooter}>{b.disclaimerFooter}</Text>
                    </Pressable>
                </View>
            </KeyboardAvoidingView>

            {/* ── Small toast while earlier messages are being translated: it goes away when
                 they're done, with ✕, or by itself after a while (they still appear when ready) ── */}
            {translatingChat && !toastClosed && messages.length > 0 && (
                <View style={[s.toast, { top: insets.top + 64 }]}>
                    <ActivityIndicator size="small" color={Color.white} />
                    <Text style={s.toastText}>{b.translatingChat}</Text>
                    <Pressable
                        onPress={() => setToastClosed(true)}
                        hitSlop={10}
                        style={s.toastClose}
                        accessibilityRole="button"
                        accessibilityLabel={b.cancel}
                    >
                        <Text style={s.toastCloseText}>✕</Text>
                    </Pressable>
                </View>
            )}

            {/* ── Bottom navigation (the same on every main page) ── */}
            <BottomNav active="Assistant" navigation={navigation} />

            {/* ── "Where is your contract?" menu ── */}
            <Modal
                visible={uploadMenuVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setUploadMenuVisible(false)}
            >
                <View style={s.modalOverlay}>
                    {/* Tapping the dark area closes the menu */}
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setUploadMenuVisible(false)} />
                    <View style={s.modalSheet}>
                        <View style={s.handleBar} />
                        <Text style={s.modalTitle}>{b.uploadMenuTitle}</Text>
                        {[
                            { icon: "📷", label: b.takePhoto, onPress: handleTakePhoto },
                            { icon: "🖼", label: b.choosePhotos, onPress: handleChoosePhotos },
                            { icon: "📁", label: b.chooseFile, onPress: handleChooseFile },
                            {
                                icon: "✍️",
                                label: b.pasteText,
                                onPress: () => {
                                    setUploadMenuVisible(false);
                                    setUploadError(null);
                                    setPasteVisible(true);
                                },
                            },
                        ].map((o) => (
                            <Pressable key={o.label} style={s.menuOption} onPress={o.onPress}>
                                <Text style={s.menuOptionIcon}>{o.icon}</Text>
                                <Text style={s.menuOptionText}>{o.label}</Text>
                            </Pressable>
                        ))}
                        <Pressable style={s.cancelBtn} onPress={() => setUploadMenuVisible(false)}>
                            <Text style={s.cancelText}>{b.cancel}</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* ── Paste contract modal ── */}
            <Modal
                visible={pasteVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setPasteVisible(false)}
            >
                {/* No full-screen touch handler here: on the web it took the focus
                    away from the text box, so nothing could be typed or pasted. */}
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

                        <Text style={s.modalTitle}>{b.pasteTitle}</Text>
                        <Text style={s.modalSubtitle}>{b.pasteSub}</Text>

                        <TextInput
                            style={s.contractInput}
                            placeholder={b.pastePh}
                            placeholderTextColor={Color.silverSolid}
                            value={contractText}
                            onChangeText={setContractText}
                            multiline
                            textAlignVertical="top"
                            autoFocus
                        />

                        {uploadError && (
                            <View style={s.errorBox}>
                                <Text style={s.errorText}>⚠ {uploadError}</Text>
                            </View>
                        )}

                        <View style={s.modalButtons}>
                            <Pressable
                                style={s.cancelBtn}
                                onPress={() => setPasteVisible(false)}
                            >
                                <Text style={s.cancelText}>{b.cancel}</Text>
                            </Pressable>
                            <Pressable
                                style={[
                                    s.uploadBtn,
                                    (!contractText.trim() || isUploading) && s.uploadBtnDisabled,
                                ]}
                                onPress={handleUploadText}
                                disabled={!contractText.trim() || isUploading}
                            >
                                {isUploading ? (
                                    <ActivityIndicator color={Color.white} size="small" />
                                ) : (
                                    <Text style={s.uploadBtnText}>{b.uploadBtn}</Text>
                                )}
                            </Pressable>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>

            {/* ── Export / share chat ── */}
            <Modal
                visible={exportList !== null}
                transparent
                animationType="slide"
                onRequestClose={() => setExportList(null)}
            >
                <View style={s.modalOverlay}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setExportList(null)} />
                    <View style={s.modalSheet}>
                        <View style={s.handleBar} />
                        <Text style={s.modalTitle}>{b.exportTitle}</Text>
                        <ScrollView style={s.exportPreview}>
                            {exportList && (
                                <MarkdownText style={s.exportPreviewText}>
                                    {buildExport(exportList, "markdown")}
                                </MarkdownText>
                            )}
                        </ScrollView>
                        <Pressable style={s.menuOption} onPress={shareWhatsApp}>
                            <Text style={s.menuOptionIcon}>💬</Text>
                            <Text style={s.menuOptionText}>{b.shareWhatsApp}</Text>
                        </Pressable>
                        <Pressable style={s.menuOption} onPress={shareOther}>
                            <Text style={s.menuOptionIcon}>📤</Text>
                            <Text style={s.menuOptionText}>{b.shareOther}</Text>
                        </Pressable>
                        <Pressable style={s.menuOption} onPress={copyExport}>
                            <Text style={s.menuOptionIcon}>📋</Text>
                            <Text style={s.menuOptionText}>{copied ? b.copied : b.copyText}</Text>
                        </Pressable>
                        <Pressable style={s.cancelBtn} onPress={() => setExportList(null)}>
                            <Text style={s.cancelText}>{b.cancel}</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* ── After an upload: it worked, and where the summary is ── */}
            <Modal visible={uploadedPopup} transparent animationType="fade" onRequestClose={() => setUploadedPopup(false)}>
                {/* Tapping outside closes it */}
                <Pressable style={s.centerOverlay} onPress={() => setUploadedPopup(false)}>
                    <Pressable style={s.dialog} onPress={() => {}}>
                        <Text style={s.dialogIcon}>📄</Text>
                        <Text style={s.modalTitle}>{b.uploadDoneTitle}</Text>
                        <Text style={s.dialogBody}>{b.uploadDoneBody}</Text>
                        <Pressable style={s.dialogBtn} onPress={seeSummary} accessibilityRole="button">
                            <Text style={s.uploadBtnText}>{b.uploadDoneSee}</Text>
                        </Pressable>
                        <Pressable onPress={() => setUploadedPopup(false)} hitSlop={8} accessibilityRole="button">
                            <Text style={s.linkText}>{b.uploadDoneOk}</Text>
                        </Pressable>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* ── Disclaimer (first visit, or after its text changed) ── */}
            <Modal visible={disclaimerVisible} transparent animationType="fade" onRequestClose={acceptDisclaimer}>
                <View style={s.centerOverlay}>
                    <View style={s.dialog}>
                        <Text style={s.dialogIcon}>⚖️</Text>
                        <Text style={s.modalTitle}>{b.disclaimerTitle}</Text>
                        <Text style={s.dialogBody}>{b.disclaimerBody}</Text>
                        <Pressable style={s.dialogBtn} onPress={acceptDisclaimer}>
                            <Text style={s.uploadBtnText}>{b.disclaimerAccept}</Text>
                        </Pressable>
                    </View>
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
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 24,
        gap: 12,
    },
    heading: { fontSize: 20, fontWeight: "700", color: Color.blackPearl },
    subheading: { fontSize: 14, color: Color.mako, marginTop: -8 },
    uploadCard: {
        borderWidth: 1.5,
        borderColor: Color.endeavour,
        borderStyle: "dashed",
        borderRadius: 12,
        padding: 12,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        backgroundColor: Color.lightBlue,
    },
    uploadIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Color.endeavour,
        alignItems: "center",
        justifyContent: "center",
    },
    uploadIconEmoji: { fontSize: 18 },
    uploadTextCol: { flex: 1, gap: 4 },
    uploadTitle: { fontSize: 15, fontWeight: "700", color: Color.blackPearl },
    uploadDesc: { fontSize: 12.5, color: Color.mako, lineHeight: 17 },
    uploadCommunity: { color: Color.endeavour, fontWeight: "600", marginTop: 2 },
    uploadedBadge: {
        backgroundColor: "#e8f5e9",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        alignSelf: "flex-start",
    },
    uploadedText: { fontSize: 13, color: "#2e7d32", fontWeight: "600" },
    contractWarning: {
        backgroundColor: "#fff8e1",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginTop: 6,
    },
    contractWarningText: { fontSize: 12, color: "#f57f17", lineHeight: 17 },
    emptyState: { alignItems: "center", marginTop: -6, paddingBottom: 8, gap: 8 },
    emptyHead: { alignItems: "center", gap: 4, alignSelf: "stretch", paddingHorizontal: 12, marginTop: 4 },
    emptyIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Color.lightBlue,
        borderWidth: 1,
        borderColor: Color.linkWater,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 2,
    },
    emptyEmoji: { fontSize: 20 },
    emptyTitle: { fontSize: 16, fontWeight: "700", color: Color.blackPearl, textAlign: "center" },
    emptyText: { fontSize: 13.5, color: Color.mako, lineHeight: 19, textAlign: "center", maxWidth: 320 },
    messagesContainer: { gap: 12 },
    messageBubble: { flexDirection: "row", gap: 8 },
    userBubble: { justifyContent: "flex-end" },
    botBubble: { justifyContent: "flex-start", alignItems: "flex-start" },
    botAvatarRow: { paddingTop: 2 },
    botAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Color.endeavour,
        alignItems: "center",
        justifyContent: "center",
    },
    botAvatarIcon: { fontSize: 14, color: Color.white },
    userTextWrap: {
        backgroundColor: Color.linkWater,
        borderRadius: 12,
        borderTopRightRadius: 2,
        paddingHorizontal: 14,
        paddingVertical: 10,
        maxWidth: "80%",
        alignSelf: "flex-end",
    },
    botTextWrap: {
        backgroundColor: Color.white,
        borderRadius: 12,
        borderTopLeftRadius: 2,
        paddingHorizontal: 14,
        paddingVertical: 10,
        maxWidth: "80%",
        borderWidth: 1,
        borderColor: Color.linkWater,
        minWidth: 48,
        minHeight: 36,
        justifyContent: "center",
    },
    errorTextWrap: {
        backgroundColor: "#ffebee",
        borderColor: "#ef9a9a",
    },
    userText: { fontSize: 14, color: Color.blackPearl, lineHeight: 20 },
    botText: { fontSize: 14, color: Color.blackPearl, lineHeight: 20 },
    highlightText: { color: "#c62828", fontWeight: "700" },
    sourcesBox: {
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: Color.silver,
        gap: 4,
    },
    sourcesLabel: { fontSize: 12, fontWeight: "700", color: Color.mako },
    sourceLink: { fontSize: 12, color: Color.endeavour, textDecorationLine: "underline" },
    removeContractText: {
        marginTop: 6,
        fontSize: 12,
        fontWeight: "700",
        color: Color.errorText,
        textDecorationLine: "underline",
    },
    dismissTab: {
        alignSelf: "center",
        backgroundColor: Color.linkWater,
        width: 44,
        height: 22,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: -1,
    },
    dismissTabIcon: { fontSize: 16, color: Color.mako, lineHeight: 16 },
    inputBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: Color.white,
    },
    textInput: {
        flex: 1,
        backgroundColor: Color.aliceBlue,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: Color.linkWater,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 14,
        color: Color.blackPearl,
        maxHeight: 100,
    },
    sendBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Color.endeavour,
        alignItems: "center",
        justifyContent: "center",
    },
    sendBtnDisabled: { backgroundColor: Color.silverSolid },
    sendIcon: { fontSize: 14, color: Color.white },
    micBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: Color.linkWater,
        backgroundColor: Color.aliceBlue,
        alignItems: "center",
        justifyContent: "center",
    },
    micBtnActive: {
        backgroundColor: "#ffebee",
        borderColor: "#ef9a9a",
    },
    micIcon: { fontSize: 16 },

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
        backgroundColor: Color.silverSolid,
        alignSelf: "center",
        marginBottom: 4,
    },
    modalTitle: { fontSize: 18, fontWeight: "700", color: Color.blackPearl },
    modalSubtitle: { fontSize: 13, color: Color.mako, lineHeight: 18, marginTop: -6 },
    contractInput: {
        borderWidth: 1,
        borderColor: Color.linkWater,
        borderRadius: 12,
        padding: 14,
        fontSize: 14,
        color: Color.blackPearl,
        minHeight: 160,
        backgroundColor: Color.aliceBlue,
    },
    errorBox: {
        backgroundColor: "#ffebee",
        borderRadius: 8,
        padding: 12,
    },
    errorText: { fontSize: 13, color: "#c62828" },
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
    uploadBtn: {
        flex: 2,
        backgroundColor: Color.endeavour,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },
    uploadBtnDisabled: { backgroundColor: Color.silverSolid },
    uploadBtnText: { fontSize: 15, color: Color.white, fontWeight: "700" },

    // ── Contract card & summary ──────────────────────────────────────
    headingRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    clearChatBtn: { paddingVertical: 4 },
    clearChatText: { fontSize: 12, color: Color.mako, fontWeight: "600" },
    guestNote: { fontSize: 12, color: Color.mako, fontStyle: "italic", marginTop: -8 },
    contractCard: { gap: 8 },
    contractCardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    linkText: { fontSize: 13, color: Color.endeavour, fontWeight: "600" },
    summaryBox: {
        backgroundColor: Color.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Color.linkWater,
        padding: 14,
        gap: 8,
    },
    summaryTitle: { fontSize: 15, fontWeight: "700", color: Color.blackPearl },
    summaryRow: { flexDirection: "row", gap: 10 },
    summaryLabel: { width: 110, fontSize: 13, color: Color.mako },
    summaryValue: { flex: 1, fontSize: 13, color: Color.blackPearl, fontWeight: "600", lineHeight: 18 },
    concernsBox: { backgroundColor: "#fff8e1", borderRadius: 8, padding: 10, gap: 4, marginTop: 4 },
    concernsTitle: { fontSize: 13, fontWeight: "700", color: "#e65100" },
    concernText: { fontSize: 13, color: Color.blackPearl, lineHeight: 18 },
    suggestions: { gap: 8, alignSelf: "stretch", marginTop: 14 },
    suggestionsHint: { fontSize: 12, color: Color.mako, alignSelf: "flex-end" },
    // Like the user's own message bubble (userTextWrap), on the right.
    suggestionChip: {
        alignSelf: "flex-end",
        maxWidth: "88%",
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: Color.linkWater,
        borderRadius: 12,
        borderTopRightRadius: 2,
        paddingHorizontal: 14,
        paddingVertical: 9,
    },
    suggestionPressed: { opacity: 0.7 },
    suggestionText: { flexShrink: 1, fontSize: 14, color: Color.blackPearl, lineHeight: 19 },
    suggestionSend: { fontSize: 13, color: Color.endeavour },
    citation: { color: Color.endeavour, fontWeight: "700", textDecorationLine: "underline" },
    typingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    typingWrap: { gap: 6 },
    // Room under the footer line for the raised Home button of the bottom bar.
    inputArea: { backgroundColor: Color.white, borderTopWidth: 1, borderTopColor: Color.linkWater, paddingBottom: 30 },
    disclaimerFooter: { fontSize: 11, color: Color.mako, textAlign: "center", paddingHorizontal: 16 },

    headerActions: { flexDirection: "row", gap: 12 },
    toast: {
        position: "absolute",
        alignSelf: "center",
        maxWidth: "90%",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "rgba(7,30,39,0.88)",
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 8,
        zIndex: 50,
        elevation: 6,
    },
    toastText: { color: Color.white, fontSize: 12, flexShrink: 1 },
    toastClose: { marginLeft: 4, paddingHorizontal: 4 },
    toastCloseText: { color: Color.white, fontSize: 14, fontWeight: "700" },
    msgActions: { flexDirection: "row", gap: 14, marginTop: 8, flexWrap: "wrap" },
    msgActionText: { fontSize: 12, color: Color.endeavour, fontWeight: "600" },
    exportPreview: {
        maxHeight: 180,
        backgroundColor: Color.aliceBlue,
        borderRadius: 12,
        padding: 12,
    },
    exportPreviewText: { fontSize: 12, color: Color.blackPearl, lineHeight: 17 },

    // ── Upload menu ──────────────────────────────────────────────────
    menuOption: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: Color.aliceBlue,
    },
    menuOptionIcon: { fontSize: 22 },
    menuOptionText: { flex: 1, fontSize: 15, color: Color.blackPearl, fontWeight: "600" },

    // ── Disclaimer dialog ────────────────────────────────────────────
    centerOverlay: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.45)",
        padding: 24,
    },
    dialog: {
        backgroundColor: Color.white,
        borderRadius: 20,
        padding: 24,
        gap: 14,
        maxWidth: 420,
        width: "100%",
        alignItems: "center",
    },
    dialogIcon: { fontSize: 36 },
    dialogBody: { fontSize: 14, color: Color.blackPearl, lineHeight: 21, textAlign: "center" },
    dialogBtn: {
        alignSelf: "stretch",
        backgroundColor: Color.endeavour,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
    },
});
