import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { updateHouseDetails } from "@/lib/server/engine";

export async function PATCH(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const houseId = String(body.houseId || "");
    if (!houseId) {
      return NextResponse.json({ error: "houseId is required" }, { status: 400 });
    }
    const res = await updateHouseDetails(houseId, body);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ house: res.house });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update house" },
      { status: 500 }
    );
  }
}
