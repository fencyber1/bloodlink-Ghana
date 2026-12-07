import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  markNotificationsReadAction,
  toggleAvailabilityAction,
  updateDonorAction,
  updateStockAction,
} from "@/lib/actions";
import { getUser } from "@/lib/auth";
import {
  getDonorProfile,
  getFacilityStock,
  getMyPledges,
  getMyRequests,
  getNotifications,
  getStats,
  getTotalStockByType,
  listOpenRequests,
  stockLevel,
} from "@/lib/queries";
import { ALL_CITIES, BLOOD_TYPES, GHANA_REGIONS, daysSinceLastDonation, isEligibleToDonate } from "@/lib/blood";
import { timeAgo } from "@/lib/format";
import { BloodBadge, StatusBadge, UrgencyBadge } from "@/components/badges";
import { EmptyState, Field, Notice, PageHero } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { StockChart } from "@/components/stock-chart";
import { FormCombobox } from "@/components/form-combobox";

export const metadata: Metadata = { title: "Dashboard" };

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

function one(sp: Params, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  // Session cookie + SQLite reads happen below — render per request.
  await connection();

  const user = await getUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const error = one(sp, "error");
  const saved = one(sp, "saved");
  const welcome = one(sp, "welcome");

  const notifications = getNotifications(user.id);

  return (
    <div>
      <PageHero
        eyebrow={
          user.role === "hospital"
            ? "Facility console"
            : user.role === "admin"
              ? "Administration"
              : "Donor hub"
        }
        title={`Hello, ${user.name.split(" ")[0]}`}
        subtitle={`${user.email} · ${user.phone}`}
        aside={
          <div className="flex flex-wrap gap-2">
            <Link href="/requests/new" className="btn btn-primary">
              Post a request
            </Link>
            <Link href="/requests" className="btn border border-white/30 text-white hover:bg-white/10">
              Browse requests
            </Link>
          </div>
        }
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">

      <div className="mt-6 space-y-4">
        {error && <Notice kind="error">{error}</Notice>}
        {saved === "1" && <Notice kind="success">Your profile was saved.</Notice>}
        {saved === "ineligible" && (
          <Notice kind="info">
            Profile saved, but you donated less than 12 weeks ago so your
            availability was switched off. You will be matched again after 12
            weeks.
          </Notice>
        )}
        {welcome && (
          <Notice kind="success">
            Welcome to BloodLink Ghana — your account is ready.
          </Notice>
        )}
      </div>

      {notifications.length > 0 && (
        <Card className="mt-6 gap-0 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-zinc-900">
              Notifications
              <span className="ml-2 rounded-full bg-blood-600 px-2 py-0.5 text-xs font-bold text-white">
                {notifications.filter((n) => !n.read).length}
              </span>
            </h2>
            <form action={markNotificationsReadAction}>
              <button type="submit" className="btn btn-ghost btn-sm">
                Mark all read
              </button>
            </form>
          </div>
          <ul className="mt-4 space-y-2">
            {notifications.slice(0, 8).map((n) => (
              <li
                key={n.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                  n.read
                    ? "border-zinc-100 bg-white text-zinc-500"
                    : "border-blood-200 bg-blood-50/60 text-zinc-800"
                }`}
              >
                {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-blood-600" />}
                <span className="flex-1">{n.message}</span>
                {n.request_id && (
                  <Link
                    href={`/requests/${n.request_id}`}
                    className="text-xs font-bold text-blood-600 hover:underline"
                  >
                    View →
                  </Link>
                )}
                <span className="font-mono text-xs text-zinc-400">{timeAgo(n.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {user.role === "donor" && (
        <DonorDashboard user={user} saved={saved} />
      )}
      {user.role === "hospital" && (
        <HospitalDashboard user={user} stock={one(sp, "stock")} />
      )}
      {user.role === "admin" && <AdminDashboard />}
      </div>
    </div>
  );
}


function DonorDashboard({
  user,
  saved,
}: {
  user: { id: number; name: string };
  saved: string;
}) {
  const profile = getDonorProfile(user.id);
  const pledges = getMyPledges(user.id);
  const stats = getStats();

  if (!profile) {
    return (
      <div className="mt-6">
        <EmptyState
          title="Finish your donor profile"
          body="Add your blood type and location so we can match you with requests."
        />
      </div>
    );
  }

  const days = daysSinceLastDonation(profile.last_donation_date);
  const eligible = isEligibleToDonate(profile.last_donation_date);
  const ready = profile.available === 1 && eligible && profile.health_ok === 1;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card className="gap-0 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-bold text-zinc-900">Your donation profile</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {pledges.length} pledge{pledges.length === 1 ? "" : "s"} ·{" "}
              {stats.donors} donors in the network
            </p>
          </div>
          <div className="text-right">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                ready ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-600"
              }`}
            >
              {ready ? "Ready to donate" : "Not ready"}
            </span>
            <p className="mt-1.5 text-xs text-zinc-500">
              {eligible
                ? days === null
                  ? "Never donated before"
                  : `Last donation ${days} days ago`
                : `${84 - (days ?? 0)} days until eligible`}
            </p>
          </div>
        </div>

        <form action={updateDonorAction} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Blood type" required>
            <FormCombobox
              name="blood_type"
              options={BLOOD_TYPES}
              defaultValue={profile.blood_type}
              required
            />
          </Field>
          <Field label="Weight (kg)">
            <input
              className="field"
              type="number"
              name="weight_kg"
              min={30}
              max={200}
              defaultValue={profile.weight_kg ?? ""}
            />
          </Field>
          <Field label="Region" required>
            <FormCombobox
              name="region"
              options={GHANA_REGIONS}
              defaultValue={profile.region}
              required
            />
          </Field>
          <Field label="Town / city" required>
            <FormCombobox
              name="city"
              options={ALL_CITIES}
              defaultValue={profile.city}
              required
            />
          </Field>
          <Field label="Gender">
            <select className="field" name="gender" defaultValue={profile.gender ?? ""}>
              <option value="">Prefer not to say</option>
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
            </select>
          </Field>
          <Field label="Date of birth">
            <input
              className="field"
              type="date"
              name="date_of_birth"
              defaultValue={profile.date_of_birth ?? ""}
            />
          </Field>
          <Field
            label="Last donation date"
            hint="We automatically switch you off for 12 weeks after a donation."
          >
            <input
              className="field"
              type="date"
              name="last_donation_date"
              defaultValue={profile.last_donation_date ?? ""}
            />
          </Field>
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
              <input
                type="checkbox"
                name="available"
                defaultChecked={profile.available === 1}
                disabled={!eligible}
                className="h-4 w-4 accent-blood-600"
              />
              <span>Available to donate now</span>
            </label>
          </div>

          <label className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="health_ok"
              defaultChecked={profile.health_ok === 1}
              className="mt-0.5 h-4 w-4 accent-blood-600"
            />
            <span>I am in good health and free of any condition that would prevent donating.</span>
          </label>

          <div className="sm:col-span-2 flex gap-3">
            <button type="submit" className="btn btn-primary">
              Save profile
            </button>
          </div>
        </form>

        {saved === "1" && (
          <form action={toggleAvailabilityAction} className="mt-4 border-t border-zinc-100 pt-4">
            <input type="hidden" name="x" value="1" />
            <button type="submit" className="btn btn-ghost btn-sm">
              {profile.available ? "Pause donations" : "Resume donations"}
            </button>
          </form>
        )}
      </Card>

      <Card className="gap-0 p-6">
        <h2 className="font-bold text-zinc-900">Your pledges</h2>
        {pledges.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No pledges yet"
              body="When a compatible request appears you will be notified here."
              action={
                <Link href="/requests" className="btn btn-primary btn-sm">
                  See open requests
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {pledges.map((p) => (
              <li key={p.id} className="rounded-xl border border-zinc-100 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BloodBadge type={p.blood_type} size="sm" />
                    <UrgencyBadge urgency={p.urgency} />
                  </div>
                  <StatusBadge status={p.pledge_status} />
                </div>
                <Link
                  href={`/requests/${p.id}`}
                  className="mt-2 block text-sm font-bold text-zinc-900 hover:text-blood-600"
                >
                  {p.hospital_name}
                </Link>
                <p className="text-xs text-zinc-500">
                  {p.city}, {p.region} · pledged {timeAgo(p.pledged_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}


function HospitalDashboard({
  user,
  stock,
}: {
  user: { id: number };
  stock: string;
}) {
  const requests = listOpenRequests({});
  const stats = getStats();
  const rows = getFacilityStock(user.id);
  const lowCells = rows.filter((r) => stockLevel(r.blood_type, r.units) === "low");

  return (
    <div className="mt-6 space-y-6">
      {stock === "saved" && <Notice kind="success">Stock level saved.</Notice>}
      {stock === "1" && (
        <Notice kind="error">Could not save that stock level — enter 0–999 units.</Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi value={requests.length} label="Open requests network-wide" />
        <Kpi value={stats.donors} label="Donors ready to give" />
        <Kpi value={rows.reduce((s, r) => s + r.units, 0)} label="Units in your blood bank" />
      </div>

      <Card className="gap-0 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-zinc-900">Blood bank stock</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Units on hand. Recording a donation against one of your requests
              draws a unit down automatically.
            </p>
          </div>
          {lowCells.length > 0 && (
            <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-700">
              {lowCells.length} low-stock type{lowCells.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {rows.map((r) => {
            const level = stockLevel(r.blood_type, r.units);
            return (
              <form
                key={r.blood_type}
                action={updateStockAction}
                className={`rounded-xl border p-3 ${
                  level === "low"
                    ? "border-rose-300 bg-rose-50"
                    : level === "watch"
                      ? "border-amber-300 bg-amber-50"
                      : "border-zinc-200 bg-white"
                }`}
              >
                <input type="hidden" name="blood_type" value={r.blood_type} />
                <div className="flex items-center justify-between">
                  <BloodBadge type={r.blood_type} size="sm" />
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      level === "low"
                        ? "text-rose-600"
                        : level === "watch"
                          ? "text-amber-600"
                          : "text-zinc-400"
                    }`}
                  >
                    {level === "low" ? "Critical" : level === "watch" ? "Low" : "OK"}
                  </span>
                </div>
                <input
                  className="field mt-2 text-center font-bold"
                  type="number"
                  name="units"
                  min={0}
                  max={999}
                  defaultValue={r.units}
                  key={`${r.blood_type}-${r.units}`}
                />
                <button type="submit" className="btn btn-ghost btn-sm mt-2 w-full">
                  Save
                </button>
                <p className="mt-1.5 text-center text-[10px] text-zinc-400">
                  {r.updated_at === "—" ? "not set" : `upd. ${r.updated_at.slice(0, 10)}`}
                </p>
              </form>
            );
          })}
        </div>

        <p className="mt-4 rounded-xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500">
          <span className="font-bold text-rose-600">Critical</span> = under 3
          units · <span className="font-bold text-amber-600">Low</span> = under 8
          units of O−, O+ or A+ (the types that run out first).
        </p>
      </Card>

      <Card className="gap-0 p-6">
        <h2 className="font-bold text-zinc-900">Units on hand by blood type</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Your blood bank at a glance — red bars are critical (under 3 units),
          amber bars are low for O−, O+ and A+.
        </p>
        <div className="mt-4">
          <StockChart
            data={rows.map((r) => ({
              bloodType: r.blood_type,
              units: r.units,
              level: stockLevel(r.blood_type, r.units),
            }))}
          />
        </div>
      </Card>

      <Card className="gap-0 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-zinc-900">Requests you can act on</h2>
          <Link href="/requests/new" className="btn btn-primary btn-sm">
            New request
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No open requests"
              body="Post one and we will match eligible donors in the region."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100">
            {requests.slice(0, 8).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <BloodBadge type={r.blood_type} size="sm" />
                <UrgencyBadge urgency={r.urgency} />
                <Link
                  href={`/requests/${r.id}`}
                  className="flex-1 text-sm font-bold text-zinc-900 hover:text-blood-600"
                >
                  {r.hospital_name} — {r.city}
                </Link>
                <span className="text-xs font-semibold tabular-nums text-zinc-500">
                  {r.units_fulfilled}/{r.units_needed}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}


function AdminDashboard() {
  const stats = getStats();
  const all = listOpenRequests({});
  const mine = getMyRequests(0);
  const stockTotals = getTotalStockByType();

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi value={stats.donors} label="Available donors" />
        <Kpi value={stats.openRequests} label="Open requests" />
        <Kpi value={stats.regions} label="Regions" />
        <Kpi value={stats.units} label="Units fulfilled" />
      </div>

      <Card className="gap-0 p-6">
        <h2 className="font-bold text-zinc-900">Network stock by blood type</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Total units reported across all facilities.
        </p>
        <div className="mt-4">
          <StockChart
            data={stockTotals.map((r) => ({
              bloodType: r.blood_type,
              units: r.units,
            }))}
          />
        </div>
      </Card>

      <Card className="gap-0 p-6">
        <h2 className="font-bold text-zinc-900">Live request board</h2>
        <p className="mt-1 text-sm text-zinc-500">
          {mine.length} requests created by this admin account.
        </p>
        <ul className="mt-4 divide-y divide-zinc-100">
          {all.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <BloodBadge type={r.blood_type} size="sm" />
              <UrgencyBadge urgency={r.urgency} />
              <StatusBadge status={r.status} />
              <Link
                href={`/requests/${r.id}`}
                className="flex-1 text-sm font-bold text-zinc-900 hover:text-blood-600"
              >
                {r.hospital_name} — {r.city}
              </Link>
              <span className="text-xs font-semibold tabular-nums text-zinc-500">
                {r.units_fulfilled}/{r.units_needed}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Kpi({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <div className="font-heading text-3xl font-extrabold tabular-nums text-zinc-900">
        {value}
      </div>
      <div className="mt-1 text-sm text-zinc-500">{label}</div>
    </div>
  );
}
