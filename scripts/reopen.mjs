// Dev helper: force a request back to `open` so escalation can be re-tested.
// Usage: node scripts/reopen.mjs <requestId>
import { DatabaseSync } from "node:sqlite";

const id = Number(process.argv[2]);
if (!Number.isFinite(id)) {
  console.error("usage: node scripts/reopen.mjs <requestId>");
  process.exit(1);
}

const db = new DatabaseSync("data/bloodlink.db");
db.exec("PRAGMA journal_mode = WAL;");
db.prepare("UPDATE blood_requests SET status = 'open', escalation_level = 0 WHERE id = ?").run(id);
console.log(db.prepare("SELECT id, status, escalation_level, created_at FROM blood_requests WHERE id = ?").get(id));
db.close();
