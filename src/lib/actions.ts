"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "./db";
import {
  createSession,
  destroySession,
  getUser,
  hashPassword,
  requireUser,
  verifyPassword,
} from "./auth";
import { BLOOD_TYPES, compatibleDonorTypes, GHANA_REGIONS, isEligibleToDonate } from "./blood";
import { drawStock, getRequest } from "./queries";

function str(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.trim() : "";
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}


export async function registerAction(formData: FormData): Promise<void> {
  const path = "/register";
  const name = str(formData.get("name"));
  const email = str(formData.get("email")).toLowerCase();
  const phone = str(formData.get("phone"));
  const password = str(formData.get("password"));
  const role = str(formData.get("role")) === "hospital" ? "hospital" : "donor";

  if (name.length < 2) fail(path, "Please enter your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(path, "Enter a valid email address.");
  if (phone.replace(/\D/g, "").length < 9) fail(path, "Enter a valid phone number.");
  if (password.length < 6) fail(path, "Password must be at least 6 characters.");

  if (role === "donor") {
    const blood = str(formData.get("blood_type"));
    const region = str(formData.get("region"));
    const city = str(formData.get("city"));
    if (!blood) fail(path, "Select your blood type.");
    if (!GHANA_REGIONS.includes(region as never)) fail(path, "Select your region.");
    if (!city) fail(path, "Enter your town/city.");
  } else {
    if (!str(formData.get("facility_name"))) fail(path, "Enter the facility name.");
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) fail(path, "An account with that email already exists. Try logging in.");

  let userId: number;
  try {
    const res = db
      .prepare(
        "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)",
      )
      .run(name, email, phone, hashPassword(password), role);
    userId = Number(res.lastInsertRowid);
  } catch {
    fail(path, "Could not create the account. That email may already be in use.");
  }

  if (role === "donor") {
    db.prepare(
      `INSERT INTO donor_profiles (user_id, blood_type, region, city, gender, date_of_birth, weight_kg, health_ok, available)
       VALUES (?,?,?,?,?,?,?,?,1)`,
    ).run(
      userId,
      str(formData.get("blood_type")),
      str(formData.get("region")),
      str(formData.get("city")),
      str(formData.get("gender")) || null,
      str(formData.get("date_of_birth")) || null,
      Number(str(formData.get("weight_kg"))) || null,
      formData.get("health_ok") ? 1 : 0,
    );
  } else {
    db.prepare(
      "INSERT INTO hospital_profiles (user_id, facility_name, region, city) VALUES (?,?,?,?)",
    ).run(
      userId,
      str(formData.get("facility_name")),
      str(formData.get("region")),
      str(formData.get("city")),
    );
  }

  await createSession(userId);
  redirect("/dashboard?welcome=1");
}

export async function loginAction(formData: FormData): Promise<void> {
  const path = "/login";
  const email = str(formData.get("email")).toLowerCase();
  const password = str(formData.get("password"));

  if (!email || !password) fail(path, "Enter your email and password.");

  const user = db
    .prepare("SELECT id, password_hash FROM users WHERE email = ?")
    .get(email) as { id: number; password_hash: string } | undefined;

  if (!user) {
    fail(path, "No account found for that email. Register first.");
  }
  if (!verifyPassword(password, user.password_hash)) {
    fail(path, "Incorrect password. Try again.");
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}


export async function updateDonorAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const path = "/dashboard";
  if (user.role !== "donor") redirect("/dashboard");

  const blood = str(formData.get("blood_type"));
  const region = str(formData.get("region"));
  const city = str(formData.get("city"));
  const weight = Number(str(formData.get("weight_kg")));
  const last = str(formData.get("last_donation_date"));

  if (!blood) fail(path, "Select your blood type.");
  if (!GHANA_REGIONS.includes(region as never)) fail(path, "Select your region.");
  if (weight && (weight < 45 || weight > 200))
    fail(path, "Weight must be between 45kg and 200kg to donate.");

  // Donating too recently makes you ineligible regardless of the toggle.
  const eligible = isEligibleToDonate(last || null);
  const wantsAvailable = formData.get("available") ? 1 : 0;

  try {
    db.prepare(
      `UPDATE donor_profiles SET blood_type=?, region=?, city=?, gender=?, date_of_birth=?,
         weight_kg=?, last_donation_date=?, health_ok=?, available=?
       WHERE user_id=?`,
    ).run(
      blood,
      region,
      city,
      str(formData.get("gender")) || null,
      str(formData.get("date_of_birth")) || null,
      weight || null,
      last || null,
      formData.get("health_ok") ? 1 : 0,
      eligible ? wantsAvailable : 0,
      user.id,
    );
  } catch {
    fail(path, "Could not save your profile.");
  }

  revalidatePath("/dashboard");
  redirect(eligible ? "/dashboard?saved=1" : "/dashboard?saved=ineligible");
}

export async function toggleAvailabilityAction(): Promise<void> {
  const user = await requireUser();
  const row = db.prepare("SELECT available FROM donor_profiles WHERE user_id = ?").get(user.id) as
    | { available: number }
    | undefined;
  if (row) {
    db.prepare("UPDATE donor_profiles SET available = ? WHERE user_id = ?").run(
      row.available ? 0 : 1,
      user.id,
    );
  }
  revalidatePath("/dashboard");
  redirect("/dashboard");
}


export async function createRequestAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const path = "/requests/new";

  const hospital = str(formData.get("hospital_name"));
  const contact = str(formData.get("contact_phone"));
  const patient = str(formData.get("patient_name"));
  const blood = str(formData.get("blood_type"));
  const units = Number(str(formData.get("units_needed")));
  const urgency = str(formData.get("urgency"));
  const region = str(formData.get("region"));
  const city = str(formData.get("city"));

  if (!hospital) fail(path, "Enter the hospital or facility name.");
  if (contact.replace(/\D/g, "").length < 9) fail(path, "Enter a valid contact phone number.");
  if (!patient) fail(path, "Enter the patient's name or reference.");
  if (!blood) fail(path, "Select the required blood type.");
  if (!units || units < 1 || units > 50) fail(path, "Units needed must be between 1 and 50.");
  if (!["critical", "urgent", "normal"].includes(urgency)) fail(path, "Choose an urgency level.");
  if (!GHANA_REGIONS.includes(region as never)) fail(path, "Select a region.");
  if (!city) fail(path, "Enter the town/city.");

  let id: number;
  try {
    const res = db
      .prepare(
        `INSERT INTO blood_requests (created_by, hospital_name, contact_phone, patient_name,
           blood_type, units_needed, urgency, region, city, needed_by, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        user.id,
        hospital,
        contact,
        patient,
        blood,
        units,
        urgency,
        region,
        city,
        str(formData.get("needed_by")) || null,
        str(formData.get("notes")) || null,
      );
    id = Number(res.lastInsertRowid);
  } catch {
    fail(path, "Could not post the request. Please try again.");
  }

  // Emergency matching: alert eligible donors who can give this type —
  // starting in the request's own region. Wider scopes are added lazily by
  // syncEscalation() as the request ages without enough pledges.
  const types = compatibleDonorTypes(blood);
  const donors = db
    .prepare(
      `SELECT u.id, d.region FROM donor_profiles d JOIN users u ON u.id = d.user_id
       WHERE d.available = 1 AND d.health_ok = 1 AND d.region = ?
         AND d.blood_type IN (${types.map(() => "?").join(",")})`,
    )
    .all(region, ...types) as unknown as Array<{ id: number; region: string }>;

  const notify = db.prepare(
    "INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)",
  );
  const message = `${urgency === "critical" ? "Critical" : "New"} ${blood} blood request in ${city}, ${region} — your blood type is a match.`;
  for (const d of donors.slice(0, 50)) notify.run(d.id, id, message);

  redirect(`/requests/${id}?matched=${donors.length}`);
}

export async function pledgeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const requestId = Number(str(formData.get("request_id")));
  const request = getRequest(requestId);
  if (!request) redirect("/requests");

  if (user.role !== "donor") {
    fail(`/requests/${requestId}`, "Only registered donors can pledge to donate.");
  }

  const profile = db.prepare("SELECT * FROM donor_profiles WHERE user_id = ?").get(user.id) as
    | { blood_type: string; available: number; health_ok: number; last_donation_date: string | null }
    | undefined;

  if (!profile) fail(`/requests/${requestId}`, "Complete your donor profile first.");
  if (profile.available === 0)
    fail(`/requests/${requestId}`, "You are currently marked as unavailable.");
  if (!isEligibleToDonate(profile.last_donation_date))
    fail(`/requests/${requestId}`, "You donated less than 12 weeks ago.");
  if (!compatibleDonorTypes(request.blood_type).includes(profile.blood_type))
    fail(`/requests/${requestId}`, `Your blood type ${profile.blood_type} cannot donate to ${request.blood_type}.`);

  try {
    db.prepare(
      "INSERT INTO responses (request_id, donor_id, status) VALUES (?,?,?)",
    ).run(requestId, user.id, "pledged");
  } catch {
    fail(`/requests/${requestId}`, "You have already pledged for this request.");
  }

  // Confirm to the requesting facility.
  const owner = request.created_by;
  if (owner) {
    db.prepare(
      "INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)",
    ).run(owner, requestId, `${user.name} pledged to donate ${request.blood_type}.`);
  }

  revalidatePath(`/requests/${requestId}`);
  redirect(`/requests/${requestId}?pledged=1`);
}

export async function updateResponseAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const responseId = Number(str(formData.get("response_id")));
  const status = str(formData.get("status"));
  if (!["pledged", "contacted", "donated", "declined"].includes(status)) return;

  const row = db
    .prepare(
      `SELECT rp.id, rp.request_id, rp.donor_id, rp.status, r.created_by, r.units_needed,
              r.units_fulfilled, r.status AS request_status, r.blood_type,
              r.hospital_name, u.name
       FROM responses rp
       JOIN blood_requests r ON r.id = rp.request_id
       JOIN users u ON u.id = rp.donor_id
       WHERE rp.id = ?`,
    )
    .get(responseId) as
    | {
        id: number;
        request_id: number;
        donor_id: number;
        status: string;
        created_by: number | null;
        units_needed: number;
        units_fulfilled: number;
        request_status: string;
        blood_type: string;
        hospital_name: string;
        name: string;
      }
    | undefined;

  if (!row) redirect("/requests");
  if (row.created_by !== user.id && user.role !== "admin")
    fail(`/requests/${row.request_id}`, "You can only manage responses to your own request.");
  if (row.request_status !== "open") fail(`/requests/${row.request_id}`, "This request is closed.");

  const previous = row.status;
  db.prepare("UPDATE responses SET status = ? WHERE id = ?").run(status, responseId);

  // Keep the fulfilment counter in step with donor confirmations.
  if (status === "donated" && previous !== "donated") {
    const total = row.units_fulfilled + 1;
    const done = total >= row.units_needed;
    db.prepare(
      "UPDATE blood_requests SET units_fulfilled = ?, status = ? WHERE id = ?",
    ).run(total, done ? "fulfilled" : "open", row.request_id);
    db.prepare(
      "INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)",
    ).run(row.donor_id, row.request_id, `Thank you! Your donation to ${row.hospital_name} was recorded.`);

    // Blood bank drawdown: recording a donation consumes one unit of that
    // blood type at the requesting facility. Never silent — the facility is
    // told the new on-hand count.
    if (row.created_by) {
      const remaining = drawStock(row.created_by, row.blood_type);
      db.prepare(
        "INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)",
      ).run(
        row.created_by,
        row.request_id,
        `Stock updated: 1 × ${row.blood_type} unit recorded as donated — ${remaining} unit${remaining === 1 ? "" : "s"} of ${row.blood_type} now on hand.`,
      );
    }
  } else if (status !== "donated" && previous === "donated") {
    const total = Math.max(0, row.units_fulfilled - 1);
    db.prepare("UPDATE blood_requests SET units_fulfilled = ?, status = 'open' WHERE id = ?").run(
      total,
      row.request_id,
    );
    // Reverse the drawdown when a donation is un-recorded.
    if (row.created_by) {
      db.prepare(
        `UPDATE blood_stock SET units = units + 1, updated_at = datetime('now')
         WHERE facility_id = ? AND blood_type = ?`,
      ).run(row.created_by, row.blood_type);
    }
  }

  revalidatePath(`/requests/${row.request_id}`);
  redirect(`/requests/${row.request_id}`);
}

export async function closeRequestAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const requestId = Number(str(formData.get("request_id")));
  const status = str(formData.get("status")) === "fulfilled" ? "fulfilled" : "cancelled";
  const request = getRequest(requestId);
  if (!request) redirect("/requests");
  if (request.created_by !== user.id && user.role !== "admin")
    fail("/requests", "You can only update your own requests.");

  db.prepare("UPDATE blood_requests SET status = ? WHERE id = ?").run(status, requestId);
  revalidatePath("/requests");
  redirect("/requests?status=updated");
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await requireUser();
  db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(user.id);
}

/** Facility saves one blood-type cell of its stock matrix. */
export async function updateStockAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (user.role !== "hospital" && user.role !== "admin")
    fail("/dashboard", "Only facilities can update blood stock.");

  const bloodType = str(formData.get("blood_type"));
  const units = Number(str(formData.get("units")));
  if (!BLOOD_TYPES.includes(bloodType as never))
    fail("/dashboard?stock=1", "Unknown blood type.");
  if (!Number.isFinite(units) || units < 0 || units > 999)
    fail("/dashboard?stock=1", "Stock must be between 0 and 999 units.");

  db.prepare(
    `INSERT INTO blood_stock (facility_id, blood_type, units, updated_at)
     VALUES (?,?,?,datetime('now'))
     ON CONFLICT(facility_id, blood_type)
     DO UPDATE SET units = excluded.units, updated_at = datetime('now')`,
  ).run(user.id, bloodType, Math.round(units));

  revalidatePath("/dashboard");
  redirect("/dashboard?stock=saved");
}

export async function refreshSessionAction(): Promise<void> {
  const user = await getUser();
  if (!user) redirect("/login");
}
