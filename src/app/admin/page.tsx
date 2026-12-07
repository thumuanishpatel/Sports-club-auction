import { redirect } from "next/navigation";
import { AdminControlClient } from "@/components/AdminControlClient";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAdminPlayers, getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    redirect("/login/admin");
  }

  const [publicData, adminPlayers] = await Promise.all([
    getAllPublicData(),
    getAdminPlayers(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10">
        <AdminControlClient
          houses={publicData.houses}
          players={adminPlayers}
          settings={publicData.settings}
          auctionState={publicData.auctionState}
          bids={publicData.bids}
          allocations={publicData.allocations}
          participations={publicData.participations}
        />
      </main>
      <Footer />
    </div>
  );
}
