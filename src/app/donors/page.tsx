import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getUser } from "@/lib/auth";
import { listDonors } from "@/lib/queries";
import { ALL_CITIES, BLOOD_TYPES, GHANA_REGIONS, isEligibleToDonate, daysSinceLastDonation, distanceKm, formatDistance } from "@/lib/blood";
import { BloodBadge } from "@/components/badges";
import { EmptyState, PageHeader } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { FormCombobox } from "@/components/form-combobox";

export const metadata: Metadata = {
  title: "Donor directory",
  description: "Find voluntary blood donors across Ghana by blood type and region.",
};

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

function one(sp: Params, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export default async function DonorsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  // Eligibility ("donated within 12 weeks") depends on today's date.
  await connection();

  const sp = await searchParams;
  const bloodType = one(sp, "blood");
  const region = one(sp, "region");
  const available = one(sp, "available");
  const near = one(sp, "near");
  const radius = Number(one(sp, "radius")) || 50;

  const user = await getUser();
  let donors = listDonors({
    bloodType: bloodType || undefined,
    region: region || undefined,
    available: available || undefined,
  });

  // Optional radius filter: keep donors within `radius` km of the chosen town.
  if (near) {
    donors = donors
      .map((d) => ({ d, km: distanceKm(d.city, near) }))
      .filter((x) => x.km !== null && x.km <= radius)
      .sort((a, b) => (a.km as number) - (b.km as number))
      .map((x) => x.d);
  }

  const eligible = donors.filter(
    (d) => d.available === 1 && isEligibleToDonate(d.last_donation_date),
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Directory"
        title="Find blood donors"
        subtitle="Search registered donors by blood type and region. Phone numbers are shown to signed-in members."
        action={
          user ? undefined : (
            <Link href="/register" className="btn btn-primary">
              Join as a donor
            </Link>
          )
        }
      />

      <form
        method="get"
        action="/donors"
        className="mt-6 grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <FormCombobox
          name="blood"
          options={BLOOD_TYPES}
          defaultValue={bloodType}
          placeholder="Any blood type"
          clearable
        />
        <FormCombobox
          name="region"
          options={GHANA_REGIONS}
          defaultValue={region}
          placeholder="Any region"
          clearable
        />
        <select className="field" name="available" defaultValue={available}>
          <option value="">Any availability</option>
          <option value="1">Available now</option>
          <option value="0">Unavailable</option>
        </select>
        <FormCombobox
          name="near"
          options={ALL_CITIES}
          defaultValue={near}
          placeholder="Anywhere in Ghana"
          clearable
        />
        <select className="field" name="radius" defaultValue={near ? String(radius) : ""}>
          <option value="">Any distance</option>
          <option value="25">Within 25 km</option>
          <option value="50">Within 50 km</option>
          <option value="100">Within 100 km</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn btn-dark flex-1">
            Search
          </button>
          <Link href="/donors" className="btn btn-ghost">
            Reset
          </Link>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-zinc-500">
        <span>
          <strong className="text-zinc-900">{donors.length}</strong> donor
          {donors.length === 1 ? "" : "s"} listed
        </span>
        <span>
          <strong className="text-zinc-900">{eligible}</strong> eligible to donate
          today
        </span>
        {!user && (
          <span className="ml-auto">
            <Link href="/login" className="font-semibold text-blood-600 hover:underline">
              Log in
            </Link>{" "}
            to see contact details
          </span>
        )}
      </div>

      {donors.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No donors match those filters"
            body="Try a different blood type or region — O- and A+ donors are the most common."
            action={
              <Link href="/donors" className="btn btn-ghost">
                Clear filters
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {donors.map((d) => {
            const days = daysSinceLastDonation(d.last_donation_date);
            const canGive = d.available === 1 && isEligibleToDonate(d.last_donation_date);
            const km = near ? distanceKm(d.city, near) : null;
            return (
              <Card key={d.id} className="gap-0 p-4">
                <div className="flex items-start justify-between gap-2">
                  <BloodBadge type={d.blood_type} size="md" />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      canGive
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {canGive ? "Ready" : d.available ? "Too recent" : "Unavailable"}
                  </span>
                </div>

                <h2 className="mt-3 text-sm font-bold text-zinc-900">{d.name}</h2>
                <p className="text-xs text-zinc-500">
                  {d.city}, {d.region}
                  {km !== null && (
                    <span className="ml-1 font-semibold text-blood-600">
                      · {formatDistance(km)} away
                    </span>
                  )}
                </p>

                <div className="mt-3 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                  {days === null ? (
                    <span>First-time donor</span>
                  ) : (
                    <span>Last donation {days} days ago</span>
                  )}
                </div>

                <div className="mt-3 flex-1">
                  {user ? (
                    <a
                      href={`tel:${d.phone.replace(/\s/g, "")}`}
                      className="block font-mono text-xs font-semibold text-zinc-800 hover:text-blood-600"
                    >
                      {d.phone}
                    </a>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      Contact hidden — sign in to view
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
