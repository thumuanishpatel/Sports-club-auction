import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Shield,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { HouseEmblem } from "@/components/HouseEmblem";
import { Navbar } from "@/components/Navbar";
import { formatPts } from "@/lib/constants";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData, getStudentOwnRecord } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const session = await getSessionUser();
  if (!session || (session.role !== "STUDENT" && session.role !== "ADMIN")) {
    redirect("/login/student");
  }

  const [player, publicData] = await Promise.all([
    getStudentOwnRecord(session),
    getAllPublicData(),
  ]);

  const houseMap = new Map(publicData.houses.map((h) => [h.id, h]));
  const soldHouse = player?.soldHouseId ? houseMap.get(player.soldHouseId) : null;
  const officialHouse = player?.assignedHouseId ? houseMap.get(player.assignedHouseId) : null;
  const recentSold = publicData.players.filter((p) => p.auctionStatus === "SOLD").slice(0, 6);

  const steps = ["PENDING", "UNDER_REVIEW", "APPROVED"] as const;
  const activeStepIdx =
    player?.registrationStatus === "APPROVED"
      ? 2
      : player?.registrationStatus === "UNDER_REVIEW"
        ? 1
        : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar initialUser={session} />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              Athlete Portal
            </div>
            <h1 className="font-display text-4xl font-extrabold text-white mt-1">
              WELCOME, {session.fullName.toUpperCase()}
            </h1>
          </div>
          <Link
            href="/auction"
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 transition"
          >
            Watch Live Auction
          </Link>
        </div>

        {!player ? (
          <div className="broadcast-card rounded-2xl p-8 text-center space-y-4">
            <p className="text-slate-300 text-sm">
              No Star Player registration record linked to this account yet.
            </p>
            <Link
              href="/register"
              className="inline-block rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950"
            >
              Complete Registration
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Status Pipeline */}
            <div className="broadcast-card-gold rounded-3xl p-6 lg:col-span-2 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Registration &amp; Eligibility Status
                  </div>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    {player.registrationStatus.replace("_", " ")}
                  </h2>
                </div>
                <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-sky-300">
                  {player.studentId}
                </span>
              </div>

              {player.registrationStatus === "REJECTED" ? (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3 text-xs text-rose-200">
                  <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
                  <div>
                    <div className="font-bold">Registration Rejected by Committee</div>
                    <p className="mt-1 text-rose-300">
                      {player.reviewNotes || "Please contact the Sports Committee for clarification."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {steps.map((step, idx) => {
                    const done = idx <= activeStepIdx;
                    return (
                      <div
                        key={step}
                        className={`rounded-xl border p-3.5 text-center ${
                          done
                            ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-300"
                            : "border-white/10 bg-[#040917] text-slate-500"
                        }`}
                      >
                        <div className="flex justify-center mb-1.5">
                          {done ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                        </div>
                        <div className="text-[11px] font-bold uppercase tracking-wider">
                          {step.replace("_", " ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-xl bg-[#040917] p-3 border border-white/5">
                  <div className="text-[10px] uppercase text-slate-400">Primary Sport</div>
                  <div className="text-sm font-bold text-white mt-0.5">{player.primarySport}</div>
                </div>
                <div className="rounded-xl bg-[#040917] p-3 border border-white/5">
                  <div className="text-[10px] uppercase text-slate-400">Assigned Category</div>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">
                    {player.assignedCategory ? `Cat ${player.assignedCategory}` : `Pref ${player.preferredCategory}`}
                  </div>
                </div>
                <div className="rounded-xl bg-[#040917] p-3 border border-white/5">
                  <div className="text-[10px] uppercase text-slate-400">Base Price</div>
                  <div className="font-mono text-sm font-bold text-sky-300 mt-0.5">
                    {formatPts(player.basePrice)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#040917] p-3 border border-white/5">
                  <div className="text-[10px] uppercase text-slate-400">Auction Status</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">
                    {player.auctionStatus}
                  </div>
                </div>
              </div>

              {player.certificates.length > 0 && (
                <div className="border-t border-white/10 pt-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Uploaded Certificates
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {player.certificates.map((c) => (
                      <a
                        key={c.id}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-sky-300 hover:bg-white/10"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {c.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Official House Card */}
            <div className="broadcast-card rounded-3xl p-6 space-y-5">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <Shield className="h-4 w-4" /> Official House Assignment
              </div>

              {officialHouse || soldHouse ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <HouseEmblem
                      emblem={(officialHouse || soldHouse)!.emblem}
                      color={(officialHouse || soldHouse)!.primaryColor}
                      size="lg"
                    />
                    <div>
                      <div className="font-display text-2xl font-bold text-white">
                        {(officialHouse || soldHouse)!.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        Captain: {(officialHouse || soldHouse)!.captainName}
                      </div>
                    </div>
                  </div>
                  {player.soldPrice && (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
                      <span className="text-slate-300">Auction Hammer Price: </span>
                      <strong className="font-mono text-amber-300">
                        {formatPts(player.soldPrice)}
                      </strong>
                    </div>
                  )}
                  <Link
                    href={`/houses/${(officialHouse || soldHouse)!.slug}`}
                    className="block w-full rounded-xl bg-white/10 py-2.5 text-center text-xs font-bold text-white hover:bg-white/15 transition"
                  >
                    View My House Squad →
                  </Link>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#040917] p-5 text-center space-y-2">
                  <Sparkles className="h-7 w-7 text-amber-400 mx-auto" />
                  <div className="text-sm font-bold text-white">Awaiting Auction / Allocation</div>
                  <p className="text-xs text-slate-400">
                    Once auctioned or allocated through the House Formation SOP, your official House
                    crest will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Auction Results */}
        <section className="broadcast-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400" /> RECENT AUCTION RESULTS
            </h2>
            <Link href="/results" className="text-xs font-bold text-sky-400 hover:underline">
              View All Results →
            </Link>
          </div>
          {recentSold.length === 0 ? (
            <p className="text-xs text-slate-500">
              No players have been sold yet. Live auction results will appear here automatically.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentSold.map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-xl border border-white/10 bg-[#040917] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{sp.fullName}</div>
                    <div className="text-xs text-slate-400">
                      {sp.primarySport} • {houseMap.get(sp.soldHouseId ?? "")?.name}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-bold text-amber-300">
                    {formatPts(sp.soldPrice)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
