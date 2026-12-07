import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-sm font-medium text-zinc-500">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 text-3xl font-bold text-zinc-900 sm:text-4xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

/**
 * Dark editorial page hero used across the app: brand eyebrow, fluid heading,
 * optional subtitle, inline stats/actions (children) and an aside CTA.
 */
export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  aside,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-[#14090b] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,rgba(200,16,46,0.42)_0%,rgba(20,9,11,0)_62%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[0.06] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]"
      />
      <div className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-blood-300">
              <span className="h-px w-6 bg-blood-500" aria-hidden="true" />
              {eyebrow}
            </p>
          )}
          <h1 className="mt-3 font-heading text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {subtitle}
            </p>
          )}
          {children}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </section>
  );
}

export function Notice({
  kind = "info",
  children,
}: {
  kind?: "error" | "success" | "info";
  children: ReactNode;
}) {
  const styles = {
    error: "border-blood-200 border-l-blood-600 bg-blood-50 text-blood-800",
    success: "border-green-200 border-l-ghana-green bg-green-50 text-green-900",
    info: "border-ghana-gold/60 border-l-ghana-gold bg-amber-50 text-amber-900",
  } as const;

  return (
    <div
      className={`border-l-4 px-4 py-3 text-sm ${styles[kind]}`}
      role="status"
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <Card className="items-center gap-0 px-6 py-14 text-center">
      <h3 className="text-lg font-bold text-zinc-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function Field({
  label,
  required,
  children,
  hint,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label className="block">
        <span className="label">
          {label} {required && <span className="text-blood-600">*</span>}
        </span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function LoginHint({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-xs leading-relaxed text-zinc-600">
      <span className="font-bold text-zinc-800">Note — </span>
      {children}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-500 transition hover:text-zinc-900"
    >
      ← {children}
    </Link>
  );
}
