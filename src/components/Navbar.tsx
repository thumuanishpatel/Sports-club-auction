"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  ShieldCheck,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import type { SessionUser } from "@/types/auction";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Event" },
  { href: "/houses", label: "Six Houses" },
  { href: "/auction", label: "Live Auction" },
  { href: "/results", label: "Results" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/register", label: "Register" },
  { href: "/contact", label: "Help" },
];

export function Navbar({ initialUser }: { initialUser?: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(initialUser ?? null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "HOUSE_CAPTAIN"
        ? "/captain/dashboard"
        : "/student/dashboard";

  return (
    <header className="sticky top-0 z-50 border-b border-sky-500/15 bg-[#030712]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 group">
          <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 shadow-lg shadow-amber-500/20 shrink-0">
            <Trophy className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-slate-950" strokeWidth={2.5} />
          </div>
          <div className="whitespace-nowrap">
            <div className="font-display text-base sm:text-lg font-extrabold tracking-wider text-white leading-none">
              THE BIG LEAGUE <span className="text-amber-400">2026</span>
            </div>
            <div className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-sky-400">
              NIAT X CDU • STAR AUCTION
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                  active
                    ? "bg-sky-500/15 text-sky-300 border border-sky-400/30"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <Link
            href="/projector"
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Projector
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href={dashboardHref}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-110 transition"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {user.role === "ADMIN"
                  ? "Admin Center"
                  : user.role === "HOUSE_CAPTAIN"
                    ? "Captain Hub"
                    : "My Portal"}
              </Link>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/login/student"
                className="whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 transition"
              >
                Login
              </Link>
              <Link
                href="/login/admin"
                className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20 transition"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#050B1C] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-200"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/projector"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5"
            >
              <MonitorPlay className="h-3.5 w-3.5" /> Projector
            </Link>
          </div>
          <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-center text-xs font-bold text-white"
                >
                  Open Dashboard ({user.role})
                </Link>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login/student"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-center text-xs font-semibold text-white"
                >
                  Student Login
                </Link>
                <Link
                  href="/login/captain"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-center text-xs font-semibold text-amber-300 flex items-center justify-center gap-1"
                >
                  <Gavel className="h-3.5 w-3.5" /> Captain
                </Link>
                <Link
                  href="/login/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-center text-xs font-semibold text-white flex items-center justify-center gap-1"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Admin
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
