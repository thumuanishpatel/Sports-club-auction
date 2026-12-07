import { redirect } from "next/navigation";
import { Footer } from "@/components/Footer";
import { HouseDashboardView } from "@/components/HouseDashboardView";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function CaptainDashboardPage() {
  const session = await getSessionUser();
  if (!session || (session.role !== "HOUSE_CAPTAIN" && session.role !== "ADMIN")) {
    redirect("/login/captain");
  }

  const data = await getAllPublicData();
  const house =
    data.houses.find((h) => h.id === session.houseId) ?? data.houses[0];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10">
        <HouseDashboardView
          house={house}
          allHouses={data.houses}
          players={data.players.filter((p) => p.registrationStatus === "APPROVED")}
          bids={data.bids}
          participations={data.participations}
          sessionUser={session}
        />
      </main>
      <Footer />
    </div>
  );
}
