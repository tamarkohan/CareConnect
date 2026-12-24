/**
 * routes/healthGoals.js   (all routes need a signed-in user; see services/healthGoals.js)
 *
 * The daily health goals on the Tasks page: water (glasses), steps, exercise (minutes).
 * Days are the user's own days ("YYYY-MM-DD"), sent by the app.
 *
 * GET  /api/health-goals?from=YYYY-MM-DD
 *        → { goals: { water, steps, exercise } | null, days: { "YYYY-MM-DD": { water, steps, exercise } } }
 *          goals is null until saved once (the app then uses its defaults).
 * POST /api/health-goals/day     Body: { day, water, steps, exercise } → { success: true }
 * POST /api/health-goals/goals   Body: { water, steps, exercise } (0 = off) → { success: true }
 *
 * 503 with code NOT_SET_UP: db/schema.sql wasn't run again yet (the app keeps the counts on the phone).
 */

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../services/users");
const health = require("../services/healthGoals");

router.use(requireAuth);

// Express 4 doesn't forward rejected promises; this does, and shows safe errors.
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err.expose) return res.status(err.status || 400).json({ error: err.message, code: err.code });
    console.error("[health] Error:", err.cause?.message || err.message);
    res.status(err.status === 503 ? 503 : 500).json({ error: "Something went wrong. Please try again." });
  }
};

router.get("/", handle(async (req, res) => {
  res.json(await health.getHealth(req.user.id, req.query.from));
}));

router.post("/day", handle(async (req, res) => {
  const { day, ...counts } = req.body || {};
  await health.saveDay(req.user.id, day, counts);
  res.json({ success: true });
}));

router.post("/goals", handle(async (req, res) => {
  await health.saveGoals(req.user.id, req.body || {});
  res.json({ success: true });
}));

module.exports = router;
