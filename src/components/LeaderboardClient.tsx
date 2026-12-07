"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Crown, Trophy } from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { formatCompactPts, formatPts } from "@/lib/constants";
import type { House, PublicPlayer } from "@/types/auction";

export function LeaderboardClient({
  houses,
  players,
}: {
  houses: House[];
  players: PublicPlayer[];
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const houseMap = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses]);

  const topBuys = useMemo(
    () =>
      [...players]
        .filter((p) => p.auctionStatus === "SOLD" && p.soldPrice)
        .sort((a, b) => (b.soldPrice ?? 0) - (a.soldPrice ?? 0))
        .slice(0, 10),
    [players]
  );

  const rankedHouses = useMemo(
    () =>
      [...houses].sort((a, b) => {
        if (b.playersAcquired !== a.playersAcquired) return b.playersAcquired - a.playersAcquired;
        return b.totalSpent - a.totalSpent;
      }),
    [houses]
  );

  const chartData = houses.map((h) => ({
    name: h.name.replace(" House", ""),
    spent: h.totalSpent,
    remaining: h.remainingPurse,
    color: h.primaryColor,
  }));

  return (
    <div className="space-y-8">
      {/* House Standings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 broadcast-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" /> HOUSE ACQUISITION STANDINGS
          </h2>
          <div className="space-y-2.5">
            {rankedHouses.map((h, idx) => (
              <Link
                key={h.id}
                href={`/houses/${h.slug}`}
                className="rounded-xl border border-white/10 bg-[#040917] p-3.5 flex items-center justify-between gap-4 hover:border-sky-400/40 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-slate-500 w-6">
                    #{idx + 1}
                  </span>
                  <HouseEmblem emblem={h.emblem} color={h.primaryColor} size="sm" />
                  <div>
                    <div className="font-bold text-white text-sm">{h.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Squad: {h.playersAcquired}/{h.maxPlayers} • Captain: {h.captainName}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-amber-300">
                    {formatCompactPts(h.totalSpent)} Spent
                  </div>
                  <div className="font-mono text-[11px] text-emerald-400">
                    {formatCompactPts(h.remainingPurse)} Left
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 broadcast-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">
            PURSE SPENDING COMPARISON
          </h2>
          {mounted && (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={10} tickFormatter={(v) => formatCompactPts(v)} />
                  <Tooltip
                    formatter={(val) => formatPts(Number(val))}
                    contentStyle={{
                      backgroundColor: "#070E24",
                      borderColor: "#1E293B",
                      borderRadius: "12px",
                    }}
                  />
                  <Bar dataKey="spent" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Top Auction Buys */}
      <div className="broadcast-card-gold rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-amber-300 flex items-center gap-2">
          <Crown className="h-5 w-5" /> TOP AUCTION SIGNINGS
        </h2>
        {topBuys.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No players have been sold yet. Top marquee signings will appear here once the live auction runs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Rank</th>
                  <th className="py-2 pr-4">Player</th>
                  <th className="py-2 pr-4">Sport</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Winning House</th>
                  <th className="py-2 text-right">Final Hammer Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {topBuys.map((p, idx) => {
                  const h = houseMap.get(p.soldHouseId ?? "");
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-mono font-bold text-amber-400">#{idx + 1}</td>
                      <td className="py-3 pr-4 font-bold text-white">{p.fullName}</td>
                      <td className="py-3 pr-4 text-sky-300">{p.primarySport}</td>
                      <td className="py-3 pr-4">Cat {p.assignedCategory || p.preferredCategory}</td>
                      <td className="py-3 pr-4 font-semibold" style={{ color: h?.primaryColor }}>
                        {h?.name || "-"}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-amber-300">
                        {formatPts(p.soldPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
