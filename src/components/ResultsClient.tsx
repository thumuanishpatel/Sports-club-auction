"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PlayerCard } from "@/components/PlayerCard";
import { SPORTS_LIST } from "@/lib/constants";
import type { House, PublicPlayer } from "@/types/auction";

export function ResultsClient({
  players,
  houses,
}: {
  players: PublicPlayer[];
  houses: House[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [houseFilter, setHouseFilter] = useState<string>("ALL");

  const houseMap = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== "ALL" && p.auctionStatus !== statusFilter) return false;
      if (sportFilter !== "ALL" && p.primarySport !== sportFilter) return false;
      if (houseFilter !== "ALL" && p.soldHouseId !== houseFilter && p.assignedHouseId !== houseFilter) {
        return false;
      }
      if (
        q &&
        !p.fullName.toLowerCase().includes(q) &&
        !p.studentId.toLowerCase().includes(q) &&
        !p.primarySport.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [players, query, statusFilter, sportFilter, houseFilter]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="broadcast-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, ID, sport..."
            className="w-full rounded-xl border border-white/15 bg-[#040917] pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Approved Players ({players.length})</option>
          <option value="SOLD">SOLD Only</option>
          <option value="UNSOLD">UNSOLD Only</option>
          <option value="IN_POOL">IN POOL (Awaiting Block)</option>
        </select>

        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Sports</option>
          {SPORTS_LIST.map((sp) => (
            <option key={sp} value={sp}>
              {sp}
            </option>
          ))}
        </select>

        <select
          value={houseFilter}
          onChange={(e) => setHouseFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Houses</option>
          {houses.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="broadcast-card rounded-2xl p-10 text-center text-sm text-slate-400">
          No players match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              house={houseMap.get(p.soldHouseId ?? p.assignedHouseId ?? "")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
