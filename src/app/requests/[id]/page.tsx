import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { closeRequestAction, pledgeAction, updateResponseAction } from "@/lib/actions";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { findCompatibleDonors, getRequest, getResponsesForRequest, syncEscalation, escalationInfo, formatDuration } from "@/lib/queries";
import { daysSinceLastDonation, distanceKm, formatDistance, isEligibleToDonate, ESCALATION_LABELS } from "@/lib/blood";
import { formatDateTime, timeAgo } from "@/lib/format";
import { BloodBadge, StatusBadge, UrgencyBadge } from "@/components/badges";
import { Notice } from "@/components/ui";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Blood request" };

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

function one(sp: Params, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Params>;
}) {
  // Relative times ("2 days ago") must be computed per request, not baked
  // into a prerendered shell.
  await connection();

  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isFinite(id)) notFound();

  const request = getRequest(id);
  if (!request) notFound();

  // Widen the search if this request has aged past its urgency threshold.
  const esc = syncEscalation(request);
  request.escalation_level = esc.level;
  const { hoursToNext } = escalationInfo(request);

  const sp = await searchParams;
  const error = one(sp, "error");
  const pledged = one(sp, "pledged");
  const matched = one(sp, "matched");

  const user = await getUser();
  const isOwner = !!user && (user.id === request.created_by || user.role === "admin");

  const donors = findCompatibleDonors(request);
  const responses = getResponsesForRequest(id);
  const myPledge = user
    ? (db
        .prepare("SELECT status FROM responses WHERE request_id = ? AND donor_id = ?")
        .get(id, user.id) as { status: string } | undefined)
    : undefined;

  const progress = Math.min(100, (request.units_fulfilled / request.units_needed) * 100);
  const sameRegion = donors.filter((d) => d.region === request.region).length;
  const isClosed = request.status !== "open";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/requests"
        className="text-sm font-semibold text-zinc-500 hover:text-zinc-900"
      >
        ← All blood requests
      </Link>

      {error && (
        <div className="mt-5">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
      {pledged && (
        <div className="mt-5">
          <Notice kind="success">
            Your pledge was recorded. The facility now has your number — please
            answer when they call.
          </Notice>
        </div>
      )}
      {matched && !error && (
        <div className="mt-5">
          <Notice kind="info">
            We notified {matched} compatible donor{matched === "1" ? "" : "s"}.
            {Number(matched) > 0 && " They appear in the match list below."}
          </Notice>
        </div>
      )}
      {esc.level > 0 && request.status === "open" && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Escalated · {ESCALATION_LABELS[esc.level]}
            </span>
            {esc.notified > 0 && (
              <span className="text-xs font-semibold text-amber-800">
                {esc.notified} newly notified donor{esc.notified === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
            {esc.level === 1
              ? `Not enough pledges yet — the search now includes neighbouring regions.`
              : `Still short of units — the search now covers all 16 regions.`}
            {hoursToNext !== null && hoursToNext > 0 && (
              <>
                {" "}
                Escalates to{" "}
                {esc.level === 0 ? "neighbouring regions" : "nationwide"} in{" "}
                {formatDuration(hoursToNext)}.
              </>
            )}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card
          className={`gap-0 p-6 ${request.urgency === "critical" || request.urgency === "urgent" ? "border-l-4 border-l-blood-600" : ""}`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <UrgencyBadge urgency={request.urgency} />
            <StatusBadge status={request.status} />
            <span className="ml-auto">
              <BloodBadge type={request.blood_type} size="lg" />
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-zinc-900 sm:text-3xl">
            {request.units_needed} unit{request.units_needed === 1 ? "" : "s"} of{" "}
            {request.blood_type} needed
          </h1>
          <p className="mt-1.5 text-base font-semibold text-zinc-700">
            {request.hospital_name}
          </p>
          <p className="text-sm text-zinc-500">
            {request.city}, {request.region} · Patient reference:{" "}
            <span className="font-medium text-zinc-700">{request.patient_name}</span>
          </p>

          <div className="mt-6">
            <div className="flex items-end justify-between">
              <span className="text-sm font-bold text-zinc-700">Units collected</span>
              <span className="text-sm font-bold tabular-nums text-zinc-900">
                {request.units_fulfilled} / {request.units_needed}
              </span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-zinc-100">
              <div
                className={`h-full rounded-full transition-all ${
                  request.status === "fulfilled" ? "bg-emerald-500" : "bg-blood-600"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <Detail label="Contact number" value={request.contact_phone} />
            <Detail
              label="Needed by"
              value={request.needed_by ? formatDateShort(request.needed_by) : "As soon as possible"}
            />
            <Detail label="Posted" value={`${formatDateTime(request.created_at)} (${timeAgo(request.created_at)})`} />
            <Detail
              label="Matching donors found"
              value={`${donors.length} compatible · ${sameRegion} in ${request.region}`}
            />
            {esc.level === 0 && hoursToNext !== null && hoursToNext > 0 && request.status === "open" && (
              <Detail
                label="Search widens in"
                value={`${formatDuration(hoursToNext)} (neighbouring regions)`}
              />
            )}
          </dl>

          {request.notes && (
            <div className="mt-6 rounded-xl bg-zinc-50 p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Clinical notes
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                {request.notes}
              </p>
            </div>
          )}

          <div className="mt-6 border-t border-zinc-100 pt-6">
            {isOwner ? (
              <div className="flex flex-wrap gap-2">
                <form action={closeRequestAction}>
                  <input type="hidden" name="request_id" value={request.id} />
                  <input type="hidden" name="status" value="fulfilled" />
                  <button
                    type="submit"
                    className="btn btn-dark btn-sm"
                    disabled={isClosed}
                  >
                    Mark as fulfilled
                  </button>
                </form>
                <form action={closeRequestAction}>
                  <input type="hidden" name="request_id" value={request.id} />
                  <input type="hidden" name="status" value="cancelled" />
                  <button
                    type="submit"
                    className="btn btn-ghost btn-sm"
                    disabled={isClosed}
                  >
                    Cancel request
                  </button>
                </form>
                <Link href="/dashboard" className="btn btn-ghost btn-sm">
                  My requests
                </Link>
              </div>
            ) : myPledge ? (
              <div className="flex items-center gap-3">
                <StatusBadge status={myPledge.status} />
                <span className="text-sm text-zinc-600">
                  You have pledged to this request.
                </span>
              </div>
            ) : !isClosed ? (
              user ? (
                user.role === "donor" ? (
                  <form action={pledgeAction} className="flex flex-wrap items-center gap-3">
                    <input type="hidden" name="request_id" value={request.id} />
                    <button type="submit" className="btn btn-primary">
                      I can donate {request.blood_type}
                    </button>
                    <span className="text-xs text-zinc-500">
                      Your phone number is shared with {request.hospital_name}.
                    </span>
                  </form>
                ) : (
                  <p className="text-sm text-zinc-500">
                    Only registered donors can pledge —{" "}
                    <Link href="/register" className="font-semibold text-blood-600">
                      create a donor account
                    </Link>
                    .
                  </p>
                )
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Link href="/login" className="btn btn-primary btn-sm">
                    Log in to pledge
                  </Link>
                  <span className="text-xs text-zinc-500">
                    Pledging is only available to registered donors.
                  </span>
                </div>
              )
            ) : (
              <p className="text-sm font-medium text-zinc-500">
                This request is no longer open.
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="gap-0 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-zinc-900">Donor pledges</h2>
              <span className="text-sm font-bold tabular-nums text-zinc-500">
                {responses.length}
              </span>
            </div>

            {responses.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">
                No one has pledged yet. Compatible donors are notified above.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {responses.map((r) => {
                  const days = daysSinceLastDonation(r.last_donation_date);
                  return (
                    <li
                      key={r.id}
                      className="rounded-xl border border-zinc-100 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BloodBadge type={r.blood_type} size="sm" />
                          <span className="text-sm font-bold text-zinc-900">
                            {r.name}
                          </span>
                        </div>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-500">
                        {r.city}, {r.region} ·{" "}
                        {days === null
                          ? "never donated before"
                          : `${days} days since last donation`}
                      </p>
                      <p className="mt-1 font-mono text-xs text-zinc-700">
                        {r.phone}
                      </p>

                      {isOwner && !isClosed && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {(["contacted", "donated", "declined"] as const).map((s) => (
                            <form key={s} action={updateResponseAction}>
                              <input type="hidden" name="response_id" value={r.id} />
                              <input type="hidden" name="status" value={s} />
                              <button
                                type="submit"
                                className={`btn btn-sm ${
                                  s === "donated"
                                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                    : s === "declined"
                                      ? "btn-ghost"
                                      : "btn-ghost"
                                } ${r.status === s ? "opacity-50" : ""}`}
                              >
                                {s === "contacted"
                                  ? "Mark contacted"
                                  : s === "donated"
                                    ? "Record donation"
                                    : "Decline"}
                              </button>
                            </form>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-zinc-900">
              Matched donors
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Compatible, available donors who are past the 12-week donation
              interval — sorted nearest to {request.city} first.
            </p>
          </div>
          <Link href="/donors" className="btn btn-ghost btn-sm">
            Browse full directory
          </Link>
        </div>

        {!user ? (
          <Card className="mt-4 flex-row flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-sm text-zinc-600">
              <strong className="text-zinc-900">{donors.length} donors</strong>{" "}
              match this request. Log in to see their contact details.
            </p>
            <Link href="/login" className="btn btn-primary btn-sm">
              Log in to view
            </Link>
          </Card>
        ) : donors.length === 0 ? (
          <Card className="mt-4 gap-0 p-6 text-sm text-zinc-500">
            No eligible donors currently match. Consider widening the search in
            the directory.
          </Card>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {donors.slice(0, 30).map((d) => {
              const didPledge = responses.some((r) => r.donor_id === d.id);
              const days = daysSinceLastDonation(d.last_donation_date);
              const km = distanceKm(d.city, request.city);
              return (
                <Card
                  key={d.id}
                  className={`gap-0 p-4 ${d.region === request.region ? "bg-blood-50/40 ring-blood-200" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BloodBadge type={d.blood_type} size="sm" />
                      <span className="text-sm font-bold text-zinc-900">{d.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {didPledge && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                          pledged
                        </span>
                      )}
                      {km !== null && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          {formatDistance(km)} away
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-500">
                    {d.city}, {d.region}
                    {days !== null && ` · last donation ${days}d ago`}
                    {!isEligibleToDonate(d.last_donation_date) && " · too recent"}
                  </p>
                  <div className="mt-2.5">
                    <a
                      href={`tel:${d.phone.replace(/\s/g, "")}`}
                      className="font-mono text-xs font-semibold text-zinc-700 hover:text-blood-600"
                    >
                      {d.phone}
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold text-zinc-800">{value}</dd>
    </div>
  );
}

function formatDateShort(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
