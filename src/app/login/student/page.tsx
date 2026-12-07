import { Footer } from "@/components/Footer";
import { LoginForm } from "@/components/LoginForm";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";

export default async function StudentLoginPage() {
  const session = await getSessionUser();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <LoginForm
          role="STUDENT"
          title="STUDENT PORTAL LOGIN"
          subtitle="Track your Star Player verification status, house allocation, and auction results."
          redirectTo="/student/dashboard"
          quickDemoHint={[
            {
              label: "Seeded Star Player (Approved)",
              email: "aarav.iyer.001@student.niatcdu.edu",
              password: "BigLeague@2026",
            },
            {
              label: "Seeded Star Player (Pending)",
              email: "chaitanya.subramanian.053@student.niatcdu.edu",
              password: "BigLeague@2026",
            },
          ]}
        />
      </main>
      <Footer />
    </div>
  );
}
