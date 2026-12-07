import { Footer } from "@/components/Footer";
import { LeaderboardClient } from "@/components/LeaderboardClient";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Analytics &amp; Rankings
          </div>
          <h1 className="font-display text-5xl font-extrabold text-white mt-1">
            AUCTION LEADERBOARD
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Live house spending standings, purse balance comparisons, and top auction signings.
          </p>
        </div>

        <LeaderboardClient
          houses={data.houses}
          players={data.players.filter((p) => p.registrationStatus === "APPROVED")}
        />
      </main>
      <Footer />
    </div>
  );
}
