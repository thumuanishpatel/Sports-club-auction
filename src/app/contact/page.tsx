import Link from "next/link";
import { HelpCircle, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const session = await getSessionUser();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-12 space-y-10">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Support &amp; Helpdesk
          </div>
          <h1 className="font-display text-5xl font-extrabold text-white mt-1">
            CONTACT &amp; HELP CENTER
          </h1>
          <p className="text-sm text-slate-300 mt-2">
            Need help with Star Player registration, certificate verification, or Captain bidding credentials?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <Mail className="h-6 w-6 text-sky-400" />
            <h3 className="font-display text-xl font-bold text-white">Sports Committee</h3>
            <p className="text-xs text-slate-300">sports.committee@niatcdu.edu</p>
            <p className="text-xs text-slate-500">Verification &amp; eligibility queries</p>
          </div>
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <Phone className="h-6 w-6 text-amber-400" />
            <h3 className="font-display text-xl font-bold text-white">Auction Control Desk</h3>
            <p className="text-xs text-slate-300">+91 98765 43210 (Ext. 2026)</p>
            <p className="text-xs text-slate-500">9:00 AM – 6:00 PM IST</p>
          </div>
          <div className="broadcast-card rounded-2xl p-6 space-y-2">
            <MapPin className="h-6 w-6 text-emerald-400" />
            <h3 className="font-display text-xl font-bold text-white">Event Auditorium</h3>
            <p className="text-xs text-slate-300">NIAT X CDU Main Auditorium</p>
            <p className="text-xs text-slate-500">Live Broadcast &amp; House Captain Booths</p>
          </div>
        </div>

        <div className="broadcast-card rounded-2xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <HelpCircle className="h-6 w-6 text-amber-400" /> Frequently Asked Questions
          </h2>
          <div className="space-y-4 divide-y divide-white/10">
            {[
              {
                q: "How do I enter the Live Auction pool?",
                a: "Submit the Star Player Registration form with your profile photo and achievement certificates. Once the Sports Committee verifies your documents and sets status to APPROVED, you automatically enter the auction pool.",
              },
              {
                q: "What happens if a player goes UNSOLD?",
                a: "Unsold players remain 100% eligible for house sporting activities. Admin may also re-queue unsold players into an accelerated round, or Unsold Junior Star Players will enter the balanced randomized house allocation SOP.",
              },
              {
                q: "Why am I blocked from registering for a 3rd sport in my house?",
                a: "Per NIAT X CDU participation rules, students can showcase multiple sports during registration, but cannot represent their official house in more than 2 different sports during the tournament.",
              },
              {
                q: "How do Senior Star Players work?",
                a: "Existing seniors retain their original house identity. Any Senior Star Player auctioned returns to their original house post-auction per official SOP.",
              },
            ].map((item) => (
              <div key={item.q} className="pt-4 first:pt-0">
                <h3 className="text-sm font-bold text-sky-300">{item.q}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Role-based portals available for Students, House Captains, and Admin.
            </div>
            <div className="flex gap-2">
              <Link href="/register" className="rounded-lg bg-sky-500/20 border border-sky-400/30 px-4 py-2 text-xs font-bold text-sky-300">
                Register Player
              </Link>
              <Link href="/login/captain" className="rounded-lg bg-amber-500/20 border border-amber-400/30 px-4 py-2 text-xs font-bold text-amber-300">
                Captain Login
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
