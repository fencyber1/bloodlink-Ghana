import Image from "next/image";
import { bloodTypeClass, urgencyClass } from "@/lib/blood";

export function BloodBadge({ type, size = "md" }: { type: string; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-1.5 text-lg",
  } as const;

  return (
    <span
      className={`inline-flex items-center rounded-full font-heading font-extrabold tracking-wide ring-1 ring-inset ${sizes[size]} ${bloodTypeClass(type)}`}
    >
      {type}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-heading font-extrabold uppercase tracking-wider ring-1 ring-inset ${urgencyClass(urgency)}`}
    >
      {urgency}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    fulfilled: "bg-sky-100 text-sky-700 ring-sky-200",
    cancelled: "bg-zinc-100 text-zinc-600 ring-zinc-200",
    pledged: "bg-amber-100 text-amber-700 ring-amber-200",
    contacted: "bg-blue-100 text-blue-700 ring-blue-200",
    donated: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    declined: "bg-rose-100 text-rose-700 ring-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-heading font-bold uppercase tracking-wider ring-1 ring-inset ${map[status] ?? "bg-zinc-100 text-zinc-600 ring-zinc-200"}`}
    >
      {status}
    </span>
  );
}

export function DropLogo({ className = "h-7 w-7" }: { className?: string }) {
  // The circular mark (red disc + drop + cupped hand) with the drop shadow
  // and white corners baked out to transparency, so it sits cleanly on any
  // background. Sits next to the wordmark in the header and footer, so it is
  // decorative — alt="" avoids announcing the logo twice.
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      width={438}
      height={438}
      loading="eager"
      className={`shrink-0 ${className ?? ""}`}
    />
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blood-100 font-heading text-xs font-extrabold text-blood-700">
      {initials}
    </span>
  );
}
