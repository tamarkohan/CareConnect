/**
 * routes/usage.js   (needs a signed-in user; see services/usage.js)
 *
 * POST /api/usage   Body: { views: [{ viewId, sessionId, page, startedAt, seconds }], platform, lang }
 *                   → { saved: <number of views taken> }
 *   viewId / sessionId: ids the app makes (UUIDs). page: "Translator", "Info:scams"…
 *   startedAt: ISO time the page opened. seconds: time in use so far (only goes up).
 *   Views that can't be used are skipped. 503 NOT_SET_UP: db/schema.sql not run again yet.
 */

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../services/users");
const usage = require("../services/usage");

router.use(requireAuth);

router.post("/", async (req, res) => {
  try {
    res.json({ saved: await usage.saveViews(req.user.id, req.body || {}) });
  } catch (err) {
    if (err.expose) return res.status(err.status || 400).json({ error: err.message, code: err.code });
    console.error("[usage] Error:", err.message);
    res.status(500).json({ error: "Something went wrong." });
  }
});

module.exports = router;
