/**
 * scripts/usage-report.js  —  `npm run usage:report`
 *
 * The usage KPIs, measured by the app (see services/usage.js), for the last 30 days
 * (Israel days; the demo account is left out):
 *   - active users, time in the app, sessions, pages viewed
 *   - per user: days used, minutes per day, pages per day, sessions
 *   - per user: minutes in each of the 5 bottom-bar sections
 *   - per page: views, users, hours
 *
 *   npm run usage:report                      last 30 days
 *   npm run usage:report -- --days 7          last 7 days
 *   npm run usage:report -- --csv usage.csv   also writes one row per user per day
 *                                             (opens in Excel / Google Sheets)
 *
 * Users are shown by their phone (or email, for email sign-ins). The CSV has them too:
 * keep it private.
 */

require("dotenv").config();

const fs = require("fs");
const db = require("../services/db");

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const DAYS = Math.max(1, Math.min(365, Number(arg("--days")) || 30));
const CSV = arg("--csv");

const fmt = (n, digits = 0) => Number(n ?? 0).toFixed(digits);
const pad = (v, n) => String(v).padEnd(n);
const lpad = (v, n) => String(v).padStart(n);

async function main() {
  const since = `(now() AT TIME ZONE 'Asia/Jerusalem')::date - ${DAYS - 1}`;
  const { rows: [total] } = await db.query(
    `SELECT COUNT(DISTINCT user_id) AS users, COUNT(*) AS user_days,
            COALESCE(SUM(sessions), 0) AS sessions, COALESCE(SUM(pages_viewed), 0) AS pages,
            COALESCE(SUM(active_minutes), 0) AS minutes
     FROM usage_daily WHERE day >= ${since}`
  );
  const { rows: [perDay] } = await db.query(
    `SELECT COALESCE(AVG(n), 0) AS avg_users FROM (
       SELECT d::date AS day, COUNT(u.user_id) AS n
       FROM generate_series(${since}, (now() AT TIME ZONE 'Asia/Jerusalem')::date, '1 day') d
       LEFT JOIN usage_daily u ON u.day = d::date GROUP BY 1) x`
  );
  const { rows: users } = await db.query(
    `SELECT who, COUNT(*) AS days, SUM(sessions) AS sessions,
            AVG(active_minutes) AS min_per_day, AVG(pages_viewed) AS pages_per_day, MAX(day) AS last_day
     FROM usage_daily WHERE day >= ${since}
     GROUP BY user_id, who ORDER BY SUM(active_minutes) DESC`
  );
  // Minutes per bottom-bar section, per user (the view's rules, for these days).
  const { rows: sections } = await db.query(
    `SELECT COALESCE(u.phone, u.email) AS who,
            SUM(v.active_seconds) FILTER (WHERE v.page = 'Translator') / 60.0 AS translator,
            SUM(v.active_seconds) FILTER (WHERE v.page = 'Assistant') / 60.0 AS assistant,
            SUM(v.active_seconds) FILTER (WHERE v.page IN ('Home', 'Payslips', 'Remittance')
              OR (v.page LIKE 'Info:%' AND v.page NOT IN ('Info:privacy', 'Info:terms', 'Info:disclaimer'))) / 60.0 AS home,
            SUM(v.active_seconds) FILTER (WHERE v.page = 'Community') / 60.0 AS community,
            SUM(v.active_seconds) FILTER (WHERE v.page IN ('Tasks', 'Journal')) / 60.0 AS personal
     FROM usage_page_views v JOIN users u ON u.id = v.user_id
     WHERE NOT u.is_demo AND (v.started_at AT TIME ZONE 'Asia/Jerusalem')::date >= ${since}
     GROUP BY v.user_id, u.phone, u.email
     ORDER BY SUM(v.active_seconds) DESC`
  );
  const { rows: pages } = await db.query(
    `SELECT v.page, COUNT(*) AS views, COUNT(DISTINCT v.user_id) AS users,
            SUM(v.active_seconds) / 3600.0 AS hours, AVG(v.active_seconds) AS avg_sec
     FROM usage_page_views v JOIN users u ON u.id = v.user_id
     WHERE NOT u.is_demo AND (v.started_at AT TIME ZONE 'Asia/Jerusalem')::date >= ${since}
     GROUP BY v.page ORDER BY SUM(v.active_seconds) DESC`
  );

  const sessions = Number(total.sessions);
  console.log(`\nCareConnect usage, last ${DAYS} days (Israel time; the demo account left out)\n`);
  console.log(`Users who used the app:   ${total.users}   (per day on average: ${fmt(perDay.avg_users, 1)})`);
  console.log(`Time in the app:          ${fmt(total.minutes / 60, 1)} hours in all` +
    (Number(total.user_days) ? `   · per user per day used: ${fmt(total.minutes / total.user_days, 1)} min` : ""));
  console.log(`Sessions:                 ${sessions}` +
    (sessions ? `   · average ${fmt(total.minutes / sessions, 1)} min and ${fmt(total.pages / sessions, 1)} pages each` : ""));
  console.log(`Pages viewed:             ${total.pages}`);

  if (users.length) {
    const width = Math.max(10, ...users.map((u) => String(u.who).length + 2));
    console.log(`\nPer user`);
    console.log(`${pad("user", width)}${lpad("days", 6)}${lpad("min/day", 9)}${lpad("pages/day", 11)}${lpad("sessions", 10)}  last used`);
    for (const u of users) {
      console.log(`${pad(u.who, width)}${lpad(u.days, 6)}${lpad(fmt(u.min_per_day, 1), 9)}${lpad(fmt(u.pages_per_day, 1), 11)}${lpad(u.sessions, 10)}  ${u.last_day.toISOString().slice(0, 10)}`);
    }
  }
  if (sections.length) {
    const width = Math.max(10, ...sections.map((u) => String(u.who).length + 2));
    const cols = ["translator", "assistant", "home", "community", "personal"];
    console.log(`\nMinutes per section (Home includes the guides, Payslips and Remittance; Personal = Tasks + Journal)`);
    console.log(pad("user", width) + cols.map((c) => lpad(c[0].toUpperCase() + c.slice(1), 12)).join(""));
    for (const u of sections) console.log(pad(u.who, width) + cols.map((c) => lpad(fmt(u[c], 1), 12)).join(""));
  }
  if (pages.length) {
    console.log(`\nPer page`);
    console.log(`${pad("page", 24)}${lpad("views", 7)}${lpad("users", 7)}${lpad("hours", 8)}${lpad("avg sec", 9)}`);
    for (const p of pages) {
      console.log(`${pad(p.page, 24)}${lpad(p.views, 7)}${lpad(p.users, 7)}${lpad(fmt(p.hours, 2), 8)}${lpad(fmt(p.avg_sec), 9)}`);
    }
  }
  if (!users.length) console.log("\nNo usage measured yet in these days.");

  if (CSV) {
    const { rows } = await db.query(
      `SELECT who, to_char(day, 'YYYY-MM-DD') AS day, sessions, pages_viewed, active_minutes
       FROM usage_daily WHERE day >= ${since} ORDER BY day, who`
    );
    const lines = ["who,day,sessions,pages_viewed,active_minutes", ...rows.map((r) => [r.who, r.day, r.sessions, r.pages_viewed, r.active_minutes].join(","))];
    fs.writeFileSync(CSV, lines.join("\n") + "\n");
    console.log(`\nWrote ${rows.length} rows (one per user per day) to ${CSV}`);
  }
  console.log("");
  await db.pool.end();
}

main().catch(async (err) => {
  console.error(err.code === "42P01" ? "The usage tables aren't there yet: run db/schema.sql in Supabase first." : err.message);
  await db.pool.end().catch(() => {});
  process.exit(1);
});
