"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  CheckCircle2,
  Gavel,
  Plus,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { PlayerCard } from "@/components/PlayerCard";
import { HOUSE_ARTWORK, SPORTS_LIST, formatCompactPts, formatPts } from "@/lib/constants";
import type {
  BidRecord,
  House,
  PublicPlayer,
  SessionUser,
  SportParticipation,
} from "@/types/auction";

interface HouseDashboardViewProps {
  house: House;
  allHouses: House[];
  players: PublicPlayer[];
  bids: BidRecord[];
  participations: SportParticipation[];
  sessionUser: SessionUser | null;
}

const CAT_COLORS = ["#F59E0B", "#38BDF8", "#10B981"];

export function HouseDashboardView({
  house,
  allHouses,
  players,
  bids,
  participations: initialParticipations,
  sessionUser,
}: HouseDashboardViewProps) {
  const [mounted, setMounted] = useState(false);
  const [participations, setParticipations] = useState(initialParticipations);
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [selectedSport, setSelectedSport] = useState<string>(SPORTS_LIST[0]);
  const [roleInTeam, setRoleInTeam] = useState("Squad Member");
  const [sportMsg, setSportMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submittingSport, setSubmittingSport] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const canManageHouse =
    sessionUser?.role === "ADMIN" ||
    (sessionUser?.role === "HOUSE_CAPTAIN" && sessionUser.houseId === house.id);

  // Players acquired directly in auction
  const auctionedSquad = useMemo(
    () => players.filter((p) => p.soldHouseId === house.id),
    [players, house.id]
  );

  // Official house roster (auctioned juniors + SOP assigned students)
  const officialRoster = useMemo(
    () =>
      players.filter(
        (p) => p.assignedHouseId === house.id || p.soldHouseId === house.id
      ),
    [players, house.id]
  );

  const houseBids = useMemo(
    () => bids.filter((b) => b.houseId === house.id),
    [bids, house.id]
  );

  const houseParticipations = useMemo(
    () => participations.filter((sp) => sp.houseId === house.id),
    [participations, house.id]
  );

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const sportDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of officialRoster) {
      counts.set(p.primarySport, (counts.get(p.primarySport) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([sport, count]) => ({ sport, count }));
  }, [officialRoster]);

  const categoryDistribution = useMemo(() => {
    const counts = { A: 0, B: 0, C: 0 };
    for (const p of auctionedSquad) {
      const cat = p.assignedCategory || p.preferredCategory;
      if (cat === "A" || cat === "B" || cat === "C") counts[cat]++;
    }
    return [
      { name: "Cat A", value: counts.A },
      { name: "Cat B", value: counts.B },
      { name: "Cat C", value: counts.C },
    ];
  }, [auctionedSquad]);

  const remainingSlots = Math.max(0, house.maxPlayers - house.playersAcquired);
  const spentPct =
    house.initialPurse > 0 ? Math.round((house.totalSpent / house.initialPurse) * 100) : 0;

  async function handleAddParticipation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlayerId) return;
    setSubmittingSport(true);
    setSportMsg(null);
    try {
      const res = await fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: selectedPlayerId,
          houseId: house.id,
          sport: selectedSport,
          roleInTeam,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSportMsg({ type: "err", text: data.error || "Failed to assign sport" });
      } else {
        setParticipations((prev) => [data.participation, ...prev]);
        setSportMsg({ type: "ok", text: `Assigned to ${selectedSport} squad.` });
      }
    } finally {
      setSubmittingSport(false);
    }
  }

  async function handleRemoveParticipation(id: string) {
    const res = await fetch(`/api/participations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setParticipations((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-8">
      {/* House Switcher Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {allHouses.map((h) => (
          <Link
            key={h.id}
            href={`/houses/${h.slug}`}
            className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              h.id === house.id
                ? "text-white shadow-md"
                : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
            }`}
            style={
              h.id === house.id
                ? { borderColor: h.primaryColor, backgroundColor: `${h.primaryColor}25` }
                : undefined
            }
          >
            {h.name}
          </Link>
        ))}
      </div>

      {/* Hero Header */}
      <div
        className="broadcast-card relative overflow-hidden rounded-3xl p-6 sm:p-8"
        style={{ borderColor: `${house.primaryColor}55` }}
      >
        {HOUSE_ARTWORK[house.slug] && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
              style={{ backgroundImage: `url('${HOUSE_ARTWORK[house.slug]}')` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040917]/95 via-[#040917]/75 to-[#040917]/90"
            />
          </>
        )}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <HouseEmblem emblem={house.emblem} color={house.primaryColor} size="xl" />
            <div>
              <div
                className="text-xs font-bold uppercase tracking-[0.22em]"
                style={{ color: house.primaryColor }}
              >
                NIAT X CDU • OFFICIAL HOUSE FRANCHISE
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white">
                {house.name}
              </h1>
              <p className="text-sm text-slate-300 mt-1">{house.tagline}</p>
              <p className="text-xs text-slate-400 mt-2">
                House Captain: <strong className="text-white">{house.captainName}</strong>
              </p>
            </div>
          </div>

          {canManageHouse && (
            <div className="flex flex-wrap gap-3">
              <Link
                href="/auction"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg"
              >
                <Gavel className="h-4 w-4" /> Go to Live Bidding Room
              </Link>
            </div>
          )}
        </div>

        {/* Budget & Squad KPIs */}
        <div className="relative z-10 mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#040917] p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Wallet className="h-3 w-3 text-sky-400" /> Initial Purse
            </div>
            <div className="font-mono text-lg font-bold text-white mt-1">
              {formatCompactPts(house.initialPurse)} PTS
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <div className="text-[10px] uppercase tracking-wider text-emerald-300">
              Remaining Purse
            </div>
            <div className="font-mono text-lg font-bold text-emerald-400 mt-1">
              {formatCompactPts(house.remainingPurse)} PTS
            </div>
          </div>
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
            <div className="text-[10px] uppercase tracking-wider text-amber-300">Total Spent</div>
            <div className="font-mono text-lg font-bold text-amber-300 mt-1">
              {formatCompactPts(house.totalSpent)} PTS ({spentPct}%)
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#040917] p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <UserCheck className="h-3 w-3 text-sky-400" /> Players Acquired
            </div>
            <div className="font-mono text-lg font-bold text-white mt-1">
              {house.playersAcquired} / {house.maxPlayers}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-[#040917] p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Users className="h-3 w-3 text-violet-400" /> Open Slots
            </div>
            <div className="font-mono text-lg font-bold text-sky-300 mt-1">
              {remainingSlots} Slots
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="broadcast-card rounded-2xl p-5 lg:col-span-2">
          <h3 className="font-display text-xl font-bold text-white mb-4">
            SPORT-WISE DISTRIBUTION ({officialRoster.length} Members)
          </h3>
          {mounted && sportDistribution.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sportDistribution}>
                  <XAxis dataKey="sport" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#070E24",
                      borderColor: "#1E293B",
                      borderRadius: "12px",
                      color: "#F8FAFC",
                    }}
                  />
                  <Bar dataKey="count" fill={house.primaryColor} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              No roster players assigned yet.
            </div>
          )}
        </div>

        <div className="broadcast-card rounded-2xl p-5">
          <h3 className="font-display text-xl font-bold text-white mb-4">
            AUCTIONED CATEGORIES
          </h3>
          {mounted && auctionedSquad.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {categoryDistribution.map((_, idx) => (
                      <Cell key={idx} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#070E24",
                      borderColor: "#1E293B",
                      borderRadius: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              No auctioned acquisitions yet.
            </div>
          )}
        </div>
      </div>

      {/* Acquired Players */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">
            ACQUIRED STAR PLAYERS ({auctionedSquad.length})
          </h2>
          <span className="text-xs text-slate-400">
            Total Official Roster (incl. Retained Seniors &amp; Allocated Juniors): {officialRoster.length}
          </span>
        </div>
        {auctionedSquad.length === 0 ? (
          <div className="broadcast-card rounded-2xl p-8 text-center text-sm text-slate-400">
            {house.name} has not acquired any players in the live auction yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {auctionedSquad.map((p) => (
              <PlayerCard key={p.id} player={p} house={house} />
            ))}
          </div>
        )}
      </section>

      {/* Sports Participation Management (2-Sport Limit Rule) */}
      <section className="broadcast-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              SPORTS PARTICIPATION ROSTER (MAX 2 SPORTS / STUDENT)
            </h2>
            <p className="text-xs text-slate-400">
              All house members — including unsold players — are eligible for up to 2 sports.
            </p>
          </div>
        </div>

        {canManageHouse && officialRoster.length > 0 && (
          <form onSubmit={handleAddParticipation} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#040917] p-4 rounded-xl border border-white/10">
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              required
              className="rounded-lg border border-white/15 bg-[#081026] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Official House Member...</option>
              {officialRoster.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.studentId})
                </option>
              ))}
            </select>
            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#081026] px-3 py-2 text-xs text-white"
            >
              {SPORTS_LIST.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={roleInTeam}
              onChange={(e) => setRoleInTeam(e.target.value)}
              placeholder="Role (e.g. Captain, Striker)"
              className="rounded-lg border border-white/15 bg-[#081026] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={submittingSport}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Assign Sport
            </button>
          </form>
        )}

        {sportMsg && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2 ${
              sportMsg.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            {sportMsg.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {sportMsg.text}
          </div>
        )}

        {houseParticipations.length === 0 ? (
          <div className="text-xs text-slate-500">No sport participation entries recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Sport</th>
                  <th className="py-2 pr-4">Team Role</th>
                  {canManageHouse && <th className="py-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {houseParticipations.map((sp) => {
                  const pl = playerMap.get(sp.playerId);
                  return (
                    <tr key={sp.id}>
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {pl?.fullName || sp.playerId}
                      </td>
                      <td className="py-2.5 pr-4 text-sky-300">{sp.sport}</td>
                      <td className="py-2.5 pr-4 text-slate-300">{sp.roleInTeam}</td>
                      {canManageHouse && (
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleRemoveParticipation(sp.id)}
                            className="text-rose-400 hover:text-rose-300"
                            title="Remove"
                          >
                            <Trash2 className="h-3.5 w-3.5 inline" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Auction Bid History */}
      <section className="broadcast-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-white">
          HOUSE AUCTION BIDDING HISTORY ({houseBids.length})
        </h2>
        {houseBids.length === 0 ? (
          <p className="text-xs text-slate-500">No bids placed by {house.name} yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Player</th>
                  <th className="py-2 pr-4">Bid Amount</th>
                  <th className="py-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {houseBids.slice(0, 30).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-4 text-slate-400 font-mono">
                      {new Date(b.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="py-2 pr-4 font-semibold text-white">
                      {playerMap.get(b.playerId)?.fullName || b.playerId}
                    </td>
                    <td className="py-2 pr-4 font-mono text-amber-300">{formatPts(b.amount)}</td>
                    <td className="py-2">
                      {b.isWinningBid ? (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          WON
                        </span>
                      ) : (
                        <span className="text-slate-500">Bid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
