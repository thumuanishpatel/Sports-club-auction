import { Footer } from "@/components/Footer";
import { LandingClient } from "@/components/LandingClient";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);
  const approvedPlayers = data.players.filter((p) => p.registrationStatus === "APPROVED");
  const featured = approvedPlayers.slice(0, 8);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1">
        <LandingClient
          houses={data.houses}
          settings={data.settings}
          auctionState={data.auctionState}
          featuredPlayers={featured}
          stats={{
            totalRegistered: data.players.length,
            approvedPool: approvedPlayers.filter((p) => p.isStarPlayer).length,
            soldCount: approvedPlayers.filter((p) => p.auctionStatus === "SOLD").length,
            totalBids: data.bids.length,
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
