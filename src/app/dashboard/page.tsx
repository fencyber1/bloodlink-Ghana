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
import { ALL_CITIES, BLOOD_TYPES, GHANA_REGIONS, canDonateTo, daysSinceLastDonation, distanceKm, isEligibleToDonate } from "@/lib/blood";
import { timeAgo } from "@/lib/format";
import { BloodBadge, StatusBadge, UrgencyBadge } from "@/components/badges";
import { EmptyState, Field, Notice, PageHero } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { StockChart } from "@/components/stock-chart";
import { FormCombobox } from "@/components/form-combobox";
import {
  ReadinessRing,
  SectionCard,
  StatTile,
} from "@/components/dashboard/primitives";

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
        <DonorDashboard user={user} saved={saved} tab={one(sp, "tab")} />
      )}
      {user.role === "hospital" && (
        <HospitalDashboard user={user} stock={one(sp, "stock")} />
      )}
      {user.role === "admin" && <AdminDashboard />}
      </div>
    </div>
  );
}


const DONOR_TABS = [
  { id: "overview", label: "Overview" },
  { id: "matches", label: "Matches" },
  { id: "pledges", label: "Pledges" },
  { id: "profile", label: "Profile" },
] as const;

const URGENCY_RANK: Record<string, number> = {
  critical: 0,
  urgent: 1,
  normal: 2,
};

type OpenRequest = ReturnType<typeof listOpenRequests>[number];
type MyPledge = ReturnType<typeof getMyPledges>[number];

function DonorDashboard({
  user,
  saved,
  tab,
}: {
  user: { id: number; name: string };
  saved: string;
  tab: string;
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
          action={
            <Link href="/register" className="btn btn-primary btn-sm">
              Complete profile
            </Link>
          }
        />
      </div>
    );
  }

  const days = daysSinceLastDonation(profile.last_donation_date);
  const eligible = isEligibleToDonate(profile.last_donation_date);
  const ready = profile.available === 1 && eligible && profile.health_ok === 1;
  const daysLeft = eligible ? 0 : Math.max(0, 84 - (days ?? 0));
  const percent =
    days === null ? 100 : Math.min(100, Math.round((Math.max(0, days) / 84) * 100));

  // Open requests this donor's blood type can serve: same region first, then
  // the most urgent, then the closest town.
  const matches = listOpenRequests({})
    .filter((r) => canDonateTo(profile.blood_type, r.blood_type))
    .sort((a, b) => {
      const regionA = a.region === profile.region ? 0 : 1;
      const regionB = b.region === profile.region ? 0 : 1;
      if (regionA !== regionB) return regionA - regionB;
      const urgencyA = URGENCY_RANK[a.urgency] ?? 3;
      const urgencyB = URGENCY_RANK[b.urgency] ?? 3;
      if (urgencyA !== urgencyB) return urgencyA - urgencyB;
      return (
        (distanceKm(a.city, profile.city) ?? 9999) -
        (distanceKm(b.city, profile.city) ?? 9999)
      );
    });

  const activeTab = DONOR_TABS.some((t) => t.id === tab) ? tab : "overview";
  const statusLabel = ready
    ? "Ready to donate"
    : !eligible
      ? "In cooldown"
      : profile.available !== 1
        ? "Paused"
        : "Unavailable";

  return (
    <div className="mt-6">
      <nav
        aria-label="Dashboard sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-1.5"
      >
        {DONOR_TABS.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <Link
              key={t.id}
              href={`/dashboard?tab=${t.id}`}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition ${
                isActive
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              {t.label}
              {t.id === "matches" && matches.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive ? "bg-white/20 text-white" : "bg-blood-600 text-white"
                  }`}
                >
                  {matches.length}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {activeTab === "overview" && (
        <>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <SectionCard
              title="Donation readiness"
              subtitle="Your 12-week interval and current availability"
            >
              <div className="flex flex-wrap items-center justify-between gap-5">
                <ReadinessRing
                  percent={percent}
                  value={days === null ? "New" : eligible ? "Eligible" : `${daysLeft}d`}
                  label={
                    days === null ? "First donation" : eligible ? "Past 12 weeks" : "Until eligible"
                  }
                  caption={
                    days === null
                      ? "You have not donated yet"
                      : `Last donation ${days} days ago`
                  }
                  tone={ready ? "emerald" : eligible ? "blood" : "amber"}
                />
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    ready
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Fact label="Blood type" value={profile.blood_type} />
                <Fact label="Location" value={`${profile.city}, ${profile.region}`} />
                <Fact label="Last donation" value={profile.last_donation_date ?? "Never"} />
              </dl>
            </SectionCard>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <StatTile
                label="Your pledges"
                value={pledges.length}
                hint="Pledges you have made"
                accent
              />
              <StatTile
                label="Matching requests"
                value={matches.length}
                hint="Open requests your blood can serve"
              />
              <StatTile
                label="Donors in network"
                value={stats.donors}
                hint={`${stats.regions} regions represented`}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Matches for you"
              subtitle="Same region first"
              action={<TabLink tab="matches" label="View all" />}
            >
              {matches.length === 0 ? (
                <EmptyRow text="No open requests match your blood type right now." />
              ) : (
                <ul className="space-y-2.5">
                  {matches.slice(0, 3).map((r) => (
                    <li key={r.id}>
                      <MatchRow request={r} region={profile.region} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Recent pledges"
              subtitle="Latest first"
              action={<TabLink tab="pledges" label="View all" />}
            >
              {pledges.length === 0 ? (
                <EmptyRow text="No pledges yet." />
              ) : (
                <ul className="space-y-2.5">
                  {pledges.slice(0, 3).map((p) => (
                    <li key={p.id}>
                      <PledgeRow pledge={p} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}

      {activeTab === "matches" && (
        <SectionCard
          className="mt-6"
          title="Matching requests"
          subtitle={`Open requests compatible with ${profile.blood_type}`}
          action={
            <Link href="/requests" className="text-xs font-bold text-blood-600 hover:underline">
              Full board →
            </Link>
          }
        >
          {matches.length === 0 ? (
            <EmptyRow text="No open requests match your blood type right now. Check back soon." />
          ) : (
            <ul className="space-y-2.5">
              {matches.map((r) => (
                <li key={r.id}>
                  <MatchRow request={r} region={profile.region} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      {activeTab === "pledges" && (
        <SectionCard
          className="mt-6"
          title="Your pledges"
          subtitle="Every request you have pledged to"
        >
          {pledges.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-zinc-500">
                You have not pledged to a request yet.
              </p>
              <Link href="/requests" className="btn btn-primary btn-sm mt-4">
                See open requests
              </Link>
            </div>
          ) : (
            <ol className="relative space-y-4 border-l border-zinc-200 pl-5">
              {pledges.map((p) => (
                <li key={p.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-white bg-blood-600 ring-1 ring-blood-200" />
                  <div className="flex flex-wrap items-center gap-2">
                    <BloodBadge type={p.blood_type} size="sm" />
                    <UrgencyBadge urgency={p.urgency} />
                    <StatusBadge status={p.pledge_status} />
                    <span className="ml-auto text-[11px] font-semibold text-zinc-400">
                      {timeAgo(p.pledged_at)}
                    </span>
                  </div>
                  <Link
                    href={`/requests/${p.id}`}
                    className="mt-1.5 block text-sm font-bold text-zinc-900 hover:text-blood-600"
                  >
                    {p.hospital_name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {p.city}, {p.region}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </SectionCard>
      )}

      {activeTab === "profile" && (
        <SectionCard
          className="mt-6"
          title="Donation profile"
          subtitle="Keep your blood type, location and availability current"
        >
          <form action={updateDonorAction} className="grid gap-4 sm:grid-cols-2">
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

            <label className="flex items-start gap-3 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700 sm:col-span-2">
              <input
                type="checkbox"
                name="health_ok"
                defaultChecked={profile.health_ok === 1}
                className="mt-0.5 h-4 w-4 accent-blood-600"
              />
              <span>
                I am in good health and free of any condition that would prevent
                donating.
              </span>
            </label>

            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" className="btn btn-primary">
                Save profile
              </button>
            </div>
          </form>

          {saved === "1" && (
            <form
              action={toggleAvailabilityAction}
              className="mt-4 border-t border-zinc-100 pt-4"
            >
              <input type="hidden" name="x" value="1" />
              <button type="submit" className="btn btn-ghost btn-sm">
                {profile.available ? "Pause donations" : "Resume donations"}
              </button>
            </form>
          )}
        </SectionCard>
      )}
    </div>
  );
}

function TabLink({ tab, label }: { tab: string; label: string }) {
  return (
    <Link
      href={`/dashboard?tab=${tab}`}
      className="text-xs font-bold text-blood-600 hover:underline"
    >
      {label} →
    </Link>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-sm font-semibold text-zinc-800">{value}</dd>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <p className="rounded-xl bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500">
      {text}
    </p>
  );
}

function MatchRow({ request, region }: { request: OpenRequest; region: string }) {
  return (
    <Link
      href={`/requests/${request.id}`}
      className="group flex items-center gap-3 rounded-xl border border-zinc-100 p-3.5 transition hover:border-blood-200 hover:bg-blood-50/40"
    >
      <BloodBadge type={request.blood_type} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-zinc-900 group-hover:text-blood-700">
          {request.hospital_name}
        </p>
        <p className="mt-0.5 truncate text-xs text-zinc-500">
          {request.city}, {request.region}
          {request.region === region && (
            <span className="ml-1.5 font-semibold text-blood-600">· near you</span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <UrgencyBadge urgency={request.urgency} />
        <span className="text-[10px] font-bold tabular-nums text-zinc-400">
          {request.units_fulfilled}/{request.units_needed} units
        </span>
      </div>
    </Link>
  );
}

function PledgeRow({ pledge }: { pledge: MyPledge }) {
  return (
    <Link
      href={`/requests/${pledge.id}`}
      className="group flex items-center gap-3 rounded-xl border border-zinc-100 p-3.5 transition hover:border-blood-200 hover:bg-blood-50/40"
    >
      <BloodBadge type={pledge.blood_type} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-zinc-900 group-hover:text-blood-700">
          {pledge.hospital_name}
        </p>
        <p className="mt-0.5 truncate text-xs text-zinc-500">
          {pledge.city}, {pledge.region} · {timeAgo(pledge.pledged_at)}
        </p>
      </div>
      <StatusBadge status={pledge.pledge_status} />
    </Link>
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
