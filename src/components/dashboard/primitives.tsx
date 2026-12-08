import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Circular progress ring for donation eligibility / stock readiness.
 * The text next to it carries the same information, so the SVG is decorative.
 */
export function ReadinessRing({
  percent,
  value,
  label,
  caption,
  tone = "blood",
}: {
  percent: number;
  value: string;
  label: string;
  caption?: string;
  tone?: "blood" | "emerald" | "amber";
}) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const stroke = {
    blood: "stroke-blood-600",
    emerald: "stroke-emerald-500",
    amber: "stroke-amber-400",
  }[tone];

  return (
    <div className="flex items-center gap-5">
      <svg
        viewBox="0 0 80 80"
        className="h-20 w-20 shrink-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="7"
          className="stroke-zinc-100"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (clamped / 100) * circumference}
          className={cn(stroke, "transition-all duration-500 motion-reduce:transition-none")}
        />
      </svg>
      <div className="min-w-0">
        <p className="font-heading text-2xl font-extrabold leading-none text-zinc-900">
          {value}
        </p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {label}
        </p>
        {caption && <p className="mt-1 text-xs text-zinc-500">{caption}</p>}
      </div>
    </div>
  );
}

/** Compact KPI tile used across the dashboard roles. */
export function StatTile({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: number | string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)]",
        accent ? "border-blood-200" : "border-zinc-200/80",
      )}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
        {label}
      </p>
      <p className="mt-1 font-heading text-3xl font-extrabold tabular-nums leading-none text-zinc-900">
        {value}
      </p>
      {hint && <p className="mt-1.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** White panel with a header row and a padded body. */
export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
        <div>
          <h2 className="font-heading text-base font-extrabold text-zinc-900">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
