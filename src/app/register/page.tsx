import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/lib/actions";
import { ALL_CITIES, BLOOD_TYPES, GHANA_REGIONS } from "@/lib/blood";
import { Field, LoginHint, Notice, PageHero } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { FormCombobox } from "@/components/form-combobox";

export const metadata: Metadata = { title: "Create your account" };

// Reads searchParams, so it renders per request.
export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const role = sp.type === "hospital" ? "hospital" : "donor";

  return (
    <div>
      <PageHero
        eyebrow="Get started"
        title="Create your BLOODLINK account"
        subtitle="Free forever. You choose what others can see — your phone number is only shared with verified facilities when you pledge."
      />

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_0.8fr]">
        <div>
          <div className="flex gap-2 rounded-xl bg-zinc-100 p-1.5">
            <Link
              href="/register?type=donor"
              className={`flex-1 rounded-lg px-4 py-2.5 text-center text-sm font-bold transition ${
                role === "donor"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              I want to donate
            </Link>
            <Link
              href="/register?type=hospital"
              className={`flex-1 rounded-lg px-4 py-2.5 text-center text-sm font-bold transition ${
                role === "hospital"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              I represent a facility
            </Link>
          </div>

          {error && (
            <div className="mt-5">
              <Notice kind="error">{error}</Notice>
            </div>
          )}

          <Card className="mt-5 gap-0 overflow-hidden py-0 shadow-[0_20px_45px_-30px_rgba(20,9,11,0.35)]">
            <form action={registerAction} className="p-6 sm:p-8">
              <input type="hidden" name="role" value={role} />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <input className="field" name="name" required autoComplete="name" />
                </Field>
                <Field label="Phone number" required>
                  <input
                    className="field"
                    name="phone"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                  />
                </Field>
                <Field label="Email address" required>
                  <input
                    className="field"
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                  />
                </Field>
                <Field label="Password" required hint="At least 6 characters.">
                  <input
                    className="field"
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                </Field>
              </div>

              <hr className="my-6 border-zinc-100" />

              {role === "donor" ? (
                <>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">
                    Donation profile
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field label="Blood type" required>
                      <FormCombobox name="blood_type" options={BLOOD_TYPES} required />
                    </Field>
                    <Field label="Weight (kg)" hint="Minimum 45kg to donate.">
                      <input
                        className="field"
                        type="number"
                        name="weight_kg"
                        min={30}
                        max={200}
                        placeholder="62"
                      />
                    </Field>
                    <Field label="Region" required>
                      <FormCombobox name="region" options={GHANA_REGIONS} required />
                    </Field>
                    <Field label="Town / city" required>
                      <FormCombobox name="city" options={ALL_CITIES} required />
                    </Field>
                    <Field label="Gender">
                      <select className="field" name="gender" defaultValue="">
                        <option value="">Prefer not to say</option>
                        <option>Female</option>
                        <option>Male</option>
                        <option>Other</option>
                      </select>
                    </Field>
                    <Field label="Date of birth">
                      <input className="field" type="date" name="date_of_birth" />
                    </Field>
                    <Field label="Last donation date" hint="Leave blank if never donated.">
                      <input className="field" type="date" name="last_donation_date" />
                    </Field>
                  </div>

                  <label className="mt-5 flex items-start gap-3 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      name="health_ok"
                      defaultChecked
                      className="mt-0.5 h-4 w-4 accent-blood-600"
                    />
                    <span>
                      I am in good health, have not donated in the last 12 weeks, and
                      understand my details will be shared with facilities only when
                      I pledge to a request.
                    </span>
                  </label>
                </>
              ) : (
                <>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">
                    Facility details
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field label="Facility name" required>
                      <input className="field" name="facility_name" required />
                    </Field>
                    <Field label="Region" required>
                      <FormCombobox name="region" options={GHANA_REGIONS} required />
                    </Field>
                    <Field label="Town / city" required>
                      <FormCombobox name="city" options={ALL_CITIES} required />
                    </Field>
                  </div>
                  <p className="mt-4 text-xs text-zinc-500">
                    Facility accounts can post blood requests and see the contact
                    details of donors who pledge to them.
                  </p>
                </>
              )}

              <button type="submit" className="btn btn-primary mt-6 h-12 w-full">
                Create account
              </button>

              <p className="mt-4 text-center text-sm text-zinc-500">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-blood-600 hover:underline"
                >
                  Log in
                </Link>
              </p>
            </form>
          </Card>
        </div>

        <aside className="lg:pt-2">
          <Card className="gap-0 p-6">
            <h2 className="font-heading font-extrabold text-zinc-900">
              How your profile is used
            </h2>
            <ul className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600">
              {[
                [
                  "Nearby requests first",
                  "If a compatible request is posted in your region, it appears on your dashboard before the search widens.",
                ],
                [
                  "Contact stays private",
                  "Your phone number is shown to a facility only after you pledge to its request.",
                ],
                [
                  "The 12-week gap is checked",
                  "BLOODLINK uses your last donation date to avoid matching you too soon.",
                ],
                [
                  "Facilities manage their own details",
                  "Hospital accounts post requests and mark donations against stock.",
                ],
              ].map(([t, b]) => (
                <li key={t}>
                  <strong className="block text-zinc-900">{t}</strong>
                  {b}
                </li>
              ))}
            </ul>
          </Card>

          <div className="mt-5">
            <LoginHint>
              You can turn availability off at any time from your dashboard.
            </LoginHint>
          </div>
        </aside>
      </div>
    </div>
  );
}
