import Link from "next/link";
import { Wordmark } from "./wordmark";

// Evaluated once at module load so the value is stable during prerendering.
const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Wordmark size="sm" />
          <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-500">
            Hospitals post requests for the blood types they need. Compatible
            donors nearby are notified first and can pledge at the facility.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold text-zinc-900">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <Link href="/requests" className="hover:text-blood-600">
                Open blood requests
              </Link>
            </li>
            <li>
              <Link href="/donors" className="hover:text-blood-600">
                Donor directory
              </Link>
            </li>
            <li>
              <Link href="/requests/new" className="hover:text-blood-600">
                Post a request
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-zinc-900">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <Link href="/register" className="hover:text-blood-600">
                Register as a donor
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-blood-600">
                Log in
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-blood-600">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {YEAR} BLOODLINK GHANA.</p>
          <p>
            In a real emergency call <span className="font-semibold">112</span> or
            visit your nearest hospital.
          </p>
        </div>
      </div>
    </footer>
  );
}
