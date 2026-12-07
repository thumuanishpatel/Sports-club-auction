import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { getAllPublicData } from "@/lib/server/engine";

export async function GET() {
  try {
    const [session, data] = await Promise.all([getSessionUser(), getAllPublicData()]);
    // Public visitors only see APPROVED players or event results; Captains/Admins see approved pool + house squads
    const visiblePlayers =
      session?.role === "ADMIN"
        ? data.players
        : data.players.filter((p) => p.registrationStatus === "APPROVED");

    return NextResponse.json({
      ...data,
      players: visiblePlayers,
      session,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch data" },
      { status: 500 }
    );
  }
}
