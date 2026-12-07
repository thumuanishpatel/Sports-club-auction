import { Footer } from "@/components/Footer";
import { LoginForm } from "@/components/LoginForm";
import { Navbar } from "@/components/Navbar";
import { HOUSE_DEFINITIONS } from "@/lib/constants";
import { getSessionUser } from "@/lib/server/auth";

export default async function CaptainLoginPage() {
  const session = await getSessionUser();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <LoginForm
          role="HOUSE_CAPTAIN"
          title="HOUSE CAPTAIN LOGIN"
          subtitle="Access your exclusive House Dashboard and place real-time bids during the live auction."
          redirectTo="/captain/dashboard"
          quickDemoHint={HOUSE_DEFINITIONS.map((h) => ({
            label: `${h.name} (${h.captainName})`,
            email: h.captainEmail,
            password: "BigLeague@2026",
          }))}
        />
      </main>
      <Footer />
    </div>
  );
}
