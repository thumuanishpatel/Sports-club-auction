import { Footer } from "@/components/Footer";
import { LoginForm } from "@/components/LoginForm";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";

export default async function AdminLoginPage() {
  const session = await getSessionUser();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <LoginForm
          role="ADMIN"
          title="ADMIN CONTROL LOGIN"
          subtitle="Full authority over player verification, auctioneer controls, budgets, SOP allocation & exports."
          redirectTo="/admin"
          quickDemoHint={[
            {
              label: "Auction Commissioner (Admin)",
              email: "admin@niatcdu.edu",
              password: "BigLeague@2026",
            },
          ]}
        />
      </main>
      <Footer />
    </div>
  );
}
