import Link from "next/link";
import { Trophy } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#02050D] py-12 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-600">
                <Trophy className="h-4 w-4 text-slate-950" />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold tracking-wider text-white">
                  THE BIG LEAGUE 2026
                </div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-sky-400">
                  NIAT X CDU – HOUSE FORMATION & STAR PLAYER AUCTION
                </div>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              Official college-level IPL-style virtual sports player auction &amp; house formation
              platform built for NIAT X CDU. Virtual points only — zero real-money transactions.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-3">
              Event &amp; Auction
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/about" className="hover:text-white transition">About the Event</Link></li>
              <li><Link href="/houses" className="hover:text-white transition">Six Houses</Link></li>
              <li><Link href="/auction" className="hover:text-white transition">Live Auction Stage</Link></li>
              <li><Link href="/projector" className="hover:text-white transition">Auditorium Projector Mode</Link></li>
              <li><Link href="/results" className="hover:text-white transition">Auction Results</Link></li>
              <li><Link href="/leaderboard" className="hover:text-white transition">Leaderboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-3">
              Portals &amp; Access
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/register" className="hover:text-white transition">Star Player Registration</Link></li>
              <li><Link href="/login/student" className="hover:text-white transition">Student Login</Link></li>
              <li><Link href="/login/captain" className="hover:text-white transition">House Captain Login</Link></li>
              <li><Link href="/login/admin" className="hover:text-white transition">Admin Control Login</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact &amp; Help</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-slate-500">
          <span>© 2026 THE BIG LEAGUE • NIAT X CDU Sports Committee</span>
          <span>6 Houses • 1,600+ Students • Real-Time Atomic Auction Engine</span>
        </div>
      </div>
    </footer>
  );
}
