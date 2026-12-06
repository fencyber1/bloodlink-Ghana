import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Search, X } from "lucide-react";
import { getUser } from "@/lib/auth";
import { listDonors } from "@/lib/queries";
import {
  ALL_CITIES,
  BLOOD_TYPES,
  GHANA_REGIONS,
  isEligibleToDonate,
  daysSinceLastDonation,
  distanceKm,
  formatDistance,
} from "@/lib/blood";
import { DropLogo } from "@/components/badges";
import { DonorCard } from "@/components/donor-card";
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

const AVAILABILITY = [
  { value: "", label: "Any" },
  { value: "1", label: "Available" },
  { value: "0", label: "Unavailable" },
] as const;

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
  const regions = new Set(donors.map((d) => d.region)).size;

  // Active filters, each with a link that removes just that filter.
  const active: Array<{ key: string; label: string }> = [];
  const current: Record<string, string> = {};
  if (bloodType) {
    current.blood = bloodType;
    active.push({ key: "blood", label: `Type ${bloodType}` });
  }
  if (region) {
    current.region = region;
    active.push({ key: "region", label: region });
  }
  if (available) {
    current.available = available;
    active.push({
      key: "available",
      label: available === "1" ? "Available" : "Unavailable",
    });
  }
  if (near) {
    current.near = near;
    active.push({ key: "near", label: `Near ${near}` });
    if (one(sp, "radius")) {
      current.radius = one(sp, "radius");
      active.push({ key: "radius", label: `Within ${radius} km` });
    }
  }
  const hrefWithout = (key: string) => {
    const q = new URLSearchParams(current);
    q.delete(key);
    const s = q.toString();
    return s ? `/donors?${s}` : "/donors";
  };

  return (
    <div>
      <section className="relative overflow-hidden bg-[#14090b] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,rgba(200,16,46,0.42)_0%,rgba(20,9,11,0)_62%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[0.06] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-32 pt-12 sm:px-6 sm:pt-16">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-blood-300">
            <span className="h-px w-6 bg-blood-500" aria-hidden="true" />
            Donor directory
          </p>
          <h1 className="mt-4 max-w-2xl font-heading text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Find a donor near you.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            Search registered donors by blood type, region and distance. Health
            and donation dates are checked before anyone is matched.
          </p>

          <dl className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            {[
              { label: "Donors listed", value: donors.length },
              { label: "Ready to donate", value: eligible },
              { label: "Regions", value: regions },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  {stat.label}
                </dt>
                <dd className="mt-0.5 font-heading text-2xl font-extrabold leading-none">
                  {stat.value}
                </dd>
              </div>
            ))}
            {!user && (
              <div className="sm:ml-auto">
                <Link href="/register" className="btn btn-primary">
                  Join as a donor
                </Link>
              </div>
            )}
          </dl>
        </div>
      </section>

      <div className="relative mx-auto -mt-24 max-w-6xl px-4 sm:px-6">
        <form
          method="get"
          action="/donors"
          className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_30px_60px_-30px_rgba(20,9,11,0.35)] sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <label className="block">
              <span className="label">Blood type</span>
              <FormCombobox
                name="blood"
                options={BLOOD_TYPES}
                defaultValue={bloodType}
                placeholder="Any blood type"
                clearable
                inputClassName="h-12 rounded-xl border-zinc-200 bg-white text-[15px]"
              />
            </label>
            <label className="block">
              <span className="label">Region</span>
              <FormCombobox
                name="region"
                options={GHANA_REGIONS}
                defaultValue={region}
                placeholder="Any region"
                clearable
                inputClassName="h-12 rounded-xl border-zinc-200 bg-white text-[15px]"
              />
            </label>

            <fieldset>
              <legend className="label">Availability</legend>
              <div className="flex h-12 items-center gap-1 rounded-xl bg-zinc-100 p-1">
                {AVAILABILITY.map((option) => (
                  <label key={option.value} className="flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="available"
                      value={option.value}
                      defaultChecked={available === option.value}
                      className="peer sr-only"
                    />
                    <span className="flex h-10 items-center justify-center rounded-lg text-[11px] font-semibold text-zinc-500 transition peer-checked:bg-white peer-checked:text-zinc-900 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-blood-300">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="label">Near</span>
              <FormCombobox
                name="near"
                options={ALL_CITIES}
                defaultValue={near}
                placeholder="Anywhere in Ghana"
                clearable
                inputClassName="h-12 rounded-xl border-zinc-200 bg-white text-[15px]"
              />
            </label>
            <label className="block">
              <span className="label">Distance</span>
              <select
                className="field h-12"
                name="radius"
                defaultValue={near ? String(radius) : ""}
              >
                <option value="">Any distance</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
                <option value="100">Within 100 km</option>
              </select>
            </label>
            <div className="flex items-end gap-2">
              <button type="submit" className="btn btn-primary h-12 flex-1">
                <Search className="size-4" aria-hidden="true" />
                Search
              </button>
              <Link href="/donors" className="btn btn-ghost h-12 px-4">
                Reset
              </Link>
            </div>
          </div>

          {active.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Filters
              </span>
              {active.map((f) => (
                <Link
                  key={f.key}
                  href={hrefWithout(f.key)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 transition hover:border-blood-200 hover:text-blood-700"
                >
                  {f.label}
                  <X className="size-3" aria-hidden="true" />
                </Link>
              ))}
              <Link
                href="/donors"
                className="ml-1 text-xs font-semibold text-blood-600 hover:underline"
              >
                Clear all
              </Link>
            </div>
          )}
        </form>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-zinc-900">
              Donor directory
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              <strong className="font-semibold text-zinc-900">{donors.length}</strong>{" "}
              donor{donors.length === 1 ? "" : "s"} ·{" "}
              <strong className="font-semibold text-zinc-900">{eligible}</strong>{" "}
              ready to donate today
            </p>
          </div>
          {!user && (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:border-blood-200 hover:text-blood-700"
            >
              Sign in to see contact details
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        {donors.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <DropLogo className="mx-auto h-10 w-10 opacity-80" />
            <h3 className="mt-4 font-heading text-lg font-extrabold text-zinc-900">
              No donors match those filters
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
              Try a different blood type or region. O- and A+ donors are the
              most common in Ghana.
            </p>
            <Link href="/donors" className="btn btn-ghost mt-6">
              Clear filters
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {donors.map((d) => {
              const days = daysSinceLastDonation(d.last_donation_date);
              const km = near ? distanceKm(d.city, near) : null;
              return (
                <DonorCard
                  key={d.id}
                  donor={d}
                  days={days}
                  km={km}
                  distanceLabel={formatDistance(km)}
                  signedIn={!!user}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
