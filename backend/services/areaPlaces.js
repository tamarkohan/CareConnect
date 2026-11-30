/**
 * areaPlaces.js
 *
 * Lists of real places for the Community page – clinics, taxis, ATMs and banks,
 * churches / temples / mosques – in the city or neighborhood the user chose.
 * Source: OpenStreetMap (free, no key; © OpenStreetMap contributors, ODbL):
 *   1. Nominatim finds the area ("Ahuza, Haifa, Israel" → its middle and outline),
 *   2. Overpass lists the places of that kind there.
 * Answers are kept in this server's memory for a day, and Nominatim is asked at
 * most once a second (both services ask apps to go easy on them).
 *
 * Places of worship: those of the caregivers' own religions – churches, mosques,
 * Hindu, Buddhist and Sikh temples (synagogues would fill most of the list).
 *
 * Env (optional): NOMINATIM_URL, OVERPASS_URL – other servers (or test stand-ins).
 */

const NOMINATIM_URL = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const OVERPASS_URL = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
// The services want to know who is asking.
const USER_AGENT = "CareConnect/1.0 (app for caregivers in Israel; community place lists)";

const CATEGORIES = {
  clinics: [
    'nwr["amenity"~"^(hospital|clinic|doctors)$"]',
    'nwr["healthcare"~"^(hospital|clinic|doctor|centre)$"]',
  ],
  taxis: ['nwr["amenity"="taxi"]', 'nwr["office"="taxi"]', 'nwr["shop"="taxi"]'],
  atms: ['nwr["amenity"~"^(atm|bank)$"]'],
  religious: ['nwr["amenity"="place_of_worship"]["religion"~"^(christian|muslim|hindu|buddhist|sikh)$"]'],
};
const MAX_PLACES = 40;
const NEIGHBORHOOD_RADIUS_M = 1500;
const CITY_RADIUS_M = 6000;           // when the city's outline is very large
const DAY_MS = 24 * 60 * 60 * 1000;

const cache = new Map();              // `${category}|${city}|${neighborhood}` → { at, value }
const areaCache = new Map();          // query → { at, value }

// ── Nominatim: at most one request a second ──────────────────────────────
let lastNominatim = 0;
let nominatimQueue = Promise.resolve();
function nominatim(path) {
  const run = nominatimQueue.then(async () => {
    const wait = lastNominatim + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastNominatim = Date.now();
    const res = await fetch(`${NOMINATIM_URL}${path}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Nominatim answered ${res.status}`);
    return res.json();
  });
  nominatimQueue = run.catch(() => {});
  return run;
}

/** "Ahuza", "Haifa" → { lat, lon, box?: [south, west, north, east] } or null. */
async function findArea(city, neighborhood) {
  const q = `${neighborhood ? `${neighborhood}, ` : ""}${city}, Israel`;
  const known = areaCache.get(q);
  if (known && Date.now() - known.at < DAY_MS) return known.value;
  const results = await nominatim(`/search?format=jsonv2&limit=1&countrycodes=il&q=${encodeURIComponent(q)}`);
  const hit = Array.isArray(results) ? results[0] : null;
  let value = null;
  if (hit) {
    const [south, north, west, east] = (hit.boundingbox || []).map(Number);
    value = { lat: Number(hit.lat), lon: Number(hit.lon), box: [south, west, north, east].every(Number.isFinite) ? [south, west, north, east] : null };
  }
  areaCache.set(q, { at: Date.now(), value });
  return value;
}

/** Distance in metres. */
function metres(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371000 * 2 * Math.asin(Math.sqrt(h)));
}

function kindOf(tags) {
  const a = tags.amenity, h = tags.healthcare;
  if (a === "hospital" || h === "hospital") return "hospital";
  if (a === "doctors" || h === "doctor") return "doctors";
  if (a === "clinic" || h === "clinic" || h === "centre") return "clinic";
  if (a === "taxi" || tags.office === "taxi" || tags.shop === "taxi") return "taxi";
  if (a === "atm") return "atm";
  if (a === "bank") return "bank";
  if (a === "place_of_worship") {
    return { christian: "church", muslim: "mosque", hindu: "hindu", buddhist: "buddhist", sikh: "sikh" }[tags.religion] || "worship";
  }
  return "other";
}

function toPlace(el, center) {
  const tags = el.tags || {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  const kind = kindOf(tags);
  // ATMs often have no name, only the bank that runs them.
  const name = tags["name:en"] || tags.name || tags["name:he"] || (kind === "atm" ? tags.operator || tags.brand : null);
  if (!name || lat == null || lon == null) return null;
  const local = tags.name && tags.name !== name ? tags.name : null;     // e.g. the Hebrew name too
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  return {
    id: `${el.type}/${el.id}`,
    name,
    localName: local,
    kind,
    denomination: tags.denomination || null,
    address: [street, tags["addr:city"]].filter(Boolean).join(", ") || null,
    phone: tags.phone || tags["contact:phone"] || null,
    website: tags.website || tags["contact:website"] || null,
    openingHours: tags.opening_hours || null,
    lat,
    lon,
    distance: center ? metres(center, { lat, lon }) : null,
  };
}

/**
 * The places of a category in the area, nearest to its middle first.
 * @returns {Promise<{ area: string, places: Array<object> }>}
 */
async function listAreaPlaces(category, city, neighborhood = "") {
  if (!CATEGORIES[category]) throw Object.assign(new Error("Unknown category."), { expose: true, status: 400 });
  const key = `${category}|${city}|${neighborhood}`;
  const known = cache.get(key);
  if (known && Date.now() - known.at < DAY_MS) return known.value;

  let area = neighborhood ? await findArea(city, neighborhood) : null;
  const inNeighborhood = !!area;
  if (!area) area = await findArea(city, "");
  if (!area) {
    const value = { area: city, places: [] };
    cache.set(key, { at: Date.now(), value });
    return value;
  }

  // A neighborhood: a circle around its middle. A city: its outline box (a circle if it's huge).
  const box = area.box;
  const bigBox = !box || box[2] - box[0] > 0.4 || box[3] - box[1] > 0.4;
  const where = inNeighborhood || bigBox
    ? `(around:${inNeighborhood ? NEIGHBORHOOD_RADIUS_M : CITY_RADIUS_M},${area.lat},${area.lon})`
    : `(${box.join(",")})`;
  const query = `[out:json][timeout:25];\n(\n${CATEGORIES[category].map((q) => `  ${q}${where};`).join("\n")}\n);\nout center 120;`;

  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Overpass answered ${res.status}`);
  const data = await res.json();

  const seen = new Set();
  const places = (data.elements || [])
    .map((el) => toPlace(el, area))
    .filter((p) => p && !seen.has(p.id) && seen.add(p.id))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_PLACES);

  const value = { area: inNeighborhood ? `${neighborhood}, ${city}` : city, places };
  cache.set(key, { at: Date.now(), value });
  return value;
}

module.exports = { listAreaPlaces, CATEGORIES };
