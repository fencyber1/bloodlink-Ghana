import Link from "next/link";
import { getStats, listOpenRequests } from "@/lib/queries";
import { BLOOD_TYPES, canDonateTo } from "@/lib/blood";
import { BloodBadge, UrgencyBadge } from "@/components/badges";
import { Card } from "@/components/ui/card";
import { Wordmark } from "@/components/wordmark";
import { HeroVideo } from "@/components/hero-video";

const STEPS = [
  {
    title: "Create a donor profile",
    body: "Add your blood type, town and last donation date. BLOODLINK checks the 12-week interval before matching you.",
  },
  {
    title: "Hospitals post a request",
    body: "A facility states the blood type, units needed and town. Matching starts nearby, then widens across regions if no one pledges.",
  },
  {
    title: "Donors pledge at the facility",
    body: "Donors see the hospital, urgency and units before replying. Once a donation is recorded, the request total and stock update together.",
  },
];

export default async function HomePage() {
  const stats = getStats();
  const urgent = listOpenRequests({}).slice(0, 4);

  return (
    <>
      <section className="relative overflow-hidden border-b-4 border-blood-600 bg-black text-white">
        <HeroVideo />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.72)_0%,rgba(0,0,0,0.38)_45%,rgba(0,0,0,0.12)_75%,rgba(0,0,0,0.04)_100%)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-3xl">
            <Wordmark size="lg" dark />

            <h1 className="mt-4 text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-6xl">
              Matching blood donors with hospitals, region by region
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              A hospital posts the blood type, units and town it needs.
              BLOODLINK matches that request by blood type, region and last
              donation date, then notifies donors who can help first.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-primary">
                Become a donor
              </Link>
              <Link
                href="/requests/new"
                className="btn border border-white/30 text-white hover:bg-white/10"
              >
                Post a blood request
              </Link>
            </div>

            <p className="mt-6 text-xs text-zinc-400">
              Free to join · Your contact details are shared only after you pledge
            </p>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-zinc-500">
            How it works
          </p>
          <h2 className="mt-2 text-3xl font-bold text-zinc-900 sm:text-4xl">
            How a pledge works
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <Card key={s.title} className="gap-0 p-6">
              <h3 className="text-lg font-bold text-zinc-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{s.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-zinc-500">
              Compatibility
            </p>
            <h2 className="mt-2 text-3xl font-bold text-zinc-900 sm:text-4xl">
              Who can donate to whom
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600">
              Our matching engine uses red cell compatibility, then filters for
              donors who are available and past the 12-week donation interval.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[540px] border-separate border-spacing-0 text-center text-sm">
              <thead>
                <tr>
                  <th className="rounded-tl-lg border-b border-zinc-200 bg-zinc-50 px-3 py-3 text-left text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Donor ↓ / Recipient →
                  </th>
                  {BLOOD_TYPES.map((t) => (
                    <th
                      key={t}
                      className="border-b border-zinc-200 bg-zinc-50 px-2 py-3 text-xs font-bold uppercase tracking-wider text-zinc-500"
                    >
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BLOOD_TYPES.map((donor) => (
                  <tr key={donor}>
                    <th className="border-b border-zinc-100 px-3 py-2.5 text-left">
                      <BloodBadge type={donor} size="sm" />
                    </th>
                    {BLOOD_TYPES.map((recipient) => {
                      const ok = canDonateTo(donor, recipient);
                      return (
                        <td
                          key={recipient}
                          className={`border-b border-zinc-100 px-2 py-2.5 text-center ${
                            ok ? "bg-blood-50 text-blood-600" : "text-zinc-300"
                          }`}
                        >
                          {ok ? "✓" : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-500">
              Needs you now
            </p>
            <h2 className="mt-2 text-3xl font-bold text-zinc-900 sm:text-4xl">
              Open blood requests
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              {stats.donors} donors ready to give · {stats.regions} regions
              represented · {stats.units} units fulfilled
            </p>
          </div>
          <Link href="/requests" className="btn btn-ghost">
            View all requests →
          </Link>
        </div>

        {urgent.length === 0 ? (
          <Card className="mt-8 gap-0 p-10 text-center text-sm text-zinc-500">
            No open requests at the moment.
          </Card>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {urgent.map((r) => (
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
                <h3 className="mt-3 font-bold text-zinc-900 group-hover:text-blood-700">
                  {r.hospital_name}
                </h3>
                <p className="mt-1 text-sm text-zinc-500">
                  {r.city}, {r.region}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-blood-600"
                      style={{
                        width: `${Math.min(100, (r.units_fulfilled / r.units_needed) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-zinc-500">
                    {r.units_fulfilled}/{r.units_needed} units
                  </span>
                </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-xl bg-blood-700 px-6 py-12 text-center text-white sm:px-12">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">
              Register once. We contact you only when you match.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blood-100 sm:text-base">
              Registration is free and takes about two minutes. Your phone
              number is shared with a facility only after you pledge.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="btn bg-white text-blood-700 hover:bg-blood-50"
              >
                Register free
              </Link>
              <Link
                href="/donors"
                className="btn border border-white/30 text-white hover:bg-white/10"
              >
                Browse donors
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
