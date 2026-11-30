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
 * Shared cloud servers (like DigitalOcean's) are often turned away by the busiest
 * public servers ("too many requests"), so there are fallbacks: Photon (komoot)
 * finds the area when Nominatim refuses, and other public Overpass servers are
 * tried in turn – the one that answered last is tried first next time.
 *
 * Speed: a slow Overpass server isn't waited for – after a few seconds the next
 * one is asked too, and the first answer wins. Nominatim, once it refused, is
 * skipped for an hour. When a list is asked for, the other kinds of places of the
 * same area are fetched in the background, so switching category is instant.
 *
 * Places of worship: those of the caregivers' own religions – churches, mosques,
 * Hindu, Buddhist and Sikh temples (synagogues would fill most of the list).
 *
 * Env (optional): NOMINATIM_URL, PHOTON_URL, OVERPASS_URLS (comma-separated, in
 * order; OVERPASS_URL for just one) – other servers (or test stand-ins).
 */

const NOMINATIM_URL = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const PHOTON_URL = process.env.PHOTON_URL || "https://photon.komoot.io";
const OVERPASS_URLS = (
  process.env.OVERPASS_URLS ||
  process.env.OVERPASS_URL ||
  [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
  ].join(",")
).split(",").map((u) => u.trim()).filter(Boolean);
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
const inFlight = new Map();           // the same key → the request on its way
const fresh = (key) => Date.now() - (cache.get(key)?.at ?? 0) < DAY_MS;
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

const HOUR_MS = 60 * 60 * 1000;
let nominatimDownUntil = 0;

/** Photon (komoot): the same search, used when Nominatim refuses. */
async function photon(q) {
  const res = await fetch(
    `${PHOTON_URL}/api/?limit=1&lang=en&bbox=34.2,29.4,35.95,33.4&q=${encodeURIComponent(q)}`,   // bbox: Israel
    { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15000) }
  );
  if (!res.ok) throw new Error(`Photon answered ${res.status}`);
  const hit = (await res.json())?.features?.[0];
  if (!hit) return null;
  const [lon, lat] = hit.geometry?.coordinates || [];
  const [west, north, east, south] = (hit.properties?.extent || []).map(Number);   // Photon: [minLon, maxLat, maxLon, minLat]
  return { lat: Number(lat), lon: Number(lon), box: [south, west, north, east].every(Number.isFinite) ? [south, west, north, east] : null };
}

/** "Ahuza", "Haifa" → { lat, lon, box?: [south, west, north, east] } or null. */
async function findArea(city, neighborhood) {
  const q = `${neighborhood ? `${neighborhood}, ` : ""}${city}, Israel`;
  const known = areaCache.get(q);
  if (known && Date.now() - known.at < DAY_MS) return known.value;
  let value = null;
  try {
    // Refused a moment ago: don't wait for it again.
    if (Date.now() < nominatimDownUntil) throw new Error("Nominatim refused earlier");
    const results = await nominatim(`/search?format=jsonv2&limit=1&countrycodes=il&q=${encodeURIComponent(q)}`);
    const hit = Array.isArray(results) ? results[0] : null;
    if (hit) {
      const [south, north, west, east] = (hit.boundingbox || []).map(Number);
      value = { lat: Number(hit.lat), lon: Number(hit.lon), box: [south, west, north, east].every(Number.isFinite) ? [south, west, north, east] : null };
    }
  } catch (err) {
    if (!/refused earlier/.test(err.message)) nominatimDownUntil = Date.now() + HOUR_MS;
    console.warn(`[areaPlaces] ${err.message} – asking Photon instead`);
    value = await photon(q).catch((e) => {
      throw new Error(`${err.message}; ${e.message}`);
    });
  }
  areaCache.set(q, { at: Date.now(), value });
  return value;
}

/**
 * Asks the Overpass servers, starting with the one that answered last. A slow one
 * isn't waited for: every HEDGE_MS another one is asked too (and at once after a
 * failure); the first list that comes back wins and the others are cancelled.
 */
const HEDGE_MS = Number(process.env.OVERPASS_HEDGE_MS) || 4000;
const OVERPASS_TIMEOUT_MS = 25000;
let overpassFirst = 0;
function overpass(query) {
  return new Promise((resolve, reject) => {
    const problems = [];
    const controllers = [];
    let started = 0, running = 0, done = false;
    const finish = () => {
      done = true;
      clearInterval(hedge);
      controllers.forEach((c) => c.abort());
    };
    const askNext = () => {
      if (done || started >= OVERPASS_URLS.length) return;
      const n = (overpassFirst + started) % OVERPASS_URLS.length;
      const url = OVERPASS_URLS[n];
      const host = new URL(url).host;
      started++;
      running++;
      const ac = new AbortController();
      controllers.push(ac);
      const timer = setTimeout(() => ac.abort(), OVERPASS_TIMEOUT_MS);
      fetch(url, {
        method: "POST",
        headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({ data: query }),
        signal: ac.signal,
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`answered ${res.status}`);
          return res.json().catch(() => {
            throw new Error("answered something that isn't the list");
          });
        })
        .then((data) => {
          if (done) return;
          overpassFirst = n;
          finish();
          resolve(data);
        })
        .catch((err) => {
          if (done) return;
          const why = err.name === "AbortError" ? "didn't answer in time" : err.message;
          problems.push(`${host} ${why}`);
          console.warn(`[areaPlaces] Overpass ${host} ${why} – asking the next server`);
          askNext();
        })
        .finally(() => {
          clearTimeout(timer);
          running--;
          if (!done && running === 0 && started >= OVERPASS_URLS.length) {
            finish();
            reject(new Error(`no Overpass server answered (${problems.join("; ")})`));
          }
        });
    };
    const hedge = setInterval(askNext, HEDGE_MS);
    askNext();
  });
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
  // Already being fetched (e.g. in the background): wait for that instead of asking again.
  if (inFlight.has(key)) return inFlight.get(key);
  const run = fetchAreaPlaces(category, city, neighborhood, key).finally(() => inFlight.delete(key));
  inFlight.set(key, run);
  const value = await run;
  warmUp(category, city, neighborhood);
  return value;
}

/** The other kinds of places of the same area, one after the other, in the background. */
function warmUp(category, city, neighborhood) {
  const others = Object.keys(CATEGORIES).filter((c) => c !== category && !fresh(`${c}|${city}|${neighborhood}`));
  if (!others.length) return;
  (async () => {
    for (const c of others) {
      await listAreaPlacesQuietly(c, city, neighborhood);
    }
  })();
}
async function listAreaPlacesQuietly(category, city, neighborhood) {
  const key = `${category}|${city}|${neighborhood}`;
  if (fresh(key) || inFlight.has(key)) return;
  const run = fetchAreaPlaces(category, city, neighborhood, key).finally(() => inFlight.delete(key));
  inFlight.set(key, run);
  await run.catch(() => {});
}

async function fetchAreaPlaces(category, city, neighborhood, key) {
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

  const data = await overpass(query);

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
