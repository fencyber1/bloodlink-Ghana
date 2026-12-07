import Link from "next/link";
import { Wordmark } from "./wordmark";

// Evaluated once at module load so the value is stable during prerendering.
const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-black text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Wordmark size="sm" dark />
          <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
            Hospitals post requests for the blood types they need. Compatible
            donors nearby are notified first and can pledge at the facility.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold text-white">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <Link href="/requests" className="transition hover:text-white">
                Open blood requests
              </Link>
            </li>
            <li>
              <Link href="/donors" className="transition hover:text-white">
                Donor directory
              </Link>
            </li>
            <li>
              <Link href="/requests/new" className="transition hover:text-white">
                Post a request
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-white">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <Link href="/register" className="transition hover:text-white">
                Register as a donor
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition hover:text-white">
                Log in
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="transition hover:text-white">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {YEAR} BLOODLINK GHANA.</p>
          <p>
            In a real emergency call{" "}
            <span className="font-semibold text-zinc-300">112</span> or visit
            your nearest hospital.
          </p>
        </div>
      </div>
    </footer>
  );
}
