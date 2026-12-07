import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ResultsClient } from "@/components/ResultsClient";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);
  const approvedPlayers = data.players.filter((p) => p.registrationStatus === "APPROVED");

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Official Public Ledger
          </div>
          <h1 className="font-display text-5xl font-extrabold text-white mt-1">
            AUCTION RESULTS &amp; PLAYER DIRECTORY
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Browse all admin-approved athletes, live hammer prices, unsold pool status, and house acquisitions.
          </p>
        </div>

        <ResultsClient players={approvedPlayers} houses={data.houses} />
      </main>
      <Footer />
    </div>
  );
}
