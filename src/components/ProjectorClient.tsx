"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Clock,
  Maximize2,
  Minimize2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { useLiveAuction } from "@/hooks/useLiveAuction";
import { formatCompactPts, formatPts, getCategoryLabel } from "@/lib/constants";
import type { AuctionSnapshot } from "@/types/auction";

export function ProjectorClient({
  initialSnapshot,
}: {
  initialSnapshot: AuctionSnapshot;
}) {
  const { snapshot } = useLiveAuction(initialSnapshot);
  const data = snapshot ?? initialSnapshot;
  const [secondsLeft, setSecondsLeft] = useState(data.settings.countdownDuration);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const compute = () => {
      const st = data.auctionState;
      if (st.status === "PAUSED") {
        setSecondsLeft(st.pausedRemainingSeconds ?? data.settings.countdownDuration);
        return;
      }
      if (st.status === "LIVE" && st.timerEndsAt) {
        setSecondsLeft(
          Math.max(0, Math.ceil((new Date(st.timerEndsAt).getTime() - Date.now()) / 1000))
        );
        return;
      }
      setSecondsLeft(data.settings.countdownDuration);
    };
    compute();
    const id = setInterval(compute, 200);
    return () => clearInterval(id);
  }, [data.auctionState, data.settings.countdownDuration]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }

  const houseMap = useMemo(() => new Map(data.houses.map((h) => [h.id, h])), [data.houses]);
  const highestHouse = data.auctionState.highestHouseId
    ? houseMap.get(data.auctionState.highestHouseId) ?? null
    : null;
  const player = data.currentPlayer;

  return (
    <div className="min-h-screen stadium-bg stadium-grid flex flex-col justify-between p-5 lg:p-8 select-none relative overflow-hidden">
      {/* Top Broadcast Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 pb-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 shadow-lg shadow-amber-500/30">
            <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-slate-950" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider text-white leading-none truncate">
              {data.settings.eventTitle}
            </div>
            <div className="text-[10px] sm:text-xs lg:text-sm font-bold uppercase tracking-[0.16em] sm:tracking-[0.25em] text-sky-400 truncate">
              {data.settings.eventSubtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-5 py-2 text-sm font-extrabold uppercase tracking-widest ${
              data.auctionState.status === "LIVE"
                ? "bg-emerald-500 text-slate-950 animate-pulse"
                : data.auctionState.status === "SOLD"
                  ? "bg-amber-400 text-slate-950"
                  : "bg-sky-500/20 text-sky-300 border border-sky-400/40"
            }`}
          >
            {data.auctionState.status}
          </span>
          <button
            onClick={toggleFullscreen}
            className="rounded-xl border border-white/15 bg-white/5 p-2.5 text-slate-300 hover:text-white"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </button>
          <Link
            href="/auction"
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" /> Exit
          </Link>
        </div>
      </div>

      {/* Main Spotlight */}
      <div className="my-auto py-6 relative">
        <AnimatePresence mode="wait">
          {!player ? (
            <motion.div
              key="standby"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-16 space-y-4"
            >
              <Sparkles className="h-16 w-16 text-amber-400 mx-auto" />
              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white">
                NEXT STAR PLAYER LOADING...
              </h1>
              <p className="text-lg text-sky-300 tracking-wider uppercase">
                {data.poolCount} Approved Athletes Remaining in Pool • {data.soldCount} Sold
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.45 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-7xl mx-auto"
            >
              {/* Player Portrait */}
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/4.3] rounded-3xl overflow-hidden border-2 border-amber-400/50 bg-[#040917] shadow-2xl shadow-sky-500/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={player.photoUrl}
                    alt={player.fullName}
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#02050D] via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-sm font-extrabold text-slate-950">
                      CATEGORY {player.assignedCategory || player.preferredCategory}
                    </span>
                    <span className="rounded-lg bg-slate-950/85 border border-white/20 px-3.5 py-1.5 text-sm font-bold text-white">
                      {player.classification}
                    </span>
                  </div>
                </div>
              </div>

              {/* Player Info + Giant Bid & Timer */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <div className="text-sm font-bold uppercase tracking-[0.25em] text-sky-400">
                    {getCategoryLabel(player.assignedCategory || player.preferredCategory)}
                  </div>
                  <h1 className="font-display text-6xl lg:text-7xl font-extrabold text-white leading-none mt-1">
                    {player.fullName}
                  </h1>
                  <div className="text-2xl font-bold text-amber-300 mt-2">
                    {player.primarySport} • {player.playingPosition}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="broadcast-card rounded-2xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400">Base Price</div>
                    <div className="font-mono text-2xl font-bold text-sky-300 mt-1">
                      {formatCompactPts(player.basePrice)} PTS
                    </div>
                  </div>
                  <div className="broadcast-card rounded-2xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400">Experience</div>
                    <div className="font-mono text-2xl font-bold text-white mt-1">
                      {player.yearsExperience} YRS
                    </div>
                  </div>
                  <div className="broadcast-card rounded-2xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400">Semester</div>
                    <div className="font-mono text-2xl font-bold text-white mt-1">
                      SEM {player.semester}
                    </div>
                  </div>
                </div>

                <div className="broadcast-card rounded-2xl p-4 flex items-start gap-3">
                  <Award className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-amber-300 font-bold">
                      Achievements
                    </div>
                    <div className="text-base text-slate-100 mt-0.5">{player.achievements}</div>
                  </div>
                </div>

                {/* Giant Current Bid + Timer */}
                <div className="broadcast-card-gold rounded-3xl p-6 flex flex-wrap items-center justify-between gap-6">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.22em] text-slate-300">
                      {highestHouse ? "CURRENT HIGHEST BID" : "OPENING BASE PRICE"}
                    </div>
                    <motion.div
                      key={data.auctionState.currentBid}
                      initial={{ scale: 1.12 }}
                      animate={{ scale: 1 }}
                      className="font-mono text-5xl lg:text-6xl font-extrabold text-amber-400 tabular-nums mt-1"
                    >
                      {formatPts(data.auctionState.currentBid)}
                    </motion.div>
                    {highestHouse ? (
                      <div className="mt-3 flex items-center gap-3">
                        <HouseEmblem
                          emblem={highestHouse.emblem}
                          color={highestHouse.primaryColor}
                          size="md"
                        />
                        <div>
                          <div className="text-xs uppercase text-slate-400">Leading House</div>
                          <div
                            className="font-display text-3xl font-extrabold"
                            style={{ color: highestHouse.primaryColor }}
                          >
                            {highestHouse.name}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-400 mt-2">
                        Awaiting opening paddle from Houses...
                      </div>
                    )}
                  </div>

                  <div
                    className={`rounded-3xl border-2 px-8 py-5 text-center min-w-[155px] ${
                      data.auctionState.status === "LIVE" && secondsLeft <= 7
                        ? "border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse"
                        : "border-sky-400/50 bg-sky-500/10 text-sky-300"
                    }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5">
                      <Clock className="h-4 w-4" /> COUNTDOWN
                    </div>
                    <div className="font-mono text-6xl font-extrabold tabular-nums mt-1">
                      {secondsLeft}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* DRAMATIC SOLD / UNSOLD CELEBRATION OVERLAY */}
        <AnimatePresence>
          {player && data.auctionState.status === "SOLD" && highestHouse && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-6"
            >
              <div
                className="broadcast-card-gold rounded-[2.5rem] p-10 max-w-2xl w-full text-center space-y-6 border-2"
                style={{ borderColor: highestHouse.primaryColor }}
              >
                <div className="inline-block rounded-full bg-amber-400 px-8 py-2 font-display text-4xl font-extrabold tracking-widest text-slate-950 shadow-2xl">
                  ★ SOLD! ★
                </div>
                <h2 className="font-display text-6xl font-extrabold text-white">
                  {player.fullName}
                </h2>
                <div className="flex items-center justify-center gap-4">
                  <HouseEmblem
                    emblem={highestHouse.emblem}
                    color={highestHouse.primaryColor}
                    size="xl"
                  />
                  <div className="text-left">
                    <div className="text-xs uppercase tracking-widest text-slate-400">
                      Winning House
                    </div>
                    <div
                      className="font-display text-4xl font-extrabold"
                      style={{ color: highestHouse.primaryColor }}
                    >
                      {highestHouse.name}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-5xl font-extrabold text-amber-400">
                  {formatPts(data.auctionState.currentBid)}
                </div>
              </div>
            </motion.div>
          )}

          {player && data.auctionState.status === "UNSOLD" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-6"
            >
              <div className="broadcast-card rounded-3xl p-10 max-w-xl w-full text-center space-y-4 border-rose-500/50">
                <AlertCircle className="h-14 w-14 text-rose-400 mx-auto" />
                <div className="font-display text-5xl font-extrabold text-rose-400">UNSOLD</div>
                <div className="font-display text-4xl font-bold text-white">
                  {player.fullName}
                </div>
                <p className="text-sm text-slate-300">
                  Eligible for Accelerated Round &amp; House Sports Activities.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Six House Status Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-white/10">
        {data.houses.map((h) => {
          const isLeading = data.auctionState.highestHouseId === h.id;
          return (
            <div
              key={h.id}
              className={`rounded-2xl border p-3.5 transition-all ${
                isLeading
                  ? "bg-amber-500/15 border-amber-400 scale-[1.03] shadow-lg shadow-amber-500/20"
                  : "bg-[#060D21]/90 border-white/10"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <HouseEmblem emblem={h.emblem} color={h.primaryColor} size="sm" />
                <div className="min-w-0">
                  <div className="font-display text-lg font-bold text-white truncate">
                    {h.name.replace(" House", "")}
                  </div>
                  <div className="font-mono text-xs text-emerald-400 font-bold">
                    {formatCompactPts(h.remainingPurse)} PTS
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>Squad: {h.playersAcquired}/{h.maxPlayers}</span>
                {isLeading && <span className="font-extrabold text-amber-300">LEADING</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
