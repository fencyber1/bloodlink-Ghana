import { DatabaseSync } from "node:sqlite";
import { scryptSync } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BLOOD_TYPES } from "./blood";

// Serverless hosts (Vercel) mount the project folder read-only, so SQLite has
// to live in the writable temp dir there. It is ephemeral (resets when the
// function instance restarts) but keeps the demo app functional. Set
// BLOODLINK_DATA_DIR to point at a persistent volume when one exists.
const DB_DIR =
  process.env.BLOODLINK_DATA_DIR ??
  (process.env.VERCEL
    ? path.join(os.tmpdir(), "bloodlink-data")
    : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DB_DIR, "bloodlink.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  phone         TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'donor',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS donor_profiles (
  user_id            INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  blood_type         TEXT    NOT NULL,
  region             TEXT    NOT NULL,
  city               TEXT    NOT NULL,
  gender             TEXT,
  date_of_birth      TEXT,
  weight_kg          INTEGER,
  last_donation_date TEXT,
  available          INTEGER NOT NULL DEFAULT 1,
  health_ok          INTEGER NOT NULL DEFAULT 1,
  notes              TEXT
);

CREATE TABLE IF NOT EXISTS hospital_profiles (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  facility_name TEXT NOT NULL,
  region        TEXT NOT NULL,
  city          TEXT NOT NULL,
  license_no    TEXT
);

CREATE TABLE IF NOT EXISTS blood_requests (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  created_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  hospital_name   TEXT    NOT NULL,
  contact_phone   TEXT    NOT NULL,
  patient_name    TEXT    NOT NULL,
  blood_type      TEXT    NOT NULL,
  units_needed    INTEGER NOT NULL,
  units_fulfilled INTEGER NOT NULL DEFAULT 0,
  urgency         TEXT    NOT NULL DEFAULT 'urgent',
  region          TEXT    NOT NULL,
  city            TEXT    NOT NULL,
  needed_by       TEXT,
  notes           TEXT,
  status          TEXT    NOT NULL DEFAULT 'open',
  escalation_level INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_requests_status ON blood_requests(status, urgency);

CREATE TABLE IF NOT EXISTS responses (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
  donor_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status     TEXT    NOT NULL DEFAULT 'pledged',
  message    TEXT,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (request_id, donor_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id INTEGER REFERENCES blood_requests(id) ON DELETE CASCADE,
  message    TEXT    NOT NULL,
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blood_stock (
  facility_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blood_type  TEXT    NOT NULL,
  units       INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (facility_id, blood_type)
);
`;

/** Ghana facilities and donor pool used by the matching engine. */
const SEED_DONORS: Array<{
  name: string;
  email: string;
  phone: string;
  blood: string;
  region: string;
  city: string;
  available: number;
  last: string | null;
}> = [
  { name: "Kwame Mensah", email: "kwame@bloodlink.gh", phone: "024 111 2233", blood: "O-", region: "Greater Accra", city: "Accra", available: 1, last: null },
  { name: "Ama Serwaa", email: "ama@bloodlink.gh", phone: "054 442 8891", blood: "O+", region: "Greater Accra", city: "Tema", available: 1, last: "2026-01-10" },
  { name: "Yaw Boateng", email: "yaw@bloodlink.gh", phone: "020 776 5512", blood: "A+", region: "Ashanti", city: "Kumasi", available: 1, last: null },
  { name: "Abena Osei", email: "abena@bloodlink.gh", phone: "026 330 1188", blood: "A-", region: "Ashanti", city: "Obuasi", available: 1, last: "2026-03-02" },
  { name: "Kojo Asante", email: "kojo@bloodlink.gh", phone: "055 908 4471", blood: "B+", region: "Northern", city: "Tamale", available: 1, last: null },
  { name: "Fatima Alhassan", email: "fatima@bloodlink.gh", phone: "024 665 3390", blood: "B-", region: "Northern", city: "Yendi", available: 1, last: "2025-11-20" },
  { name: "Akosua Danso", email: "akosua@bloodlink.gh", phone: "050 224 7719", blood: "AB+", region: "Greater Accra", city: "Madina", available: 1, last: null },
  { name: "Kofi Adjei", email: "kofi@bloodlink.gh", phone: "027 551 6642", blood: "O+", region: "Western", city: "Takoradi", available: 1, last: "2026-05-15" },
  { name: "Esi Kooma", email: "esi@bloodlink.gh", phone: "059 118 2204", blood: "A+", region: "Central", city: "Cape Coast", available: 1, last: null },
  { name: "Nii Armah", email: "nii@bloodlink.gh", phone: "023 447 9903", blood: "O-", region: "Greater Accra", city: "Teshie", available: 1, last: "2026-02-11" },
  { name: "Adwoa Frimpong", email: "adwoa@bloodlink.gh", phone: "056 772 3315", blood: "B+", region: "Eastern", city: "Koforidua", available: 1, last: null },
  { name: "Ibrahim Sule", email: "ibrahim@bloodlink.gh", phone: "024 990 5527", blood: "AB-", region: "Northern", city: "Tamale", available: 1, last: "2025-12-30" },
  { name: "Gifty Owusu", email: "gifty@bloodlink.gh", phone: "053 664 1176", blood: "A-", region: "Western North", city: "Bibiani", available: 1, last: null },
  { name: "Selorm Tay", email: "selorm@bloodlink.gh", phone: "021 335 8847", blood: "O+", region: "Volta", city: "Ho", available: 1, last: "2026-04-08" },
  { name: "Nana Poku", email: "nana@bloodlink.gh", phone: "028 776 0091", blood: "B-", region: "Bono", city: "Sunyani", available: 1, last: null },
  { name: "Hajia Mariam", email: "mariam@bloodlink.gh", phone: "055 123 4477", blood: "A+", region: "Upper East", city: "Bolgatanga", available: 1, last: "2026-06-01" },
  { name: "Emmanuel Tetteh", email: "emmanuel@bloodlink.gh", phone: "026 889 4410", blood: "O-", region: "Greater Accra", city: "Kasoa", available: 1, last: null },
  { name: "Yaa Asantewaa", email: "yaa@bloodlink.gh", phone: "024 556 7788", blood: "AB+", region: "Ashanti", city: "Mampong", available: 0, last: "2026-08-19" },
  { name: "Fiifi Quaye", email: "fiifi@bloodlink.gh", phone: "050 443 2219", blood: "O+", region: "Central", city: "Winneba", available: 1, last: "2026-01-25" },
  { name: "Doris Amoah", email: "doris@bloodlink.gh", phone: "027 118 5563", blood: "A+", region: "Greater Accra", city: "Dodowa", available: 1, last: null },
  { name: "Sadick Alhassan", email: "sadick@bloodlink.gh", phone: "059 664 3321", blood: "B+", region: "North East", city: "Walewale", available: 1, last: "2026-03-17" },
  { name: "Priscilla Nkansah", email: "priscilla@bloodlink.gh", phone: "024 220 9987", blood: "O-", region: "Eastern", city: "Nsawam", available: 1, last: null },
  { name: "Rashid Mohammed", email: "rashid@bloodlink.gh", phone: "056 991 2240", blood: "A-", region: "Savannah", city: "Damongo", available: 1, last: "2026-05-30" },
  { name: "Linda Appiah", email: "linda@bloodlink.gh", phone: "023 774 6612", blood: "O+", region: "Bono East", city: "Techiman", available: 1, last: null },
];

const SEED_REQUESTS: Array<{
  by: string;
  hospital: string;
  contact: string;
  patient: string;
  blood: string;
  units: number;
  urgency: string;
  region: string;
  city: string;
  notes: string;
  created: string;
}> = [
  {
    by: "hospital@korle-bu.gh",
    hospital: "Korle Bu Teaching Hospital",
    contact: "030 274 1234",
    patient: "A. Nyarko",
    blood: "O-",
    units: 4,
    urgency: "critical",
    region: "Greater Accra",
    city: "Accra",
    notes: "Road traffic accident patient in theatre. Need O- urgently.",
    created: "2026-12-03 08:15:00",
  },
  {
    by: "hospital@komfo-anokye.gh",
    hospital: "Komfo Anokye Teaching Hospital",
    contact: "032 202 3344",
    patient: "K. Bonsu",
    blood: "A+",
    units: 3,
    urgency: "urgent",
    region: "Ashanti",
    city: "Kumasi",
    notes: "Pre-scheduled surgery, blood needed before Friday.",
    created: "2026-12-02 14:40:00",
  },
  {
    by: "hospital@tamale-ctr.gh",
    hospital: "Tamale Teaching Hospital",
    contact: "037 200 5566",
    patient: "S. Iddrisu",
    blood: "B+",
    units: 2,
    urgency: "normal",
    region: "Northern",
    city: "Tamale",
    notes: "Anaemic patient requiring transfusion this week.",
    created: "2026-12-01 10:05:00",
  },
];

function hash(password: string): string {
  // Deterministic seed hash so demo logins always work on a fresh database.
  const salt = "bloodlinkseed0001";
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

/** First column helper — node:sqlite returns null-prototype objects. */
function idOf(row: unknown): number {
  return Number((row as { id: number }).id);
}

function seed(db: DatabaseSync) {
  const count = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (count.c > 0) return;

  const insertUser = db.prepare(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)",
  );
  const insertDonor = db.prepare(
    `INSERT INTO donor_profiles (user_id, blood_type, region, city, available, last_donation_date, health_ok)
     VALUES (?,?,?,?,?, ?, 1)`,
  );
  const insertHospital = db.prepare(
    `INSERT INTO hospital_profiles (user_id, facility_name, region, city) VALUES (?,?,?,?)`,
  );

  const uid = (email: string): number =>
    idOf(db.prepare("SELECT id FROM users WHERE email = ?").get(email));

  insertUser.run("System Admin", "admin@bloodlink.gh", "030 000 0000", hash("admin123"), "admin");
  insertUser.run("Kwabena Boateng", "kwabena.boateng@bloodlink.gh", "024 000 1111", hash("donor123"), "donor");
  insertDonor.run(uid("kwabena.boateng@bloodlink.gh"), "O-", "Greater Accra", "Accra", 1, null);
  insertUser.run("Korle Bu Teaching Hospital", "hospital@korle-bu.gh", "030 274 1234", hash("hospital123"), "hospital");
  insertHospital.run(
    uid("hospital@korle-bu.gh"),
    "Korle Bu Teaching Hospital",
    "Greater Accra",
    "Accra",
  );

  for (const d of SEED_DONORS) {
    const r = insertUser.run(d.name, d.email, d.phone, hash("donor123"), "donor");
    insertDonor.run(r.lastInsertRowid, d.blood, d.region, d.city, d.available, d.last);
  }

  insertUser.run("Komfo Anokye Teaching Hospital", "hospital@komfo-anokye.gh", "032 202 3344", hash("hospital123"), "hospital");
  insertHospital.run(uid("hospital@komfo-anokye.gh"), "Komfo Anokye Teaching Hospital", "Ashanti", "Kumasi");
  insertUser.run("Tamale Teaching Hospital", "hospital@tamale-ctr.gh", "037 200 5566", hash("hospital123"), "hospital");
  insertHospital.run(uid("hospital@tamale-ctr.gh"), "Tamale Teaching Hospital", "Northern", "Tamale");

  // Blood bank stock on hand, per facility. A few cells are deliberately low
  // so the low-stock warnings and "create request from stock" flow are visible.
  const insertStock = db.prepare(
    "INSERT OR REPLACE INTO blood_stock (facility_id, blood_type, units) VALUES (?,?,?)",
  );
  const SEED_STOCK: Record<string, Record<string, number>> = {
    "hospital@korle-bu.gh": {
      "O-": 2, "O+": 11, "A-": 4, "A+": 9, "B-": 1, "B+": 6, "AB-": 0, "AB+": 3,
    },
    "hospital@komfo-anokye.gh": {
      "O-": 1, "O+": 7, "A-": 3, "A+": 12, "B-": 2, "B+": 8, "AB-": 1, "AB+": 2,
    },
    "hospital@tamale-ctr.gh": {
      "O-": 0, "O+": 4, "A-": 2, "A+": 5, "B-": 3, "B+": 10, "AB-": 0, "AB+": 1,
    },
  };
  for (const [email, stock] of Object.entries(SEED_STOCK)) {
    const facilityId = uid(email);
    for (const [type, units] of Object.entries(stock)) {
      insertStock.run(facilityId, type, units);
    }
  }

  const insertRequest = db.prepare(
    `INSERT INTO blood_requests (created_by, hospital_name, contact_phone, patient_name, blood_type,
       units_needed, urgency, region, city, notes, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  );
  for (const r of SEED_REQUESTS) {
    insertRequest.run(uid(r.by), r.hospital, r.contact, r.patient, r.blood, r.units, r.urgency, r.region, r.city, r.notes, r.created);
  }

  // Notify every eligible donor whose blood type can serve the first request.
  const notify = db.prepare(
    "INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)",
  );
  const req = db
    .prepare("SELECT id, blood_type, city FROM blood_requests WHERE urgency = 'critical' LIMIT 1")
    .get() as { id: number; city: string } | undefined;
  if (req) {
    const donors = db
      .prepare(
        `SELECT u.id FROM users u JOIN donor_profiles d ON d.user_id = u.id
         WHERE d.available = 1 AND d.blood_type = ?`,
      )
      .all("O-") as Array<{ id: number }>;
    for (const d of donors) {
      notify.run(d.id, req.id, `New critical O- request near ${req.city} — your blood type is a match.`);
    }
  }
}

function create(): DatabaseSync {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  migrate(db);
  seed(db);
  return db;
}

/** Additive migrations for databases created before a column existed. */
function migrate(db: DatabaseSync) {
  const cols = db
    .prepare("PRAGMA table_info(blood_requests)")
    .all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === "escalation_level")) {
    db.exec(
      "ALTER TABLE blood_requests ADD COLUMN escalation_level INTEGER NOT NULL DEFAULT 0",
    );
  }

  // Databases seeded before blood_stock existed: backfill from the demo
  // facilities so the stock board isn't empty on an existing dev database.
  const stockCount = db
    .prepare("SELECT COUNT(*) AS c FROM blood_stock")
    .get() as { c: number };
  if (stockCount.c === 0) {
    const facilities = db
      .prepare("SELECT user_id FROM hospital_profiles")
      .all() as Array<{ user_id: number }>;
    if (facilities.length > 0) {
      const ins = db.prepare(
        "INSERT OR IGNORE INTO blood_stock (facility_id, blood_type, units) VALUES (?,?,?)",
      );
      // Deterministic spread so each facility has a mix of healthy and low cells.
      const base = [3, 9, 4, 10, 2, 7, 1, 5];
      facilities.forEach((f, fi) => {
        BLOOD_TYPES.forEach((t, ti) => {
          const units = Math.max(0, base[(ti + fi * 3) % base.length] - fi);
          ins.run(f.user_id, t, units);
        });
      });
    }
  }
}

const globalForDb = globalThis as unknown as { __bloodlink?: DatabaseSync };

export const db: DatabaseSync = globalForDb.__bloodlink ?? (globalForDb.__bloodlink = create());

export type Row = Record<string, unknown>;
