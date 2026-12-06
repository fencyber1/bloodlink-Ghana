import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createRequestAction } from "@/lib/actions";
import { getUser } from "@/lib/auth";
import { ALL_CITIES, BLOOD_TYPES, GHANA_REGIONS, URGENCIES } from "@/lib/blood";
import { Field, Notice } from "@/components/ui";
import { Card } from "@/components/ui/card";
import { FormCombobox } from "@/components/form-combobox";

export const metadata: Metadata = { title: "Post a blood request" };

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const user = await getUser();
  if (!user) redirect("/login?error=Log%20in%20to%20post%20a%20blood%20request.");

  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  // Prefill when arriving from the stock board ("create request from low stock").
  const prefillBlood = typeof sp.blood === "string" ? sp.blood : "";
  const prefillRegion = typeof sp.region === "string" ? sp.region : "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/requests"
        className="text-sm font-semibold text-zinc-500 hover:text-zinc-900"
      >
        ← Back to requests
      </Link>

      <div className="mt-5">
        <p className="text-sm font-medium text-zinc-500">
          Emergency matching
        </p>
        <h1 className="mt-1.5 text-3xl font-bold text-zinc-900 sm:text-4xl">
          Post a blood request
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          Compatible, eligible donors in the same region are notified the moment
          you submit. You will see how many donors we matched.
        </p>
      </div>

      {error && (
        <div className="mt-5">
          <Notice kind="error">{error}</Notice>
        </div>
      )}

      <Card className="mt-6 gap-0 py-0">
      <form action={createRequestAction} className="p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hospital / facility" required>
            <input
              className="field"
              name="hospital_name"
              required
              defaultValue={user.role === "hospital" ? user.name : ""}
              placeholder="Korle Bu Teaching Hospital"
            />
          </Field>
          <Field label="Contact phone" required hint="Donors will call this number.">
            <input
              className="field"
              name="contact_phone"
              required
              inputMode="tel"
              defaultValue={user.phone}
              placeholder="030 274 1234"
            />
          </Field>
          <Field label="Patient name or reference" required>
            <input
              className="field"
              name="patient_name"
              required
              placeholder="A. Nyarko"
            />
          </Field>
          <Field label="Blood type required" required>
            <FormCombobox
              name="blood_type"
              options={BLOOD_TYPES}
              defaultValue={prefillBlood}
              required
            />
          </Field>
          <Field label="Units needed" required>
            <input
              className="field"
              type="number"
              name="units_needed"
              min={1}
              max={50}
              defaultValue={2}
              required
            />
          </Field>
          <Field label="Urgency" required>
            <select className="field" name="urgency" defaultValue="urgent" required>
              {URGENCIES.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label} — {u.hint}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Region" required>
            <FormCombobox
              name="region"
              options={GHANA_REGIONS}
              defaultValue={prefillRegion}
              required
            />
          </Field>
          <Field label="Town / city" required>
            <FormCombobox name="city" options={ALL_CITIES} required />
          </Field>
          <Field label="Needed by">
            <input className="field" type="date" name="needed_by" />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Clinical notes" hint="Optional — visible to matched donors.">
            <textarea
              className="field min-h-24 resize-y"
              name="notes"
              placeholder="e.g. Road traffic accident patient in theatre. Need O- urgently."
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary">
            Submit &amp; match donors
          </button>
          <Link href="/requests" className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </form>
      </Card>

      <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600">
        <strong className="text-zinc-800">Matching rules — </strong>
        donors whose red cells are compatible with the requested type, who are
        marked available, healthy, and at least 12 weeks past their last
        donation, are notified. Same-region donors are contacted first.
      </div>
    </div>
  );
}
