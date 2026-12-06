import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { listOpenRequests, syncEscalation, getStockBoard, stockLevel } from "@/lib/queries";
import { BLOOD_TYPES, ESCALATION_LABELS, GHANA_REGIONS, URGENCIES } from "@/lib/blood";
import { formatDate } from "@/lib/format";
import { BloodBadge, UrgencyBadge } from "@/components/badges";
import { EmptyState, PageHeader } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { FormCombobox } from "@/components/form-combobox";

export const metadata: Metadata = {
  title: "Open blood requests",
  description: "Open blood requests across Ghana, with compatible donors notified automatically.",
};

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

function one(sp: Params, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  // Request-time data (session + SQLite) — render per request, not prerendered.
  await connection();

  const sp = await searchParams;
  const bloodType = one(sp, "blood");
  const region = one(sp, "region");
  const urgency = one(sp, "urgency");
  const q = one(sp, "q");

  const requests = listOpenRequests({
    bloodType: bloodType || undefined,
    region: region || undefined,
    urgency: urgency || undefined,
    q: q || undefined,
  });

  // Age requests into their next escalation level (lazy — no scheduler).
  for (const r of requests) r.escalation_level = syncEscalation(r).level;

  const active = Boolean(bloodType || region || urgency || q);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Live board"
        title="Open blood requests"
        subtitle="Every request below is active. Compatible donors are notified automatically, but you can still pledge directly."
        action={
          <Link href="/requests/new" className="btn btn-primary">
            Post a request
          </Link>
        }
      />

      <form
        method="get"
        action="/requests"
        className="mt-6 grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          className="field lg:col-span-2"
          type="search"
          name="q"
          placeholder="Search hospital, patient or town…"
          defaultValue={q}
        />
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
        <div className="flex gap-2">
          <select className="field" name="urgency" defaultValue={urgency}>
            <option value="">Any urgency</option>
            {URGENCIES.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
          <button type="submit" className="btn btn-dark">
            Apply filters
          </button>
          {active && (
            <Link href="/requests" className="btn btn-ghost">
              Clear
            </Link>
          )}
          <span className="ml-auto self-center text-sm text-zinc-500">
            {requests.length} request{requests.length === 1 ? "" : "s"} found
          </span>
        </div>
      </form>

      <StockBoard />

      {requests.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title={active ? "No requests match those filters" : "No open requests"}
            body={
              active
                ? "Try widening your search — or check back soon."
                : "Every request has been fulfilled. Check back shortly, or register to be ready when one appears."
            }
            action={
              active ? (
                <Link href="/requests" className="btn btn-ghost">
                  Show all requests
                </Link>
              ) : (
                <Link href="/register" className="btn btn-primary">
                  Become a donor
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {requests.map((r) => (
            <Link
              key={r.id}
              href={`/requests/${r.id}`}
              className="group block h-full"
            >
              <Card
                className={`h-full gap-0 p-5 transition hover:shadow-md hover:ring-blood-300 ${r.urgency === "critical" || r.urgency === "urgent" ? "border-l-4 border-l-blood-600" : ""}`}
              >
              <div className="flex items-center justify-between gap-2">
                <UrgencyBadge urgency={r.urgency} />
                <BloodBadge type={r.blood_type} size="lg" />
              </div>

              {r.escalation_level > 0 && (
                <span className="mt-2 inline-flex w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 ring-amber-200">
                  {ESCALATION_LABELS[r.escalation_level as 1 | 2]}
                </span>
              )}

              <h2 className="mt-3 text-base font-bold text-zinc-900 group-hover:text-blood-700">
                {r.hospital_name}
              </h2>
              <p className="mt-0.5 text-sm text-zinc-500">
                {r.city}, {r.region}
              </p>
              {r.notes && (
                <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-600">
                  {r.notes}
                </p>
              )}

              <div className="mt-4 border-t border-zinc-100 pt-4">
                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-blood-600 transition-all"
                      style={{
                        width: `${Math.min(100, (r.units_fulfilled / r.units_needed) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-zinc-600">
                    {r.units_fulfilled}/{r.units_needed} units
                  </span>
                </div>
                <p className="mt-2 font-mono text-[13px] text-zinc-400">
                  Posted {formatDate(r.created_at)}
                </p>
              </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Public blood stock board: total units on hand per region. Any cell below
 * the critical threshold links straight into a prefilled request form.
 */
function StockBoard() {
  const board = getStockBoard();
  if (board.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold text-zinc-900">
        Blood stock by region
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        Units reported on hand by participating facilities. Tap a critical cell
        to post a matching request.
      </p>

      <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-zinc-500">
                Region
              </th>
              {BLOOD_TYPES.map((t) => (
                <th
                  key={t}
                  className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wider text-zinc-500"
                >
                  {t}
                </th>
              ))}
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-zinc-500">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {board.map((row) => (
              <tr key={row.region} className="border-b border-zinc-100 last:border-0">
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-zinc-900">
                  {row.region}
                  {row.low > 0 && (
                    <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      {row.low} low
                    </span>
                  )}
                </td>
                {row.cells.map((c) => {
                  const level = stockLevel(c.blood_type, c.units);
                  const cell = (
                    <span
                      className={`inline-block min-w-[2.5rem] rounded-lg px-2 py-1 text-center font-bold tabular-nums ${
                        level === "low"
                          ? "bg-rose-100 text-rose-700"
                          : level === "watch"
                            ? "bg-amber-100 text-amber-800"
                            : "text-zinc-700"
                      }`}
                    >
                      {c.units}
                    </span>
                  );
                  return (
                    <td key={c.blood_type} className="px-2 py-3 text-center">
                      {level === "low" ? (
                        <Link
                          href={`/requests/new?blood=${encodeURIComponent(c.blood_type)}&region=${encodeURIComponent(row.region)}`}
                          title={`Only ${c.units} unit(s) of ${c.blood_type} in ${row.region} — post a request`}
                          className="rounded-lg hover:ring-2 hover:ring-blood-300"
                        >
                          {cell}
                        </Link>
                      ) : (
                        cell
                      )}
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-right font-bold tabular-nums text-zinc-900">
                  {row.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-400">
        <span className="font-bold text-rose-600">Red</span> = under 3 units ·{" "}
        <span className="font-bold text-amber-600">Amber</span> = under 8 units of
        O−, O+ or A+.
      </p>
    </section>
  );
}
