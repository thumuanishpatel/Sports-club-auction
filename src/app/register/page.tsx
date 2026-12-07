import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { RegisterClient } from "@/components/RegisterClient";
import { getSessionUser } from "@/lib/server/auth";

export default async function RegisterPage() {
  const session = await getSessionUser();
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 py-10">
        <RegisterClient />
      </main>
      <Footer />
    </div>
  );
}
