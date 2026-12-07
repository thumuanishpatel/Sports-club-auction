import { Footer } from "@/components/Footer";
import { LiveAuctionClient } from "@/components/LiveAuctionClient";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData, getAuctionSnapshot } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function LiveAuctionPage() {
  const [session, snapshot, data] = await Promise.all([
    getSessionUser(),
    getAuctionSnapshot(),
    getAllPublicData(),
  ]);

  const approvedStarPool = data.players.filter(
    (p) => p.registrationStatus === "APPROVED" && p.isStarPlayer
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-8">
        <LiveAuctionClient
          initialSnapshot={snapshot}
          poolPlayers={approvedStarPool}
          sessionUser={session}
        />
      </main>
      <Footer />
    </div>
  );
}
