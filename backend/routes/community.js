/**
 * routes/community.js   (all routes need a signed-in user; see services/community.js)
 *
 * GET  /api/community/me                 → { profile | null, requests: [...] }
 *                                          profile.listed false: not on the "Near you" list
 * POST /api/community/profile            Body: { displayName, city, neighborhood?, language? } → { profile }
 * POST /api/community/leave              → { success: true }   (removes you from the list)
 * GET  /api/community/people?city=&neighborhood=  → { people: [{ id, displayName, names, city, neighborhood, language, status, requestId }] }
 * POST /api/community/request            Body: { to: <person id>, messageKey } → { success: true }
 * POST /api/community/respond            Body: { requestId, action: "accept" | "decline" | "block" } → { success: true }
 * POST /api/community/share-phone        Body: { requestId, phone } → { success: true }
 *
 * GET  /api/community/places             → { counts: { <place>: n others }, mine: [<place>] }
 * POST /api/community/places/interest    Body: { placeId, interested: boolean } → { success: true }   (needs the list)
 * GET  /api/community/places/people?placeId=  → { people: [...] }   (any city)
 * POST /api/community/request            also takes placeId with messageKey "visitTogether"
 *
 * GET  /api/community/area-places?category=clinics|taxis|atms|religious&city=&neighborhood=
 *                                        → { area, places: [{ id, name, localName, kind, address, phone, website, … }] }
 *                                          real places from OpenStreetMap (services/areaPlaces.js)
 */

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../services/users");
const community = require("../services/community");
const { listAreaPlaces, CATEGORIES: AREA_CATEGORIES } = require("../services/areaPlaces");

router.use(requireAuth);

// Express 4 doesn't forward rejected promises; this does, and shows safe errors.
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err.expose) return res.status(err.status || 400).json({ error: err.message, code: err.code });
    console.error("[community] Error:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};
// Joining the list, seeing and contacting people, "I want to go": only with a checked
// work contract whose name matches the profile (services/contractCheck.js).
const { communityAccess, checkSavedContract } = require("../services/contractCheck");
const users = require("../services/users");
function requireContract(req, res, next) {
  const access = communityAccess(req.user);
  if (access.ok) return next();
  res.status(403).json({
    error: "Add your work contract in the Assistant to meet other caregivers.",
    code: "contractNeeded",
    reason: access.reason,
  });
}

// POST /api/community/check-contract → { checked, user }
// The Community is locked as "no contract" although one may be saved (never checked):
// check it now, so the user doesn't have to upload it again.
router.post("/check-contract", handle(async (req, res) => {
  let checked = false;
  try {
    checked = await checkSavedContract(req.user.id);
  } catch (err) {
    console.error("[community] Couldn't check the saved contract (run db/schema.sql again?):", err.message);
  }
  res.json({ checked, user: users.publicUser(await users.userById(req.user.id)) });
}));

const validId = (id) => /^\d+$/.test(String(id || ""));
const validUuid = (id) => /^[0-9a-f-]{36}$/i.test(String(id || ""));

// Real places in the chosen area (OpenStreetMap), for the clinics / taxis / ATMs / religious lists.
router.get("/area-places", handle(async (req, res) => {
  const category = String(req.query.category || "");
  const city = String(req.query.city || "").trim().slice(0, 80);
  const neighborhood = String(req.query.neighborhood || "").trim().slice(0, 80);
  if (!AREA_CATEGORIES[category] || !city) {
    return res.status(400).json({ error: "category and city are required." });
  }
  try {
    res.json(await listAreaPlaces(category, city, neighborhood));
  } catch (err) {
    if (err.expose) throw err;
    console.error("[community/area-places] OpenStreetMap failed:", err.message);
    // detail: why (which server, what it answered), shown small in the app to help find the cause.
    res.status(502).json({ error: "Couldn't load the list of places.", code: "unavailable", detail: String(err.message).slice(0, 300) });
  }
}));

router.get("/me", handle(async (req, res) => {
  const [profile, requests] = await Promise.all([
    community.getProfile(req.user.id),
    community.listRequests(req.user.id),
  ]);
  res.json({ profile, requests });
}));

router.post("/profile", requireContract, handle(async (req, res) => {
  res.json({ profile: await community.saveProfile(req.user.id, req.body || {}) });
}));

router.post("/leave", handle(async (req, res) => {
  await community.leave(req.user.id);
  res.json({ success: true });
}));

router.get("/people", requireContract, handle(async (req, res) => {
  res.json({ people: await community.listPeople(req.user.id, req.query.city, req.query.neighborhood) });
}));

router.post("/request", requireContract, handle(async (req, res) => {
  const { to, messageKey, placeId } = req.body || {};
  if (!validUuid(to)) return res.status(400).json({ error: "Missing person." });
  await community.sendRequest(req.user.id, to, messageKey, placeId || null);
  res.json({ success: true });
}));

router.post("/respond", requireContract, handle(async (req, res) => {
  const { requestId, action } = req.body || {};
  if (!validId(requestId)) return res.status(400).json({ error: "Missing request." });
  await community.respond(req.user.id, String(requestId), action);
  res.json({ success: true });
}));

router.post("/share-phone", requireContract, handle(async (req, res) => {
  const { requestId, phone } = req.body || {};
  if (!validId(requestId)) return res.status(400).json({ error: "Missing request." });
  await community.sharePhone(req.user.id, String(requestId), phone);
  res.json({ success: true });
}));

router.get("/places", handle(async (req, res) => {
  res.json(await community.placeSummary(req.user.id));
}));

router.post("/places/interest", requireContract, handle(async (req, res) => {
  const { placeId, interested } = req.body || {};
  await community.setPlaceInterest(req.user.id, placeId, interested === true);
  res.json({ success: true });
}));

router.get("/places/people", requireContract, handle(async (req, res) => {
  res.json({ people: await community.placePeople(req.user.id, req.query.placeId) });
}));

module.exports = router;
