import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { Field, LoginHint, Notice, PageHero } from "@/components/ui";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Log in" };

export const instant = false;

type Params = { [key: string]: string | string[] | undefined };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  return (
    <div>
      <PageHero
        eyebrow="Welcome back"
        title="Log in to your account"
        subtitle="Manage your availability, pledge to urgent requests and track your donation history."
      />

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_0.8fr]">
        <div>
          {error && (
            <div className="mb-5">
              <Notice kind="error">{error}</Notice>
            </div>
          )}

          <Card className="gap-0 overflow-hidden py-0 shadow-[0_20px_45px_-30px_rgba(20,9,11,0.35)]">
            <form action={loginAction} className="p-6 sm:p-8">
              <div className="space-y-4">
                <Field label="Email address" required>
                  <input
                    className="field h-12"
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                  />
                </Field>
                <Field label="Password" required>
                  <input
                    className="field h-12"
                    type="password"
                    name="password"
                    required
                    autoComplete="current-password"
                  />
                </Field>
              </div>

              <button type="submit" className="btn btn-primary mt-6 h-12 w-full">
                Log in
              </button>

              <p className="mt-5 text-center text-sm text-zinc-500">
                New here?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-blood-600 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </form>
          </Card>
        </div>

        <aside className="flex flex-col justify-center gap-4">
          <Card className="gap-0 p-7">
            <h2 className="font-heading text-lg font-extrabold text-zinc-900">
              Account types
            </h2>
            <dl className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600">
              <div>
                <dt className="font-semibold text-zinc-900">Donors</dt>
                <dd>
                  Set availability and your last donation date. Compatible
                  requests nearby appear on your dashboard.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Facilities</dt>
                <dd>
                  Post blood requests, manage donor pledges and keep blood bank
                  stock up to date.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">Administrators</dt>
                <dd>Review requests and stock across facilities.</dd>
              </div>
            </dl>
          </Card>

          <LoginHint>
            Sessions stay signed in on this device for 30 days.
          </LoginHint>
        </aside>
      </div>
    </div>
  );
}
