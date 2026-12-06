import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies } from "next/headers";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getUser } from "@/lib/auth";
import {
  Inter,
  JetBrains_Mono,
  Pacifico,
  Sora,
} from "next/font/google";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});
const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["600", "700", "800"],
});
const pacifico = Pacifico({
  subsets: ["latin"],
  variable: "--font-pacifico",
  weight: "400",
});
const jbmono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jbmono",
  weight: "500",
});


// This app reads the session cookie and a SQLite database on every request,
// so nothing here can be prerendered into a static shell.
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "BloodLink Ghana — Blood donors & emergency blood matching",
    template: "%s · BloodLink Ghana",
  },
  description:
    "Register as a blood donor in Ghana, post urgent blood requests and get matched with compatible, eligible donors near you.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Everything in this app is request-time data (session + SQLite). Waiting
  // for the request here keeps timestamps and counts from being baked into a
  // prerendered shell.
  await connection();
  const user = await getUser();
  // Closed on the first visit; the sidebar's own cookie remembers a manual toggle.
  const sidebarDefaultOpen =
    (await cookies()).get("sidebar_state")?.value === "true";

  return (
    <html
      lang="en"
      className={cn(
        "font-sans",
        inter.variable,
        sora.variable,
        pacifico.variable,
        jbmono.variable
      )}
    >
      <body className="font-sans">
        <TooltipProvider>
          <SidebarProvider defaultOpen={sidebarDefaultOpen}>
            <AppSidebar
              user={
                user
                  ? { name: user.name, email: user.email, role: user.role }
                  : null
              }
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <SiteHeader />
              <main className="flex-1">{children}</main>
              <SiteFooter />
            </div>
          </SidebarProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
