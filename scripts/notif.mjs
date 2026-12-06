// Dev helper: inspect notification counts for a request.
// Usage: node scripts/notif.mjs <requestId>
import { DatabaseSync } from "node:sqlite";

const id = Number(process.argv[2]);
const db = new DatabaseSync("data/bloodlink.db");
db.exec("PRAGMA journal_mode = WAL;");

const total = db
  .prepare("SELECT COUNT(*) AS c FROM notifications WHERE request_id = ?")
  .get(id);
const dupes = db
  .prepare(
    `SELECT user_id, COUNT(*) AS n FROM notifications
     WHERE request_id = ? GROUP BY user_id HAVING n > 1`,
  )
  .all(id);
const byRegion = db
  .prepare(
    `SELECT d.region, COUNT(*) AS n FROM notifications n
     JOIN users u ON u.id = n.user_id
     JOIN donor_profiles d ON d.user_id = u.id
     WHERE n.request_id = ? GROUP BY d.region ORDER BY n DESC`,
  )
  .all(id);

console.log({ request: id, total: total.c, duplicates: dupes, byRegion });
db.close();
