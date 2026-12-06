"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Droplets,
  FilePlus2,
  LayoutDashboard,
  LogIn,
  LogOut,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { DropLogo } from "@/components/badges";
import { Wordmark } from "@/components/wordmark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { logoutAction } from "@/lib/actions";

export type SidebarUser = {
  name: string;
  email: string;
  role: string;
} | null;

const BROWSE_NAV: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/requests", label: "Blood requests", icon: Droplets },
  { href: "/donors", label: "Find donors", icon: Users },
  { href: "/requests/new", label: "Post a request", icon: FilePlus2 },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar({ user }: { user: SidebarUser }) {
  const pathname = usePathname() ?? "";

  const initials = user
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  const accountNav: Array<{ href: string; label: string; icon: LucideIcon }> = user
    ? [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }]
    : [
        { href: "/login", label: "Log in", icon: LogIn },
        { href: "/register", label: "Register as a donor", icon: UserPlus },
      ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="BLOODLINK GHANA">
              <Link href="/">
                <DropLogo className="hidden h-7 w-7 shrink-0 group-data-[collapsible=icon]:block" />
                <Wordmark
                  size="sm"
                  dark
                  className="group-data-[collapsible=icon]:hidden"
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Browse</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {BROWSE_NAV.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(pathname, item.href)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {accountNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(pathname, item.href)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {user ? (
          <>
            <div className="flex items-center gap-2 px-2 py-1 group-data-[collapsible=icon]:justify-center">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blood-600 text-xs font-bold text-white">
                {initials}
              </span>
              <span className="grid flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold text-sidebar-foreground">
                  {user.name}
                </span>
                <span className="truncate text-sidebar-foreground/60">
                  {user.email}
                </span>
              </span>
            </div>
            <SidebarMenu>
              <SidebarMenuItem>
                <form action={logoutAction}>
                  <SidebarMenuButton type="submit" tooltip="Sign out" className="w-full">
                    <LogOut />
                    <span>Sign out</span>
                  </SidebarMenuButton>
                </form>
              </SidebarMenuItem>
            </SidebarMenu>
          </>
        ) : (
          <p className="px-2 py-1 text-xs leading-relaxed text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
            Sign in to pledge, post requests and manage stock.
          </p>
        )}
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
