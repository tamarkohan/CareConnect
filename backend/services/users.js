/**
 * users.js
 *
 * Users, login sessions and the auth middleware.
 *
 * A user is identified by a phone number OR an email. Signing in with a code
 * creates a session token (random, 256-bit). The app keeps the token and sends
 * it as "Authorization: Bearer <token>"; the DB stores only its SHA-256.
 *
 * Environment variables:
 *   SESSION_TTL_DAYS  days a login stays valid without use (default 180)
 */

const db = require("./db");
const { sha256, randomToken } = require("./crypto");

const SESSION_TTL_DAYS = Number(process.env.SESSION_TTL_DAYS) || 180;
const DEMO_PHONE = "123";

// Country codes the app offers in its phone field (src/components/PhoneInput.tsx).
// A 0 typed right after one of them ("+63 0912…") isn't dialled from abroad: dropped.
const KNOWN_CODES = ["972", "63", "91", "94", "977", "373", "998", "380", "7"];

/** An Israeli number without its country code ("052…" or "52…") → "+97252…". */
function israeliPhone(rest) {
  const digits = rest.replace(/^0/, "");
  // Israeli numbers have 8–9 digits after the country code, the first one 2–9
  // (mobile 5x, landline 2/3/4/8/9, 7x).
  return /^[2-9]\d{7,8}$/.test(digits) ? { kind: "phone", value: `+972${digits}` } : null;
}

/**
 * Normalises what the user typed into the form we store.
 * Phone: with a country code ("+63 912…", "0063…") from any country; without one
 * it's an Israeli number, typed with or without the leading 0 (or as 972…).
 * @returns {{ kind: "phone"|"email", value: string } | null}
 */
function normaliseIdentifier({ phone, email }) {
  if (typeof email === "string" && email.trim()) {
    const e = email.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254 ? { kind: "email", value: e } : null;
  }
  if (typeof phone === "string" && phone.trim()) {
    // Only digits and the usual separators: "q111111111" is not a phone number.
    if (!/^[\d\s+().-]+$/.test(phone.trim())) return null;
    let digits = phone.replace(/[^\d+]/g, "");
    if (digits === DEMO_PHONE) return { kind: "phone", value: DEMO_PHONE };
    if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
    if (digits.startsWith("+")) {
      digits = `+${digits.slice(1).replace(/\+/g, "")}`;
      if (digits.startsWith("+972")) return israeliPhone(digits.slice(4));
      const code = KNOWN_CODES.find((c) => digits.startsWith(`+${c}`));
      if (code && digits[1 + code.length] === "0") digits = `+${code}${digits.slice(2 + code.length)}`;
      // International form: a country code and the number, 8–15 digits in all.
      return /^\+[1-9]\d{7,14}$/.test(digits) ? { kind: "phone", value: digits } : null;
    }
    if (digits.startsWith("972")) digits = digits.slice(3);
    return israeliPhone(digits);
  }
  return null;
}

const isDemoIdentifier = (id) => id.kind === "phone" && id.value === DEMO_PHONE;

function publicUser(row) {
  return {
    id: row.id,
    phone: row.phone,
    email: row.email,
    disclaimerVersion: row.disclaimer_version,
    guideSeen: !!row.guide_seen_at,
    isDemo: row.is_demo,
    // First name as typed, and spelled in every app language's letters (see names.js).
    displayName: row.display_name || null,
    displayNames: row.display_name_i18n || null,
    // Meeting other caregivers needs a checked work contract (see contractCheck.js).
    communityAccess: require("./contractCheck").communityAccess(row),
  };
}

/** Finds the user for this phone/email, creating them on first sign-in. */
async function findOrCreateUser(id) {
  const column = id.kind === "phone" ? "phone" : "email";
  const { rows } = await db.query(
    `INSERT INTO users (${column}, is_demo) VALUES ($1, $2)
     ON CONFLICT (${column}) DO UPDATE SET last_login_at = now()
     RETURNING *`,
    [id.value, isDemoIdentifier(id)]
  );
  return rows[0];
}

/** @returns {Promise<string>} a new session token for the user. */
async function createSession(userId) {
  const token = randomToken();
  await db.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), userId, SESSION_TTL_DAYS]
  );
  return token;
}

async function userById(id) {
  const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [id]);
  return rows[0] ?? null;
}

async function userForToken(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  // Sliding expiry: each use keeps the session alive.
  const { rows } = await db.query(
    `WITH s AS (
       UPDATE sessions SET expires_at = now() + make_interval(days => $2)
       WHERE token_hash = $1 AND expires_at > now()
       RETURNING user_id
     )
     SELECT u.* FROM users u JOIN s ON s.user_id = u.id`,
    [sha256(token), SESSION_TTL_DAYS]
  );
  return rows[0] ?? null;
}

async function deleteSession(token) {
  if (typeof token === "string") await db.query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
}

async function updateUser(userId, { disclaimerVersion, displayName, guideSeen }) {
  if (displayName !== undefined) {
    await require("./names").setDisplayName(userId, displayName);
    // A new name must still be the one on the user's checked contract.
    await require("./contractCheck").recheckName(userId);
  }
  // A query of its own: if db/schema.sql wasn't run yet, only this fails, not the other changes.
  if (guideSeen === true) {
    await db.query("UPDATE users SET guide_seen_at = COALESCE(guide_seen_at, now()) WHERE id = $1", [userId]);
  }
  const { rows } = await db.query(
    `UPDATE users SET disclaimer_version = COALESCE($2, disclaimer_version)
     WHERE id = $1 RETURNING *`,
    [userId, disclaimerVersion ?? null]
  );
  return rows[0];
}

/**
 * Adds (or changes) the user's phone or email, so they can sign in with either one.
 * @returns the updated user row, or null if that phone / email belongs to another account
 */
async function linkIdentifier(userId, id) {
  const column = id.kind === "phone" ? "phone" : "email";
  try {
    const { rows } = await db.query(`UPDATE users SET ${column} = $2 WHERE id = $1 RETURNING *`, [userId, id.value]);
    return rows[0];
  } catch (err) {
    if (err.code === "23505") return null;   // unique: another account has it
    throw err;
  }
}

/** The account that uses this phone / email, if any. */
async function findUserByIdentifier(id) {
  const column = id.kind === "phone" ? "phone" : "email";
  const { rows } = await db.query(`SELECT * FROM users WHERE ${column} = $1`, [id.value]);
  return rows[0] ?? null;
}

/**
 * Deletes the account for good. Everything that belongs to it (contract, chats,
 * translations, payslips, community, tasks, journal, sessions) goes with it:
 * every table references users ON DELETE CASCADE.
 */
async function deleteUser(userId) {
  await db.query("DELETE FROM users WHERE id = $1", [userId]);
}

async function purgeExpiredSessions() {
  const { rowCount } = await db.query("DELETE FROM sessions WHERE expires_at <= now()");
  return rowCount;
}

// ── Express middleware ───────────────────────────────────────────────────────

function bearer(req) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : null;
}

/** Sets req.user (DB row) when a valid session token is sent; never rejects. */
async function optionalAuth(req, _res, next) {
  try {
    const token = bearer(req);
    req.user = token ? await userForToken(token) : null;
    req.sessionToken = req.user ? token : null;
    next();
  } catch (err) {
    next(err);
  }
}

/** Like optionalAuth, but answers 401 when nobody is signed in. */
function requireAuth(req, res, next) {
  optionalAuth(req, res, (err) => {
    if (err) return next(err);
    if (!req.user) return res.status(401).json({ error: "Please sign in again." });
    next();
  });
}

module.exports = {
  normaliseIdentifier, isDemoIdentifier, publicUser,
  findOrCreateUser, createSession, userForToken, userById, deleteSession, updateUser,
  linkIdentifier, findUserByIdentifier, deleteUser,
  purgeExpiredSessions, optionalAuth, requireAuth, DEMO_PHONE,
};
