/**
 * routes/translate.js
 *
 * POST /api/translate
 *
 * Body (JSON):
 *   {
 *     text?:         string   – plain text to translate
 *     imageBase64?:  string   – base64-encoded image; Gemini Vision extracts
 *                               the text from it first, then translates
 *     imageMimeType?: string  – e.g. "image/jpeg" (default) or "image/png"
 *     audioBase64?:  string   – base64-encoded audio; Gemini transcribes
 *                               then translates the spoken content
 *     audioMimeType?: string  – MIME type of the audio (e.g. "audio/m4a")
 *     targetLanguage: string  – "Hebrew", "English", "Tagalog", "Malayalam", "Russian", "Hindi", "Tamil", "Spanish"
 *     context?:      string   – optional hint: "medical", "transit", "slang"; by
 *                               default the model decides (and returns `category`)
 *     readerLanguage?: string – the app language of the user (e.g. "Tagalog"),
 *                               used to write Hebrew pronunciation in their alphabet
 *     save?:         boolean  – false to not add it to the history (default true)
 *   }
 *
 * Response:
 *   { translatedText, detectedLanguage, sourceText, phonetic, note, category,
 *     alternatives: [{ language, meaning }], id? }
 *   `alternatives` lists other likely readings when the text is ambiguous
 *   (e.g. "hola" = Spanish "hello", or Hebrew חולה "sick" written in Latin letters).
 *   Signed-in users' translations are saved (encrypted) and `id` is returned.
 *
 * GET /api/translate/history   (signed in) → { translations: [...] }
 *   The user's last 10 translations.
 * POST /api/translate/clear-history (signed in) → { success: true }
 */

const express = require("express");
const router = express.Router();
const { generate } = require("../services/geminiService");
const { glossaryFor } = require("../services/glossary");
const { styleGuide } = require("../services/translationStyle");
const { parseJsonReply } = require("../services/jsonReply");
const translations = require("../services/translationHistory");
const { optionalAuth, requireAuth } = require("../services/users");

router.use(optionalAuth);

const LANGUAGES = ["Hebrew", "English", "Tagalog", "Malayalam", "Russian", "Hindi", "Tamil", "Spanish"];

// Speed (backend/USERS_SETUP.md, "How fast the AI answers"):
// - a model that takes longer than this is given up and the next one asked;
// - TRANSLATE_THINKING_LEVEL=minimal makes translations faster, a little less careful
//   (e.g. with double meanings); unset, the translator thinks like the other bots ("low").
const TEXT_TIMEOUT_MS = Number(process.env.TRANSLATE_TIMEOUT_MS) || 20_000;
const MEDIA_TIMEOUT_MS = Number(process.env.TRANSLATE_MEDIA_TIMEOUT_MS) || 30_000; // voice and photos
const THINKING = process.env.TRANSLATE_THINKING_LEVEL || undefined;
// TRANSLATE_MODEL: a faster model for the translator only (e.g. a "flash-lite" one); the other
// bots keep GEMINI_MODEL. Unset: the same model as the other bots.
const MODEL = process.env.TRANSLATE_MODEL || undefined;
const MAX_TEXT_CHARS = 5_000;

// ── System prompt ─────────────────────────────────────────────────────────────
const TRANSLATOR_SYSTEM_PROMPT = `You are a professional translator for foreign live-in caregivers in Israel,
with deep expertise in Hebrew, English, Tagalog, Malayalam, Russian, Hindi, Tamil and Spanish.
The users care for elderly people. They read Israeli medical letters, pill boxes, messages from the family,
bus signs and official letters, and they need to be understood by Israelis.

Translations must be:
- Accurate and natural, in simple everyday language (not formal or literary, not word-for-word).
- Faithful with numbers: keep every dosage, time, date, amount, phone number and unit exactly.
  Never round, simplify or drop a medical instruction.
- Culturally aware of Israel (health funds, National Insurance, Shabbat, Israeli slang).

Names and places:
- Never translate names of people, streets, cities, brands or medicines: write them in the target
  language's alphabet (e.g. בני ברק → Bnei Brak / ബ്നെയ് ബ്രാക്ക് / Бней-Брак).
- The first time an Israeli institution or brand appears, add what it is in brackets,
  e.g. "Acamol (paracetamol)", "Maccabi (health fund)".
- Use the <glossary> when given: it is the correct meaning of those terms.

Kind of text: decide it yourself and follow the matching rules.
- medical (prescription, medicine box, doctor's letter, care instructions): keep dosages, frequencies and units exact,
  explain medical abbreviations, and mention in the note if something looks like a warning.
- transit (buses, trains, stations, directions): keep line numbers, station and street names exactly, as on Israeli signs.
- slang: ONLY when the text contains slang words or idioms whose literal meaning is different (e.g. סבבה, יאללה,
  תכלס, בקטנה, סחוט, חבל על הזמן). Translate the meaning, not the words; give the literal meaning in the note.
- general: everything else, including ordinary everyday sentences from the family (visits, letters, meals, thanks)
  that contain no slang words. Being spoken or friendly does NOT make a text slang.

Double meanings: check EVERY input for these cases, and when one applies set "ambiguous" to true, translate the
most likely meaning for a caregiver in Israel, and list the other real readings of the SAME text in "alternatives":
1. Latin letters that could also be Hebrew written as it sounds. Caregivers often type Hebrew they heard in Latin
   letters, so always ask yourself: "read aloud, is this a Hebrew word?" If it is, and it is also a word in another
   language, give both readings (one as the translation, the other in "alternatives", with its Hebrew spelling).
2. Hebrew written without vowels that can be read as different words (e.g. ספר = book / barber / he told).
3. A word or phrase with several common meanings where the text gives no context (slang vs. literal, a name vs. a word).
4. A very short text whose language is unclear.
For each alternative give its language and its meaning in the target language; for a Hebrew reading also add the
Hebrew word in brackets, e.g. "cup (כוס)" — readings in other languages get no brackets. Max 3. If none of the cases
applies, "ambiguous" is false and "alternatives" is []. Only list readings of the text you were given — never examples
or unrelated words. A literal, word-by-word meaning of the same words is NOT another reading (בית כנסת is only
"synagogue", not also "house of gathering").

Scripts: Malayalam in Malayalam script, Russian in Cyrillic, Hindi in Devanagari, Tamil in Tamil script,
Hebrew in Hebrew letters, Tagalog, English and Spanish in Latin letters. A translation into another language never contains
Hebrew letters: translate every Hebrew word, or write it as it sounds in that language's alphabet.

Scams: scammers often target foreign caregivers, who use you to read messages they can't understand. If the text
looks like a scam or phishing, set "warning" (otherwise ""). Signs: it asks for a code sent by SMS, a password or card
details; asks to pay a fine, fee, customs or delivery charge, often through a link; frightens the reader into hurrying
(visa cancelled, account blocked, arrest, last chance); promises a job, visa, prize, loan or investment for a payment;
asks to send money or gift cards, or to "borrow" their bank account, card or SIM; or "a relative or friend with a new
number" asks for money. Ordinary messages from the family, medical letters and normal notices are NOT scams.

Respond ONLY with valid JSON in this exact shape (no extra text, no markdown fences):
{"translatedText":"<translation>",
 "detectedLanguage":"<language of the original, in English>",
 "sourceText":"<the original text you translated (what you read in the image or heard), max 500 characters>",
 "phonetic":"<see below, or empty>",
 "note":"<one short sentence in the reader's language about anything important: an Israeli brand, an idiom's literal meaning, a medical warning, or empty>",
 "category":"<medical | transit | slang | general>",
 "ambiguous":<true when one of the double-meaning cases applies>,
 "alternatives":[{"language":"<language of that reading, in English>","meaning":"<that meaning, in the target language>"}],
 "warning":"<only for a likely scam: one or two short sentences in the reader's language – what looks suspicious, and not to click, pay or share codes before checking; else empty>"}

phonetic: the Hebrew text written as it sounds, in the reader's alphabet, so they can read it aloud.
If the original is Hebrew, spell the original; if the translation is Hebrew, spell the translation; otherwise "".
Spell EVERY word in the reader's alphabet, to the end: never copy Hebrew letters into it, not even one word.`;

// Optional hint from the app; normally the model decides the kind of text itself.
const CONTEXT_HINTS = {
  general: "",
  medical: "The user says this is a MEDICAL text.",
  transit: "The user says this is about TRANSPORT.",
  slang: "The user says this is spoken language / slang.",
};

const READER_LANGS = { en: "English", tl: "Tagalog", ml: "Malayalam", ru: "Russian", hi: "Hindi", ta: "Tamil", es: "Spanish" };
// The alphabet "phonetic" (how to read the Hebrew aloud) is written in, per reader language.
const READER_SCRIPTS = {
  Malayalam: "Malayalam script", Russian: "Cyrillic", Hindi: "Devanagari", Tamil: "Tamil script",
  // Latin letters as a Spanish speaker reads them: ח / כ as j ("ajarei ha'ojel").
  Spanish: "Latin letters spelled the Spanish way (j for ח and כ, as in \"ajarei ha'ojel\")",
};

/**
 * Short inputs are where double meanings happen, and the general rule in the
 * system prompt is easy for the model to skip — so say it on that request.
 */
function ambiguityHint(text) {
  const t = String(text || "").trim();
  const words = t.split(/\s+/).filter(Boolean);
  if (!t || words.length > 3) return "";
  if (/^[A-Za-z' -]+$/.test(t)) {
    return `This is a short text in Latin letters. Caregivers often write Hebrew words the way they sound, so first ` +
      `work out which Hebrew word(s) "${t}" sounds like when read aloud (a Latin "h", "j", "ch" or "kh" is often Hebrew ח/כ, ` +
      `and a final "a" is often the Hebrew ending ה, e.g. a feminine or adjective form — consider those forms first). ` +
      `If "${t}" is ALSO a word in another language (e.g. Spanish, English, Tagalog), set "ambiguous" to true, translate ` +
      `the most likely reading, and put the other reading in "alternatives" — the Hebrew one with its Hebrew spelling. ` +
      `An alternative must have a different meaning from the translation; never repeat the translation there.`;
  }
  if (/^[\u0590-\u05FF"'׳״ -]+$/.test(t)) {
    return `This is a short Hebrew text without vowels. If it can be read as different words with different meanings, ` +
      `set "ambiguous" to true and list the other readings in "alternatives" (never repeat the translation there).`;
  }
  return "";
}

function buildInstructions({ targetLanguage, context, readerLanguage, glossary, text }) {
  const reader = LANGUAGES.includes(readerLanguage) && readerLanguage !== "Hebrew" ? readerLanguage : "English";
  return [
    `Translate into ${targetLanguage}.`,
    ambiguityHint(text),
    `The reader's language is ${reader}: write "phonetic" in ${READER_SCRIPTS[reader] || "Latin letters"} (every word, no Hebrew letters), and "note" and "warning" in ${reader}.`,
    CONTEXT_HINTS[context] || "",
    // The translation and the note are both read by the caregiver, so the style
    // applies to the target language and to the reader's language.
    ...[...new Set([targetLanguage, reader])].map(styleGuide),
    glossary ? `<glossary>\n${glossary}\n</glossary>` : "",
  ].filter(Boolean).join("\n");
}

// ── Route ─────────────────────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const {
      text,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
      targetLanguage,
      context = "general",
      readerLanguage,
      save = true,
    } = req.body;

    // ── Validation ────────────────────────────────────────────────────────────
    if (!targetLanguage || typeof targetLanguage !== "string") {
      return res
        .status(400)
        .json({ error: "targetLanguage is required." });
    }

    if (!text && !imageBase64 && !audioBase64) {
      return res
        .status(400)
        .json({ error: "Provide either text, imageBase64, or audioBase64." });
    }
    if (text && String(text).length > MAX_TEXT_CHARS) {
      return res.status(400).json({ error: "The text is too long." });
    }

    const reader = READER_LANGS[readerLanguage] || readerLanguage;
    const instructions = buildInstructions({
      targetLanguage,
      context,
      readerLanguage: reader,
      glossary: glossaryFor(imageBase64 || audioBase64 ? null : String(text)),
      text: imageBase64 || audioBase64 ? "" : text,
    });

    let contents;
    let inputType = "text";

    if (imageBase64) {
      // ── Vision path: extract text from image then translate ──────────────────
      inputType = "image";
      contents = [
        `First, extract ALL readable text from this image (it may be a Hebrew medical letter, a pill box or a form).
Then translate that extracted text.\n${instructions}`,
        {
          inlineData: {
            data: stripDataUrl(imageBase64),
            mimeType: imageMimeType || "image/jpeg",
          },
        },
      ];
    } else if (audioBase64) {
      // ── Audio / voice path: transcribe speech then translate ─────────────────
      inputType = "audio";
      contents = [
        `Listen to this audio recording. Transcribe all spoken words, then translate that transcription.\n${instructions}`,
        {
          inlineData: {
            data: stripDataUrl(audioBase64),
            mimeType: normaliseAudioMime(audioMimeType),
          },
        },
      ];
    } else {
      // ── Plain-text path ──────────────────────────────────────────────────────
      contents = `${instructions}\n\nText to translate:\n${text}`;
    }

    // Gemini sometimes adds junk around its JSON; parseJsonReply handles that.
    // If there's still no usable answer, ask once more rather than showing raw text.
    let parsed = null;
    let usedModel = null;
    const started = Date.now();
    const timeoutMs = inputType === "text" ? TEXT_TIMEOUT_MS : MEDIA_TIMEOUT_MS;
    for (let attempt = 0; attempt < 2 && !parsed?.translatedText; attempt++) {
      const { text: raw, model } = await generate({ system: TRANSLATOR_SYSTEM_PROMPT, contents, json: true, timeoutMs, thinkingLevel: THINKING, model: MODEL });
      usedModel = model;
      parsed = parseJsonReply(raw);
      if (!parsed?.translatedText) console.warn(`[translate] unreadable reply (attempt ${attempt + 1}): ${raw.slice(0, 120)}`);
    }
    if (!parsed?.translatedText) throw new Error("Unreadable reply from Gemini");
    // A faster TRANSLATE_MODEL sometimes hands the text back untranslated ("how are you" →
    // "How are you" for Hebrew): ask the main model (GEMINI_MODEL) once more.
    let askedAgain = false;
    if (notTranslated(parsed, targetLanguage)) {
      askedAgain = true;
      console.warn(`[translate] the answer isn't in ${targetLanguage} – asking the main model`);
      try {
        const { text: raw, model } = await generate({ system: TRANSLATOR_SYSTEM_PROMPT, contents, json: true, timeoutMs, thinkingLevel: THINKING });
        const again = parseJsonReply(raw);
        if (again?.translatedText && !notTranslated(again, targetLanguage)) {
          parsed = again;
          usedModel = model;
        }
      } catch (err) {
        console.warn("[translate] second try failed:", err.message); // the first answer is kept
      }
    }
    const fixed = await fixStrayLetters(parsed, { targetLanguage, context, reader, text });
    const result = normaliseResult(parsed, { text, context });
    // How long it took (to see what is slow: the model, a second try, voice / photos).
    console.log(`[translate] ${inputType} → ${targetLanguage} in ${((Date.now() - started) / 1000).toFixed(1)} s ` +
      `(${usedModel}${askedAgain ? ", asked again: not translated" : ""}${fixed ? ", asked again for stray letters" : ""})`);

    if (req.user && save !== false) {
      const saved = await translations.addTranslation(req.user.id, { inputType, targetLanguage, ...result });
      Object.assign(result, saved);
    }
    return res.json({ ...result, model: usedModel }); // model: which Gemini model answered (for testing)
  } catch (err) {
    console.error("[translate] Error:", err.cause || err);
    return res
      .status(err.status === 503 ? 503 : 500)
      .json({ error: err.status === 503 ? err.message : "Translation failed." });
  }
});

router.get("/history", requireAuth, async (req, res) => {
  try {
    return res.json({ translations: await translations.listTranslations(req.user.id, translations.MAX_KEPT) });
  } catch (err) {
    console.error("[translate/history] Error:", err.message);
    return res.status(500).json({ error: "Could not load your translations." });
  }
});

router.post("/clear-history", requireAuth, async (req, res) => {
  try {
    await translations.clearTranslations(req.user.id);
    return res.json({ success: true });
  } catch (err) {
    console.error("[translate/clear-history] Error:", err.message);
    return res.status(500).json({ error: "Could not clear your translations." });
  }
});

// ── Letters the reader can't read ─────────────────────────────────────────────
// The language tests showed the model sometimes leaves Hebrew words in a
// translation or in the pronunciation ("ബെ-ערവ്"), or slips in letters of another
// alphabet ("холим" for a Malayalam reader). Such an answer is asked for once more;
// a pronunciation that is still mixed is left out rather than shown.
const SCRIPT_OF = { Hebrew: "Hebrew", Malayalam: "Malayalam", Russian: "Cyrillic", Hindi: "Devanagari", Tamil: "Tamil" };
const SHARED = /[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u; // Latin is fine too: "Acamol", "Form 17"

/** The letters of `text` that are neither `language`'s alphabet nor Latin. */
function strayLetters(text, language) {
  const own = SCRIPT_OF[language] ? new RegExp(`\\p{Script=${SCRIPT_OF[language]}}`, "u") : null;
  return [...String(text || "").matchAll(/[\p{L}\p{M}]/gu)]
    .map((m) => m[0])
    .filter((c) => !SHARED.test(c) && !own?.test(c))
    .join("");
}

/** Which fields of the reply have letters the reader can't read. */
function strayFields(r, { targetLanguage, reader }) {
  const fields = [];
  if (LANGUAGES.includes(targetLanguage) && targetLanguage !== "Hebrew" && strayLetters(r.translatedText, targetLanguage)) fields.push("translatedText");
  if (r.phonetic && strayLetters(r.phonetic, reader)) fields.push("phonetic");
  return fields;
}

/**
 * A target with its own alphabet (Hebrew, Russian, Hindi…) whose "translation" has none of its
 * letters: the text came back untranslated. Latin-letter targets can't be told apart this way.
 */
function notTranslated(r, targetLanguage) {
  const script = SCRIPT_OF[targetLanguage];
  if (!script || !LANGUAGES.includes(targetLanguage)) return false;
  const letters = String(r.translatedText || "").match(/\p{L}/gu);
  if (!letters) return false; // only numbers or signs: nothing to translate
  const own = new RegExp(`\\p{Script=${script}}`, "u");
  return !letters.some((c) => own.test(c));
}

/** Asks once more for the fields with stray letters, and keeps the new ones only if they are clean. @returns true if it asked */
async function fixStrayLetters(parsed, { targetLanguage, context, reader: readerLanguage, text }) {
  const reader = LANGUAGES.includes(readerLanguage) && readerLanguage !== "Hebrew" ? readerLanguage : "English";
  const fields = strayFields(parsed, { targetLanguage, reader });
  if (!fields.length) return false;
  const original = String(text || parsed.sourceText || "");
  const script = READER_SCRIPTS[reader] || "Latin letters";
  const asks = {
    translatedText: `- "translatedText" has letters that are not ${targetLanguage}: write ALL of it in ${targetLanguage}; ` +
      `translate every Hebrew word, and write names as they sound in ${targetLanguage} letters.`,
    phonetic: `- "phonetic" has Hebrew letters or letters of another alphabet: write the WHOLE Hebrew text as it sounds, ` +
      `every word, in ${script} only.`,
  };
  console.warn(`[translate] stray letters in ${fields.join(" + ")} – asking again`);
  let fix = null;
  if (original.trim()) try {
    const { text: raw } = await generate({
      system: TRANSLATOR_SYSTEM_PROMPT,
      contents: [
        buildInstructions({ targetLanguage, context, readerLanguage: reader, glossary: glossaryFor(original), text: original }),
        `Text to translate:\n${original}`,
        `Your earlier answer: ${JSON.stringify({ translatedText: parsed.translatedText, phonetic: parsed.phonetic })}`,
        `Fix it:\n${fields.map((f) => asks[f]).join("\n")}`,
        `Answer ONLY with JSON: {"translatedText":"…","phonetic":"…"}`,
      ].join("\n\n"),
      json: true,
      timeoutMs: TEXT_TIMEOUT_MS,
      thinkingLevel: THINKING, // the main model (GEMINI_MODEL): a second try should be the careful one
    });
    fix = parseJsonReply(raw);
  } catch (err) {
    console.warn("[translate] second try failed:", err.message);
  }
  for (const field of fields) {
    const value = typeof fix?.[field] === "string" ? fix[field].trim() : "";
    const language = field === "phonetic" ? reader : targetLanguage;
    if (value && !strayLetters(value, language)) parsed[field] = value;
    else if (field === "phonetic") parsed.phonetic = ""; // better none than one the reader can't read
    // A translation that is still mixed is kept: better than none.
  }
  return true;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
/** For comparing meanings: lowercase, no brackets, no punctuation. */
const sameMeaning = (a, b) => {
  const n = (x) => x.toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return n(a) === n(b);
};

const firstWord = (s) => String(s || "").toLowerCase().split(/[^a-z]+/).filter(Boolean)[0] || "";

/** "every or all (<Spanish>)" → "every or all": the prompt's placeholder copied, or the language that is shown next to it anyway. */
function cleanMeaning(meaning, language) {
  let m = meaning.replace(/\(\s*<[^>]*>\s*\)/g, "").replace(/<[^>]*>/g, "");
  if (language) m = m.replace(new RegExp(`\\(\\s*${language.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\)\\s*$`, "i"), "");
  return m.replace(/\(\s*\)/g, "").replace(/\s{2,}/g, " ").trim();
}

/** Always the same fields, as short strings. */
function normaliseResult(r, { text, context }) {
  const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const category = ["medical", "transit", "slang", "general"].includes(r.category)
    ? r.category
    : CONTEXT_HINTS[context] !== undefined ? context : "general";
  // Hebrew typed in Latin letters ("kupat cholim"): the other reading is in another language
  // (e.g. Spanish "toda"). A second Hebrew "reading" is the same words taken literally.
  const hebrewInLatin = /^[A-Za-z' -]+$/.test(String(text || "").trim()) &&
    String(text).trim().split(/\s+/).length <= 3 && firstWord(r.detectedLanguage) === "hebrew";
  return {
    translatedText: str(r.translatedText, 10_000),
    detectedLanguage: str(r.detectedLanguage, 40) || "unknown",
    sourceText: str(text, 500) || str(r.sourceText, 500),
    phonetic: str(r.phonetic, 1_000),
    note: str(r.note, 300),
    // A likely scam (a fake fine, a request for an SMS code…): why, in the reader's language.
    warning: str(r.warning, 300),
    category,
    // Only when the model says it had to guess, and never the same as the main answer.
    alternatives: ((r.ambiguous === true || r.ambiguous === "true") && Array.isArray(r.alternatives) ? r.alternatives : [])
      .map((a) => ({ language: str(a?.language, 40), meaning: cleanMeaning(str(a?.meaning, 200), str(a?.language, 40)) }))
      .filter((a) => a.meaning && !sameMeaning(a.meaning, str(r.translatedText, 10_000)))
      .filter((a) => !(hebrewInLatin && firstWord(a.language) === "hebrew"))
      .slice(0, 3),
  };
}

/** Accepts plain base64 or a data: URL and returns plain base64. */
function stripDataUrl(b64) {
  const i = typeof b64 === "string" ? b64.indexOf("base64,") : -1;
  return i >= 0 ? b64.slice(i + 7) : b64;
}

/** Maps recorder MIME types to ones Gemini accepts. */
function normaliseAudioMime(mime) {
  const m = (mime || "audio/m4a").split(";")[0].trim().toLowerCase();
  if (m === "audio/m4a" || m === "audio/x-m4a") return "audio/mp4";
  return m;
}

module.exports = router;
