import Link from "next/link";
import { getUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { Wordmark } from "./wordmark";
import { SidebarTrigger } from "@/components/ui/sidebar";

const LINKS = [
  { href: "/requests", label: "Blood requests" },
  { href: "/donors", label: "Find donors" },
  { href: "/requests/new", label: "Post a request" },
];

export async function SiteHeader() {
  const user = await getUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <Link href="/" aria-label="BloodLink Ghana home" className="shrink-0">
          <Wordmark size="sm" dark />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link
                href="/requests/new"
                className="btn btn-primary btn-sm hidden md:inline-flex"
              >
                Request Blood
              </Link>
              <Link
                href="/dashboard"
                className="hidden text-sm font-semibold text-zinc-300 transition hover:text-white sm:block"
              >
                {user.name.split(" ")[0]}&apos;s dashboard
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="btn btn-sm border border-white/30 text-white hover:bg-white/10"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="btn btn-sm border border-white/30 text-white hover:bg-white/10"
              >
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Donate
              </Link>
            </>
          )}
        </div>
      </div>

    </header>
  );
}
