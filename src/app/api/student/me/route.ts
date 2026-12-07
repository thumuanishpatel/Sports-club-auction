import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { getAllPublicData, getStudentOwnRecord } from "@/lib/server/engine";

export async function GET() {
  const auth = await requireRole(["STUDENT", "ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [record, publicData] = await Promise.all([
    getStudentOwnRecord(auth.user),
    getAllPublicData(),
  ]);

  return NextResponse.json({
    user: auth.user,
    player: record,
    houses: publicData.houses,
    settings: publicData.settings,
    soldPlayers: publicData.players.filter((p) => p.auctionStatus === "SOLD"),
  });
}
