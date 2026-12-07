"use client";

import { Flame, Mountain, Shield, Waves, Wind, Zap } from "lucide-react";
import { HOUSE_ARTWORK } from "@/lib/constants";

interface HouseEmblemProps {
  emblem: string;
  color: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export function HouseEmblem({ emblem, color, size = "md" }: HouseEmblemProps) {
  const dims =
    size === "xl"
      ? "h-20 w-20 rounded-2xl"
      : size === "lg"
        ? "h-14 w-14 rounded-xl"
        : size === "sm"
          ? "h-8 w-8 rounded-lg"
          : "h-11 w-11 rounded-xl";

  const iconSize =
    size === "xl" ? 40 : size === "lg" ? 28 : size === "sm" ? 16 : 22;

  const artworkUrl = HOUSE_ARTWORK[emblem];

  const Icon =
    emblem === "mountain"
      ? Mountain
      : emblem === "flame"
        ? Flame
        : emblem === "shield"
          ? Shield
          : emblem === "zap"
            ? Zap
            : emblem === "waves"
              ? Waves
              : Wind;

  return (
    <div
      className={`${dims} relative overflow-hidden flex items-center justify-center shrink-0 border transition-transform duration-300`}
      style={{
        background: `radial-gradient(circle at 30% 30%, ${color}33, #070D1F 85%)`,
        borderColor: `${color}66`,
        boxShadow: `0 0 24px -6px ${color}66`,
      }}
    >
      {artworkUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={artworkUrl}
          alt={emblem}
          className="h-full w-full object-cover object-center scale-[1.35]"
        />
      ) : (
        <Icon size={iconSize} style={{ color }} strokeWidth={2.2} />
      )}
    </div>
  );
}
