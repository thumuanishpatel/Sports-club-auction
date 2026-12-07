"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileCheck2,
  Search,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { SPORTS_LIST, formatPts } from "@/lib/constants";
import type {
  AuctionSettings,
  Player,
  PlayerCategory,
  RegistrationStatus,
} from "@/types/auction";

export function AdminPlayersClient({
  initialPlayers,
  settings,
}: {
  initialPlayers: Player[];
  settings: AuctionSettings;
}) {
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [editing, setEditing] = useState<Player | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Bulk import state
  const [showImport, setShowImport] = useState(false);
  const [csvText, setCsvText] = useState(
    "fullName,studentId,email,semester,classification,primarySport,secondarySport,playingPosition,preferredCategory,autoApprove\nRohit Menon,NIAT26-901,rohit.menon.901@student.niatcdu.edu,2,JUNIOR,Cricket,Athletics,All-Rounder,B,true"
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== "ALL" && p.registrationStatus !== statusFilter) return false;
      if (sportFilter !== "ALL" && p.primarySport !== sportFilter) return false;
      if (classFilter !== "ALL" && p.classification !== classFilter) return false;
      if (
        q &&
        !p.fullName.toLowerCase().includes(q) &&
        !p.studentId.toLowerCase().includes(q) &&
        !p.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [players, query, statusFilter, sportFilter, classFilter]);

  async function patchPlayer(playerId: string, patch: Record<string, unknown>, label?: string) {
    setBusyId(playerId);
    setBannerMsg(null);
    try {
      const res = await fetch("/api/admin/players", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, patch }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerMsg(json.error || "Update failed");
        return;
      }
      setPlayers((prev) => prev.map((p) => (p.id === playerId ? json.player : p)));
      if (label) setBannerMsg(label);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await patchPlayer(
      editing.id,
      {
        fullName: editing.fullName,
        semester: editing.semester,
        classification: editing.classification,
        primarySport: editing.primarySport,
        secondarySport: editing.secondarySport,
        playingPosition: editing.playingPosition,
        yearsExperience: editing.yearsExperience,
        achievements: editing.achievements,
        photoUrl: editing.photoUrl,
        assignedCategory: editing.assignedCategory ?? editing.preferredCategory,
        basePrice: Number(editing.basePrice),
        certificatesVerified: editing.certificatesVerified,
        registrationStatus: editing.registrationStatus,
        reviewNotes: editing.reviewNotes,
        isStarPlayer: editing.isStarPlayer,
      },
      `Saved changes for ${editing.fullName}`
    );
    setEditing(null);
  }

  async function handlePhotoUploadForEdit(file: File) {
    if (!editing) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", "photo");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok && json.url) {
      setEditing({ ...editing, photoUrl: json.url });
    }
  }

  async function handleBulkImport() {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.trim());
      const obj: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        if (h === "semester" || h === "yearsExperience") obj[h] = Number(vals[i] || 2);
        else if (h === "autoApprove" || h === "isStarPlayer") obj[h] = vals[i] === "true";
        else obj[h] = vals[i];
      });
      return obj;
    });

    const res = await fetch("/api/admin/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const json = await res.json();
    if (res.ok) {
      const refreshed = await fetch("/api/admin/players").then((r) => r.json());
      if (Array.isArray(refreshed.players)) setPlayers(refreshed.players);
      setBannerMsg(`Bulk import complete: ${json.imported} imported, ${json.skipped} skipped.`);
      setShowImport(false);
    }
  }

  const counts = useMemo(
    () => ({
      total: players.length,
      approved: players.filter((p) => p.registrationStatus === "APPROVED").length,
      pending: players.filter((p) => p.registrationStatus === "PENDING").length,
      review: players.filter((p) => p.registrationStatus === "UNDER_REVIEW").length,
      rejected: players.filter((p) => p.registrationStatus === "REJECTED").length,
    }),
    [players]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Control Center
          </Link>
          <h1 className="font-display text-4xl font-extrabold text-white">
            PLAYER MANAGEMENT &amp; VERIFICATION
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Total: {counts.total} • Approved: {counts.approved} • Pending: {counts.pending} • Under
            Review: {counts.review} • Rejected: {counts.rejected}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowImport(!showImport)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
          >
            <Upload className="h-3.5 w-3.5" /> Bulk Import CSV
          </button>
          <a
            href="/api/reports/export?type=all-registrations&format=xlsx"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <Download className="h-3.5 w-3.5" /> Export Excel
          </a>
          <a
            href="/api/reports/export?type=all-registrations&format=pdf"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF
          </a>
        </div>
      </div>

      {bannerMsg && (
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
          {bannerMsg}
        </div>
      )}

      {showImport && (
        <div className="broadcast-card rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Bulk Import Student / Player CSV
          </div>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#040917] p-3 font-mono text-xs text-slate-200"
          />
          <div className="flex gap-2">
            <button
              onClick={handleBulkImport}
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950"
            >
              Run Import
            </button>
            <button
              onClick={() => setShowImport(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-slate-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="broadcast-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID, email..."
            className="w-full rounded-xl border border-white/15 bg-[#040917] pl-9 pr-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="UNDER_REVIEW">UNDER REVIEW</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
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
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-[#040917] px-3 py-2 text-xs text-white"
        >
          <option value="ALL">Junior &amp; Senior</option>
          <option value="JUNIOR">JUNIOR</option>
          <option value="SENIOR">SENIOR</option>
        </select>
      </div>

      {/* Players Table */}
      <div className="broadcast-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-[#050B1C] border-b border-white/10 text-slate-400">
              <tr>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-3">Sport &amp; Class</th>
                <th className="py-3 px-3">Certificates</th>
                <th className="py-3 px-3">Category &amp; Base</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.photoUrl}
                        alt={p.fullName}
                        className="h-10 w-10 rounded-lg object-cover border border-white/10"
                      />
                      <div>
                        <div className="font-bold text-white">{p.fullName}</div>
                        <div className="text-[11px] text-slate-400">
                          {p.studentId} • {p.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-sky-300">{p.primarySport}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.classification} • Sem {p.semester}
                    </div>
                  </td>
                  <td className="py-3 px-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          patchPlayer(
                            p.id,
                            { certificatesVerified: !p.certificatesVerified },
                            `Certificate verification toggled for ${p.fullName}`
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                          p.certificatesVerified
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        <FileCheck2 className="h-3 w-3" />
                        {p.certificatesVerified ? "Verified" : "Unverified"}
                      </button>
                      {p.certificates[0] && (
                        <a
                          href={p.certificates[0].url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-400 hover:underline inline-flex items-center gap-0.5 text-[10px]"
                        >
                          View <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5">
                      {(["A", "B", "C"] as PlayerCategory[]).map((cat) => (
                        <button
                          key={cat}
                          onClick={() =>
                            patchPlayer(p.id, {
                              assignedCategory: cat,
                              basePrice:
                                cat === "A"
                                  ? settings.basePriceA
                                  : cat === "B"
                                    ? settings.basePriceB
                                    : settings.basePriceC,
                            })
                          }
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            (p.assignedCategory || p.preferredCategory) === cat
                              ? "bg-amber-400 text-slate-950"
                              : "bg-white/5 text-slate-400"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <div className="font-mono text-[11px] text-amber-300 mt-1">
                      {formatPts(p.basePrice)}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        p.registrationStatus === "APPROVED"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : p.registrationStatus === "REJECTED"
                            ? "bg-rose-500/20 text-rose-300"
                            : p.registrationStatus === "UNDER_REVIEW"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-sky-500/20 text-sky-300"
                      }`}
                    >
                      {p.registrationStatus}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-0.5">{p.auctionStatus}</div>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      disabled={busyId === p.id}
                      onClick={() =>
                        patchPlayer(
                          p.id,
                          {
                            registrationStatus: "APPROVED" as RegistrationStatus,
                            certificatesVerified: true,
                            assignedCategory: p.assignedCategory ?? p.preferredCategory,
                          },
                          `Approved ${p.fullName} into Auction Pool`
                        )
                      }
                      className="rounded-lg bg-emerald-500/20 border border-emerald-400/35 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                      title="Approve Player"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 inline mr-1" />
                      Approve
                    </button>
                    <button
                      disabled={busyId === p.id}
                      onClick={() =>
                        patchPlayer(
                          p.id,
                          { registrationStatus: "UNDER_REVIEW" as RegistrationStatus },
                          `Marked ${p.fullName} Under Review`
                        )
                      }
                      className="rounded-lg bg-amber-500/15 border border-amber-400/30 px-2 py-1 text-[11px] font-bold text-amber-300"
                    >
                      Review
                    </button>
                    <button
                      disabled={busyId === p.id}
                      onClick={() =>
                        patchPlayer(
                          p.id,
                          { registrationStatus: "REJECTED" as RegistrationStatus },
                          `Rejected ${p.fullName}`
                        )
                      }
                      className="rounded-lg bg-rose-500/15 border border-rose-400/30 px-2 py-1 text-[11px] font-bold text-rose-300"
                    >
                      <XCircle className="h-3.5 w-3.5 inline" />
                    </button>
                    <button
                      onClick={() => setEditing(p)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10"
                    >
                      <Edit3 className="h-3.5 w-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveEdit}
            className="broadcast-card-gold rounded-3xl p-6 max-w-xl w-full space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-2xl font-bold text-white">
                EDIT PLAYER: {editing.fullName}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Full Name</label>
                <input
                  type="text"
                  value={editing.fullName}
                  onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Playing Position</label>
                <input
                  type="text"
                  value={editing.playingPosition}
                  onChange={(e) => setEditing({ ...editing, playingPosition: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Assigned Category</label>
                <select
                  value={editing.assignedCategory ?? editing.preferredCategory}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      assignedCategory: e.target.value as PlayerCategory,
                    })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                >
                  <option value="A">Category A</option>
                  <option value="B">Category B</option>
                  <option value="C">Category C</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Base Price (PTS)</label>
                <input
                  type="number"
                  value={editing.basePrice}
                  onChange={(e) => setEditing({ ...editing, basePrice: Number(e.target.value) })}
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Registration Status</label>
                <select
                  value={editing.registrationStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      registrationStatus: e.target.value as RegistrationStatus,
                    })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="UNDER_REVIEW">UNDER REVIEW</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Upload New Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handlePhotoUploadForEdit(e.target.files[0])}
                  className="w-full text-[11px] text-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Achievements</label>
                <textarea
                  rows={2}
                  value={editing.achievements}
                  onChange={(e) => setEditing({ ...editing, achievements: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Admin Review Notes</label>
                <input
                  type="text"
                  value={editing.reviewNotes || ""}
                  onChange={(e) => setEditing({ ...editing, reviewNotes: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-[#040917] px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-extrabold uppercase text-slate-950"
              >
                Save Player Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
