import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { bulkImportPlayers, getAdminPlayers, updatePlayerAdmin } from "@/lib/server/engine";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const players = await getAdminPlayers();
  return NextResponse.json({ players });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const playerId = String(body.playerId || "");
    if (!playerId) {
      return NextResponse.json({ error: "playerId is required" }, { status: 400 });
    }

    const res = await updatePlayerAdmin(playerId, body.patch ?? body);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ player: res.player });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    if (!Array.isArray(body.rows)) {
      return NextResponse.json({ error: "rows array is required" }, { status: 400 });
    }
    const result = await bulkImportPlayers(body.rows);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import failed" },
      { status: 500 }
    );
  }
}
