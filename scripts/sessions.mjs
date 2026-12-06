// Dev helper: show live sessions and their expiry.
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/bloodlink.db");
db.exec("PRAGMA journal_mode = WAL;");

const rows = db
  .prepare(
    `SELECT s.token, u.email, s.expires_at,
            datetime(s.expires_at/1000, 'unixepoch') AS expires
     FROM sessions s JOIN users u ON u.id = s.user_id
     ORDER BY s.expires_at DESC`,
  )
  .all();
console.log("now:", new Date().toISOString());
console.log("sessions:", rows.length);
for (const r of rows) console.log(" ", r.email, "| expires", r.expires, "|", String(r.token).slice(0, 8) + "…");
db.close();
