"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Calendar,
  Gavel,
  MapPin,
  MonitorPlay,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { PlayerCard } from "@/components/PlayerCard";
import { HOUSE_ARTWORK, formatCompactPts } from "@/lib/constants";
import type { AuctionSettings, AuctionState, House, PublicPlayer } from "@/types/auction";

interface LandingClientProps {
  houses: House[];
  settings: AuctionSettings;
  auctionState: AuctionState;
  featuredPlayers: PublicPlayer[];
  stats: {
    totalRegistered: number;
    approvedPool: number;
    soldCount: number;
    totalBids: number;
  };
}

export function LandingClient({
  houses,
  settings,
  auctionState,
  featuredPlayers,
  stats,
}: LandingClientProps) {
  const houseMap = new Map(houses.map((h) => [h.id, h]));

  return (
    <div className="relative overflow-hidden">
      {/* Broadcast Live Ticker */}
      <div className="border-b border-amber-500/20 bg-gradient-to-r from-[#050C1F] via-[#0B1738] to-[#050C1F] py-2 overflow-hidden">
        <div className="animate-ticker flex items-center gap-10 whitespace-nowrap text-xs font-semibold tracking-wider text-slate-200">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10">
              <span className="inline-flex items-center gap-2 text-amber-300">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                {settings.announcementBanner}
              </span>
              <span className="text-sky-300">
                AUCTION STATUS: <strong className="text-white">{auctionState.status}</strong>
              </span>
              <span>
                EVENT DATE: <strong className="text-amber-300">{settings.eventDate}</strong>
              </span>
              <span>
                VENUE: <strong className="text-white">{settings.eventVenue}</strong>
              </span>
              <span>
                INITIAL HOUSE PURSE:{" "}
                <strong className="text-emerald-400">
                  {formatCompactPts(settings.initialBudget)} PTS
                </strong>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden min-h-[calc(100svh-96px)] flex flex-col justify-between pt-6 pb-5 lg:pt-8 lg:pb-6 gap-6">
        {/* Stadium Hero Background Image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/hero-stadium.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#02050D]/85 via-[#02050D]/45 to-[#02050D]/75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#02050D] via-transparent to-[#02050D]/45"
        />

        <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7 space-y-4 sm:space-y-5"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                NIAT X CDU • OFFICIAL SPORTS AUCTION
              </div>

              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[0.95]">
                THE BIG LEAGUE{" "}
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                  2026
                </span>
              </h1>

              <p className="text-xs sm:text-base lg:text-lg font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-sky-300">
                {settings.eventSubtitle}
              </p>

              <p className="max-w-2xl text-xs sm:text-base leading-relaxed text-slate-300">
                Six powerhouse houses battle in an electrifying IPL-style live player auction to
                draft NIAT X CDU&apos;s finest athletes across 10 sporting disciplines — backed by
                real-time atomic bidding, strict purse enforcement, and balanced house formation for
                1,600+ students.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
                <Link
                  href="/auction"
                  className="col-span-2 sm:col-span-1 whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-xl shadow-amber-500/25 hover:brightness-110 transition"
                >
                  <Gavel className="h-4 w-4" />
                  Enter Live Auction
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 sm:px-4 py-3 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-sky-200 hover:bg-sky-500/25 transition"
                >
                  <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Register Player
                </Link>
                <Link
                  href="/projector"
                  className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 sm:px-4 py-3 text-[11px] sm:text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
                >
                  <MonitorPlay className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
                  Projector Mode
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[11px] sm:text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-sky-400" />
                  {settings.eventDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-amber-400" />
                  {settings.eventVenue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-400" />
                  1,600+ Student Body
                </span>
              </div>
            </motion.div>

            {/* Right Broadcast Command Telemetry Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="lg:col-span-5"
            >
              <div className="broadcast-card-gold rounded-3xl p-4 sm:p-6 space-y-4 sm:space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 sm:pb-4">
                  <div>
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                      Broadcast Telemetry
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-white">
                      2026 SEASON OVERVIEW
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider ${
                      auctionState.status === "LIVE"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 animate-pulse"
                        : "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                    }`}
                  >
                    {auctionState.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <div className="rounded-2xl border border-white/10 bg-[#050B1C]/80 p-3 sm:p-4">
                    <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
                      Approved Pool
                    </div>
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-sky-300 mt-1">
                      {stats.approvedPool}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                      {stats.totalRegistered} total registered
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#050B1C]/80 p-3 sm:p-4">
                    <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
                      Players Sold
                    </div>
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-400 mt-1">
                      {stats.soldCount}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                      {stats.totalBids} bids recorded
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#050B1C]/80 p-3 sm:p-4">
                    <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
                      House Purse
                    </div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-400 mt-1">
                      {formatCompactPts(settings.initialBudget)}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                      Virtual PTS per house
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#050B1C]/80 p-3 sm:p-4">
                    <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
                      Squad Cap
                    </div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-white mt-1">
                      {settings.maxPlayersPerHouse} Max
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                      2-sport limit enforced
                    </div>
                  </div>
                </div>

                {/* Quick Portals */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <Link
                    href="/login/student"
                    className="whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-2 py-2.5 text-center text-[11px] sm:text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
                  >
                    Student Login
                  </Link>
                  <Link
                    href="/login/captain"
                    className="whitespace-nowrap rounded-xl border border-amber-400/30 bg-amber-500/10 px-2 py-2.5 text-center text-[11px] sm:text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                  >
                    Captain Login
                  </Link>
                  <Link
                    href="/login/admin"
                    className="whitespace-nowrap rounded-xl border border-sky-400/30 bg-sky-500/10 px-2 py-2.5 text-center text-[11px] sm:text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition"
                  >
                    Admin Login
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom Hero: Six Teams Logo Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6"
        >
          <div className="rounded-2xl border border-white/10 bg-[#030816]/65 backdrop-blur-xl p-3 sm:p-4 shadow-2xl">
            <div className="flex items-center justify-between px-1 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-300">
                  Six Competing Houses • NIAT X CDU 2026
                </span>
              </div>
              <Link
                href="/houses"
                className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 transition"
              >
                Explore Houses →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {houses.map((house) => {
                const artwork = HOUSE_ARTWORK[house.slug];
                return (
                  <Link
                    key={house.id}
                    href={`/houses/${house.slug}`}
                    className="group relative aspect-[16/9] overflow-hidden rounded-xl border bg-[#040917] transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03]"
                    style={{
                      borderColor: `${house.primaryColor}66`,
                      boxShadow: `0 10px 28px -10px ${house.primaryColor}80`,
                    }}
                  >
                    {artwork ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={artwork}
                        alt={house.name}
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center gap-1">
                        <HouseEmblem emblem={house.emblem} color={house.primaryColor} size="md" />
                        <span className="font-display text-sm font-bold text-white">
                          {house.name.replace(" House", "")}
                        </span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(2,5,13,0.65)] ring-1 ring-inset ring-white/10 rounded-xl"
                    />
                    <span
                      className="absolute top-1.5 right-1.5 rounded-md bg-slate-950/85 backdrop-blur-sm border px-1.5 py-0.5 font-mono text-[9px] font-bold"
                      style={{
                        borderColor: `${house.primaryColor}55`,
                        color: house.primaryColor,
                      }}
                    >
                      {formatCompactPts(house.remainingPurse)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </motion.div>
      </section>

      {/* SIX HOUSES SHOWCASE */}
      <section className="py-16 border-t border-white/10 bg-[#030816]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                Six Competing Franchises
              </div>
              <h2 className="font-display text-4xl font-extrabold text-white mt-1">
                THE SIX HOUSES OF NIAT X CDU
              </h2>
            </div>
            <Link
              href="/houses"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-400 hover:text-sky-300 transition"
            >
              Explore All House Dashboards <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {houses.map((house, idx) => {
              const spentPct =
                house.initialPurse > 0
                  ? Math.min(100, Math.round((house.totalSpent / house.initialPurse) * 100))
                  : 0;
              const artwork = HOUSE_ARTWORK[house.slug];
              return (
                <motion.div
                  key={house.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                >
                  <Link
                    href={`/houses/${house.slug}`}
                    className="broadcast-card relative overflow-hidden rounded-2xl p-5 block hover:-translate-y-1 transition-all duration-300 h-full"
                    style={{ borderColor: `${house.primaryColor}35` }}
                  >
                    {artwork && (
                      <>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
                          style={{ backgroundImage: `url('${artwork}')` }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040917] via-[#040917]/75 to-[#040917]/60"
                        />
                      </>
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <HouseEmblem emblem={house.emblem} color={house.primaryColor} />
                        <div>
                          <h3 className="font-display text-2xl font-bold text-white">
                            {house.name}
                          </h3>
                          <p className="text-xs text-slate-300">{house.tagline}</p>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 mt-5 grid grid-cols-3 gap-2 rounded-xl bg-[#040917]/90 p-3 border border-white/5 text-center">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Remaining
                        </div>
                        <div className="font-mono text-sm font-bold text-emerald-400">
                          {formatCompactPts(house.remainingPurse)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Spent
                        </div>
                        <div className="font-mono text-sm font-bold text-amber-300">
                          {formatCompactPts(house.totalSpent)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Squad
                        </div>
                        <div className="font-mono text-sm font-bold text-white">
                          {house.playersAcquired}/{house.maxPlayers}
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 mt-4 space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Captain: <strong className="text-slate-200">{house.captainName}</strong></span>
                        <span>{spentPct}% Purse Used</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${100 - spentPct}%`,
                            backgroundColor: house.primaryColor,
                          }}
                        />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED STAR PLAYERS POOL */}
      <section className="py-16 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
                Verified Auction Pool
              </div>
              <h2 className="font-display text-4xl font-extrabold text-white mt-1">
                FEATURED STAR PLAYERS
              </h2>
            </div>
            <Link
              href="/results"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-400 hover:text-amber-300 transition"
            >
              View Full Player Directory &amp; Results <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredPlayers.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                house={player.soldHouseId ? houseMap.get(player.soldHouseId) : null}
              />
            ))}
          </div>
        </div>
      </section>

      {/* HOW THE AUCTION & HOUSE FORMATION WORKS */}
      <section className="py-16 border-t border-white/10 bg-[#030816]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              Official Event Workflow
            </div>
            <h2 className="font-display text-4xl font-extrabold text-white mt-1">
              FROM REGISTRATION TO CHAMPIONSHIP HOUSES
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              {
                icon: UserPlus,
                step: "01",
                title: "Star Player Registration",
                desc: "Students submit sporting profiles, photos, achievements & certificates for committee verification.",
                color: "text-sky-400",
              },
              {
                icon: Shield,
                step: "02",
                title: "Categorisation & Pool",
                desc: "Admin verifies certificates, assigns Category A/B/C & base prices to build the official auction pool.",
                color: "text-emerald-400",
              },
              {
                icon: Gavel,
                step: "03",
                title: "Live IPL-Style Auction",
                desc: "Six House Captains bid in real time with atomic budget checks, countdown timer resets & projector display.",
                color: "text-amber-400",
              },
              {
                icon: Trophy,
                step: "04",
                title: "Balanced House SOP",
                desc: "Auctioned & unsold juniors are balanced across 6 houses while seniors retain original houses & 2-sport cap.",
                color: "text-violet-400",
              },
            ].map((item) => (
              <div key={item.step} className="broadcast-card rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <item.icon className={`h-7 w-7 ${item.color}`} />
                  <span className="font-mono text-2xl font-extrabold text-white/15">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 broadcast-card-gold rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Award className="h-10 w-10 text-amber-400 shrink-0" />
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  READY TO ENTER THE BIG LEAGUE 2026?
                </h3>
                <p className="text-xs text-slate-300">
                  Register as a Star Player today or log into your House Captain / Admin command center.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300 transition"
              >
                Register Now
              </Link>
              <Link
                href="/about"
                className="rounded-xl border border-white/20 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 transition"
              >
                Read Event SOP
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
