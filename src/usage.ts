// ── usage.ts ─────────────────────────────────────────────────────────
// Measures how much the app is used, instead of asking users: which pages are
// opened and how long each is really in use. Sent to the server (POST /api/usage,
// table usage_page_views); the KPIs are worked out there (db/schema.sql: usage_daily,
// usage_sessions, usage_pages; `npm run usage:report`).
//
// - "In use" = the app is on the screen (not in the background / another tab / the
//   phone locked) and was touched, scrolled or typed in during the last 5 minutes,
//   so a screen left on doesn't count as hours of use.
// - A page view: each time a page opens (App.tsx tells us: trackPage). An open view is
//   sent again every minute with its new total, so at most a minute is lost if the
//   app is closed suddenly; the rest is sent when the app goes to the background.
// - A session: starts when the app opens, or after 30 minutes away from it.
// - Only page names and times: nothing the user types or says.
import { AppState, Platform } from "react-native";
import { ApiError, sendUsage, UsageView } from "./api/client";

const IDLE_AFTER = 5 * 60_000;           // no touch / key / scroll for this long: not in use
const NEW_SESSION_AFTER = 30 * 60_000;   // away this long: the next use is a new session
const TICK = 5_000;                      // how often the time in use is added up
const SEND_EVERY = 60_000;
const MAX_WAITING = 200;                 // views kept while they can't be sent

type View = UsageView & { sentSeconds: number | null };   // null = never sent

let running = false;
let lang = "en";
let sessionId = "";
let current: View | null = null;
let waiting: View[] = [];                // closed views not sent yet
let lastTick = 0;
let lastInput = 0;
let lastInUse = 0;                       // last moment the app was in use
let ticker: ReturnType<typeof setInterval> | null = null;
let sender: ReturnType<typeof setInterval> | null = null;
let sending = false;
let sendAgain: false | "normal" | "keepalive" = false;   // asked to send while a send was going on
let unsubscribe: (() => void)[] = [];
let lastPage: string | null = null;      // the page on the screen, also before measuring starts

function uuid(): string {
    const c: any = (globalThis as any).crypto;
    if (c?.randomUUID) return c.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
        const r = (Math.random() * 16) | 0;
        return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
}

const onScreen = () => AppState.currentState === "active";
const inUse = (now: number) => onScreen() && now - lastInput < IDLE_AFTER;

function openView(page: string, now: number) {
    current = { viewId: uuid(), sessionId, page, startedAt: new Date(now).toISOString(), seconds: 0, sentSeconds: null };
}

function closeView() {
    if (!current) return;
    waiting.push(current);
    if (waiting.length > MAX_WAITING) waiting = waiting.slice(-MAX_WAITING);
    current = null;
}

/** Adds the time since the last tick, if the app was in use. */
function tick() {
    const now = Date.now();
    // A long gap means the phone stopped the app for a while: that time doesn't count.
    const gap = Math.min(now - lastTick, TICK * 2);
    lastTick = now;
    if (current && inUse(now)) {
        current.seconds += gap / 1000;
        lastInUse = now;
    }
}

/** The user is back (touched, typed, or the app came to the screen). */
function wake() {
    if (!running) return;
    const now = Date.now();
    tick();
    // Back after a long time away: a new session, and the page on the screen counts again.
    if (now - lastInUse > NEW_SESSION_AFTER) {
        sessionId = uuid();
        if (current) {
            const page = current.page;
            closeView();
            openView(page, now);
        }
    }
    lastInput = now;
    lastInUse = now;
}

/** Sends the closed views and the open one's new total. */
async function send(keepalive = false) {
    if (sending) {
        // Sent as soon as this one is done (e.g. the app went to the background meanwhile).
        sendAgain = keepalive ? "keepalive" : sendAgain || "normal";
        return;
    }
    tick();
    const open = current && current.sentSeconds !== Math.round(current.seconds) ? current : null;
    const batch = [...waiting.slice(0, open ? 49 : 50), ...(open ? [open] : [])];
    if (!batch.length) return;
    sending = true;
    const sentAt = new Map(batch.map((v) => [v, Math.round(v.seconds)]));
    try {
        await sendUsage(
            {
                views: batch.map(({ viewId, sessionId: s, page, startedAt }, i) => ({ viewId, sessionId: s, page, startedAt, seconds: sentAt.get(batch[i])! })),
                platform: Platform.OS,
                lang,
            },
            keepalive
        );
        for (const v of batch) v.sentSeconds = sentAt.get(v)!;
        waiting = waiting.filter((v) => !sentAt.has(v));
    } catch (err) {
        // Signed out, or the server's database isn't ready: drop them. Offline: try again later.
        if (err instanceof ApiError && (err.status === 401 || err.status === 503 || err.status === 400)) {
            waiting = waiting.filter((v) => !sentAt.has(v));
            if (open) open.sentSeconds = Math.round(open.seconds);
        }
    } finally {
        sending = false;
        if (sendAgain) {
            const k = sendAgain === "keepalive";
            sendAgain = false;
            send(k);
        }
    }
}

/** Starts measuring (after sign-in). */
export function startUsage(appLang: string) {
    lang = appLang;
    if (running) return;
    running = true;
    const now = Date.now();
    sessionId = uuid();
    lastTick = lastInput = lastInUse = now;
    // The first page can open just before this (React runs the navigation's effects first).
    if (lastPage) openView(lastPage, now);
    ticker = setInterval(tick, TICK);
    sender = setInterval(() => send(), SEND_EVERY);
    const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") {
            lastTick = Date.now();   // the time it was away isn't added
            wake();
        } else {
            tick();
            send(true);
        }
    });
    unsubscribe.push(() => sub.remove());
    if (Platform.OS === "web" && typeof document !== "undefined") {
        const events = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];
        for (const e of events) document.addEventListener(e, noteInput, { capture: true, passive: true });
        const leave = () => {
            tick();
            send(true);
        };
        window.addEventListener("pagehide", leave);
        unsubscribe.push(() => {
            for (const e of events) document.removeEventListener(e, noteInput, { capture: true } as any);
            window.removeEventListener("pagehide", leave);
        });
    }
}

/** Stops measuring (sign-out): what was measured is sent first. */
export function stopUsage() {
    if (!running) return;
    tick();
    closeView();
    send(true);
    running = false;
    lastPage = null;
    if (ticker) clearInterval(ticker);
    if (sender) clearInterval(sender);
    ticker = sender = null;
    for (const u of unsubscribe) u();
    unsubscribe = [];
}

export function setUsageLang(appLang: string) {
    lang = appLang;
}

/** A page opened ("Translator", "Info:scams"…). The same page again is ignored. */
export function trackPage(page: string) {
    lastPage = page;
    if (!running || current?.page === page) return;
    tick();
    closeView();
    openView(page, Date.now());
}

/** A touch, key or scroll: the app is in use. */
export function noteInput() {
    if (!running) return;
    const now = Date.now();
    if (now - lastInput < 1000) return;   // a scroll sends many events
    wake();
}
