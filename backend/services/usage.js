/**
 * usage.js
 *
 * How much the app is used, measured by the app itself (src/usage.ts) instead of
 * asking users: one row per page view in usage_page_views, with the seconds it was
 * really in use. The app sends an open view again every minute with its new total,
 * so a view is saved once and then updated (view_id); the total only goes up.
 *
 * Only page names and times are stored, never what the user types or says. The KPIs
 * are SQL views (usage_daily, usage_sessions, usage_pages in db/schema.sql) and
 * `npm run usage:report`.
 *
 * Until db/schema.sql has been run again the table isn't there: saveViews() then
 * throws a NOT_SET_UP error (the app drops what it measured; nothing breaks).
 */

const db = require("./db");

const MAX_VIEWS = 50;                      // per call
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = /^[A-Za-z]{1,30}(:[a-z0-9-]{1,40})?$/;   // "Translator", "Info:scams"
const PLATFORMS = new Set(["web", "ios", "android"]);
const LANGS = new Set(["en", "tl", "ml", "ru", "hi", "ta", "es"]);
const MAX_AGE_MS = 7 * 86_400_000;         // a view older than a week isn't taken
const CLOCK_SLACK_MS = 10 * 60_000;        // phones whose clock is a little off

const userError = (message, code, status = 400) => Object.assign(new Error(message), { expose: true, status, code });

/** A view as the app sent it, checked; null if it can't be used. */
function cleanView(v, now) {
  if (!v || typeof v !== "object") return null;
  const { viewId, sessionId, page, startedAt, seconds } = v;
  if (!UUID.test(String(viewId)) || !UUID.test(String(sessionId))) return null;
  if (typeof page !== "string" || !PAGE.test(page)) return null;
  const start = Date.parse(startedAt);
  if (Number.isNaN(start) || start < now - MAX_AGE_MS || start > now + CLOCK_SLACK_MS) return null;
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  // Never more time in use than has passed since the view opened.
  const most = Math.max(0, Math.round((now + CLOCK_SLACK_MS - start) / 1000));
  return {
    viewId: String(viewId).toLowerCase(),
    sessionId: String(sessionId).toLowerCase(),
    page,
    startedAt: new Date(start).toISOString(),
    seconds: Math.min(Math.round(seconds), most, 86_400),
  };
}

/** Saves (or updates) the views; returns how many were taken. */
async function saveViews(userId, { views, platform, lang } = {}) {
  if (!Array.isArray(views)) throw userError("views must be a list.");
  if (views.length > MAX_VIEWS) throw userError(`Up to ${MAX_VIEWS} views at a time.`);
  const now = Date.now();
  // The same view twice in one call: the last one counts.
  const byId = new Map();
  for (const v of views) {
    const c = cleanView(v, now);
    if (c) byId.set(c.viewId, c);
  }
  const rows = [...byId.values()];
  if (!rows.length) return 0;
  try {
    await db.query(
      `INSERT INTO usage_page_views (user_id, view_id, session_id, page, started_at, active_seconds, platform, app_lang)
       SELECT $1, x.view_id, x.session_id, x.page, x.started_at, x.seconds, $7, $8
       FROM unnest($2::uuid[], $3::uuid[], $4::text[], $5::timestamptz[], $6::int[])
            AS x(view_id, session_id, page, started_at, seconds)
       ON CONFLICT (user_id, view_id) DO UPDATE
         SET active_seconds = GREATEST(usage_page_views.active_seconds, EXCLUDED.active_seconds)`,
      [
        userId,
        rows.map((r) => r.viewId),
        rows.map((r) => r.sessionId),
        rows.map((r) => r.page),
        rows.map((r) => r.startedAt),
        rows.map((r) => r.seconds),
        PLATFORMS.has(platform) ? platform : null,
        LANGS.has(lang) ? lang : null,
      ]
    );
  } catch (err) {
    if (err?.code === "42P01") {
      console.error("[usage] The usage_page_views table isn't there yet: run db/schema.sql again in Supabase.");
      throw userError("Usage isn't saved on the server yet.", "NOT_SET_UP", 503);
    }
    throw err;
  }
  return rows.length;
}

module.exports = { saveViews };
