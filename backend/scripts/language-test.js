/**
 * scripts/language-test.js  —  `npm run language-test -- <language code>`
 *
 * Builds a printable rating sheet for caregivers: it sends the test sentences in
 * data/language-tests.json to the real translator (15 translations of 5 kinds
 * of text) and has a 5-question conversation with the legal bot, all in
 * that language, then writes the answers into an HTML page with 1–5 rating boxes.
 * Of each legal answer the sheet shows only the first sentences, enough to rate
 * the language; the full answers are in the .json file.
 * All languages are in that one file: the sentences are shared, and each language
 * has the wording of its sheet ("sheet") and its legal questions ("legal"). LANGUAGE_TEST.md says
 * how to put the caregivers' corrections back into the bots.
 *
 * It signs in as the demo account (phone "123", needs DEMO_LOGIN=true on that
 * server) and uses its contract, so run `npm run demo:reset` first for a clean
 * start. The demo chat is cleared before each language's conversation starts.
 *
 * Usage (from the backend folder):
 *   npm run language-test                    Tagalog, against the local backend (npm run dev)
 *   npm run language-test -- hi ml           Hindi and Malayalam (any codes in the file:
 *                                            tl Tagalog, hi Hindi, ml Malayalam, ta Tamil)
 *   npm run language-test -- all             every language in the file
 *   With more than one language there is also a sheet with all of them together:
 *   each sentence once, with every language's answer under it.
 *   npm run language-test -- hi https://careconnect-il-app-id9mu.ondigitalocean.app
 *                                            against the live site
 *   npm run language-test -- hi --retry-failed
 *                                            only redo the items that failed in
 *                                            today's run (keeps the rest)
 *   … --no-pdf                               don't make the PDF
 *
 * Output: backend/reports/language-test-<language>-<date>.pdf   (for the raters, ready to print;
 *                                                               "all-languages" for the sheet with all of them)
 *         backend/reports/language-test-<language>-<date>.html  (the same + a last page for the interviewer)
 *         backend/reports/language-test-<language>-<date>.json  (raw answers)
 * The PDF is printed with Edge or Chrome, whichever is installed (BROWSER_PATH to choose).
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const args = process.argv.slice(2);
const RETRY_FAILED = args.includes("--retry-failed");
const NO_PDF = args.includes("--no-pdf");
const ALL = args.includes("all");
const CODES = args.filter((a) => /^[a-z]{2}$/.test(a));
const BASE = (args.find((a) => !a.startsWith("--") && a !== "all" && !CODES.includes(a)) || process.env.LANGTEST_URL || "http://localhost:3000").replace(/\/+$/, "");
const OUT_DIR = path.join(__dirname, "../reports");
const PAUSE_MS = 1500; // be gentle with the Gemini free tier
const ANSWER_SENTENCES = 2; // of each legal answer, on the sheet ("sentences" on a question for another number)
// The model the app is meant to use; answers from a backup model are marked.
const PRIMARY = process.env.GEMINI_MODEL || "gemini-3.5-flash";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let token = null;
async function api(p, body) {
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(`${BASE}${p}`, {
      method: body ? "POST" : "GET",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      const code = err.cause?.code || err.message;
      // Something on this computer or network inspects HTTPS (an antivirus, a school or work network):
      // Node must trust the certificates Windows trusts. Retrying won't help.
      if (/CERT|SELF_SIGNED/.test(code)) {
        throw new Error(`can't reach ${BASE}: certificate not trusted (${code}). In PowerShell run first:\n` +
          `  $env:NODE_OPTIONS="--use-system-ca"\n  (see LANGUAGE_TEST.md, "If it doesn't run")`);
      }
      // The server isn't answering (stopped, or restarting): wait for it a little.
      if (attempt < 4) {
        console.log(`   … can't reach ${BASE} (${code}), retrying in ${attempt * 10}s`);
        await sleep(attempt * 10_000);
        continue;
      }
      throw new Error(`can't reach ${BASE} — is the backend still running?`);
    }
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* not JSON: see below */ }
    if (res.ok && data) return data;
    // "AI busy" / rate limit: wait and try again a few times.
    if ((res.status === 503 || res.status === 429) && attempt < 4) {
      console.log(`   … server busy (${res.status}), retrying in ${attempt * 10}s`);
      await sleep(attempt * 10_000);
      continue;
    }
    // CareConnect always answers with JSON. Anything else comes from something in between
    // (a firewall, an antivirus, the hosting's protection against automated requests).
    if (!data) {
      const title = text.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
      const server = res.headers.get("server");
      const from = [server && `server "${server}"`, title && `page "${title}"`].filter(Boolean).join(", ");
      const err = new Error(`${p} → ${res.status}, blocked before it reached CareConnect${from ? ` (${from})` : ""}`);
      err.blocked = true;
      throw err;
    }
    throw new Error(`${p} → ${res.status} ${data.error || ""}`);
  }
}

// ── HTML helpers ─────────────────────────────────────────────────────────────
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** The small Markdown the legal bot uses → HTML. */
function md(text) {
  const out = [];
  let list = null;
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(?!\s)(.+?)\*/g, "<i>$1</i>");
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    let m;
    if (!line || /^([-*_]\s*){3,}$/.test(line)) { close(); continue; }
    if ((m = line.match(/^[-*•]\s+(.*)$/))) {
      if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
      if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; }
      out.push(`<li>${inline(m[1])}</li>`);
    } else {
      close();
      out.push(`<p>${inline(line.replace(/^#{1,6}\s+/, ""))}</p>`);
    }
  }
  close();
  return out.join("\n");
}

/**
 * The first few sentences of a legal answer, Markdown kept, so the sheet stays
 * short. A list item counts as one sentence or more.
 */
function excerpt(text, max) {
  max = max > 0 ? max : ANSWER_SENTENCES;
  const lines = String(text).split("\n").map((l) => l.trim()).filter((l) => l && !/^([-*_]\s*){3,}$/.test(l));
  const out = [];
  let left = max;
  for (const line of lines) {
    if (!left) { out.push("…"); break; }
    // Split after the list marker, so "1. Go there." is one sentence; "।" ends a Hindi sentence.
    const [, marker = "", body] = line.match(/^((?:[-*•]|\d+[.)])\s+)?(.*)$/);
    const parts = body.split(/(?<=[.!?।])\s+(?![a-z])/); // not after "e.g." in the middle of a sentence
    let kept = marker + parts.slice(0, left).join(" ");
    if ((kept.match(/\*\*/g) || []).length % 2) kept += "**"; // don't leave a bold part open
    if (parts.length > left) { out.push(`${kept} …`); break; }
    out.push(kept);
    left -= parts.length;
  }
  return out.join("\n");
}

/** Fills {name} placeholders in the sheet's wording. */
const fill = (text, vars) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

const scale = (label) => `
  <div class="rate"><span class="q">${label}</span>
    <span class="boxes">${[1, 2, 3, 4, 5].map((n) => `<span class="box">${n}</span>`).join("")}</span>
  </div>`;
const lineField = (label) => `<div class="field"><span class="q">${label}</span><span class="line"></span></div>`;

/** The app's translation of one sentence and its rating boxes, worded in the sheet's language. */
function translationBlock(S, t, { withLabel = true } = {}) {
  const r = t.result || {};
  return `
            ${withLabel ? `<div class="label">${esc(S.appTranslation)}</div>` : ""}
            ${t.error ? `<div class="err">Error: ${esc(t.error)}</div>` : `
            <div class="answer">${esc(r.translatedText)}</div>
            ${r.phonetic ? `<div class="small"><b>${esc(S.pronunciation)}</b> ${esc(r.phonetic)}</div>` : ""}
            ${r.note ? `<div class="small"><b>${esc(S.note)}</b> ${esc(r.note)}</div>` : ""}
            ${r.alternatives?.length ? `<div class="small"><b>${esc(S.couldAlsoMean)}</b> ${r.alternatives.map((a) => `${esc(a.meaning)}${a.language ? ` (${esc(a.language)})` : ""}`).join(" · ")}</div>` : ""}`}
            <div class="ratings">
              ${scale(esc(S.rateMeaning))}
              ${scale(esc(S.rateNatural))}
              ${t.group === "double" ? scale(esc(S.rateAlternatives)) : ""}
              ${lineField(esc(S.betterTranslation))}
            </div>`;
}

/** The start of the legal assistant's answer and its rating boxes. */
function legalBlock(S, m) {
  return `
        <div class="label">${esc(S.appAnswer)}</div>
        ${m.error ? `<div class="err">Error: ${esc(m.error)}</div>` : `<div class="answer md">${md(excerpt(m.answer, m.sentences))}</div>`}
        <div class="ratings">
          ${scale(esc(S.rateEasy))}
          ${scale(esc(S.rateNatural))}
          ${lineField(esc(S.betterWords))}
        </div>`;
}

const meaningLine = (label, ...texts) =>
  `<div class="key"><b>${esc(label)}</b> ${texts.filter(Boolean).map((x) => `<bdi>${esc(x)}</bdi>`).join(" · ")}</div>`;

/** The translations grouped by kind of text (medical, transport, …), numbered from 1. */
function byGroup(groups, translations, render) {
  let n = 0;
  return Object.keys(groups).map((g) => {
    const items = translations.map((t, i) => ({ t, i })).filter(({ t }) => t.group === g);
    if (!items.length) return "";
    return `<h2>${esc(groups[g])}</h2>` + items.map(({ t, i }) => render(t, i, ++n)).join("");
  }).join("");
}

const CSS = `
  :root { --ink:#071e27; --muted:#556; --line:#cfe6f2; --blue:#005dac; --bg:#f3faff; }
  * { box-sizing: border-box; }
  @page { size: A4; margin: 14mm 12mm; }
  body { font-family: "Segoe UI", Roboto, Arial, "Nirmala UI", "Noto Sans Devanagari", "Noto Sans Malayalam", "Noto Sans Tamil", "Latha", sans-serif; color: var(--ink); margin: 0; background: #fff; line-height: 1.45; }
  .page { max-width: 820px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { color: var(--blue); font-size: 26px; margin: 0 0 4px; }
  h2 { color: var(--blue); font-size: 19px; margin: 28px 0 8px; border-bottom: 2px solid var(--line); padding-bottom: 4px; }
  .sub { color: var(--muted); margin: 0 0 16px; }
  .intro { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
  .intro p { margin: 6px 0; }
  .who .field { margin: 10px 0; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; margin-top: 8px; }
  .item { display: flex; gap: 12px; border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; margin: 10px 0; break-inside: avoid; }
  .num { flex: 0 0 28px; height: 28px; border-radius: 50%; background: var(--blue); color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 14px; }
  .body { flex: 1; min-width: 0; }
  .label { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); margin-top: 6px; }
  .he { font-size: 19px; font-weight: 600; }
  .question { font-weight: 600; }
  .key { font-size: 13px; color: var(--muted); margin-top: 2px; }
  .answer { font-size: 16px; background: var(--bg); border-radius: 8px; padding: 8px 10px; margin-top: 2px; }
  .answer.md p { margin: 0 0 6px; } .answer.md ul, .answer.md ol { margin: 0 0 6px; padding-left: 22px; }
  .small { font-size: 13px; margin-top: 4px; }
  .err { color: #c62828; font-weight: 600; }
  .ratings { margin-top: 10px; border-top: 1px dashed var(--line); padding-top: 8px; }
  .rate { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin: 6px 0; }
  .q { font-size: 13px; }
  .boxes { display: inline-flex; gap: 6px; }
  .box { width: 30px; height: 30px; border: 1.5px solid var(--ink); border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; color: var(--muted); }
  .field { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin: 8px 0 2px; }
  .line { flex: 1 1 180px; border-bottom: 1px solid var(--ink); min-height: 22px; } /* after a long label: on its own line */
  /* All languages on one sheet: one sentence, a block per language – the answer on
     the left, small rating boxes on the right. */
  .item.multi { break-inside: auto; }
  .lang { display: flex; gap: 14px; border-top: 2px solid var(--line); margin-top: 10px; padding-top: 6px; break-inside: avoid; }
  .lang-main { flex: 1; min-width: 0; }
  .lang-rate { flex: 0 0 auto; display: flex; flex-direction: column; gap: 4px; padding-top: 22px; }
  .mini { display: flex; flex-direction: column; gap: 1px; }
  .mini .q { font-size: 11px; color: var(--muted); }
  .mini .boxes { gap: 4px; }
  .mini .box { width: 22px; height: 22px; font-size: 11px; border-width: 1.2px; border-radius: 5px; }
  .multi .answer { font-size: 15px; padding: 6px 9px; }
  .multi .field { margin-top: 6px; }
  /* The sheet with all the languages: one example per A4 page (see FIT_SCRIPT). */
  .one-per-page .page { width: 186mm; max-width: none; padding: 0; }
  .sheet-page { display: flow-root; break-after: page; }
  .sheet-page:last-child { break-after: auto; }
  .sheet-page .item.multi { margin: 0; break-inside: avoid; }
  .group-tag { color: var(--blue); font-weight: 700; }
  .lang-name { font-weight: 700; color: var(--blue); font-size: 15px; }
  .lang-name .label { display: inline; margin-left: 6px; }
  .how { margin-top: 10px; font-size: 12px; }
  .how td { padding: 4px 6px; }
  .interviewer { font-size: 13px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th, td { border: 1px solid var(--line); padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: var(--bg); }
  .bad { color: #c62828; font-weight: 700; }
  .pb { break-before: page; }
  @media print { .page { padding: 0; } .item { border-color: #999; } .noprint { display: none; } }`;

const page = ({ lang, title, body, onePerPage = false }) => `<!doctype html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${CSS}
</style></head>
<body${onePerPage ? ' class="one-per-page"' : ""}><div class="page">
${body}
</div>${onePerPage ? FIT_SCRIPT : ""}</body></html>`;

/**
 * Each .sheet-page must fill exactly one A4 page: one that is taller than the page
 * (long answers) is shrunk to fit, and made wider by as much, so it still fills
 * the page's width. The sheet is 186 mm wide (A4 minus the margins) on screen too,
 * so what is measured here is what is printed.
 */
const FIT_SCRIPT = `
<script>
(function () {
  var PAGE_HEIGHT = (297 - 2 * 14) / 25.4 * 96 - 6; // A4 minus the top and bottom margins, in CSS px
  function fit() {
    document.querySelectorAll(".sheet-page").forEach(function (p) {
      p.style.zoom = ""; p.style.width = "";
      var height = p.getBoundingClientRect().height, width = p.getBoundingClientRect().width;
      if (height <= PAGE_HEIGHT) return;
      var z = Math.floor((PAGE_HEIGHT / height) * 1000) / 1000;
      p.style.width = width / z + "px";
      p.style.zoom = String(z);
    });
  }
  fit();
  window.addEventListener("load", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
</script>`;

const interviewerFooter = () => `
    <p>Answers from a backup model (not ${esc(PRIMARY)}) usually happen when the free daily Gemini quota is used up;
    they can be weaker than what users normally get.</p>
    <p>Server: ${esc(BASE)} · generated ${esc(new Date().toISOString())}</p>
    <p><b>Next:</b> put the caregivers' corrections into the bots (data/translation-style.json and
    data/glossary.json) — see backend/LANGUAGE_TEST.md.</p>`;

/** The kind of text the app chose, red when it isn't the group the sentence was written for. */
const chosenKind = (t) => {
  const r = t.result || {};
  const ok = t.group === "double" || r.category === t.group;
  return `<span class="${ok ? "" : "bad"}">${esc(r.category || "error")}</span>`;
};
const otherMeanings = (t) => (t.result?.alternatives?.length ? esc(t.result.alternatives.map((a) => a.meaning).join(" · ")) : "—");
const modelCell = (x) => `<span class="${x.model && x.model !== PRIMARY ? "bad" : ""}">${esc(x.model || (x.error ? "error" : "—"))}</span>`;

/** One language's sheet. */
function buildHtml({ test, translations, legal, contractName, date, forRaters = false }) {
  const S = test.sheet;
  const trItems = byGroup(S.groups, translations, (t, i, n) => `
        <div class="item">
          <div class="num">${n}</div>
          <div class="body">
            <div class="label">${esc(S.original)}</div>
            <div class="he" dir="auto">${esc(t.he)}</div>
            ${meaningLine(S.meaning, t.en)}
            ${translationBlock(S, t)}
          </div>
        </div>`);

  const legalItems = legal.map((m, i) => `
    <div class="item">
      <div class="num">${i + 1}</div>
      <div class="body">
        <div class="label">${esc(S.question)}</div>
        <div class="question">${esc(m.question)}</div>
        ${m.en || m.he ? meaningLine(S.meaning, m.en, m.he) : ""}
        ${legalBlock(S, m)}
      </div>
    </div>`).join("");

  const summaryRows = translations.map((t, i) => `<tr><td>${i + 1}</td><td dir="auto">${esc(t.he)}</td>
      <td>${esc(t.group === "double" ? "—" : t.group)}</td><td>${chosenKind(t)}</td><td>${otherMeanings(t)}</td>
      <td>${modelCell(t.result || t)}</td></tr>`).join("");

  return page({ lang: test.readerLanguage, title: S.title, body: `
  <h1>${esc(S.title)}</h1>
  <p class="sub">${esc(fill(S.subtitle, { date, translations: translations.length, questions: legal.length }))}</p>

  <div class="intro">
    ${md(S.intro)}
    <div class="legend">${S.scale.map((label, i) => `<span><b>${i + 1}</b> = ${esc(label)}</span>`).join("")}</div>
  </div>

  <div class="who">
    ${S.who.map((label) => lineField(esc(label))).join("\n    ")}
  </div>

  <h1 style="margin-top:28px">${esc(S.part1)}</h1>
  <p class="sub">${esc(S.part1Sub)}</p>
  ${trItems}

  <h1 class="pb" style="margin-top:28px">${esc(S.part2)}</h1>
  <p class="sub">${esc(fill(S.part2Sub, { contract: contractName || "demo contract" }))}</p>
  ${legalItems}

  ${forRaters ? "" : `<div class="pb interviewer">
    <h2>For the interviewer (not for raters)</h2>
    <p>Kind of text the app chose on its own, compared with the group the sentence was written for. Red = different.</p>
    <table><thead><tr><th>#</th><th>Input</th><th>Group</th><th>App chose</th><th>Could also mean</th><th>Model</th></tr></thead>
    <tbody>${summaryRows}</tbody></table>
    <p><b>Legal answers by model:</b> ${legal.map((m, i) => `${i + 1}: ${modelCell(m)}`).join(" · ")}</p>
    ${interviewerFooter()}
  </div>`}` });
}

/**
 * All the languages on one sheet: each Hebrew sentence (and each legal question)
 * once, with every language's answer under it, rated in that language's words.
 * A rater who speaks several of the languages rates them all on one sheet.
 */
function buildCombinedHtml({ runs, combined: C, contractName, date, forRaters = false }) {
  const names = runs.map((r) => r.test.nativeName || r.test.language).join(" · ");
  const nativePart = (label) => String(label).split(" · ")[0]; // "क्या मतलब सही है? · Is the meaning correct?" → the first part
  const langHead = (test) =>
    `<div class="lang-name">${esc(test.nativeName || test.language)}${test.nativeName && test.nativeName !== test.language ? ` <span class="label">${esc(test.language)}</span>` : ""}</div>`;
  const mini = (label) => `<div class="mini"><span class="q">${esc(label)}</span>
              <span class="boxes">${[1, 2, 3, 4, 5].map((n) => `<span class="box">${n}</span>`).join("")}</span></div>`;

  // One page per example: the Hebrew sentence, then every language's answer.
  const part1Head = `<h1>${esc(C.part1)}</h1>
  <p class="sub">${esc(fill(C.part1Sub, { languages: names }))}</p>`;
  const trItems = runs[0].translations.map((t, i) => {
    const n = i + 1;
    const blocks = runs.map(({ test, translations }) => {
      const S = test.sheet;
      const x = translations[i] || {};
      const r = x.result || {};
      return `
          <div class="lang">
            <div class="lang-main">
              ${langHead(test)}
              ${x.error ? `<div class="err">Error: ${esc(x.error)}</div>` : `
              <div class="answer">${esc(r.translatedText)}</div>
              ${r.phonetic ? `<div class="small"><b>${esc(S.pronunciation)}</b> ${esc(r.phonetic)}</div>` : ""}
              ${r.note ? `<div class="small"><b>${esc(S.note)}</b> ${esc(r.note)}</div>` : ""}
              ${r.alternatives?.length ? `<div class="small"><b>${esc(S.couldAlsoMean)}</b> ${r.alternatives.map((a) => `${esc(a.meaning)}${a.language ? ` (${esc(a.language)})` : ""}`).join(" · ")}</div>` : ""}`}
              ${lineField(esc(S.betterTranslation))}
            </div>
            <div class="lang-rate">
              ${mini(C.rateMeaning)}
              ${mini(C.rateNatural)}
              ${t.group === "double" ? mini(C.rateAlternatives) : ""}
            </div>
          </div>`;
    });
    return `
      <section class="sheet-page">
        ${i === 0 ? part1Head : ""}
        <div class="item multi">
          <div class="num">${n}</div>
          <div class="body">
            <div class="label"><span class="group-tag">${esc(C.groups[t.group] || t.group)}</span> · ${esc(C.original)}</div>
            <div class="he" dir="auto">${esc(t.he)}</div>
            ${meaningLine(C.meaning, t.en)}
            ${blocks.join("")}
          </div>
        </div>
      </section>`;
  }).join("");

  const legalItems = runs[0].legal.map((first, i) => {
    const blocks = runs.map(({ test, legal }) => {
      const S = test.sheet;
      const m = legal[i] || {};
      return `
          <div class="lang">
            <div class="lang-main">
              ${langHead(test)}
              <div class="question">${esc(m.question)}</div>
              <div class="label">${esc(S.appAnswer)}</div>
              ${m.error ? `<div class="err">Error: ${esc(m.error)}</div>` : `<div class="answer md">${md(excerpt(m.answer, m.sentences))}</div>`}
              ${lineField(esc(S.betterWords))}
            </div>
            <div class="lang-rate">
              ${mini(C.rateEasy)}
              ${mini(C.rateNatural)}
            </div>
          </div>`;
    });
    return `
      <section class="sheet-page">
        ${i === 0 ? `<h1>${esc(C.part2)}</h1>
        <p class="sub">${esc(fill(C.part2Sub, { contract: contractName || "demo contract" }))}</p>` : ""}
        <div class="item multi">
          <div class="num">${i + 1}</div>
          <div class="body">
            <div class="label">${esc(C.question)}</div>
            ${meaningLine(C.meaning, first.en, first.he)}
            ${blocks.join("")}
          </div>
        </div>
      </section>`;
  }).join("");

  const summaryRows = runs[0].translations.map((t, i) => `<tr><td>${i + 1}</td><td dir="auto">${esc(t.he)}</td>
      <td>${esc(t.group === "double" ? "—" : t.group)}</td>
      ${runs.map(({ translations }) => `<td>${chosenKind(translations[i])}<br>${otherMeanings(translations[i])}</td>`).join("")}</tr>`).join("");

  // What the scores mean, in each language (from that language's own sheet).
  const howTable = `
    <table class="how"><thead><tr><th></th><th>1 – 5</th><th>${esc(C.rateMeaning)}</th><th>${esc(C.rateNatural)}</th><th>${esc(C.rateEasy)}</th></tr></thead>
    <tbody>${runs.map(({ test }) => {
      const S = test.sheet;
      return `<tr><td><b>${esc(test.nativeName || test.language)}</b><br>${esc(S.onlyYours || "")}</td>
        <td>${S.scale.map((label, i) => `${i + 1} = ${esc(label.split(" / ")[0])}`).join("<br>")}</td>
        <td>${esc(nativePart(S.rateMeaning))}</td><td>${esc(nativePart(S.rateNatural))}</td><td>${esc(nativePart(S.rateEasy))}</td></tr>`;
    }).join("")}</tbody></table>`;

  return page({ lang: "en", title: C.title, onePerPage: true, body: `
  <section class="sheet-page">
  <h1>${esc(C.title)}</h1>
  <p class="sub">${esc(fill(C.subtitle, { languages: names, date, translations: runs[0].translations.length, questions: runs[0].legal.length }))}</p>

  <div class="intro">
    ${md(C.intro)}
    <div class="legend">${C.scale.map((label, i) => `<span><b>${i + 1}</b> = ${esc(label)}</span>`).join("")}</div>
    ${howTable}
  </div>

  <div class="who">
    ${C.who.map((label) => lineField(esc(label))).join("\n    ")}
  </div>
  </section>
  ${trItems}
  ${legalItems}

  ${forRaters ? "" : `<section class="sheet-page interviewer">
    <h2>For the interviewer (not for raters)</h2>
    <p>Per language: the kind of text the app chose (red = not the group the sentence was written for), then "could also mean".</p>
    <table><thead><tr><th>#</th><th>Input</th><th>Group</th>${runs.map(({ test }) => `<th>${esc(test.language)}</th>`).join("")}</tr></thead>
    <tbody>${summaryRows}</tbody></table>
    ${runs.map(({ test, translations, legal }) => {
      const backup = [...translations.map((t) => t.result || t), ...legal].filter((x) => x.model && x.model !== PRIMARY).length;
      return `<p><b>${esc(test.language)}:</b> ${backup ? `<span class="bad">${backup} answers from a backup model</span>` : "all answers from the main model"}.</p>`;
    }).join("")}
    ${interviewerFooter()}
  </section>`}` });
}

// ── PDF ──────────────────────────────────────────────────────────────────────
/** Edge or Chrome on this computer (Edge comes with Windows). */
function findBrowser() {
  const win = (dir, rest) => (dir ? path.join(dir, rest) : null);
  const candidates = process.platform === "win32"
    ? [
        win(process.env["ProgramFiles(x86)"], "Microsoft\\Edge\\Application\\msedge.exe"),
        win(process.env.ProgramFiles, "Microsoft\\Edge\\Application\\msedge.exe"),
        win(process.env.ProgramFiles, "Google\\Chrome\\Application\\chrome.exe"),
        win(process.env["ProgramFiles(x86)"], "Google\\Chrome\\Application\\chrome.exe"),
        win(process.env.LOCALAPPDATA, "Google\\Chrome\\Application\\chrome.exe"),
      ]
    : process.platform === "darwin"
      ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"]
      : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"];
  return [process.env.BROWSER_PATH, ...candidates].find((p) => p && fs.existsSync(p)) || null;
}

/** Prints an HTML file to PDF with a headless Edge / Chrome. @returns {string|null} why it didn't work, or null */
function printPdf(htmlFile, pdfFile) {
  const browser = findBrowser();
  if (!browser) return "no Edge or Chrome found (set BROWSER_PATH to the browser's .exe)";
  // Its own profile, so an open browser window doesn't get in the way.
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "careconnect-langtest-"));
  try {
    fs.rmSync(pdfFile, { force: true });
    execFileSync(browser, [
      "--headless", "--disable-gpu", "--no-first-run", `--user-data-dir=${profile}`,
      ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), // Linux as root (e.g. a server) needs it
      "--no-pdf-header-footer", "--print-to-pdf-no-header", // no date / file name on every page (new and old browsers)
      `--print-to-pdf=${pdfFile}`, pathToFileURL(htmlFile).href,
    ], { stdio: "ignore", timeout: 120_000 });
    return fs.existsSync(pdfFile) ? null : "the browser didn't write it";
  } catch (err) {
    return String(err.message).split("\n")[0];
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

// ── Run ──────────────────────────────────────────────────────────────────────
const TESTS_FILE = path.join(__dirname, "../data/language-tests.json");

/**
 * The tests asked for: each with the shared sentences + that language's sheet
 * wording and legal questions. "all" = every language in the file.
 */
function loadTests() {
  const { translations, languages, combined } = JSON.parse(fs.readFileSync(TESTS_FILE, "utf8"));
  const codes = ALL ? Object.keys(languages) : CODES.length ? [...new Set(CODES)] : ["tl"];
  const tests = codes.map((code) => {
    const lang = languages[code];
    if (!lang) {
      throw new Error(`No test for "${code}" in data/language-tests.json. Available: ${Object.keys(languages).join(", ")} (or all)`);
    }
    return { ...lang, readerLanguage: code, translations: lang.translations || translations };
  });
  return { tests, combined, all: codes.length === Object.keys(languages).length };
}

/** Writes a sheet's HTML (with the interviewer's page) and, for the raters, its PDF (without). */
function writeSheet(base, build) {
  fs.writeFileSync(`${base}.html`, build(false));
  let pdf = null;
  if (!NO_PDF) {
    const ratersHtml = `${base}.raters.html`;
    fs.writeFileSync(ratersHtml, build(true));
    const problem = printPdf(ratersHtml, `${base}.pdf`);
    fs.rmSync(ratersHtml, { force: true });
    if (problem) console.log(`(No PDF: ${problem}. Print the HTML from the browser instead.)`);
    else pdf = `${base}.pdf`;
  }
  return { html: `${base}.html`, pdf };
}

async function main() {
  const { tests, combined, all } = loadTests();
  const signIn = await api("/api/auth/request-code", { phone: "123" }).catch((err) => {
    if (err.blocked || /certificate/.test(err.message)) throw err;
    throw new Error(`Could not sign in as the demo account (${err.message}). Is DEMO_LOGIN=true on that server?`);
  });
  if (!signIn.token) throw new Error("The demo login didn't return a token. Is DEMO_LOGIN=true on that server?");
  token = signIn.token;

  const { contract } = await api("/api/legal/contract");
  if (!contract) console.warn("⚠ The demo account has no contract: run `npm run demo:reset` first for contract-based answers.");

  const files = [];
  const runs = [];
  let failed = 0;
  for (const test of tests) {
    const result = await runTest(test, contract);
    files.push(result.file);
    runs.push(result.run);
    failed += result.failed;
  }

  // Several languages: also one sheet with all of them together.
  if (runs.length > 1 && combined) {
    const date = runs[0].date;
    const name = all ? "all-languages" : runs.map((r) => r.test.language.toLowerCase()).join("-");
    console.log(`\nOne sheet with ${runs.map((r) => r.test.language).join(", ")} together`);
    files.push(writeSheet(path.join(OUT_DIR, `language-test-${name}-${date}`), (forRaters) =>
      buildCombinedHtml({ runs, combined, contractName: contract?.fileName, date, forRaters })));
  }

  const retry = `npm.cmd run language-test -- ${[...args.filter((a) => a !== "--retry-failed"), "--retry-failed"].join(" ")}`;
  console.log(`\nDone${failed ? ` (${failed} failed — run again with:  ${retry})` : ""}.`);
  const pdfs = files.filter((f) => f.pdf).map((f) => f.pdf);
  if (pdfs.length) console.log(`For the raters, ready to print:\n  ${pdfs.join("\n  ")}`);
  console.log(`With the interviewer's last page (open in the browser, print with Ctrl+P):\n  ${files.map((f) => f.html).join("\n  ")}`);
}

/** Runs one language's test and writes its sheet. @returns {{ file: { html, pdf }, run: object, failed: number }} */
async function runTest(test, contract) {
  console.log(`\nLanguage test (${test.language}) against ${BASE}`);
  const date = new Date().toISOString().slice(0, 10);
  const base = path.join(OUT_DIR, `language-test-${test.language.toLowerCase()}-${date}`);
  let previous = null;
  if (RETRY_FAILED) {
    try {
      previous = JSON.parse(fs.readFileSync(`${base}.json`, "utf8"));
      console.log("Re-running only the items that failed in today's run.");
    } catch {
      console.log("No earlier run from today found: running everything.");
    }
  }
  const prevTr = (t) => previous?.translations?.find((x) => x.he === t.he && x.result && !x.error);
  const prevLegal = (q) => previous?.legal?.find((x) => x.question === q && x.answer && !x.error);

  const translations = [];
  const legal = [];
  const saveAnswers = () => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(`${base}.json`, JSON.stringify({ server: BASE, date, translations, legal }, null, 2));
  };
  // Blocked by something in between: every next request would fail too, so keep
  // what worked (--retry-failed won't ask for it again) and stop.
  const stopIfBlocked = (err) => {
    if (err.blocked) { saveAnswers(); throw err; }
  };

  for (const [i, t] of test.translations.entries()) {
    const kept = prevTr(t);
    if (kept) { translations.push(kept); continue; }
    process.stdout.write(`Translation ${i + 1}/${test.translations.length} (${t.group}) … `);
    try {
      const result = await api("/api/translate", {
        text: t.he, targetLanguage: test.language, readerLanguage: test.readerLanguage, save: false,
      });
      translations.push({ ...t, result });
      console.log(`${result.translatedText.slice(0, 60)}${result.model && result.model !== PRIMARY ? `  [${result.model}]` : ""}`);
    } catch (err) {
      stopIfBlocked(err);
      translations.push({ ...t, error: err.message });
      console.log(`FAILED: ${err.message}`);
    }
    await sleep(PAUSE_MS);
  }

  // A fresh conversation, unless we continue one that has answers: then the server
  // still has the earlier questions, so the follow-ups keep their context.
  if (!previous?.legal?.some((x) => x.answer)) {
    await api("/api/legal/clear-history", {}).catch((err) => { stopIfBlocked(err); throw err; });
  }
  for (const [i, item] of test.legal.entries()) {
    const { question } = item;
    // The meanings (en, he) always come from the data file, also for answers kept from an earlier run.
    const kept = prevLegal(question);
    if (kept) { legal.push({ ...kept, ...item }); continue; }
    process.stdout.write(`Legal ${i + 1}/${test.legal.length} … `);
    try {
      const r = await api("/api/legal/ask", { question, language: test.language });
      legal.push({ ...item, answer: r.answer, sources: r.sources, model: r.model });
      console.log(`${r.answer.length} chars${r.model && r.model !== PRIMARY ? `  [${r.model}]` : ""}`);
    } catch (err) {
      stopIfBlocked(err);
      legal.push({ ...item, error: err.message });
      console.log(`FAILED: ${err.message}`);
    }
    await sleep(PAUSE_MS);
  }

  saveAnswers();
  const sheet = { test, translations, legal, contractName: contract?.fileName, date };
  const file = writeSheet(base, (forRaters) => buildHtml({ ...sheet, forRaters }));
  return { file, run: { test, translations, legal, date }, failed: [...translations, ...legal].filter((x) => x.error).length };
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`);
  if (err.blocked) {
    console.error(`\nSomething between this computer and ${BASE} blocks the requests: usually the network\n` +
      `(a school or work firewall), an antivirus, or the site's protection against automated requests.\n` +
      `Run the backend on this computer instead: \`npm run dev\` in a second window, then this command\n` +
      `without the URL. Or try another network (e.g. your phone's hotspot). Add --retry-failed at the end:\n` +
      `the answers so far are kept. See LANGUAGE_TEST.md, "If it doesn't run".`);
  }
  process.exit(1);
});
