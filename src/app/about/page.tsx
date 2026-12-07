import Link from "next/link";
import { Award, CheckCircle2, Gavel, ShieldCheck, Users } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";
import { formatPts } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-12 space-y-12">
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Official Event Guide &amp; SOP
          </div>
          <h1 className="font-display text-5xl font-extrabold text-white">
            ABOUT THE BIG LEAGUE 2026
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
            {data.settings.eventSubtitle} brings the thrill of an IPL-style player auction to NIAT X CDU.
            Six Houses — Himadri, Agni, Prithvi, Vajra, Samudra, and Vayu — compete using equal virtual
            purses to draft verified Star Players, followed by an auditable, balanced house formation SOP
            across the entire 1,600+ student community.
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <Gavel className="h-7 w-7 text-amber-400" />
            <div className="text-xs uppercase tracking-wider text-slate-400">Equal House Purse</div>
            <div className="font-mono text-2xl font-bold text-white">
              {formatPts(data.settings.initialBudget)}
            </div>
            <p className="text-xs text-slate-400">
              Virtual credits only. No real money transactions permitted.
            </p>
          </div>
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <Users className="h-7 w-7 text-sky-400" />
            <div className="text-xs uppercase tracking-wider text-slate-400">House Squad Limit</div>
            <div className="font-mono text-2xl font-bold text-white">
              Up to {data.settings.maxPlayersPerHouse} Star Picks
            </div>
            <p className="text-xs text-slate-400">
              Enforced server-side during every live bid and closing hammer.
            </p>
          </div>
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <div className="text-xs uppercase tracking-wider text-slate-400">2-Sport Participation Rule</div>
            <div className="font-mono text-2xl font-bold text-white">Max 2 Sports / Student</div>
            <p className="text-xs text-slate-400">
              Students may register multiple talents, while house representation is capped at 2 sports.
            </p>
          </div>
        </div>

        {/* SOP Rules Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-amber-300 flex items-center gap-2">
              <Award className="h-6 w-6" /> Auction &amp; Categorisation Rules
            </h2>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-300">
              {[
                `Category A (Marquee) Base Price: ${formatPts(data.settings.basePriceA)}`,
                `Category B (Pro) Base Price: ${formatPts(data.settings.basePriceB)}`,
                `Category C (Emerging) Base Price: ${formatPts(data.settings.basePriceC)}`,
                `Minimum Bid Increment: ${formatPts(data.settings.bidIncrement)}`,
                `Countdown Timer: ${data.settings.countdownDuration} seconds (resets on every valid bid)`,
                "Only admin-approved players with verified eligibility enter the auction pool.",
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="broadcast-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-sky-300 flex items-center gap-2">
              <Users className="h-6 w-6" /> House Formation &amp; Junior SOP
            </h2>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-300">
              {[
                "Auctioned Junior Star Players officially join their winning House.",
                "Unsold Junior Star Players automatically enter the general allocation pool.",
                "Other Junior students are distributed randomly and evenly across all six houses.",
                "Existing Senior students retain their original houses.",
                "Senior Star Players return to their original houses after the auction concludes.",
                "Unsold players remain 100% eligible for house sporting activities.",
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/register"
            className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 transition"
          >
            Register as Star Player
          </Link>
          <Link
            href="/auction"
            className="rounded-xl border border-sky-400/40 bg-sky-500/15 px-6 py-3 text-xs font-bold uppercase tracking-wider text-sky-200 hover:bg-sky-500/25 transition"
          >
            Watch Live Auction
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
