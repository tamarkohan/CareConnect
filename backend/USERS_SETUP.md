# Users, memory and the demo account

Signed-in users get a legal chat that remembers the conversation and their
contract, and a translator that remembers their last 3, 5 or 10 translations.
People sign in with a **phone number or an email** and a one-time code (no
passwords). Their data is tied to the one they used, so the login screen tells
them to keep signing in the same way.

**Phone numbers from any country:** the phone field has no fixed +972. While it's empty, a list
offers the country codes of the people who use the app (🇮🇱 +972, 🇵🇭 +63, 🇮🇳 +91, 🇱🇰 +94,
🇳🇵 +977, 🇲🇩 +373, 🇺🇿 +998, 🇺🇦 +380, 🇷🇺 +7 – `COUNTRIES` in `src/components/PhoneInput.tsx`);
any other code can be typed. Only digits, spaces, +, -, ( ) and . can be typed; the server also
refuses anything else ("q111111111"). A number without a code that starts with 0 (05…) is
Israeli, as before, so existing accounts keep working; it must look like one (8–9 digits after
the 0, the first of them 2–9). The server stores numbers as `+<code><number>`
(`normaliseIdentifier` in `services/users.js`; a 0 typed right after a listed code is dropped).
After "Continue", **‹ Back** on the code screen returns to the phone / email, still filled in,
to correct a mistake (so does the phone's own back button on Android). The Phone and Email tabs
each keep what was typed in them when switching between them.

**A new code at most every 5 minutes** (per phone number / email). On the code screen,
"⏳ Send a new code in 4:59" counts down; then "↻ Send a new code" can be pressed, shows a
spinner while sending and "✓ A new code was sent. Use the newest one." (the older code stops
working). Pressing Continue again with the same phone / email within the 5 minutes goes
straight to the code screen: the code already sent still works. The server enforces the wait
too (`429` with `retryAfter`); `OTP_RESEND_WAIT_SECONDS` changes it (e.g. for testing).

**Email shortcuts:** while typing an email (sign-in, and adding one in Profile), a list under the
field offers the common endings – `@gmail.com`, `@campus.haifa.ac.il`, `@icloud.com`,
`@rafael.co.il`, `@outlook.com` first, then `@hotmail.com`, `@yahoo.com`, `@walla.co.il` after
typing their first letters. Tapping one fills it in and the field stays plain text, so it can still
be edited (e.g. `@campus.haifa.ac.il` → `@is.haifa.ac.il`); an ending that isn't on the list is
just typed. The list is `EMAIL_DOMAINS` in `src/components/EmailInput.tsx`.

## 1. Update the database (once)

Supabase → **SQL Editor** → **New query** → paste all of [`db/schema.sql`](db/schema.sql)
→ **Run**. It is safe to run again: existing tables and data are kept, and the new
tables (`users`, `sessions`, `legal_messages`, `translations`, `payslips`, `payslip_files`) are added.
**Run it again after updating to the version with the Payslips page**, or uploading a
payslip fails, and **after updating to the version where tasks and the journal are saved**
(it adds `tasks` and `journal_entries`), or those pages show "Couldn't load", and **after updating
to the version where the welcome guide opens only after the first sign-in** (it adds
`users.guide_seen_at`), or the guide keeps opening at every sign-in.

Until this is done, sign-in fails with "Internal server error".

To look at the data: **Table Editor** → schema dropdown (top left) → `careconnect`.
Contracts, chats, translations, payslips, tasks and journal entries show as unreadable
bytes: they are encrypted with `CONTRACT_ENCRYPTION_KEY`.

## 2. Settings (DigitalOcean → backend → Environment Variables)

| Key | Value | |
|---|---|---|
| `DEMO_LOGIN` | `true` | Phone **123** signs in to the demo account without a code. Set `false` for real users. |
| `NODE_ENV` | `production` | Already in `.do/app.yaml`. |
| `OTP_TEST_CODE` | `123456` | Test mode: **any** phone number or email signs in with this code, and the login screen shows it. Where a real code can be sent (email via Gmail or Resend), it is sent too and **either one** works; where nothing can be sent (SMS without Twilio), only this code works. For testing with many accounts. Anyone who knows it can sign in to any account: remove it before real users. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | from twilio.com | Optional: real SMS codes (paid per SMS). |
| `GMAIL_SCRIPT_URL`, `GMAIL_SCRIPT_SECRET` | see below | Optional: real email codes from a Gmail account. Free, no domain, about 100 emails a day. |
| `RESEND_API_KEY`, `OTP_EMAIL_FROM` | from resend.com | Optional: real email codes (free tier: 3,000/month, needs your own domain). Used instead of Gmail when both are set. |
| `GEMINI_THINKING_LEVEL` | `low` (default) | Optional: how much the AI "thinks" before answering – `minimal`, `low`, `medium`, `high` or `off` (the model's own default). Less is faster. The Runtime Logs show each answer's time: `[gemini] … answered in 2.3 s`. |

Without an SMS/email provider, the live app shows "Sign-in by SMS isn't
available yet" and offers **Continue without an account** (nothing saved).
Locally (`npm run dev`), the code is printed in the backend terminal instead.

### Email codes from Gmail (free, no domain)

The codes are sent from a Gmail account by a small Google Apps Script
([`gmail-sender/Code.gs`](gmail-sender/Code.gs)) that the backend calls over HTTPS.
(Gmail's usual SMTP way doesn't work here: DigitalOcean blocks the email ports.)
About 15 minutes, once:

1. **A Gmail account for the app**, e.g. `careconnect.codes@gmail.com` – the codes come from this
   address. (Your own works too, but a separate one keeps your inbox apart.)
2. **A secret:** make up a long random text, e.g. 30 letters and numbers. It only lets the backend
   use the script.
3. Signed in with that Gmail, open **script.google.com** → **New project**. Name it
   `CareConnect codes`. Delete what's in `Code.gs` and paste all of
   [`gmail-sender/Code.gs`](gmail-sender/Code.gs). On the line
   `const SECRET = "PASTE-THE-SAME-SECRET-AS-GMAIL_SCRIPT_SECRET";` put your secret between the
   quotes. **Save** (💾).
4. **Allow it to send email:** in the list at the top choose `testSend` → **▶ Run** →
   **Review permissions** → choose the Gmail account. Google shows "Google hasn't verified this
   app" (it's your own script): **Advanced** → **Go to CareConnect codes (unsafe)** → **Allow**.
   A "CareConnect test" email arrives in that Gmail.
5. **Deploy** (top right) → **New deployment** → ⚙️ **Select type** → **Web app**.
   *Execute as:* **Me**. *Who has access:* **Anyone**. → **Deploy** → copy the **Web app URL**
   (`https://script.google.com/macros/s/…/exec`). ("Anyone" is needed so the backend can reach it;
   without the secret it sends nothing.)
6. **DigitalOcean** → the app → backend → **Settings → Environment Variables** → add
   `GMAIL_SCRIPT_URL` = the Web app URL and `GMAIL_SCRIPT_SECRET` = your secret (mark it
   **Encrypt**) → **Save** (the backend restarts).
7. **Try it:** in the app, **Email** → your address → **Continue**. The email
   "CareConnect code: …" arrives within a few seconds (look in Spam the first time and
   mark it "Not spam"). With `OTP_TEST_CODE` still set, the emailed code and `123456` both work.

If no email comes, the backend log (DigitalOcean → **Runtime Logs**) says why, e.g.
`Gmail script answered 200: wrong secret` (the secrets differ), or "not the expected reply"
(the URL is wrong or the deployment isn't "Anyone"). After changing `Code.gs`, deploy again with
**Deploy → Manage deployments → ✏️ → Version: New version → Deploy** – the URL stays the same.
Gmail allows about 100 emails a day from a script; after that, codes stop until the next day
(with `OTP_TEST_CODE` set, `123456` still works).

## 3. The demo account

```bash
cd backend
npm run demo:reset                       # uses data/demo-contract.txt
npm run demo:reset -- my-fake-contract.pdf   # or your own fake contract (PDF, Word, text)
```

Run it before each interview. It empties the demo chat, uploads the fake contract
with its summary, adds three example translations, deletes the demo's tasks and journal
entries (the examples come back on the next visit) and shows the disclaimer again.
It needs the backend's `.env` with the **same** `CONTRACT_ENCRYPTION_KEY` as the
server, otherwise the server can't read what it stored.

Then in the app: **Phone → 123 → Continue**.

## Staying inside the free Supabase plan (500 MB)

Uploaded files are **never stored**. The backend reads the text out of the file
and throws the file away, so a 7 MB photo and a 100 KB PDF both end up as a
few KB of text. File size only affects upload time and the Gemini call.

| Data | Size | Limit |
|---|---|---|
| Contract + summary in 4 languages | ~5–40 KB | one per user, deleted after 90 days without use |
| Legal chat | ~1–2 KB per message | last 100 messages per user |
| Translations | ~0.5 KB each | last 10 per user |
| Tasks | ~0.2 KB each | 100 open + the last 100 completed per user |
| Journal entries | ~0.5–5 KB each | 1000 per user (then the user must delete old ones) |
| Sessions | ~0.2 KB | deleted when expired (daily job) |
| Accounts unused for a year | – | deleted by the daily job, with all their data |

That is about 0.3 MB for a heavy user, so a few hundred users fit easily next to
the knowledge base. Codes for sign-in live in the server's memory, and the
translator glossary is a file in git ([`data/glossary.json`](data/glossary.json)),
so neither uses the database.

## How a contract becomes text

| File | How it's read | Gemini call? |
|---|---|---|
| PDF with text | `unpdf` on the server | no |
| Scanned PDF (no text layer) | Gemini reads it | yes |
| Word `.docx` | `mammoth` on the server | no |
| Photos (1–5 pages) | Gemini reads them in one call | yes |
| Pasted text | as is | no |

Then one more Gemini call writes the "contract at a glance" summary in English,
Tagalog, Malayalam and Russian at once, so changing the app language never needs
the AI again.

"Files or Google Drive" opens the phone's own file chooser: Google Drive
(and iCloud on iPhone) appear there when their apps are installed.

## A question waiting for its answer

A signed-in user's question is saved as soon as it is asked, and the answer when it
comes. Until then the chat shows the question with the "thinking" dots – also after
leaving the page, reloading it, or closing and reopening the app (the app checks every
few seconds until the answer is saved). If the answer fails, the question isn't kept and
the app shows the error. If the backend restarts while answering (e.g. a new deploy),
that answer is lost: the chat shows "No answer came for this question. Please ask again."

## Changing language, exporting

- Switching the app language translates the earlier chat messages in **one**
  Gemini call (newest 30). The translations stay in the app's memory only, so they
  cost nothing in the database; "Show original" shows the message as written.
- **Export** (whole chat) and **Share** (one question + answer) open WhatsApp,
  the phone's share menu, or copy the text (browser).

## Translator glossary

[`data/glossary.json`](data/glossary.json) lists Israeli institutions, medicine
brands, care words, places and slang with their meaning. When a term appears in
the text, it is added to the prompt. Add the corrections caregivers give you in
interviews (`tl`, `ml`, `ru`, `hi`, `ta` fields) — that is the best way to improve the
Asian-language translations.

## Language rating sheets for caregivers (Tagalog, Hindi, Malayalam, Tamil)

```bash
cd backend
npm run demo:reset                     # clean demo account with the fake contract
npm run language-test -- all https://careconnect-il-app-id9mu.ondigitalocean.app
```

Sends the 15 test sentences (medical, transport, slang, general, double meaning)
and a 5-question legal conversation to the real bots, in each language
asked for (`tl` Tagalog – the default, `hi` Hindi, `ml` Malayalam, `ta` Tamil), and writes
`backend/reports/language-test-<language>-<date>.pdf`, ready to print (made with Edge or
Chrome), and an `.html` with an extra last page for the interviewer. With more than one
language (`all` = Hindi, Malayalam, Tamil and Tagalog) there is also one sheet with all of them
together, one page per example with every language's answer on it. Each item has 1–5 rating boxes and a line for a better
translation; of each legal answer only the first 2 sentences are printed (the full
answers are in the `.json` next to it); the last page is a summary for the interviewer. Without a URL it uses
the local backend (`npm run dev`). The inputs and the sheet's wording are in
[`data/language-tests.json`](data/language-tests.json) (all languages in one file) — edit them freely.
[LANGUAGE_TEST.md](LANGUAGE_TEST.md) explains how to run the session and how to put
the caregivers' corrections back into the bots, with Hindi and Malayalam examples.

## Home-screen pages

**Home:** the greeting and the word of the day (🔊 reads it in Hebrew), the tools, and at the
bottom My Agency with the emergency numbers 100 / 101 / 102.

**Reading aloud (🔊):** the word of the day and each translation (in the language it was
translated into) are read by the phone's own voices (`expo-speech`, `src/speech.ts`): free,
nothing goes to a server. Tapping again stops it. If the device has no voice for that language
(some computers), the app says so; voices can be added in the phone's Text-to-speech settings.

**Slow answers:** while a translation or a legal answer is on its way, after 6 seconds the app
says "Sorry for the wait – the answer will be ready in a few seconds…", after 20 seconds "Still
working on it – thank you for your patience…" (`src/components/SlowNotice.tsx`). The answers
themselves are faster since the AI is asked to think less (`GEMINI_THINKING_LEVEL`, above).

Every card on the home screen opens a page. The texts (in all four languages),
phone numbers and links are in [`src/infoPages.ts`](../src/infoPages.ts): edit them
there. Screen texts like buttons are in `src/pageStrings.ts`.

- **Remittance**: currency converter with daily rates from ExchangeRate-API's free
  endpoint (`GET /api/rates`, cached 6 hours, no key). It starts with the currency of
  the app language (Tagalog → PHP, Malayalam → INR), then USD and ILS.
- **Payslips**: `POST /api/payslips/upload` reads a PDF, Word file or photos (like a
  contract), Gemini explains every line in all four languages. The explanation
  (`payslips`) and the original files (`payslip_files`, so users can download them
  later) are stored encrypted, max 60 payslips per user. Tapping a line asks Gemini
  for a longer explanation once, then it is saved.
- **Popular questions** at the bottom of every page are in `src/infoFaq.ts`.
- **Database size:** original files are the biggest data we keep (a PDF payslip is
  usually 50–300 KB, a photo up to ~1 MB). Check `SELECT pg_size_pretty(sum(bytes))
  FROM careconnect.payslip_files;` now and then; the free plan has 500 MB.

## Community: caregivers in your city

Run `db/schema.sql` again once to add `community_profiles` and `contact_requests`.

**Only caregivers with a checked work contract meet others.** Joining the caregivers list,
showing a name, seeing and contacting people, and "I want to go" need a contract added in the
Assistant (`services/contractCheck.js`). **Run `db/schema.sql` again once** (it adds the
`contract_*` columns to `users`). The maps and the place lists stay open to everyone.

- When a signed-in user adds a contract, the AI checks – next to the summary, so it's not slower –
  that it's a filled-in employment contract of a caregiver in Israel (employer and worker named,
  work terms) and reads the worker's name. A shopping list, a blank template, a payslip or an
  article doesn't pass.
- The profile name must be that worker's name: the same, or another spelling or alphabet (the AI
  compares "מריה" with "MARIA SANTOS"). With no name yet, the contract's first name becomes the
  profile name. Changing the name later checks again: a different name closes the people features
  (the user disappears from others' lists) until the name matches again.
- The Community shows why it's closed and what to do ("Add my contract", "Change my name"); the
  Assistant says what the check found right after the upload.
- Kept: only the result and the worker's name, encrypted, on the user – also after the contract
  itself is deleted (e.g. after 90 days without use), so nobody is locked out by that.
- The demo account (123) always has access, for showing the app.

**What it can't do:** prove that a contract is genuine. An AI reading a document can't tell a real
signed contract from a convincing one someone typed up. It stops casual misuse – no contract, an
unrelated file, someone else's name. Stronger options, if needed later: an admin approves each new
member (a list of checked users to look at); the agency confirms the worker; or asking for a photo
of the signed page and the visa (B1 caregiver visa) – each costs more work or privacy.

**Places of the chosen area (Clinics, Taxis, ATMs & banks, Religious places):** under the map, a
list of the real places in the city – or the neighborhood – chosen in "Where are you now?",
nearest first, with Call, Map and Website buttons (`src/components/AreaPlaces.tsx`). They come
from OpenStreetMap, free and without a key (`services/areaPlaces.js`): Nominatim finds the area,
Overpass lists its places; answers are kept a day on the server. Religious places are churches,
mosques and Hindu, Buddhist and Sikh temples (not synagogues); the famous places with "I want to
go" stay below them. OpenStreetMap is good for ATMs, banks, clinics and places of worship, less
complete for taxi companies, and some names are only in Hebrew.

Shared cloud servers like DigitalOcean's are often turned away by the busiest public OpenStreetMap
servers ("too many requests"), so the server falls back: Photon (komoot) finds the area when
Nominatim refuses, and four public Overpass servers are tried in turn. If the list still can't
load, the app shows why in small letters under "Couldn't load the list" (also in the Runtime Logs:
`[community/area-places] OpenStreetMap failed: …`). Optional settings: `NOMINATIM_URL`,
`PHOTON_URL`, `OVERPASS_URLS` (comma-separated, in order), `OVERPASS_HEDGE_MS`.

Speed: a slow Overpass server isn't waited for – after 4 seconds the next one is asked too and the
first answer wins; Nominatim, once it refused, is skipped for an hour. When one list is asked for,
the other kinds of places of the same area are fetched in the background, and the app keeps the
lists it loaded – so switching category is instant. While a first list loads, the app says it can
take up to half a minute the first time, and after 10 seconds that it's still searching.

The map is Google's embedded map; its own "Open in Maps" box at the top left is hidden (the map is
slid up inside its frame) – the app's "Open in Google Maps" button is right below it.

**Social networks:** the group and video cards open their real link once it's filled in –
`url` in `SUPPORT_NETWORKS` and `INFLUENCERS` (`src/translations.ts`); a card without one is
still marked "Demo".

- "Whole city" stays shown in the neighborhood field once chosen. People already in "My
  connections" (or waiting in Requests) aren't listed again below.

- Joining the list is optional. Others see only a first name (letters only, no numbers or links)
  and the city / neighborhood the user chose. No location, photos or chat.
- A contact request carries one of five fixed messages (`MESSAGE_KEYS` in
  `services/community.js`, texts in `src/communityStrings.ts`). Max 5 new requests a day,
  one request per pair.
- After the other person accepts, either side can type a phone number to share it; it is
  stored encrypted and shown only to the other person. Either side can block at any time.
- Old pending / declined requests are removed after 90 days by the nightly job.
- The map is Google's free embed (`google.com/maps?q=…&output=embed`, no API key).

## Payments page (was "Payslips")

Caregivers upload whatever they get for their salary: a payslip (PDF, Word, photo) or an
**Excel (.xlsx) / CSV** table of hours and salary (read with `exceljs`). Each one gets a
`kind` (payslip / hoursSheet / other) and is explained in every app language. The API and
tables keep the old name `payslips`.

## How fast the AI answers

Every answer's time is in the server log (DigitalOcean → the app → **Runtime Logs**):
`[gemini] gemini-3.5-flash answered in 3.2 s`, and for the translator
`[translate] audio → Spanish in 6.1 s (gemini-3.5-flash)`. A model that is too slow shows
as `[gemini] … took more than 20 s – asking the next model`.

Why it can be slow: the free Gemini tier is shared, and when Google is busy a model answers
slowly or not at all; the model "thinks" before answering; voice and photos are more work
than text; a translation with letters the reader can't read is asked for twice.

A model that is too slow is given up and the next one (`GEMINI_FALLBACK_MODELS`) is asked,
so a translation doesn't wait minutes. To make it faster still, set these environment
variables (DigitalOcean → Settings → App-Level Environment Variables, scope Run time):

| Variable | Default | For speed | What you give up |
|---|---|---|---|
| `TRANSLATE_THINKING_LEVEL` | low | `minimal` | translations a little less careful, e.g. with double meanings and slang |
| `TRANSLATE_MODEL` | (= `GEMINI_MODEL`) | `gemini-3.5-flash-lite` | the translator alone uses a lighter, faster model; the other bots keep theirs |
| `GEMINI_MODEL` | gemini-3.5-flash | `gemini-3.5-flash-lite` | every bot uses a lighter model: faster, somewhat weaker answers |
| `TRANSLATE_TIMEOUT_MS` | 20000 | lower, e.g. 12000 | the backup (lighter) model answers more often |
| `TRANSLATE_MEDIA_TIMEOUT_MS` | 30000 | lower | the same, for voice and photos |
| `GEMINI_TIMEOUT_MS` | 90000 | – | the other bots (assistant, contract summary – these need longer) |

The log line says which thinking level was used (`answered in 2.1 s (thinking: minimal)`).
A model that refuses a level gets "low" instead. A model name that doesn't exist shows
`… not found` in the log, and the next model is asked.

`GEMINI_THINKING_LEVEL=minimal` would speed up all the bots, but the legal assistant's
answers get weaker – not recommended. A paid Gemini key (billing on in Google AI Studio)
doesn't wait behind the free quota; it costs per use (little for a demo).

## Languages: English, Tagalog, Malayalam, Russian, Hindi, Tamil, Spanish

Gemini already reads and writes Hindi, Tamil and Spanish – no training is needed. What makes a
language "full" in CareConnect:

1. **App texts** – `src/translations.ts`, `src/botStrings.ts`, `src/pageStrings.ts`,
   `src/communityStrings.ts`, and for the long page content the dictionaries
   `src/i18n/hi.ts` / `src/i18n/ta.ts` (English sentence → translation).
2. **The bots** – the language is listed in `routes/translate.js` (target + reader script),
   the contract summary (`services/contractReader.js`) and payment explanations
   (`services/payslips.js`); the legal assistant answers in whatever language the app sends.
3. **Native-speaker check** – run a language test (`npm run language-test -- <code>`, with a
   an entry in `data/language-tests.json`; Tagalog, Hindi, Malayalam and Tamil exist), give the sheet to
   caregivers, and put their corrections in `data/translation-style.json` – the translator and
   the legal assistant then follow them. See [LANGUAGE_TEST.md](LANGUAGE_TEST.md).

Summaries and payment explanations made before a language was added show in English.

**Spanish** (`es`) has no caregivers' language test: the app's author speaks it. Spanish
speakers come from many countries, so – like Russian – the currency converter starts with
dollars and shekels and lists the currencies of the Spanish-speaking countries, and the
remittance texts are general (not about one country). Names are spelled in Latin letters;
names typed in another alphabet get a Spanish spelling the next time the user signs in.

## "I want to go" (community places)

Run `db/schema.sql` again once: it adds the `place_interests` table and a `place_id` column
on `contact_requests`. Anyone can see who wants to go to a place (e.g. Nazareth). Marking
"I want to go" and sending the fixed "visit together" invitation need the caregivers list
(a public name others can find): someone not on it gets a small join box right on the place
card (name, and the city from "Where are you now?" if they chose one), and then the tap goes
through. The city is optional everywhere: "All of Israel – I'd rather not say" is the first
choice in the picker, and without a city others see only the name. Invitations
can be accepted or declined on the place card; "Open connection" opens that connection
(phone numbers) in Near you → Caregivers.

```sql
ALTER TABLE careconnect.community_profiles ADD COLUMN IF NOT EXISTS listed BOOLEAN NOT NULL DEFAULT true;
```

- `listed = false` is left from a short time when places didn't need the list. Such people
  aren't shown anywhere until they join the list.
- Leaving the list removes the user's places and connections.

## The user's name, in every language's letters

Run these lines once in the Supabase SQL Editor (they are also in `db/schema.sql`):

```sql
ALTER TABLE careconnect.users ADD COLUMN IF NOT EXISTS display_name TEXT CHECK (char_length(display_name) <= 30);
ALTER TABLE careconnect.users ADD COLUMN IF NOT EXISTS display_name_i18n JSONB;
ALTER TABLE careconnect.users DROP CONSTRAINT IF EXISTS users_display_name_check;
ALTER TABLE careconnect.users ADD CONSTRAINT users_display_name_check CHECK (char_length(display_name) <= 30);
ALTER TABLE careconnect.community_profiles DROP CONSTRAINT IF EXISTS community_profiles_display_name_check;
ALTER TABLE careconnect.community_profiles ADD CONSTRAINT community_profiles_display_name_check CHECK (char_length(display_name) BETWEEN 1 AND 30);
```

- Home: "Good morning, <name>". The **Add your name / Change name** button opens a box that
  explains that this is also the name other caregivers see if the user joins the caregivers list.
- A first name, full name or nickname, up to 30 letters. No numbers (so nobody can show a phone
  number through their name), links or emojis.
- Names are unique, ignoring upper/lower case: a name another account already has is refused
  ("This name is already taken…"). Names that were shared before this rule stay as they are.
- One name per account: joining the caregivers list sets it too, and changing it on Home
  changes it on the list (`services/names.js`). Accounts that only had a name on the list get
  it as their account name when they next open the app; no name stays blank.
- When the name is saved, Gemini spells it once in the letters of the other app alphabets
  (Rohit → रोहित, ரோஹித், Рохит, രോഹിത്). Languages written in the alphabet it was typed in keep it
  exactly as typed (nine-to-one stays nine-to-one in English and Tagalog). Each person sees names
  in the letters of their own app language. If Gemini fails, the name is shown as typed.

## "Where are you now?" places

The city picker on the Community page lists every Israeli locality – cities, towns, kibbutzim,
moshavim, villages (about 1,260, Central Bureau of Statistics list) – plus areas such as Upper
Galilee or Arava for anyone whose place isn't listed. Search forgives spelling (kibutz =
kibbutz, Kfar = Kefar, Kiryat = Qiryat, Ein = En) and works in Hebrew; words like "kibbutz"
or "moshav" are ignored, since the list doesn't say which places are kibbutzim.

- The choice (and the 🔖 bookmarked places) is remembered on the device for each account, so
  another account on the same phone starts with nothing chosen. An account on the caregivers
  list that has nothing chosen on this device starts from its list city.
- Our main cities with neighborhoods: `src/data/israelPlaces.ts` (also the areas).
- All other localities: `src/data/israelLocalities.ts`, generated by
  `scripts/build-localities.js` from the npm package `israel-geolocation` (MIT). See the
  script for how to rebuild it.

## Tasks and journal

**One page, "Personal":** the bottom bar has five buttons – Translator, Assistant, Home (in the
middle, bigger), Community and Personal (`src/components/BottomNav.tsx`, the same on every main
page). Personal shows Tasks or Journal, chosen with the switch at the top
(`src/components/PersonalTabs.tsx`); it opens the one used last. They are still two screens
("Tasks", "Journal"), shown without a slide between them.

Both pages save to the server, per account, encrypted (`services/tasks.js`,
`services/journal.js`), so they're the same on every device and survive a reload.

- **Tasks:** "+ Add task" opens a form: the text, a time picked from a list (every 15 minutes,
  like Google Calendar; optional) and **Repeat**: doesn't repeat, every day, or on chosen days.
  Every task has **Edit**, **Share** (the phone's share menu; on a computer it copies the text,
  since the Windows share window that Chrome / Edge open doesn't pass the text on reliably)
  and **Delete**. Ticking a one-off task moves it to **Completed tasks** with the day and time it
  was done; unticking brings it back. A repeating task is ticked for today only: that day goes to
  Completed tasks and the task comes back on its next day ("today" is the phone's day). Repeating
  tasks that aren't for today are under **Other days**. Open tasks are sorted by time; one whose
  time has passed is outlined. The purple reminder card has ✕, remembered on the device per account.
- **Tasks and journal entries in the app language:** what users write is shown translated into
  the app language (`POST /api/tasks/translate`, `POST /api/journal/translate`, Gemini, see
  `services/translateItems.js`). People often type in another language than the app's, so every
  text is sent; one already in that language comes back unchanged. Translations are stored
  (encrypted, with the text), so each is translated into each language only once; editing drops
  them. The journal translates the 30 newest entries at a time and has "Show original" on each
  translated entry; editing an entry always starts from the words as written.
- **Journal:** three tabs: **All entries** (the start: both books together, newest first; the
  page asks you to choose a book to write in), **Burden Book** and **Gratitude Book** (only that
  book's entries, and the writing box for it). "Show all entries" above the list also goes back to
  All entries. Every entry has **Edit** (text and mood), **Share** and **Delete**.
- **Examples for new users:** the first time someone opens Tasks they get 3 example tasks
  (one completed, one repeating every day), and the first time they open the Journal 2 example
  entries. They are marked "Example" and show in the current app language (the texts are
  `task1`… and `journalEntry1`… in `src/translations.ts`). They can be ticked, shared and
  deleted but not edited, so they always stay examples. Like on the translator, the user's
  first own task or entry replaces them. They are added once per account
  (`users.tasks_examples_at` / `journal_examples_at`); `npm run demo:reset` resets this for the demo.
- Texts of the buttons and messages: `src/tasksJournalStrings.ts`; the time list is
  `src/components/TimePicker.tsx`, the add / edit form `src/components/TaskForm.tsx`.

### Health goals (water, steps, exercise)

**Run `db/schema.sql` again once:** it adds the `health_days` table and a `health_goals` column
on `users`. Until then the card still works, but only on the phone it was used on (the server
log says "run db/schema.sql again"); what was counted there goes up to the account the first
time the table is there.

The "Health goals today" card at the top of Tasks (`src/components/HealthGoals.tsx`, texts in
`src/healthStrings.ts`): glasses of water (+1 / −), steps (+1,000, or ✏️ to type the number
from the phone's health app) and exercise minutes (+10 / −), a week row, a streak, and
**⚙️ Goals** to choose each goal or turn it off.

- Saved per account (`services/healthGoals.js`, `/api/health-goals`): one row per day, the
  counts encrypted; the last 90 days are kept. The goals are only numbers, on the user.
- The phone keeps a copy, so the card shows at once and taps made without a connection are
  sent the next time the page can (the day stays "unsent" until the server has it).
- Steps can't be read automatically in the web app: browsers have no way to ask the phone's
  health app. In an installed app build, iPhone could read them (`expo-sensors` Pedometer,
  `getStepCountAsync`); Android needs Health Connect in a development build.

## Usage measurement (time in the app, pages viewed)

The app measures how much it is used, instead of asking users (`src/usage.ts` →
`POST /api/usage` → `services/usage.js`). **Run `db/schema.sql` again once:** it adds the
`usage_page_views` table and the KPI views. Until then nothing is saved (the server log says
"run db/schema.sql again") and the app works as before.

- **A page view** = each time a page opens (`Home`, `Translator`, `Assistant`, `Community`,
  `Tasks`, `Journal`, `Info:<page>` such as `Info:scams`, `Remittance`, `Payslips`, `Profile`,
  `Settings`), with the seconds it was really **in use**: on the screen (not in the background,
  another tab or a locked phone) and touched, scrolled or typed in during the last 5 minutes,
  so a screen left on doesn't count as hours.
- **A session** starts when the app opens, or after 30 minutes away from it.
- An open page is sent again every minute with its new total, and everything is sent when the
  app goes to the background, so at most a minute is lost if the app is closed suddenly.
- Only page names and times: nothing the user types or says. Not encrypted, so it can be
  counted; the privacy page says so. The demo account is left out of the KPIs.

**The KPIs:** `npm run usage:report` (last 30 days; `-- --days 7`; `-- --csv usage.csv` writes
one row per user per day for Excel), or in Supabase → SQL Editor:

```sql
-- Per user per day: who (phone or email), sessions, pages viewed, minutes in use (Israel days)
SELECT * FROM careconnect.usage_daily ORDER BY day DESC;

-- Average hours per day per user, and pages per day, over the last 30 days
SELECT who, COUNT(*) AS days_used,
       ROUND(AVG(active_minutes) / 60, 2) AS hours_per_day,
       ROUND(AVG(pages_viewed), 1)        AS pages_per_day
FROM careconnect.usage_daily WHERE day > current_date - 30
GROUP BY who ORDER BY hours_per_day DESC;

-- Users active each day (DAU)
SELECT day, COUNT(*) AS users FROM careconnect.usage_daily GROUP BY day ORDER BY day DESC;

-- Per user: minutes in each of the 5 bottom-bar sections (Translator, Assistant, Home,
-- Community, Personal). Home includes the pages opened from its cards (the guides, Payslips,
-- Remittance); Personal = Tasks + Journal; the top menu's pages are left out.
SELECT * FROM careconnect.usage_by_section ORDER BY total_minutes DESC;

-- Sessions (when, how long, how many pages) and the most used pages
SELECT * FROM careconnect.usage_sessions ORDER BY started_at DESC;
SELECT * FROM careconnect.usage_pages ORDER BY active_hours DESC;
```

`who` is the account's phone (or email, for email sign-ins); `user_id` (last column) links to
the other tables. The report and its CSV show `who` too, so keep the CSV private.

## Menu: Profile and Settings

- **Profile:** the name others see (the same editor as "Add name" on Home), and the ways to sign
  in. A phone number and an email can both be on one account: "Add" sends a one-time code to the
  new one (`POST /api/auth/link/request-code`, then `/link/verify`), and from then on either one
  signs in to the same account. A phone or email that another account already uses is refused
  ("already used by another account"); accounts are never merged. The menu's "Signed in as"
  shows both. The demo account's sign-in can't be changed.
- **Settings:** app language; **appearance** (light, dark or the phone's setting, see below); **task reminders**; **Legal**: privacy policy, terms of use and the
  legal assistant's disclaimer (info pages `privacy`, `terms`, `disclaimer` in
  `src/infoPages.ts`; the privacy policy and terms are plain-language drafts written from how the
  app really works – have them reviewed before real users); **Delete my account**
  (`POST /api/auth/delete-account`): after a confirmation, the account and everything in it
  (contract, chats, translations, payments, community, tasks, journal) are deleted for good –
  every table references `users` with `ON DELETE CASCADE`. Not for the demo account.
- **Task reminders** (`src/reminders.ts`): local notifications on the phone at the time of each
  open task that has a time, also on its repeat days (not again on a day it was already ticked).
  They are set for the next 7 days (at most 60) and set again whenever the task list changes or
  reminders are turned on; turning them off or signing out removes them. On / off is kept on the
  phone, per account. They need the phone app (`expo-notifications`); a web page can't remind
  anyone once it's closed, so the web build shows that note instead of the switch. If the app isn't
  opened for a week, reminders stop until it is opened again.
- **Menu:** Logout asks first ("Log out? Are you sure…"). Coming back from Settings, Profile or
  the App Guide shows the menu again, still open, so the user is where they were.
- **Home pages** (guides, Payments, money transfer, Settings, Profile): the **‹ Back** button stays
  under the top bar while the page scrolls.
- **The guide to the six pages:** after an account's first sign-in it opens with just a short
  text for each page. From **Menu → App Guide** it has a "More" button on each page with a few
  tips (`GUIDE_DETAILS` in `src/guideStrings.ts`). A tap outside the card closes it, like the menu.
- **Appearance (dark mode):** Light, Dark or "Same as phone" (the default: it follows the phone's
  setting, also when it changes while the app is open). The sign-in page has a quick switch too
  (top left, "🌙 Dark" / "☀️ Light"): it sets Light or Dark, the same choice as in Settings. The choice is kept on the device
  (`careconnect.appearance`). The status bar, the phone's window and, on the web, the browser page
  behind the app follow it too. "Same as phone" needs `"userInterfaceStyle": "automatic"` in
  `app.json` (with `expo-system-ui` for Android); with `"light"` the phone always reports light.
- Texts: `src/menuStrings.ts`.

### How dark mode works in the code (`src/theme.ts`)

Each screen still writes its colours and styles once, for the light look. `themedColors({...})`
(the screen's colour list) and `themedStyles({...})` (in place of `StyleSheet.create`) give back
the same names, but while the dark look is on every colour is swapped for its dark partner: the
`DARK` table in `src/theme.ts` for the app's own colours (page background, cards, lines, text,
blues, reds, greens…), a computed one for any other colour. Dark see-through layers behind
pop-ups stay as they are. `AppContext` switches the look before the screens draw, and every
screen re-draws when it changes; the light look is exactly as before.

When adding a screen or a colour:
- Put colours in the screen's colour list or style sheet, and use `themedStyles`. A colour written
  straight into the JSX goes through `tc("#...")`.
- Don't read a colour once at the top of a file (e.g. `const X = { bg: Color.blue }`): it would
  stay in the look the app started with. Read it while drawing.
- A new light colour gets a computed dark partner; to choose it yourself, add it to `DARK`.
- Something that must look different from the swap (e.g. white text on a photo, which stays
  white) goes in `themedStyles`'s second argument: `themedStyles(styles, { creditText: { color: "#fff" } })`.
