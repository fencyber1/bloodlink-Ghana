import { db } from "./db";
import {
  BLOOD_TYPES,
  compatibleDonorTypes,
  distanceKm,
  escalationLevelFor,
  ESCALATION_HOURS,
  isEligibleToDonate,
  scopeRegions,
  type EscalationLevel,
} from "./blood";

export type RequestRow = {
  id: number;
  created_by: number | null;
  hospital_name: string;
  contact_phone: string;
  patient_name: string;
  blood_type: string;
  units_needed: number;
  units_fulfilled: number;
  urgency: string;
  region: string;
  city: string;
  needed_by: string | null;
  notes: string | null;
  status: string;
  escalation_level: number;
  created_at: string;
};

export type DonorRow = {
  id: number;
  name: string;
  phone: string;
  email: string;
  blood_type: string;
  region: string;
  city: string;
  available: number;
  last_donation_date: string | null;
  health_ok: number;
};

export function getStats() {
  const donors = db
    .prepare(
      `SELECT COUNT(*) AS c FROM donor_profiles d
       JOIN users u ON u.id = d.user_id WHERE d.available = 1`,
    )
    .get() as { c: number };
  const open = db
    .prepare("SELECT COUNT(*) AS c FROM blood_requests WHERE status = 'open'")
    .get() as { c: number };
  const regions = db
    .prepare("SELECT COUNT(DISTINCT region) AS c FROM donor_profiles")
    .get() as { c: number };
  const units = db
    .prepare("SELECT COALESCE(SUM(units_fulfilled),0) AS c FROM blood_requests")
    .get() as { c: number };
  return {
    donors: donors.c,
    openRequests: open.c,
    regions: regions.c,
    units: units.c,
  };
}

export function listOpenRequests(filters: {
  bloodType?: string;
  region?: string;
  urgency?: string;
  q?: string;
}): RequestRow[] {
  const where: string[] = ["r.status = 'open'"];
  const args: unknown[] = [];

  if (filters.bloodType) {
    where.push("r.blood_type = ?");
    args.push(filters.bloodType);
  }
  if (filters.region) {
    where.push("r.region = ?");
    args.push(filters.region);
  }
  if (filters.urgency) {
    where.push("r.urgency = ?");
    args.push(filters.urgency);
  }
  if (filters.q) {
    where.push("(r.hospital_name LIKE ? OR r.patient_name LIKE ? OR r.city LIKE ?)");
    const like = `%${filters.q}%`;
    args.push(like, like, like);
  }

  const order =
    `CASE r.urgency WHEN 'critical' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END, ` +
    `r.created_at DESC`;

  return db
    .prepare(
      `SELECT r.* FROM blood_requests r WHERE ${where.join(" AND ")} ORDER BY ${order}`,
    )
    .all(...args) as unknown as RequestRow[];
}

export function getRequest(id: number): RequestRow | undefined {
  return db.prepare("SELECT r.* FROM blood_requests r WHERE r.id = ?").get(id) as
    | RequestRow
    | undefined;
}

/** Age of a request in hours, from its `created_at` (UTC) timestamp. */
export function ageHours(createdAt: string): number {
  const created = Date.parse(createdAt.replace(" ", "T") + "Z");
  if (Number.isNaN(created)) return 0;
  return Math.max(0, (Date.now() - created) / 3600000);
}

/**
 * Compatible, currently-eligible donors, nearest match first (haversine on
 * town coordinates; ties broken by same-region then name).
 */
export function findCompatibleDonors(request: RequestRow): DonorRow[] {
  const types = compatibleDonorTypes(request.blood_type);
  if (types.length === 0) return [];

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.phone, u.email, d.blood_type, d.region, d.city,
              d.available, d.last_donation_date, d.health_ok
       FROM donor_profiles d JOIN users u ON u.id = d.user_id
       WHERE d.blood_type IN (${types.map(() => "?").join(",")})`,
    )
    .all(...types) as unknown as DonorRow[];

  const eligible = rows.filter(
    (d) => d.available === 1 && d.health_ok === 1 && isEligibleToDonate(d.last_donation_date),
  );

  return eligible.sort((a, b) => {
    const da = distanceKm(a.city, request.city);
    const dbb = distanceKm(b.city, request.city);
    if (da === null && dbb === null) return a.name.localeCompare(b.name);
    if (da === null) return 1;
    if (dbb === null) return -1;
    if (da !== dbb) return da - dbb;
    const ra = a.region === request.region ? 0 : 1;
    const rb = b.region === request.region ? 0 : 1;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Lazy escalation: widen an open request's search when it ages past its
 * urgency threshold. Idempotent — safe to call on every render; it only
 * writes when the level actually rises, and only notifies donors in the
 * *newly* reachable regions that don't already have a notification for
 * this request.
 *
 * Returns the new level plus how many donors were newly notified.
 */
export function syncEscalation(request: RequestRow): {
  level: EscalationLevel;
  notified: number;
} {
  if (request.status !== "open")
    return { level: (request.escalation_level ?? 0) as EscalationLevel, notified: 0 };

  const current = escalationLevelFor(request.urgency, ageHours(request.created_at));
  const stored = (request.escalation_level ?? 0) as EscalationLevel;
  if (current <= stored) return { level: stored, notified: 0 };

  db.prepare("UPDATE blood_requests SET escalation_level = ? WHERE id = ?").run(
    current,
    request.id,
  );

  const notify = db.prepare(
    `INSERT INTO notifications (user_id, request_id, message)
     SELECT u.id, ?, ?
     FROM users u
     JOIN donor_profiles d ON d.user_id = u.id
     WHERE d.blood_type IN (${compatibleDonorTypes(request.blood_type).map(() => "?").join(",")})
       AND d.available = 1 AND d.health_ok = 1
       AND (d.last_donation_date IS NULL
            OR julianday('now') - julianday(d.last_donation_date) >= 84)
       AND d.region IN (${scopeRegions(current, request.region).map(() => "?").join(",")})
       AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = u.id AND n.request_id = ?)`,
  );
  const scope = scopeRegions(current, request.region);
  const result = notify.run(
    request.id,
    `Urgent: ${request.blood_type} request at ${request.hospital_name} in ${request.city} escalated — donors in ${scope.length > 1 ? "your region" : "your area"} are needed now.`,
    ...compatibleDonorTypes(request.blood_type),
    ...scope,
    request.id,
  );

  return { level: current, notified: Number(result.changes) };
}

/** Escalation timing hints for the UI. */
export function escalationInfo(request: RequestRow) {
  const age = ageHours(request.created_at);
  const level = (request.escalation_level ?? 0) as EscalationLevel;
  const step = ESCALATION_HOURS[request.urgency] ?? 48;
  const hoursToNext = level < 2 ? Math.max(0, (level + 1) * step - age) : null;
  return { age, level, hoursToNext };
}

/** "2h 5m" / "45m" from a fractional hour count. */
export function formatDuration(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}


export type StockRow = {
  blood_type: string;
  units: number;
  updated_at: string;
};

/** Low-stock thresholds: red under 3 units; amber under 8 for the scarce types. */
export function stockLevel(bloodType: string, units: number): "ok" | "watch" | "low" {
  if (units < 3) return "low";
  if (units < 8 && (bloodType === "O-" || bloodType === "O+" || bloodType === "A+")) {
    return "watch";
  }
  return "ok";
}

/** One row per blood type for a facility (zeros filled in). */
export function getFacilityStock(facilityId: number): StockRow[] {
  const rows = db
    .prepare(
      "SELECT blood_type, units, updated_at FROM blood_stock WHERE facility_id = ?",
    )
    .all(facilityId) as unknown as StockRow[];
  const byType = new Map(rows.map((r) => [r.blood_type, r]));
  return BLOOD_TYPES.map(
    (t) =>
      byType.get(t) ?? { blood_type: t, units: 0, updated_at: "—" },
  );
}

/** Total units on hand per blood type, across every facility. */
export function getTotalStockByType(): StockRow[] {
  const rows = db
    .prepare(
      "SELECT blood_type, SUM(units) AS units FROM blood_stock GROUP BY blood_type",
    )
    .all() as unknown as Array<{ blood_type: string; units: number }>;
  const byType = new Map(rows.map((r) => [r.blood_type, Number(r.units)]));
  return BLOOD_TYPES.map((t) => ({
    blood_type: t,
    units: byType.get(t) ?? 0,
    updated_at: "—",
  }));
}

export type StockBoardCell = {
  blood_type: string;
  units: number;
  facilities: number;
};

/** Public board: total units on hand per region, per blood type. */
export function getStockBoard(): Array<{
  region: string;
  total: number;
  low: number;
  cells: StockBoardCell[];
}> {
  const rows = db
    .prepare(
      `SELECT h.region AS region, s.blood_type AS blood_type,
              SUM(s.units) AS units, COUNT(*) AS facilities
       FROM blood_stock s
       JOIN hospital_profiles h ON h.user_id = s.facility_id
       GROUP BY h.region, s.blood_type`,
    )
    .all() as unknown as Array<{
    region: string;
    blood_type: string;
    units: number;
    facilities: number;
  }>;

  const byRegion = new Map<string, StockBoardCell[]>();
  for (const r of rows) {
    if (!byRegion.has(r.region)) byRegion.set(r.region, []);
    byRegion.get(r.region)!.push({
      blood_type: r.blood_type,
      units: Number(r.units),
      facilities: Number(r.facilities),
    });
  }

  return [...byRegion.entries()]
    .map(([region, cells]) => {
      const full = BLOOD_TYPES.map(
        (t) =>
          cells.find((c) => c.blood_type === t) ?? {
            blood_type: t,
            units: 0,
            facilities: 0,
          },
      );
      return {
        region,
        total: full.reduce((sum, c) => sum + c.units, 0),
        low: full.filter((c) => stockLevel(c.blood_type, c.units) === "low").length,
        cells: full,
      };
    })
    .sort((a, b) => b.total - a.total);
}

/** Decrement a facility's stock for one blood type (floors at 0). */
export function drawStock(facilityId: number, bloodType: string): number {
  const row = db
    .prepare("SELECT units FROM blood_stock WHERE facility_id = ? AND blood_type = ?")
    .get(facilityId, bloodType) as { units: number } | undefined;
  const next = Math.max(0, (row?.units ?? 0) - 1);
  db.prepare(
    `INSERT INTO blood_stock (facility_id, blood_type, units, updated_at)
     VALUES (?,?,?,datetime('now'))
     ON CONFLICT(facility_id, blood_type)
     DO UPDATE SET units = excluded.units, updated_at = datetime('now')`,
  ).run(facilityId, bloodType, next);
  return next;
}

export function listDonors(filters: { bloodType?: string; region?: string; available?: string }) {
  const where: string[] = ["1=1"];
  const args: unknown[] = [];
  if (filters.bloodType) {
    where.push("d.blood_type = ?");
    args.push(filters.bloodType);
  }
  if (filters.region) {
    where.push("d.region = ?");
    args.push(filters.region);
  }
  if (filters.available === "1") where.push("d.available = 1");
  if (filters.available === "0") where.push("d.available = 0");

  return db
    .prepare(
      `SELECT u.id, u.name, u.phone, u.email, d.blood_type, d.region, d.city,
              d.available, d.last_donation_date, d.health_ok
       FROM donor_profiles d JOIN users u ON u.id = d.user_id
       WHERE ${where.join(" AND ")}
       ORDER BY d.available DESC, d.blood_type, u.name`,
    )
    .all(...args) as unknown as DonorRow[];
}

export function getNotifications(userId: number) {
  return db
    .prepare(
      `SELECT n.id, n.message, n.read, n.created_at, n.request_id
       FROM notifications n WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 20`,
    )
    .all(userId) as unknown as Array<{
    id: number;
    message: string;
    read: number;
    created_at: string;
    request_id: number | null;
  }>;
}

export function getResponsesForRequest(requestId: number) {
  return db
    .prepare(
      `SELECT rp.id, rp.status, rp.created_at, u.id AS donor_id, u.name, u.phone,
              u.email, d.blood_type, d.city, d.region, d.last_donation_date
       FROM responses rp
       JOIN users u ON u.id = rp.donor_id
       JOIN donor_profiles d ON d.user_id = u.id
       WHERE rp.request_id = ?
       ORDER BY CASE rp.status WHEN 'donated' THEN 0 WHEN 'pledged' THEN 1 ELSE 2 END,
                rp.created_at DESC`,
    )
    .all(requestId) as unknown as Array<{
    id: number;
    status: string;
    created_at: string;
    donor_id: number;
    name: string;
    phone: string;
    email: string;
    blood_type: string;
    city: string;
    region: string;
    last_donation_date: string | null;
  }>;
}

export function getMyRequests(userId: number): RequestRow[] {
  return db
    .prepare(
      `SELECT r.* FROM blood_requests r WHERE r.created_by = ?
       ORDER BY CASE r.urgency WHEN 'critical' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END,
                r.created_at DESC`,
    )
    .all(userId) as unknown as RequestRow[];
}

export function getMyPledges(userId: number) {
  return db
    .prepare(
      `SELECT r.id, r.hospital_name, r.blood_type, r.city, r.region, r.urgency,
              r.status, rp.status AS pledge_status, rp.created_at AS pledged_at
       FROM responses rp JOIN blood_requests r ON r.id = rp.request_id
       WHERE rp.donor_id = ? ORDER BY rp.created_at DESC`,
    )
    .all(userId) as unknown as Array<{
    id: number;
    hospital_name: string;
    blood_type: string;
    city: string;
    region: string;
    urgency: string;
    status: string;
    pledge_status: string;
    pledged_at: string;
  }>;
}

export function getDonorProfile(userId: number) {
  return db.prepare("SELECT * FROM donor_profiles WHERE user_id = ?").get(userId) as
    | {
        user_id: number;
        blood_type: string;
        region: string;
        city: string;
        gender: string | null;
        date_of_birth: string | null;
        weight_kg: number | null;
        last_donation_date: string | null;
        available: number;
        health_ok: number;
        notes: string | null;
      }
    | undefined;
}

export function getHospitalProfile(userId: number) {
  return db.prepare("SELECT * FROM hospital_profiles WHERE user_id = ?").get(userId) as
    | {
        user_id: number;
        facility_name: string;
        region: string;
        city: string;
        license_no: string | null;
      }
    | undefined;
}
