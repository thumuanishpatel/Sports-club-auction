"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  Gavel,
  MonitorPlay,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { useLiveAuction } from "@/hooks/useLiveAuction";
import { formatCompactPts, formatPts, getCategoryLabel } from "@/lib/constants";
import type { AuctionSnapshot, PublicPlayer, SessionUser } from "@/types/auction";

interface LiveAuctionClientProps {
  initialSnapshot: AuctionSnapshot;
  poolPlayers: PublicPlayer[];
  sessionUser: SessionUser | null;
}

export function LiveAuctionClient({
  initialSnapshot,
  poolPlayers: initialPoolPlayers,
  sessionUser,
}: LiveAuctionClientProps) {
  const { snapshot, connected, refresh, setSnapshot } = useLiveAuction(initialSnapshot);
  const data = snapshot ?? initialSnapshot;

  const [poolPlayers, setPoolPlayers] = useState<PublicPlayer[]>(initialPoolPlayers);
  const [selectedPoolId, setSelectedPoolId] = useState<string>(
    initialPoolPlayers.find((p) => p.auctionStatus === "IN_POOL")?.id ?? ""
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(data.settings.countdownDuration);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isAdmin = sessionUser?.role === "ADMIN";
  const isCaptain = sessionUser?.role === "HOUSE_CAPTAIN";

  // Refresh pool list when auction state updates
  useEffect(() => {
    fetch("/api/data", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.players)) {
          setPoolPlayers(d.players.filter((p: PublicPlayer) => p.isStarPlayer));
        }
      })
      .catch(() => {});
  }, [data.auctionState.updatedAt, data.auctionState.status]);

  // Smooth countdown clock synced to server timerEndsAt
  useEffect(() => {
    const compute = () => {
      const st = data.auctionState;
      if (st.status === "PAUSED") {
        setSecondsLeft(st.pausedRemainingSeconds ?? data.settings.countdownDuration);
        return;
      }
      if (st.status === "LIVE" && st.timerEndsAt) {
        const diff = Math.max(
          0,
          Math.ceil((new Date(st.timerEndsAt).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(diff);
        return;
      }
      setSecondsLeft(data.settings.countdownDuration);
    };
    compute();
    const id = setInterval(compute, 250);
    return () => clearInterval(id);
  }, [
    data.auctionState,
    data.settings.countdownDuration,
  ]);

  const houseMap = useMemo(
    () => new Map(data.houses.map((h) => [h.id, h])),
    [data.houses]
  );

  const highestHouse = data.auctionState.highestHouseId
    ? houseMap.get(data.auctionState.highestHouseId) ?? null
    : null;

  const currentPlayer = data.currentPlayer;
  const increment = data.settings.bidIncrement;
  const nextMinBid =
    data.auctionState.highestHouseId === null
      ? currentPlayer?.basePrice ?? 0
      : data.auctionState.currentBid + increment;

  const availablePool = useMemo(
    () => poolPlayers.filter((p) => p.auctionStatus === "IN_POOL"),
    [poolPlayers]
  );

  useEffect(() => {
    if (!selectedPoolId && availablePool.length > 0) {
      setSelectedPoolId(availablePool[0].id);
    }
  }, [availablePool, selectedPoolId]);

  async function handleAdminControl(
    action: "SELECT_PLAYER" | "START" | "PAUSE" | "RESUME" | "CLOSE_BIDDING" | "REQUEUE_UNSOLD",
    playerId?: string
  ) {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/auction/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, playerId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Action failed");
      } else {
        if (json.snapshot) setSnapshot(json.snapshot);
        if (json.outcome) setInfoMsg(`Auction closed: ${json.outcome}`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePlaceBid(houseId: string, amount: number) {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/auction/bid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ houseId, amount }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Bid rejected");
      } else {
        if (json.snapshot) setSnapshot(json.snapshot);
        setInfoMsg(`Valid bid accepted: ${formatPts(amount)}`);
      }
    } finally {
      setBusy(false);
    }
  }

  const timerDanger = data.auctionState.status === "LIVE" && secondsLeft <= 7;

  return (
    <div className="space-y-6">
      {/* Top Broadcast Status Strip */}
      <div className="broadcast-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
              data.auctionState.status === "LIVE"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 animate-pulse"
                : data.auctionState.status === "SOLD"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                  : data.auctionState.status === "PAUSED"
                    ? "bg-orange-500/20 text-orange-300 border border-orange-400/40"
                    : "bg-sky-500/20 text-sky-300 border border-sky-400/40"
            }`}
          >
            <Gavel className="h-3.5 w-3.5" />
            {data.auctionState.status}
          </span>
          <span className="text-xs text-slate-300 font-medium">
            {data.auctionState.lastEventMessage || "Awaiting next player on stage"}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-400">
            Pool: <strong className="text-white">{data.poolCount}</strong> • Sold:{" "}
            <strong className="text-emerald-400">{data.soldCount}</strong> • Unsold:{" "}
            <strong className="text-rose-400">{data.unsoldCount}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase ${
              connected ? "text-emerald-300 bg-emerald-500/10" : "text-amber-300 bg-amber-500/10"
            }`}
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? "Realtime Sync" : "Polling"}
          </span>
          <Link
            href="/projector"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
          >
            <MonitorPlay className="h-3.5 w-3.5" /> Projector View
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          {infoMsg}
        </div>
      )}

      {/* ADMIN AUCTIONEER CONSOLE */}
      {isAdmin && (
        <div className="broadcast-card-gold rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                Admin Auctioneer Control Desk
              </div>
              <div className="text-xs text-slate-300">
                Select an approved Star Player, start countdown, pause/resume, or drop the hammer.
              </div>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleAdminControl("START")}
                disabled={busy || !currentPlayer || data.auctionState.status === "LIVE"}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2.5 sm:py-2 text-xs font-extrabold uppercase text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" /> Start Bidding
              </button>
              {data.auctionState.status === "LIVE" ? (
                <button
                  onClick={() => handleAdminControl("PAUSE")}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2.5 sm:py-2 text-xs font-extrabold uppercase text-slate-950 hover:bg-orange-400 disabled:opacity-40"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause
                </button>
              ) : (
                <button
                  onClick={() => handleAdminControl("RESUME")}
                  disabled={busy || data.auctionState.status !== "PAUSED"}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2.5 sm:py-2 text-xs font-extrabold uppercase text-slate-950 hover:bg-sky-400 disabled:opacity-40"
                >
                  <Play className="h-3.5 w-3.5" /> Resume
                </button>
              )}
              <button
                onClick={() => handleAdminControl("CLOSE_BIDDING")}
                disabled={
                  busy ||
                  !currentPlayer ||
                  !["LIVE", "PAUSED", "READY"].includes(data.auctionState.status)
                }
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 sm:py-2 text-xs font-extrabold uppercase text-slate-950 shadow-lg disabled:opacity-40"
              >
                <Gavel className="h-3.5 w-3.5" />
                {highestHouse ? "Hammer SOLD" : "Mark UNSOLD"}
              </button>
              {data.unsoldCount > 0 && (
                <button
                  onClick={() => handleAdminControl("REQUEUE_UNSOLD")}
                  disabled={busy}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Re-Queue Unsold ({data.unsoldCount})
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={selectedPoolId}
              onChange={(e) => setSelectedPoolId(e.target.value)}
              className="flex-1 rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-xs text-white"
            >
              <option value="">
                {availablePool.length === 0
                  ? "No remaining players in IN_POOL"
                  : `Select Approved Player from Pool (${availablePool.length} ready)...`}
              </option>
              {availablePool.map((p) => (
                <option key={p.id} value={p.id}>
                  [Cat {p.assignedCategory || p.preferredCategory}] {p.fullName} — {p.primarySport} ({p.classification}) • Base {formatCompactPts(p.basePrice)}
                </option>
              ))}
            </select>
            <button
              onClick={() => selectedPoolId && handleAdminControl("SELECT_PLAYER", selectedPoolId)}
              disabled={busy || !selectedPoolId}
              className="rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-sky-400 disabled:opacity-40"
            >
              Bring Player to Block
            </button>
          </div>
        </div>
      )}

      {/* MAIN BROADCAST STAGE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Center Player Spotlight & Current Bid */}
        <div className="lg:col-span-8 broadcast-card rounded-3xl p-4 sm:p-8 relative overflow-hidden">
          <AnimatePresence>
            {(data.auctionState.status === "SOLD" || data.auctionState.status === "UNSOLD") &&
              currentPlayer && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="mb-6 rounded-2xl border px-5 py-4 flex flex-wrap items-center justify-between gap-4"
                  style={{
                    borderColor:
                      data.auctionState.status === "SOLD"
                        ? "rgba(251,191,36,0.55)"
                        : "rgba(244,63,94,0.5)",
                    background:
                      data.auctionState.status === "SOLD"
                        ? "linear-gradient(90deg, rgba(245,158,11,0.18), rgba(16,185,129,0.15))"
                        : "rgba(244,63,94,0.12)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    {data.auctionState.status === "SOLD" ? (
                      <Trophy className="h-8 w-8 text-amber-400" />
                    ) : (
                      <AlertCircle className="h-8 w-8 text-rose-400" />
                    )}
                    <div>
                      <div className="font-display text-3xl font-extrabold text-white">
                        {data.auctionState.status === "SOLD"
                          ? `SOLD TO ${highestHouse?.name.toUpperCase()}!`
                          : "PLAYER MARKED UNSOLD"}
                      </div>
                      <div className="text-xs text-slate-200">
                        {currentPlayer.fullName}{" "}
                        {data.auctionState.status === "SOLD"
                          ? `acquired for ${formatPts(data.auctionState.currentBid)}`
                          : "remains eligible for house sports participation & accelerated rounds."}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
          </AnimatePresence>

          {!currentPlayer ? (
            <div className="py-20 text-center space-y-4">
              <Sparkles className="h-12 w-12 text-amber-400 mx-auto" />
              <h2 className="font-display text-4xl font-extrabold text-white">
                AUCTION STAGE STANDBY
              </h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Waiting for the Auction Commissioner (Admin) to bring the next approved Star Player
                onto the auction block.
              </p>
              {!sessionUser && (
                <div className="pt-2 flex justify-center gap-3">
                  <Link
                    href="/login/captain"
                    className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300"
                  >
                    House Captain Login
                  </Link>
                  <Link
                    href="/login/admin"
                    className="rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-300"
                  >
                    Admin Login
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Photo */}
              <div className="md:col-span-5">
                <div className="relative aspect-[4/3.6] sm:aspect-[4/4.6] rounded-2xl overflow-hidden border border-sky-400/30 bg-[#040917] shadow-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentPlayer.photoUrl}
                    alt={currentPlayer.fullName}
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                      CAT {currentPlayer.assignedCategory || currentPlayer.preferredCategory}
                    </span>
                    <span className="rounded-md bg-slate-950/80 border border-white/15 px-2.5 py-1 text-xs font-bold text-white">
                      {currentPlayer.classification}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio + Live Bid Counter */}
              <div className="md:col-span-7 space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
                    {getCategoryLabel(currentPlayer.assignedCategory || currentPlayer.preferredCategory)}
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white mt-1 leading-none">
                    {currentPlayer.fullName}
                  </h1>
                  <p className="text-sm font-semibold text-amber-300 mt-2">
                    {currentPlayer.primarySport} • {currentPlayer.playingPosition}
                    {currentPlayer.secondarySport ? ` (2nd: ${currentPlayer.secondarySport})` : ""}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#040917] border border-white/10 p-3">
                    <div className="text-slate-400 uppercase text-[10px]">Experience</div>
                    <div className="font-bold text-white mt-0.5">
                      {currentPlayer.yearsExperience} Years • Sem {currentPlayer.semester}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#040917] border border-white/10 p-3">
                    <div className="text-slate-400 uppercase text-[10px]">Base Price</div>
                    <div className="font-mono font-bold text-sky-300 mt-0.5">
                      {formatPts(currentPlayer.basePrice)}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#040917] border border-white/10 p-3.5 space-y-1.5 text-xs">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5" /> Achievements &amp; Tournaments
                  </div>
                  <p className="text-slate-200">{currentPlayer.achievements}</p>
                  <p className="text-slate-400">{currentPlayer.previousTournaments}</p>
                </div>

                {/* Live Bid + Countdown Box */}
                <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#081330] to-[#050B1C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      {highestHouse ? "Current Highest Bid" : "Opening Base Bid"}
                    </div>
                    <motion.div
                      key={data.auctionState.currentBid}
                      initial={{ scale: 1.08 }}
                      animate={{ scale: 1 }}
                      className="font-mono text-2xl sm:text-4xl font-extrabold text-amber-400 tabular-nums"
                    >
                      {formatPts(data.auctionState.currentBid)}
                    </motion.div>
                    <div className="text-xs text-slate-300 mt-1">
                      {highestHouse ? (
                        <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: highestHouse.primaryColor }}>
                          <Shield className="h-3.5 w-3.5" /> Leading: {highestHouse.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">No bids placed yet</span>
                      )}
                    </div>
                  </div>

                  {/* Countdown Clock */}
                  <div
                    className={`rounded-2xl border px-5 py-3 text-center min-w-[110px] ${
                      timerDanger
                        ? "border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse"
                        : "border-sky-400/35 bg-sky-500/10 text-sky-300"
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                      <Clock className="h-3 w-3" /> Timer
                    </div>
                    <div className="font-mono text-3xl font-extrabold tabular-nums">
                      {secondsLeft}s
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Bid Feed */}
        <div className="lg:col-span-4 broadcast-card rounded-3xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-2xl font-bold text-white">LIVE BID LOG</h3>
              <button
                onClick={refresh}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
                title="Refresh"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {data.recentBids.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No bids recorded yet. Bids appear here with server timestamps as soon as captains paddle up.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {data.recentBids.slice(0, 14).map((b) => {
                  const h = houseMap.get(b.houseId);
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl border border-white/10 bg-[#040917] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {h && <HouseEmblem emblem={h.emblem} color={h.primaryColor} size="sm" />}
                        <div className="truncate">
                          <div className="font-bold text-white truncate">{h?.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {new Date(b.createdAt).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-amber-300">
                          {formatCompactPts(b.amount)}
                        </div>
                        {b.isWinningBid && (
                          <span className="text-[9px] font-extrabold uppercase text-emerald-400">
                            WON
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#040917] p-3 text-[11px] text-slate-400">
            Bid Increment Step: <strong className="text-white">{formatPts(increment)}</strong> •
            Timer resets to <strong className="text-sky-300">{data.settings.countdownDuration}s</strong> on every valid bid.
          </div>
        </div>
      </div>

      {/* SIX HOUSE BIDDING PANELS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">
            SIX HOUSE BIDDING CONSOLES
          </h2>
          {!isCaptain && !isAdmin && (
            <Link href="/login/captain" className="text-xs font-bold text-amber-400 hover:underline">
              House Captain? Sign in to bid →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.houses.map((house) => {
            const isLeading = data.auctionState.highestHouseId === house.id;
            const isMyHouse = isCaptain && sessionUser?.houseId === house.id;
            const canBidAsActor = isMyHouse || isAdmin;
            const maxCap = Math.min(house.maxPlayers, data.settings.maxPlayersPerHouse);
            const slotsFull = house.playersAcquired >= maxCap;
            const purseLow = house.remainingPurse < nextMinBid;
            const bidDisabled =
              busy ||
              !canBidAsActor ||
              data.auctionState.status !== "LIVE" ||
              isLeading ||
              slotsFull ||
              purseLow;

            return (
              <div
                key={house.id}
                className={`broadcast-card rounded-2xl p-4 space-y-3 transition-all ${
                  isLeading ? "ring-2 ring-amber-400 shadow-xl shadow-amber-500/15" : ""
                } ${isMyHouse ? "border-sky-400/60" : ""}`}
                style={{ borderColor: isLeading ? "#FBBF24" : `${house.primaryColor}45` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <HouseEmblem emblem={house.emblem} color={house.primaryColor} size="sm" />
                    <div>
                      <div className="font-display text-xl font-bold text-white leading-none">
                        {house.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {house.captainName} {isMyHouse && <strong className="text-sky-300">(YOU)</strong>}
                      </div>
                    </div>
                  </div>
                  {isLeading && (
                    <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                      HIGHEST
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#040917] p-2.5 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Purse Left</div>
                    <div className="font-mono font-bold text-emerald-400">
                      {formatCompactPts(house.remainingPurse)} PTS
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase">Squad</div>
                    <div className="font-mono font-bold text-white">
                      {house.playersAcquired} / {maxCap}
                    </div>
                  </div>
                </div>

                {canBidAsActor && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handlePlaceBid(house.id, nextMinBid)}
                      disabled={bidDisabled}
                      className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 px-3 text-xs font-extrabold uppercase text-slate-950 hover:brightness-110 disabled:opacity-35 transition"
                    >
                      {isLeading
                        ? "Leading Bid"
                        : slotsFull
                          ? "Squad Full"
                          : purseLow
                            ? "Low Purse"
                            : `Bid ${formatCompactPts(nextMinBid)}`}
                    </button>
                    <button
                      onClick={() => handlePlaceBid(house.id, nextMinBid + increment)}
                      disabled={
                        bidDisabled || house.remainingPurse < nextMinBid + increment
                      }
                      className="rounded-xl border border-sky-400/40 bg-sky-500/15 py-2.5 px-3 text-xs font-bold uppercase text-sky-200 hover:bg-sky-500/25 disabled:opacity-35 transition"
                    >
                      +{formatCompactPts(increment * 2)} Jump
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
