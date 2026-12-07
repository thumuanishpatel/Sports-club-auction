"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuctionSnapshot } from "@/types/auction";

export function useLiveAuction(initialSnapshot?: AuctionSnapshot | null) {
  const [snapshot, setSnapshot] = useState<AuctionSnapshot | null>(initialSnapshot ?? null);
  const [loading, setLoading] = useState(!initialSnapshot);
  const [connected, setConnected] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auction/snapshot", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AuctionSnapshot;
        setSnapshot(data);
      }
    } catch {
      // Transient network error ignored; next tick/event recovers
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    // 1. Connect to SSE real-time stream (Local / Universal Server Stream)
    const evtSource = new EventSource("/api/auction/stream");
    evtSource.addEventListener("connected", () => setConnected(true));
    evtSource.addEventListener("update", () => {
      refresh();
    });
    evtSource.onerror = () => {
      setConnected(false);
    };

    // 2. Also subscribe to Supabase Realtime when configured
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel("live-auction-sync")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "auction_state" },
            () => refresh()
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "bids" },
            () => refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "houses" },
            () => refresh()
          )
          .subscribe((status) => {
            if (status === "SUBSCRIBED") setConnected(true);
          })
      : null;

    // 3. Safety background sync every 4s
    const interval = setInterval(refresh, 4000);

    return () => {
      evtSource.close();
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
      clearInterval(interval);
    };
  }, [refresh]);

  return { snapshot, loading, connected, refresh, setSnapshot };
}
