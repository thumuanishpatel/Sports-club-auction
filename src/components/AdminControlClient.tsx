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
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Gavel,
  LayoutDashboard,
  MonitorPlay,
  RefreshCw,
  Settings,
  Shield,
  Shuffle,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { HouseEmblem } from "@/components/HouseEmblem";
import { SPORTS_LIST, formatCompactPts, formatPts } from "@/lib/constants";
import type {
  AuctionSettings,
  AuctionState,
  BidRecord,
  House,
  HouseAllocationRecord,
  Player,
  ReportType,
  SportParticipation,
} from "@/types/auction";

type AdminTab =
  | "overview"
  | "houses"
  | "clubs"
  | "budgets"
  | "sold_unsold"
  | "allocations"
  | "reports";

interface AdminControlClientProps {
  houses: House[];
  players: Player[];
  settings: AuctionSettings;
  auctionState: AuctionState;
  bids: BidRecord[];
  allocations: HouseAllocationRecord[];
  participations: SportParticipation[];
}

const REPORT_ITEMS: Array<{ type: ReportType; title: string; desc: string }> = [
  { type: "all-registrations", title: "Complete Student Registration List", desc: "All 60+ registered students, IDs, emails & statuses" },
  { type: "approved-players", title: "Approved Star Player List", desc: "Verified athletes eligible for live auction pool" },
  { type: "sold-players", title: "Sold Players List", desc: "Winning house, final hammer price & timestamps" },
  { type: "unsold-players", title: "Unsold Players List", desc: "Unsold star players & post-auction allocations" },
  { type: "house-squads", title: "House-Wise Squad List", desc: "Official house rosters across all 6 houses" },
  { type: "house-spending", title: "House-Wise Spending", desc: "Total spent, avg signing cost & spend %" },
  { type: "remaining-budgets", title: "Remaining Budgets", desc: "Remaining virtual purses & open squad slots" },
  { type: "junior-allocations", title: "Junior House Allocations (SOP)", desc: "Auditable allocation ledger & batch reasons" },
  { type: "auction-history", title: "Complete Auction History", desc: "Every chronological bid placed by every house" },
];

export function AdminControlClient({
  houses: initialHouses,
  players: initialPlayers,
  settings: initialSettings,
  auctionState: initialAuctionState,
  bids,
  allocations: initialAllocations,
  participations: initialParticipations,
}: AdminControlClientProps) {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [houses, setHouses] = useState(initialHouses);
  const [players, setPlayers] = useState(initialPlayers);
  const [settings, setSettings] = useState(initialSettings);
  const [allocations, setAllocations] = useState(initialAllocations);
  const [participations, setParticipations] = useState(initialParticipations);
  const [applyBudgetToAll, setApplyBudgetToAll] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Club / 2-Sport Participation state
  const [partPlayerId, setPartPlayerId] = useState("");
  const [partSport, setPartSport] = useState<string>(SPORTS_LIST[0]);
  const [partRole, setPartRole] = useState("Squad Member");

  useEffect(() => setMounted(true), []);

  const houseMap = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses]);
  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const stats = useMemo(() => {
    const approved = players.filter((p) => p.registrationStatus === "APPROVED");
    const pending = players.filter((p) =>
      ["PENDING", "UNDER_REVIEW"].includes(p.registrationStatus)
    );
    const sold = players.filter((p) => p.auctionStatus === "SOLD");
    const unsold = players.filter((p) => p.auctionStatus === "UNSOLD");
    const totalSpent = houses.reduce((acc, h) => acc + h.totalSpent, 0);
    return {
      total: players.length,
      approved: approved.length,
      pending: pending.length,
      sold: sold.length,
      unsold: unsold.length,
      totalSpent,
    };
  }, [players, houses]);

  async function refreshAllData() {
    const [pubRes, admRes] = await Promise.all([
      fetch("/api/data", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/players", { cache: "no-store" }).then((r) => r.json()),
    ]);
    if (pubRes.houses) setHouses(pubRes.houses);
    if (pubRes.settings) setSettings(pubRes.settings);
    if (pubRes.allocations) setAllocations(pubRes.allocations);
    if (pubRes.participations) setParticipations(pubRes.participations);
    if (admRes.players) setPlayers(admRes.players);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          applyBudgetToAllHouses: applyBudgetToAll,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg({ type: "err", text: d.error || "Failed to save settings" });
      } else {
        await refreshAllData();
        setMsg({ type: "ok", text: "Auction budgets & website settings saved." });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateHouse(house: House) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/houses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          houseId: house.id,
          captainName: house.captainName,
          captainEmail: house.captainEmail,
          tagline: house.tagline,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg({ type: "err", text: d.error || "House update failed" });
      } else {
        setMsg({ type: "ok", text: `Updated ${house.name} captain & identity.` });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRunAllocation() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/allocations", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Allocation failed" });
      } else {
        await refreshAllData();
        setMsg({
          type: "ok",
          text: `SOP Allocation complete! ${d.summary.auctionedJuniorsConfirmed} auctioned juniors, ${d.summary.seniorsReconciled} seniors reconciled, ${d.summary.juniorsRandomlyAllocated} juniors balanced across 6 houses.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRequeueUnsold() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auction/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEUE_UNSOLD" }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Failed to re-queue" });
      } else {
        await refreshAllData();
        setMsg({ type: "ok", text: "Unsold players re-entered the live auction pool." });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddParticipation(e: React.FormEvent) {
    e.preventDefault();
    const pl = players.find((p) => p.id === partPlayerId);
    const houseId = pl?.assignedHouseId || pl?.soldHouseId || "";
    if (!pl || !houseId) {
      setMsg({
        type: "err",
        text: "Selected student must belong to an official house first (run auction or SOP allocation).",
      });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: pl.id,
          houseId,
          sport: partSport,
          roleInTeam: partRole,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Failed to add sport entry" });
      } else {
        setParticipations((prev) => [d.participation, ...prev]);
        setMsg({ type: "ok", text: `${pl.fullName} added to ${partSport}.` });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveParticipation(id: string) {
    const res = await fetch(`/api/participations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setParticipations((prev) => prev.filter((sp) => sp.id !== id));
    }
  }

  const juniorDistributionData = useMemo(() => {
    return houses.map((h) => ({
      name: h.name.replace(" House", ""),
      juniors: players.filter((p) => p.classification === "JUNIOR" && p.assignedHouseId === h.id).length,
      seniors: players.filter((p) => p.classification === "SENIOR" && p.assignedHouseId === h.id).length,
      color: h.primaryColor,
    }));
  }, [houses, players]);

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "houses", label: "Houses & Captains", icon: Shield },
    { id: "clubs", label: "Club & 2-Sport Rule", icon: Users },
    { id: "budgets", label: "Budgets & Settings", icon: Wallet },
    { id: "sold_unsold", label: "Sold / Unsold", icon: Gavel },
    { id: "allocations", label: "Junior SOP Allocation", icon: Shuffle },
    { id: "reports", label: "Reports & Exports", icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Commissioner Command Center
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white mt-1">
            ADMIN CONTROL DASHBOARD
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/players"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-sky-200 hover:bg-sky-500/25"
          >
            <Users className="h-4 w-4" /> Player Management ({stats.pending} Pending)
          </Link>
          <Link
            href="/auction"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg"
          >
            <Gavel className="h-4 w-4" /> Auction Control ({initialAuctionState.status})
          </Link>
          <Link
            href="/projector"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <MonitorPlay className="h-4 w-4 text-amber-400" /> Projector
          </Link>
        </div>
      </div>

      {/* Sub-Nav Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? "bg-amber-400 text-slate-950 shadow-md"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            msg.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              { label: "Total Registered", val: stats.total, color: "text-white" },
              { label: "Approved Pool", val: stats.approved, color: "text-sky-300" },
              { label: "Pending Review", val: stats.pending, color: "text-amber-300" },
              { label: "Sold Players", val: stats.sold, color: "text-emerald-400" },
              { label: "Unsold Players", val: stats.unsold, color: "text-rose-400" },
              { label: "Total Purse Spent", val: formatCompactPts(stats.totalSpent), color: "text-amber-400" },
            ].map((k) => (
              <div key={k.label} className="broadcast-card rounded-2xl p-4">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{k.label}</div>
                <div className={`font-mono text-2xl font-extrabold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="broadcast-card rounded-2xl p-5">
              <h3 className="font-display text-xl font-bold text-white mb-4">
                HOUSE REMAINING PURSE (PTS)
              </h3>
              {mounted && (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={houses.map((h) => ({
                        name: h.name.replace(" House", ""),
                        remaining: h.remainingPurse,
                        color: h.primaryColor,
                      }))}
                    >
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={10} tickFormatter={(v) => formatCompactPts(v)} />
                      <Tooltip
                        formatter={(v) => formatPts(Number(v))}
                        contentStyle={{
                          backgroundColor: "#070E24",
                          borderColor: "#1E293B",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="remaining" radius={[6, 6, 0, 0]}>
                        {houses.map((h, i) => (
                          <Cell key={i} fill={h.primaryColor} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="broadcast-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-xl font-bold text-white">
                RECENT LIVE BIDS ({bids.length})
              </h3>
              {bids.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No auction bids placed yet. Launch the Live Auction Control Desk to begin.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {bids.slice(0, 12).map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl bg-[#040917] border border-white/5 px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-white">
                          {playerMap.get(b.playerId)?.fullName || "Player"}
                        </span>{" "}
                        <span className="text-slate-400">
                          • {houseMap.get(b.houseId)?.name}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-amber-300">
                        {formatCompactPts(b.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: HOUSES & CAPTAINS */}
      {tab === "houses" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {houses.map((h, idx) => (
            <div key={h.id} className="broadcast-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <HouseEmblem emblem={h.emblem} color={h.primaryColor} />
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">{h.name}</h3>
                  <div className="text-xs font-mono text-emerald-400">
                    {formatCompactPts(h.remainingPurse)} left • {h.playersAcquired}/{h.maxPlayers}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Captain Name</label>
                  <input
                    type="text"
                    value={h.captainName}
                    onChange={(e) => {
                      const next = [...houses];
                      next[idx] = { ...h, captainName: e.target.value };
                      setHouses(next);
                    }}
                    className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Captain Email</label>
                  <input
                    type="email"
                    value={h.captainEmail}
                    onChange={(e) => {
                      const next = [...houses];
                      next[idx] = { ...h, captainEmail: e.target.value };
                      setHouses(next);
                    }}
                    className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">House Tagline</label>
                  <input
                    type="text"
                    value={h.tagline}
                    onChange={(e) => {
                      const next = [...houses];
                      next[idx] = { ...h, tagline: e.target.value };
                      setHouses(next);
                    }}
                    className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                  />
                </div>
                <button
                  onClick={() => handleUpdateHouse(houses[idx])}
                  disabled={busy}
                  className="w-full rounded-lg bg-sky-500/20 border border-sky-400/35 py-2 font-bold text-sky-200 hover:bg-sky-500/30"
                >
                  Save House &amp; Captain
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CLUB & 2-SPORT PARTICIPATION RULE */}
      {tab === "clubs" && (
        <div className="broadcast-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              CLUB ALLOCATION &amp; 2-SPORT PARTICIPATION ENFORCEMENT
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Every student belongs to 1 official house and may represent their house in at most 2
              different sports. Unsold players remain eligible.
            </p>
          </div>

          <form
            onSubmit={handleAddParticipation}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#040917] p-4 rounded-xl border border-white/10"
          >
            <select
              value={partPlayerId}
              onChange={(e) => setPartPlayerId(e.target.value)}
              required
              className="rounded-lg border border-white/15 bg-[#081026] px-3 py-2 text-xs text-white"
            >
              <option value="">Select Student with Official House...</option>
              {players
                .filter((p) => p.assignedHouseId || p.soldHouseId)
                .map((p) => {
                  const h = houseMap.get(p.assignedHouseId || p.soldHouseId || "");
                  return (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({h?.name})
                    </option>
                  );
                })}
            </select>
            <select
              value={partSport}
              onChange={(e) => setPartSport(e.target.value)}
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
              value={partRole}
              onChange={(e) => setPartRole(e.target.value)}
              placeholder="Role in team"
              className="rounded-lg border border-white/15 bg-[#081026] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold uppercase text-slate-950"
            >
              Assign Sport
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">House</th>
                  <th className="py-2 pr-4">Sport</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {participations.map((sp) => (
                  <tr key={sp.id}>
                    <td className="py-2.5 pr-4 font-semibold text-white">
                      {playerMap.get(sp.playerId)?.fullName || sp.playerId}
                    </td>
                    <td className="py-2.5 pr-4 text-amber-300">
                      {houseMap.get(sp.houseId)?.name || sp.houseId}
                    </td>
                    <td className="py-2.5 pr-4 text-sky-300">{sp.sport}</td>
                    <td className="py-2.5 pr-4 text-slate-300">{sp.roleInTeam}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => handleRemoveParticipation(sp.id)}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: BUDGETS & WEBSITE SETTINGS */}
      {tab === "budgets" && (
        <form onSubmit={handleSaveSettings} className="broadcast-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Settings className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white">
              AUCTION PURSE &amp; WEBSITE CONFIGURATION
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Initial House Budget (PTS)</label>
              <input
                type="number"
                value={settings.initialBudget}
                onChange={(e) => setSettings({ ...settings, initialBudget: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Bid Increment Step (PTS)</label>
              <input
                type="number"
                value={settings.bidIncrement}
                onChange={(e) => setSettings({ ...settings, bidIncrement: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Max Players Per House</label>
              <input
                type="number"
                value={settings.maxPlayersPerHouse}
                onChange={(e) =>
                  setSettings({ ...settings, maxPlayersPerHouse: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Category A Base Price</label>
              <input
                type="number"
                value={settings.basePriceA}
                onChange={(e) => setSettings({ ...settings, basePriceA: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Category B Base Price</label>
              <input
                type="number"
                value={settings.basePriceB}
                onChange={(e) => setSettings({ ...settings, basePriceB: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Category C Base Price</label>
              <input
                type="number"
                value={settings.basePriceC}
                onChange={(e) => setSettings({ ...settings, basePriceC: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Countdown Duration (seconds)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={settings.countdownDuration}
                onChange={(e) =>
                  setSettings({ ...settings, countdownDuration: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Event Date</label>
              <input
                type="text"
                value={settings.eventDate}
                onChange={(e) => setSettings({ ...settings, eventDate: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Event Venue</label>
              <input
                type="text"
                value={settings.eventVenue}
                onChange={(e) => setSettings({ ...settings, eventVenue: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="text-slate-400 block mb-1">Broadcast Announcement Ticker</label>
              <input
                type="text"
                value={settings.announcementBanner}
                onChange={(e) => setSettings({ ...settings, announcementBanner: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={applyBudgetToAll}
              onChange={(e) => setApplyBudgetToAll(e.target.checked)}
              className="rounded"
            />
            Sync new initial budget equally across all 6 Houses (preserving already spent amounts)
          </label>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-amber-300"
          >
            Save Budget &amp; Website Settings
          </button>
        </form>
      )}

      {/* TAB: SOLD & UNSOLD */}
      {tab === "sold_unsold" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="broadcast-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-2xl font-bold text-emerald-400">
              SOLD PLAYERS ({stats.sold})
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {players
                .filter((p) => p.auctionStatus === "SOLD")
                .map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[#040917] border border-white/10 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{p.fullName}</div>
                      <div className="text-slate-400">
                        {p.primarySport} • {houseMap.get(p.soldHouseId ?? "")?.name}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-amber-300">
                      {formatPts(p.soldPrice)}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="broadcast-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-rose-400">
                UNSOLD PLAYERS ({stats.unsold})
              </h3>
              {stats.unsold > 0 && (
                <button
                  onClick={handleRequeueUnsold}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-500/20 border border-sky-400/35 px-3 py-1.5 text-xs font-bold text-sky-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Re-Queue to Pool
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {players
                .filter((p) => p.auctionStatus === "UNSOLD")
                .map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[#040917] border border-white/10 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{p.fullName}</div>
                      <div className="text-slate-400">
                        {p.primarySport} • {p.classification}
                      </div>
                    </div>
                    <span className="text-slate-400">Base {formatCompactPts(p.basePrice)}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: JUNIOR HOUSE ALLOCATION (SOP) */}
      {tab === "allocations" && (
        <div className="space-y-6">
          <div className="broadcast-card-gold rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-white">
                JUNIOR &amp; SENIOR HOUSE ALLOCATION ENGINE (SOP)
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl">
                Executes official NIAT X CDU rules: Auctioned Junior Star Players stay in winning
                houses; Senior Star Players &amp; Seniors retain/return to original houses; Unsold
                Junior Star Players &amp; General Juniors are randomly and evenly balanced across
                all 6 houses with an immutable audit log.
              </p>
            </div>
            <button
              onClick={handleRunAllocation}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:bg-amber-300 shrink-0"
            >
              <Shuffle className="h-4 w-4" /> Run Balanced SOP Allocation
            </button>
          </div>

          <div className="broadcast-card rounded-2xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              OFFICIAL HOUSE DISTRIBUTION (JUNIORS VS SENIORS)
            </h3>
            {mounted && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={juniorDistributionData}>
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#070E24",
                        borderColor: "#1E293B",
                        borderRadius: "12px",
                      }}
                    />
                    <Bar dataKey="juniors" stackId="a" fill="#38BDF8" name="Juniors" />
                    <Bar dataKey="seniors" stackId="a" fill="#F59E0B" name="Seniors" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="broadcast-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-xl font-bold text-white">
              AUDITABLE ALLOCATION LEDGER ({allocations.length})
            </h3>
            {allocations.length === 0 ? (
              <p className="text-xs text-slate-500">No allocation records logged yet.</p>
            ) : (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2 pr-4">Student</th>
                      <th className="py-2 pr-4">House</th>
                      <th className="py-2 pr-4">SOP Type</th>
                      <th className="py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {allocations.slice(0, 60).map((a) => (
                      <tr key={a.id}>
                        <td className="py-2 pr-4 font-mono text-slate-400">
                          {new Date(a.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="py-2 pr-4 font-bold text-white">
                          {playerMap.get(a.playerId)?.fullName || a.playerId}
                        </td>
                        <td className="py-2 pr-4 font-semibold text-sky-300">
                          {houseMap.get(a.houseId)?.name}
                        </td>
                        <td className="py-2 pr-4 font-mono text-[10px] text-amber-300">
                          {a.allocationType}
                        </td>
                        <td className="py-2 text-slate-300">{a.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: REPORTS & EXPORTS */}
      {tab === "reports" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPORT_ITEMS.map((rep) => (
            <div key={rep.type} className="broadcast-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-white">{rep.title}</h3>
                <p className="text-xs text-slate-400 mt-1">{rep.desc}</p>
              </div>
              <div className="flex gap-2">
                <a
                  href={`/api/reports/export?type=${rep.type}&format=xlsx`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Download className="h-3.5 w-3.5" /> Excel (.xlsx)
                </a>
                <a
                  href={`/api/reports/export?type=${rep.type}&format=pdf`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  <FileText className="h-3.5 w-3.5" /> PDF (.pdf)
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
