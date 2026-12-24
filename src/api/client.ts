/**
 * src/api/client.ts
 *
 * Single source of truth for the backend base URL and typed fetch helpers.
 *
 * ─── Changing the URL ────────────────────────────────────────────────────────
 * • Android emulator  → http://10.0.2.2:3000
 * • Physical device   → http://<your-machine-LAN-IP>:3000   (run `ipconfig`)
 * • iOS simulator     → http://localhost:3000
 * • Production        → https://your-api.example.com
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type { LangCode } from "../translations";

// Where the backend lives:
// 1. EXPO_PUBLIC_API_URL, if set when the app is built/started.
// 2. On the web build served from DigitalOcean, the same domain the page is on
//    (App Platform routes /api/* to the backend service — see .do/app.yaml).
// 3. Otherwise the fallback below (used by Expo Go / local dev).
//    After moving to DigitalOcean, replace it with your DO app URL.
const FALLBACK_API_URL = "https://careconnect-il-app-id9mu.ondigitalocean.app";

function resolveApiBaseUrl(): string {
    const fromEnv = process.env.EXPO_PUBLIC_API_URL;
    if (fromEnv) return fromEnv.replace(/\/+$/, "");

    if (typeof window !== "undefined" && window.location?.hostname) {
        const { hostname, origin } = window.location;
        const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
        if (!isLocal) return origin;
    }

    return FALLBACK_API_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

// ── Session token ─────────────────────────────────────────────────────────────
// Set after sign-in (see AppContext); sent with every request.
let authToken: string | null = null;
export function setAuthToken(token: string | null) {
    authToken = token;
}

/** Error from the backend, with its machine-readable code when there is one. */
export class ApiError extends Error {
    status: number;
    code?: string;
    /** "wait": seconds until a new code can be asked for. */
    retryAfter?: number;
    /** More about what went wrong, when the server says (e.g. which map server failed). */
    detail?: string;
    constructor(message: string, status: number, code?: string, retryAfter?: number, detail?: string) {
        super(message);
        this.status = status;
        this.code = code;
        this.retryAfter = retryAfter;
        this.detail = detail;
    }
}

// ── Generic helper ────────────────────────────────────────────────────────────
async function apiFetch<T>(
    path: string,
    body?: object,
    method: "GET" | "POST" = body ? "POST" : "GET"
): Promise<T> {
    const headers: Record<string, string> = {};
    if (body) headers["Content-Type"] = "application/json";
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        throw new ApiError(data?.error ?? `HTTP ${res.status}`, res.status, data?.code, data?.retryAfter, data?.detail);
    }

    return data as T;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export type User = {
    id: string;
    phone: string | null;
    email: string | null;
    disclaimerVersion: number | null;
    /** The welcome guide was shown already (it opens only after the first sign-in). */
    guideSeen?: boolean;
    isDemo: boolean;
    /** First name as typed, and spelled in every app language's letters (e.g. hi: "रोहित"). */
    displayName: string | null;
    displayNames: Partial<Record<LangCode, string>> | null;
    /** Meeting other caregivers needs a checked work contract (backend/services/contractCheck.js). */
    communityAccess?: CommunityAccess;
};

export type CommunityAccess = {
    ok: boolean;
    reason: import("../contractCheckStrings").AccessReason | null;
    contractName?: string | null;    // nameMismatch: the name on the contract
};

export type Identifier = { phone: string } | { email: string };
export type SignInResponse = { token: string; user: User };

export const getAuthOptions = () =>
    apiFetch<{
        phone: boolean;
        email: boolean;
        demo: boolean;
        testCode: string | null;
        /** Where a real code is sent too (in test mode both work). Missing on older servers. */
        realCodes?: { phone: boolean; email: boolean };
    }>("/api/auth/options");

/** Sends a code. The demo number signs in at once and returns a token instead. */
export const requestCode = (id: Identifier) =>
    apiFetch<{ sent: true; retryAfter?: number } | SignInResponse>("/api/auth/request-code", id);

export const verifyCode = (id: Identifier, code: string) =>
    apiFetch<SignInResponse>("/api/auth/verify-code", { ...id, code });

export const getMe = () => apiFetch<{ user: User }>("/api/auth/me");
/** A saved contract that was never checked for the Community: check it now. */
export const checkSavedContract = () => apiFetch<{ checked: boolean; user: User }>("/api/community/check-contract", {});

export const updateMe = (changes: { disclaimerVersion?: number; displayName?: string; guideSeen?: true }) =>
    apiFetch<{ user: User }>("/api/auth/me", changes);

export const logout = () => apiFetch<{ success: true }>("/api/auth/logout", {});

// ── Profile: a second way to sign in, deleting the account ───────────────────
/** Sends a code to a phone / email to add to the account (code "alreadyUsed" if another account has it). */
export const requestLinkCode = (id: Identifier) => apiFetch<{ sent: true; retryAfter?: number }>("/api/auth/link/request-code", id);
export const verifyLinkCode = (id: Identifier, code: string) =>
    apiFetch<{ user: User }>("/api/auth/link/verify", { ...id, code });
/** Deletes the account and everything in it, for good. */
export const deleteAccount = () => apiFetch<{ success: true }>("/api/auth/delete-account", {});

// ── Translate ─────────────────────────────────────────────────────────────────
export type TranslationContext = "general" | "medical" | "transit" | "slang";

export type TranslateRequest = {
    text?: string;
    imageBase64?: string;
    /** MIME type of the image (e.g. "image/png"). Defaults to "image/jpeg" on the server. */
    imageMimeType?: string;
    /** Base64-encoded audio clip recorded by the user. */
    audioBase64?: string;
    /** MIME type of the audio (e.g. "audio/m4a"). Defaults to "audio/m4a" on the server. */
    audioMimeType?: string;
    targetLanguage: string;
    /** Optional hint; normally the server works out the kind of text itself. */
    context?: TranslationContext;
    /** App language code ("en", "tl"…): Hebrew pronunciation is written in its alphabet. */
    readerLanguage?: string;
    /** false = don't add to the user's history (e.g. voice input for the assistant). */
    save?: boolean;
};

export type TranslateResponse = {
    translatedText: string;
    detectedLanguage: string;
    sourceText: string;
    phonetic: string;
    note: string;
    category: TranslationContext;
    /** Other likely meanings when the text is ambiguous (e.g. "hola"). */
    alternatives?: { language: string; meaning: string }[];
    /** When the text looks like a scam (a fake fine, a request for an SMS code…): why, in the app language. */
    warning?: string;
    /** Set when the translation was saved to the signed-in user's history. */
    id?: string;
    createdAt?: string;
};

export type SavedTranslation = TranslateResponse & {
    id: string;
    createdAt: string;
    inputType: "text" | "image" | "audio";
    targetLanguage: string;
};

export function translateText(req: TranslateRequest): Promise<TranslateResponse> {
    return apiFetch<TranslateResponse>("/api/translate", req);
}

export const getTranslationHistory = () =>
    apiFetch<{ translations: SavedTranslation[] }>("/api/translate/history");

export const clearTranslationHistory = () =>
    apiFetch<{ success: true }>("/api/translate/clear-history", {});

// ── Legal: contract ───────────────────────────────────────────────────────────
export const SUMMARY_FIELDS = [
    "employer", "agency", "startDate", "salary", "workingHours", "restDay",
    "vacation", "sickLeave", "deductions", "noticePeriod",
] as const;
export type SummaryField = (typeof SUMMARY_FIELDS)[number];
export type ContractSummaryLang = Record<SummaryField, string | null> & { concerns: string[] };
/** One summary per app language, so switching language never needs the AI again. */
// English is always there; other languages may be missing in summaries made
// before that language was added (show English then).
export type ContractSummary = { en: ContractSummaryLang } & Partial<Record<"tl" | "ml" | "ru" | "hi" | "ta" | "es", ContractSummaryLang>>;

export type ContractInfo = {
    fileName: string | null;
    summary: ContractSummary | null;
    updatedAt: string;
};

export type UploadContractRequest = {
    contractText: string;
    /** Guests: send the existing token to replace that contract instead of creating a new one. */
    contractToken?: string;
};

export type UploadContractResponse = {
    success: boolean;
    /** Guests only: secret key to this contract. Keep it on the device (see contractToken.ts). */
    contractToken: string | null;
    characterCount: number;
    contract: ContractInfo;
    /** Signed in: the result of the check for the Community, and the updated user. */
    communityCheck?: { ok: boolean; reason: string | null; nameFilled: string | null } | null;
    user?: User;
};

export function uploadContract(req: UploadContractRequest): Promise<UploadContractResponse> {
    return apiFetch<UploadContractResponse>("/api/legal/upload-contract", req);
}

export type ContractFile = { base64: string; mimeType?: string; name?: string };

/** One PDF / Word file, or up to 5 photos. */
export function uploadContractFile(files: ContractFile[], contractToken?: string) {
    return apiFetch<UploadContractResponse>("/api/legal/upload-contract-file", { files, contractToken });
}

export const getContract = () => apiFetch<{ contract: ContractInfo | null }>("/api/legal/contract");

// ── Legal: ask ────────────────────────────────────────────────────────────────
export type LegalAskRequest = {
    question: string;
    language: string;
    contractToken?: string;
};

export type LegalSource = {
    /** Matches the [n] citations in the answer. */
    id: number;
    title: string;
    url: string;
};

export type LegalAskResponse = {
    answer: string;
    sources: LegalSource[];
    contractAvailable: boolean;
    language: string;
};

export function legalAsk(req: LegalAskRequest): Promise<LegalAskResponse> {
    return apiFetch<LegalAskResponse>("/api/legal/ask", req);
}

export type LegalMessage = {
    id: string;
    role: "user" | "assistant";
    text: string;
    sources?: LegalSource[];
    /** App language when it was written ("English", "Tagalog"…), null for old messages. */
    language: string | null;
    createdAt: string;
};

/** Translates earlier chat messages into the new app language (nothing is stored). */
export const translateMessages = (language: string, messages: { id: string; text: string }[]) =>
    apiFetch<{ translations: Record<string, string> }>("/api/legal/translate-messages", { language, messages });

/** waiting: the server is still answering a question (saved already, the answer not yet). */
export const getLegalHistory = () => apiFetch<{ messages: LegalMessage[]; waiting?: boolean }>("/api/legal/history");

export const clearLegalHistory = () => apiFetch<{ success: true }>("/api/legal/clear-history", {});

// ── Legal: delete contract ────────────────────────────────────────────────────
export type DeleteContractResponse = {
    success: boolean;
    deleted: boolean;
};

/** Signed in: deletes the user's contract. Guests: pass their contract token. */
export function deleteContract(contractToken?: string): Promise<DeleteContractResponse> {
    return apiFetch<DeleteContractResponse>("/api/legal/delete-contract", { contractToken });
}

// ── Exchange rates (remittance page) ─────────────────────────────────────────
export type Rates = {
    base: "USD";
    rates: Record<string, number>;   // 1 USD = rates[code] of that currency
    updatedAt: string;
    source: { name: string; url: string };
};
export const getRates = () => apiFetch<Rates>("/api/rates");

// ── Payslips ──────────────────────────────────────────────────────────────────
export type PayslipExplanation = {
    overview: string;
    items: { original: string; meaning: string; amount: string }[];
    checks: string[];
};
export type Payslip = { en: PayslipExplanation } & Partial<Record<"tl" | "ml" | "ru" | "hi" | "ta" | "es", PayslipExplanation>> & {
    id: string;
    fileName: string;
    period: string | null;       // "2026-08"
    employer: string | null;
    gross: number | null;
    net: number | null;
    hasFile: boolean;            // the original file is saved and can be downloaded
    kind?: "payslip" | "hoursSheet" | "other";   // missing on older uploads (= payslip)
    createdAt: string;
};
export const getPayslips = () => apiFetch<{ payslips: Payslip[] }>("/api/payslips");
export const uploadPayslip = (files: ContractFile[]) =>
    apiFetch<{ payslip: Payslip }>("/api/payslips/upload", { files });
export type PayslipFile = { name: string; mimeType: string; base64: string };
export const getPayslipFiles = (id: string) => apiFetch<{ files: PayslipFile[] }>(`/api/payslips/${id}/files`);
export const explainPayslipLine = (id: string, line: string, language: string) =>
    apiFetch<{ text: string }>("/api/payslips/explain-line", { id, line, language });
export const deletePayslip = (id: string) => apiFetch<{ success: true }>("/api/payslips/delete", { id });

// ── Community: caregivers in your city, contact requests ─────────────────────
/** listed false: not on the "Near you" list (left from when places didn't need it). */
export type CommunityProfile = { id: string; displayName: string; city: string; neighborhood: string; language: string; listed: boolean };
/** names: the name in every app language's letters (null for people who joined before names were spelled). */
export type CommunityPerson = CommunityProfile & {
    names: Partial<Record<LangCode, string>> | null;
    status: "none" | "sent" | "received" | "accepted" | "declined";
    requestId: string | null;    // the request between us, to accept / decline it right there
};
export type ContactRequest = {
    id: string;
    direction: "sent" | "received";
    status: "pending" | "accepted" | "declined";
    messageKey: string;
    placeId: string | null;      // for "visitTogether": the place, e.g. "nazareth"
    other: { displayName: string; names: Partial<Record<LangCode, string>> | null; city: string; neighborhood: string };
    myPhone: string | null;      // the number I shared (after acceptance)
    theirPhone: string | null;   // the number they shared with me
    createdAt: string;
};
export const getCommunityMe = () =>
    apiFetch<{ profile: CommunityProfile | null; requests: ContactRequest[] }>("/api/community/me");
export const saveCommunityProfile = (p: { displayName: string; city: string; neighborhood?: string; language?: string }) =>
    apiFetch<{ profile: CommunityProfile }>("/api/community/profile", p);
export const leaveCommunity = () => apiFetch<{ success: true }>("/api/community/leave", {});
export const getCommunityPeople = (city: string, neighborhood?: string) =>
    apiFetch<{ people: CommunityPerson[] }>(
        `/api/community/people?city=${encodeURIComponent(city)}&neighborhood=${encodeURIComponent(neighborhood || "")}`
    );
export const sendContactRequest = (to: string, messageKey: string, placeId?: string) =>
    apiFetch<{ success: true }>("/api/community/request", { to, messageKey, placeId });
/** A real place near the chosen area, from OpenStreetMap (backend/services/areaPlaces.js). */
export type AreaPlace = {
    id: string;
    name: string;
    localName: string | null;    // e.g. the Hebrew name, when the name shown is another
    kind: import("../communityStrings").PlaceKind;
    denomination: string | null;
    address: string | null;
    phone: string | null;
    website: string | null;
    openingHours: string | null;
    lat: number;
    lon: number;
    distance: number | null;
};
export const getAreaPlaces = (category: "clinics" | "taxis" | "atms" | "religious", city: string, neighborhood: string) =>
    apiFetch<{ area: string; places: AreaPlace[] }>(
        `/api/community/area-places?category=${category}&city=${encodeURIComponent(city)}&neighborhood=${encodeURIComponent(neighborhood)}`
    );
export const getPlaceSummary = () =>
    apiFetch<{ counts: Record<string, number>; mine: string[] }>("/api/community/places");
export const setPlaceInterest = (placeId: string, interested: boolean) =>
    apiFetch<{ success: true }>("/api/community/places/interest", { placeId, interested });
export const getPlacePeople = (placeId: string) =>
    apiFetch<{ people: CommunityPerson[] }>(`/api/community/places/people?placeId=${encodeURIComponent(placeId)}`);
export const respondContactRequest = (requestId: string, action: "accept" | "decline" | "block") =>
    apiFetch<{ success: true }>("/api/community/respond", { requestId, action });
export const shareContactPhone = (requestId: string, phone: string) =>
    apiFetch<{ success: true }>("/api/community/share-phone", { requestId, phone });

// ── Tasks and journal ─────────────────────────────────────────────────────────
// New users get a few examples the first time. An example has exampleKey instead
// of its text (T.task1…, T.journalEntry1…), so it shows in the current app language.
// The examples go away once the user has a task / an entry of their own.
export type Task = {
    id: string;
    label: string | null;        // null for an example task
    lang: LangCode | null;       // the app language when it was written (not always the text's)
    translations: Partial<Record<LangCode, string>>;   // see translateTasks
    exampleKey: string | null;
    time: string | null;         // "HH:MM" (24 hours) or null
    days: number[] | null;       // repeats on these days (0 = Sunday … 6); null = once
    lastDoneOn: string | null;   // repeating: the last day ("YYYY-MM-DD") it was ticked
    fromTaskId: string | null;   // a completed day of the repeating task with this id
    doneOn: string | null;       // …and that day
    doneAt: string | null;       // set = completed
    createdAt: string;
};
export type TaskInput = { label: string; time: string | null; days: number[] | null; lang: LangCode };
// Every change answers with the whole list.
export const getTasks = () => apiFetch<{ tasks: Task[] }>("/api/tasks");
export const addTask = (task: TaskInput) => apiFetch<{ tasks: Task[] }>("/api/tasks", task);
export const updateTask = (id: string, task: TaskInput) => apiFetch<{ tasks: Task[] }>("/api/tasks/update", { id, ...task });
/** date: the user's today ("YYYY-MM-DD"); a repeating task is ticked for that day. */
export const setTaskDone = (id: string, done: boolean, date: string) =>
    apiFetch<{ tasks: Task[] }>("/api/tasks/done", { id, done, date });
export const deleteTask = (id: string) => apiFetch<{ tasks: Task[] }>("/api/tasks/delete", { id });
/** Translates the user's tasks into `lang` (once each: the server keeps the translations). */
export const translateTasks = (lang: LangCode) => apiFetch<{ tasks: Task[] }>("/api/tasks/translate", { lang });

export type JournalBook = "burden" | "gratitude";
export type JournalEntry = {
    id: string;
    book: JournalBook;
    mood: string;
    text: string | null;         // null for an example entry; as the user wrote it
    exampleKey: string | null;
    translations: Partial<Record<LangCode, string>>;   // see translateJournal
    createdAt: string;
};
export const getJournal = () => apiFetch<{ entries: JournalEntry[] }>("/api/journal");
export const addJournalEntry = (book: JournalBook, mood: string | undefined, text: string) =>
    apiFetch<{ entry: JournalEntry }>("/api/journal", { book, mood, text });
/** Changes the text and mood; the entry keeps its book and date. */
export const updateJournalEntry = (id: string, mood: string | undefined, text: string) =>
    apiFetch<{ entry: JournalEntry }>("/api/journal/update", { id, mood, text });
/** Translates up to 30 of the newest entries that aren't in `lang` yet; the server keeps them. Ask again for more. */
export const translateJournal = (lang: LangCode) =>
    apiFetch<{ translations: Record<string, string> }>("/api/journal/translate", { lang });
export const deleteJournalEntry = (id: string) => apiFetch<{ success: true }>("/api/journal/delete", { id });

// ── Health goals (Tasks page) ─────────────────────────────────────────────────
// Days are the user's own days ("YYYY-MM-DD"). A 503 with code NOT_SET_UP means the
// server's database wasn't updated yet: the app then keeps the counts on the phone.
export type HealthCounts = { water: number; steps: number; exercise: number };
export const getHealthGoals = (from: string) =>
    apiFetch<{ goals: HealthCounts | null; days: Record<string, HealthCounts> }>(`/api/health-goals?from=${encodeURIComponent(from)}`);
export const saveHealthDay = (day: string, counts: HealthCounts) =>
    apiFetch<{ success: true }>("/api/health-goals/day", { day, ...counts });
export const saveHealthGoals = (goals: HealthCounts) => apiFetch<{ success: true }>("/api/health-goals/goals", goals);

// ── Usage (time in the app, pages viewed; see src/usage.ts) ───────────────────
export type UsageView = { viewId: string; sessionId: string; page: string; startedAt: string; seconds: number };
/** keepalive: the request is still sent when the page is being closed (web). */
export async function sendUsage(body: { views: UsageView[]; platform: string; lang: string }, keepalive = false) {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(`${API_BASE_URL}/api/usage`, { method: "POST", headers, body: JSON.stringify(body), keepalive });
    if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new ApiError(data?.error ?? `HTTP ${res.status}`, res.status, data?.code);
    }
}
