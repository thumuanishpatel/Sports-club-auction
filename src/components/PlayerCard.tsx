"use client";

import { Award, CheckCircle2, Shield, Sparkles } from "lucide-react";
import { formatCompactPts, generatePlayerAvatarSvg } from "@/lib/constants";
import type { House, PublicPlayer } from "@/types/auction";

interface PlayerCardProps {
  player: PublicPlayer;
  house?: House | null;
  compact?: boolean;
}

export function PlayerCard({ player, house, compact = false }: PlayerCardProps) {
  const cat = player.assignedCategory || player.preferredCategory;
  const catColor =
    cat === "A"
      ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
      : cat === "B"
        ? "border-sky-400/50 bg-sky-500/15 text-sky-300"
        : "border-emerald-400/50 bg-emerald-500/15 text-emerald-300";

  return (
    <div className="broadcast-card rounded-2xl overflow-hidden group hover:border-sky-400/45 transition-all duration-300 flex flex-col">
      <div className="relative aspect-[4/3] w-full bg-[#060E24] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={player.photoUrl || generatePlayerAvatarSvg(player.fullName, house?.primaryColor)}
          alt={player.fullName}
          className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050A18] via-transparent to-transparent" />

        {/* Category Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${catColor}`}>
            CAT {cat}
          </span>
          <span className="rounded-md border border-white/15 bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
            {player.classification}
          </span>
        </div>

        {/* Auction Status Pill */}
        <div className="absolute top-3 right-3">
          {player.auctionStatus === "SOLD" ? (
            <span className="rounded-md bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-lg">
              SOLD
            </span>
          ) : player.auctionStatus === "UNSOLD" ? (
            <span className="rounded-md bg-rose-500/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
              UNSOLD
            </span>
          ) : player.auctionStatus === "ON_BLOCK" ? (
            <span className="rounded-md bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 animate-pulse">
              ON BLOCK
            </span>
          ) : (
            <span className="rounded-md border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              IN POOL
            </span>
          )}
        </div>

        {/* Bottom Nameplate */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold tracking-wide text-white leading-tight">
              {player.fullName}
            </h3>
            <p className="text-xs font-semibold text-sky-300">
              {player.primarySport} • {player.playingPosition}
            </p>
          </div>
          {player.certificatesVerified && (
            <span title="Certificates Verified" className="text-emerald-400 shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex items-center justify-between text-slate-400">
              <span>{player.studentId} • Sem {player.semester}</span>
              <span>{player.yearsExperience} yrs exp</span>
            </div>
            {player.achievements && (
              <div className="flex items-start gap-1.5 text-slate-300 line-clamp-2">
                <Award className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{player.achievements}</span>
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                {player.soldPrice ? "Sold Price" : "Base Price"}
              </div>
              <div className="font-mono text-sm font-bold text-amber-300">
                {formatCompactPts(player.soldPrice ?? player.basePrice)} PTS
              </div>
            </div>
            {house ? (
              <div
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold"
                style={{
                  borderColor: `${house.primaryColor}55`,
                  backgroundColor: `${house.primaryColor}1A`,
                  color: house.primaryColor,
                }}
              >
                <Shield className="h-3 w-3" />
                {house.name.replace(" House", "")}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Sparkles className="h-3 w-3 text-sky-400" />
                {player.secondarySport || "Single Sport"}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
