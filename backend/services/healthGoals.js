/**
 * healthGoals.js
 *
 * The caregiver's daily health goals (Tasks page): glasses of water, steps and
 * minutes of exercise, kept with the account so they follow the user to any
 * phone or browser.
 *
 * - health_days: one row per user per day (the user's own day, sent by the app),
 *   the counts encrypted (health data). The last DAYS_KEPT days are kept.
 * - users.health_goals: the goals, only numbers ({ water: 8, steps: 6000,
 *   exercise: 30 }; 0 = off). null until the user (or the app) saves them.
 *
 * Until db/schema.sql has been run again, the table isn't there: every function
 * then throws a NOT_SET_UP error and the app keeps the counts on the phone.
 */

const db = require("./db");
const { encryptJson, decryptJson } = require("./crypto");

const KINDS = ["water", "steps", "exercise"];
const MAX = { water: 30, steps: 100_000, exercise: 600 };
const DAYS_KEPT = 90;
const context = (userId) => `health:${userId}`;

const userError = (message, code, status = 400) => Object.assign(new Error(message), { expose: true, status, code });

/** "YYYY-MM-DD" that is a real date, not far from today in any time zone. */
function isDay(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== v) return false;
  const days = (t - Date.now()) / 86_400_000;
  return days > -400 && days < 2;
}

/** { water, steps, exercise }: whole numbers from 0 to MAX. */
function cleanCounts(body, what) {
  const out = {};
  for (const k of KINDS) {
    const n = body?.[k];
    if (!Number.isInteger(n) || n < 0 || n > MAX[k]) throw userError(`${what}: ${k} must be a whole number from 0 to ${MAX[k]}.`);
    out[k] = n;
  }
  return out;
}

/** The table or column isn't there yet (db/schema.sql not run again). */
function notSetUp(err) {
  if (err?.code === "42P01" || err?.code === "42703") {
    console.error("[health] The health_days table isn't there yet: run db/schema.sql again in Supabase.");
    return userError("Health goals aren't saved on the server yet.", "NOT_SET_UP", 503);
  }
  return err;
}

/** The goals and the days from `from` on: { goals: {...} | null, days: { "YYYY-MM-DD": {...} } }. */
async function getHealth(userId, from) {
  if (!isDay(from)) throw userError("from must be a date like 2026-01-31.");
  try {
    const [{ rows: users }, { rows }] = await Promise.all([
      db.query("SELECT health_goals FROM users WHERE id = $1", [userId]),
      db.query(
        "SELECT to_char(day, 'YYYY-MM-DD') AS day, ciphertext, iv, auth_tag FROM health_days WHERE user_id = $1 AND day >= $2 ORDER BY day",
        [userId, from]
      ),
    ]);
    const days = {};
    for (const r of rows) {
      try {
        days[r.day] = cleanCounts(decryptJson(r, context(userId)), "saved day");
      } catch {
        // a row that can't be read is skipped
      }
    }
    let goals = null;
    try {
      if (users[0]?.health_goals) goals = cleanCounts(users[0].health_goals, "saved goals");
    } catch {
      // bad saved goals: the app uses its own
    }
    return { goals, days };
  } catch (err) {
    throw notSetUp(err);
  }
}

/** Saves one day's counts (replacing what was there) and forgets days older than DAYS_KEPT. */
async function saveDay(userId, day, body) {
  if (!isDay(day)) throw userError("day must be a date like 2026-01-31.");
  const counts = cleanCounts(body, "day");
  const { ciphertext, iv, authTag } = encryptJson(counts, context(userId));
  try {
    await db.query(
      `INSERT INTO health_days (user_id, day, ciphertext, iv, auth_tag) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, day) DO UPDATE
         SET ciphertext = EXCLUDED.ciphertext, iv = EXCLUDED.iv, auth_tag = EXCLUDED.auth_tag, updated_at = now()`,
      [userId, day, ciphertext, iv, authTag]
    );
    await db.query("DELETE FROM health_days WHERE user_id = $1 AND day < $2::date - $3::int", [userId, day, DAYS_KEPT]);
  } catch (err) {
    throw notSetUp(err);
  }
}

async function saveGoals(userId, body) {
  const goals = cleanCounts(body, "goals");
  try {
    await db.query("UPDATE users SET health_goals = $2 WHERE id = $1", [userId, JSON.stringify(goals)]);
  } catch (err) {
    throw notSetUp(err);
  }
}

/** Removes everything (the demo reset). */
async function clearHealth(userId) {
  await db.query("DELETE FROM health_days WHERE user_id = $1", [userId]);
  await db.query("UPDATE users SET health_goals = NULL WHERE id = $1", [userId]);
}

module.exports = { getHealth, saveDay, saveGoals, clearHealth };
