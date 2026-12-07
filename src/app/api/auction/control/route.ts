import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import {
  closeBiddingAtomic,
  controlAuctionPhase,
  selectPlayerForAuction,
} from "@/lib/server/engine";

export async function POST(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const action = String(body.action || "");

    if (action === "SELECT_PLAYER") {
      const playerId = String(body.playerId || "");
      const res = await selectPlayerForAuction(playerId);
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json({ snapshot: res.state });
    }

    if (["START", "PAUSE", "RESUME", "REQUEUE_UNSOLD"].includes(action)) {
      const res = await controlAuctionPhase(
        action as "START" | "PAUSE" | "RESUME" | "REQUEUE_UNSOLD"
      );
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json({ snapshot: res.state });
    }

    if (action === "CLOSE_BIDDING") {
      const res = await closeBiddingAtomic(auth.user);
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json({ outcome: res.outcome, snapshot: res.state });
    }

    return NextResponse.json({ error: "Invalid auction control action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Auction control failed" },
      { status: 500 }
    );
  }
}
