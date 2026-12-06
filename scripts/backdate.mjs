// Dev helper: age a request so escalation level 1 can be demoed on demand.
// Usage: node scripts/backdate.mjs <requestId> <hoursAgo>
import { DatabaseSync } from "node:sqlite";

const id = Number(process.argv[2]);
const hoursAgo = Number(process.argv[3]);
if (!Number.isFinite(id) || !Number.isFinite(hoursAgo)) {
  console.error("usage: node scripts/backdate.mjs <requestId> <hoursAgo>");
  process.exit(1);
}

const db = new DatabaseSync("data/bloodlink.db");
db.exec("PRAGMA journal_mode = WAL;");
db.prepare(
  "UPDATE blood_requests SET created_at = datetime('now', ?) WHERE id = ?",
).run(`-${hoursAgo} hours`, id);
const row = db
  .prepare("SELECT id, urgency, status, escalation_level, created_at FROM blood_requests WHERE id = ?")
  .get(id);
console.log(row);
db.close();
