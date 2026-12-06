import { Lock, MapPin, Phone } from "lucide-react";
import { BloodBadge } from "@/components/badges";
import { DONATION_INTERVAL_DAYS } from "@/lib/blood";
import type { DonorRow } from "@/lib/queries";

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Donor directory card: identity, readiness and contact at a glance.
 * Purely presentational so the page can stay a server component.
 */
export function DonorCard({
  donor,
  days,
  km,
  distanceLabel,
  signedIn,
}: {
  donor: DonorRow;
  days: number | null;
  km: number | null;
  distanceLabel: string;
  signedIn: boolean;
}) {
  const canGive =
    donor.available === 1 &&
    (days === null || days >= DONATION_INTERVAL_DAYS);
  const status = canGive ? "Ready" : donor.available === 1 ? "Too recent" : "Unavailable";

  const progress =
    days === null ? 100 : Math.min(100, Math.round((days / DONATION_INTERVAL_DAYS) * 100));
  const readiness =
    days === null
      ? "First-time donor"
      : canGive
        ? "Eligible now"
        : `${DONATION_INTERVAL_DAYS - days} days to go`;

  const statusStyles = canGive
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : donor.available === 1
      ? "bg-amber-50 text-amber-700 ring-amber-200"
      : "bg-zinc-100 text-zinc-500 ring-zinc-200";
  const dotStyles = canGive
    ? "bg-emerald-500"
    : donor.available === 1
      ? "bg-amber-500"
      : "bg-zinc-400";

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition duration-300 hover:-translate-y-0.5 hover:border-blood-200 hover:shadow-[0_20px_45px_-24px_rgba(200,16,46,0.45)] motion-reduce:transform-none motion-reduce:transition-none">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blood-50 font-heading text-sm font-extrabold text-blood-700 ring-1 ring-blood-100">
            {initials(donor.name)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-heading text-[15px] font-bold text-zinc-900">
              {donor.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {donor.city}, {donor.region}
              </span>
            </p>
          </div>
        </div>
        <BloodBadge type={donor.blood_type} size="md" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${statusStyles}`}
        >
          <span className={`size-1.5 rounded-full ${dotStyles}`} aria-hidden="true" />
          {status}
        </span>
        {km !== null && (
          <span className="inline-flex items-center rounded-full bg-blood-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blood-700 ring-1 ring-inset ring-blood-100">
            {distanceLabel} away
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold uppercase tracking-wider text-zinc-400">
            Donation readiness
          </span>
          <span
            className={`font-bold ${canGive ? "text-emerald-600" : "text-zinc-500"}`}
          >
            {readiness}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
          <div
            className={`h-full rounded-full transition-all ${canGive ? "bg-emerald-500" : "bg-amber-400"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">
        {signedIn ? (
          <a
            href={`tel:${donor.phone.replace(/\s/g, "")}`}
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-zinc-800 transition hover:text-blood-600"
          >
            <Phone className="size-3.5" aria-hidden="true" />
            {donor.phone}
          </a>
        ) : (
          <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
            <Lock className="size-3.5" aria-hidden="true" />
            Contact hidden
          </span>
        )}
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 transition group-hover:text-blood-400">
          Donor
        </span>
      </div>
    </article>
  );
}
