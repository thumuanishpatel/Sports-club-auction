import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { HouseEmblem } from "@/components/HouseEmblem";
import { Navbar } from "@/components/Navbar";
import { HOUSE_ARTWORK, formatCompactPts } from "@/lib/constants";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function SixHousesPage() {
  const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              NIAT X CDU • House Formation
            </div>
            <h1 className="font-display text-5xl font-extrabold text-white mt-1">
              THE SIX HOUSES
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Click any house to inspect live remaining purse, squad roster, sport-wise analytics, and bidding history.
            </p>
          </div>
          <Link
            href="/login/captain"
            className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-500/25 transition"
          >
            House Captain Login
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.houses.map((house) => {
            const rosterCount = data.players.filter(
              (p) => p.assignedHouseId === house.id || p.soldHouseId === house.id
            ).length;
            const spentPct =
              house.initialPurse > 0
                ? Math.round((house.totalSpent / house.initialPurse) * 100)
                : 0;
            const artwork = HOUSE_ARTWORK[house.slug];
            return (
              <Link
                key={house.id}
                href={`/houses/${house.slug}`}
                className="broadcast-card relative overflow-hidden rounded-3xl p-6 flex flex-col justify-between gap-6 hover:-translate-y-1 transition-all"
                style={{ borderColor: `${house.primaryColor}45` }}
              >
                {artwork && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
                      style={{ backgroundImage: `url('${artwork}')` }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040917] via-[#040917]/80 to-[#040917]/60"
                    />
                  </>
                )}
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center gap-4">
                    <HouseEmblem emblem={house.emblem} color={house.primaryColor} size="lg" />
                    <div>
                      <h2 className="font-display text-3xl font-bold text-white">{house.name}</h2>
                      <p className="text-xs text-slate-400">{house.tagline}</p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#040917] p-3.5 border border-white/5 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">House Captain</span>
                      <span className="font-semibold text-white">{house.captainName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Official Roster</span>
                      <span className="font-semibold text-sky-300">{rosterCount} Members</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="text-[10px] text-slate-400 uppercase">Remaining</div>
                      <div className="font-mono text-sm font-bold text-emerald-400">
                        {formatCompactPts(house.remainingPurse)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="text-[10px] text-slate-400 uppercase">Spent</div>
                      <div className="font-mono text-sm font-bold text-amber-300">
                        {formatCompactPts(house.totalSpent)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <div className="text-[10px] text-slate-400 uppercase">Acquired</div>
                      <div className="font-mono text-sm font-bold text-white">
                        {house.playersAcquired}/{house.maxPlayers}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 space-y-2">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Budget Utilization</span>
                    <span>{spentPct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${100 - spentPct}%`,
                        backgroundColor: house.primaryColor,
                      }}
                    />
                  </div>
                  <div
                    className="pt-2 inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: house.primaryColor }}
                  >
                    Open House Dashboard <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
