import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { addSportParticipation, removeSportParticipation } from "@/lib/server/engine";

export async function POST(request: Request) {
  const auth = await requireRole(["ADMIN", "HOUSE_CAPTAIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const res = await addSportParticipation(
      String(body.playerId || ""),
      String(body.houseId || ""),
      String(body.sport || ""),
      String(body.roleInTeam || "Squad Member"),
      auth.user
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ participation: res.participation }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add sport participation" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireRole(["ADMIN", "HOUSE_CAPTAIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const res = await removeSportParticipation(id, auth.user);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
