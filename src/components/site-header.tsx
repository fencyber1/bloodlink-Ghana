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
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <Link href="/" aria-label="BloodLink Ghana home" className="shrink-0">
          <Wordmark size="sm" />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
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
                className="hidden text-sm font-semibold text-zinc-600 transition hover:text-zinc-900 sm:block"
              >
                {user.name.split(" ")[0]}&apos;s dashboard
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="btn btn-ghost btn-sm">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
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
